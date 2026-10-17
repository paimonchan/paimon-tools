/**
 * VideoSlicerTool — lossless video slicing in the browser.
 *
 * Lazy-loaded ref tool. Uses ffmpeg.wasm (single-threaded core) to losslessly
 * trim an MP4 to a [start, end] range via `-c copy` (stream copy, no re-encode,
 * no quality loss). 100% client-side, video never leaves the device.
 *
 * Flow: drop file → inspect (duration) → preview <video> → set A/B via slider
 * or "set current" → Download (lossless stream copy).
 */

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import {
  Clapperboard,
  Download,
  FileVideo,
  Loader2,
  Pause,
  Play,
  Rewind,
  Scissors,
  Square,
  SquareSplitHorizontal,
  Video,
  Volume2,
} from 'lucide-react'

import {
  formatTime,
  formatTimeMs,
  parseTime,
  validateRange,
  makeSliceFilename,
  formatBytes,
  splitAccuracyHint,
  estimateSplitPeakBytes,
  MIN_SPLIT_PARTS,
  MAX_SPLIT_PARTS,
  type TrimRange,
} from '../engine/video-slice'
import type { SplitOutcome, SplitPart } from '../lib/video-media'
import { useToast } from '../stores/toast-store'
import StatusBar from './StatusBar'
import ResultPreview from './ResultPreview'

// ── Constants ─────────────────────────────────────────

const ACCEPT = 'video/mp4,.mp4,.mov'
const LS_RANGE = 'video-slice-range'
const LS_MODE = 'video-slice-mode'
const LS_PARTS = 'video-slice-parts'

type Status = 'idle' | 'ok' | 'error' | 'processing'

interface VideoInfo {
  name: string
  size: number
  duration: number
  width: number | null
  height: number | null
  hasVideo: boolean
  hasAudio: boolean
}

function loadPersistedRange(): Partial<TrimRange> | null {
  try {
    const raw = localStorage.getItem(`paimon.${LS_RANGE}`)
    return raw ? (JSON.parse(raw) as Partial<TrimRange>) : null
  } catch {
    return null
  }
}

/**
 * Dynamic-import helper with a small retry. GitHub Pages swaps static assets
 * during deployment (~40s window); a module fetch can transiently fail mid-swap
 * even though the file is fine a second later. Retrying avoids surfacing a
 * misleading "Failed to fetch dynamically imported module" to the user.
 */
async function loadVideoMedia() {
  for (let attempt = 1; ; attempt++) {
    try {
      return await import('../lib/video-media')
    } catch (err) {
      if (attempt >= 2) throw err
      await new Promise((r) => setTimeout(r, 800 * attempt))
    }
  }
}

/** `6` → `0:06.000`. formatTimeMs is built for ffmpeg arguments, not for display. */
function clock(seconds: number): string {
  const s = Math.max(0, seconds)
  const m = Math.floor(s / 60)
  const rest = s - m * 60
  return `${m}:${rest.toFixed(3).padStart(6, '0')}`
}

/** Trigger a local save. Nothing is uploaded — the blob never leaves the page. */
function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

// ── Component ─────────────────────────────────────────

export default function VideoSlicerTool() {
  const toast = useToast()

  const [file, setFile] = useState<File | null>(null)
  const [info, setInfo] = useState<VideoInfo | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [trimPhase, setTrimPhase] = useState<'loading' | 'slicing'>('loading')
  const [isPlaying, setIsPlaying] = useState(false)
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)

  // Split mode (proposal 016): N lossless parts instead of one range.
  const [mode, setMode] = useState<'trim' | 'split'>('trim')
  const [partCount, setPartCount] = useState(4)
  const [split, setSplit] = useState<SplitOutcome | null>(null)
  const [progressLabel, setProgressLabel] = useState('')

  // Trim range (seconds). Default [0, 0]; resolved against duration once loaded.
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(0)
  const [startText, setStartText] = useState('00:00')
  const [endText, setEndText] = useState('00:00')

  const videoRef = useRef<HTMLVideoElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [cutPreviewOpen, setCutPreviewOpen] = useState(false)

  // ── Supported? ──────────────────────────────────────
  const [supported, setSupported] = useState(true)

  useEffect(() => {
    // ffmpeg.wasm needs WebAssembly (not WebCodecs). Check fast before importing.
    setSupported(typeof WebAssembly !== 'undefined')
  }, [])

  // ── Load a file ─────────────────────────────────────
  const handleFile = useCallback(
    async (f: File | null | undefined) => {
      if (!f) return
      const isVideo = /\.(mp4|mov)$/i.test(f.name) || f.type.startsWith('video/')
      if (!isVideo) {
        toast.push('Please choose an MP4 or MOV video file.', { variant: 'error' })
        return
      }
      setStatus('processing')
      setError(null)
      setResult(null)
      setProcessing(true)
      try {
        const { inspectVideo } = await loadVideoMedia()
        const meta = await inspectVideo(f)
        if (!meta.hasVideo) {
          setError('No playable video track found in this file.')
          setStatus('error')
          setProcessing(false)
          return
        }

        // Revoke previous preview URL
        if (previewUrl) URL.revokeObjectURL(previewUrl)
        const url = URL.createObjectURL(f)

        setFile(f)
        setInfo(meta)
        setPreviewUrl(url)
        // Default range: try persisted, else full video
        const persisted = loadPersistedRange()
        const s = persisted && typeof persisted.start === 'number' ? persisted.start : 0
        const e = persisted && typeof persisted.end === 'number' ? persisted.end : meta.duration
        setStart(Math.min(s, meta.duration))
        setEnd(Math.min(e, meta.duration))
        setStartText(formatTimeMs(Math.min(s, meta.duration)))
        setEndText(formatTimeMs(Math.min(e, meta.duration)))
        setStatus('ok')
        setError(null)
        toast.push(`${meta.name} loaded · ${formatBytes(meta.size)}`, { variant: 'success' })
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        setError(msg)
        setStatus('error')
        toast.push(msg, { variant: 'error' })
      } finally {
        setProcessing(false)
      }
    },
    [previewUrl, toast],
  )

  // ── Range setters ───────────────────────────────────
  const clipToDuration = (v: number) => (info ? Math.max(0, Math.min(v, info.duration)) : v)

  const handleStartSlider = (v: number) => {
    const val = clipToDuration(v)
    setStart(val)
    setStartText(formatTimeMs(val))
  }
  const handleEndSlider = (v: number) => {
    const val = clipToDuration(v)
    setEnd(val)
    setEndText(formatTimeMs(val))
  }

  const handleStartTextChange = (t: string) => {
    setStartText(t)
    const n = parseTime(t)
    if (!Number.isNaN(n)) setStart(clipToDuration(n))
  }
  const handleEndTextChange = (t: string) => {
    setEndText(t)
    const n = parseTime(t)
    if (!Number.isNaN(n)) setEnd(clipToDuration(n))
  }

  const setStartFromCurrent = () => {
    const t = videoRef.current?.currentTime ?? 0
    const val = clipToDuration(t)
    setStart(val)
    setStartText(formatTimeMs(val))
    toast.push(`Start set to ${formatTime(val)}`, { variant: 'info' })
  }
  const setEndFromCurrent = () => {
    const t = videoRef.current?.currentTime ?? 0
    const val = clipToDuration(t)
    setEnd(val)
    setEndText(formatTimeMs(val))
    toast.push(`End set to ${formatTime(val)}`, { variant: 'info' })
  }

  // Persist range on change
  useEffect(() => {
    if (!info) return
    try {
      localStorage.setItem(`paimon.${LS_RANGE}`, JSON.stringify({ start, end }))
    } catch {
      /* ignore */
    }
  }, [start, end, info])

  // Mode and part count survive a reload; both are cheap preferences.
  useEffect(() => {
    try {
      const m = localStorage.getItem(`paimon.${LS_MODE}`)
      if (m === 'split' || m === 'trim') setMode(m)
      const n = Number(localStorage.getItem(`paimon.${LS_PARTS}`))
      if (Number.isFinite(n) && n >= MIN_SPLIT_PARTS && n <= MAX_SPLIT_PARTS) {
        setPartCount(Math.round(n))
      }
    } catch {
      /* ignore */
    }
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(`paimon.${LS_MODE}`, mode)
    } catch {
      /* ignore */
    }
  }, [mode])
  useEffect(() => {
    try {
      localStorage.setItem(`paimon.${LS_PARTS}`, String(partCount))
    } catch {
      /* ignore */
    }
  }, [partCount])

  // Keep end >= start when start moves past end
  useEffect(() => {
    if (info && start >= end && end > 0) {
      setEnd(Math.min(info.duration, start + 1))
      setEndText(formatTimeMs(Math.min(info.duration, start + 1)))
    }
  }, [start, end, info])

  // Revoke the preview object URL on unmount so a loaded video's blob is
  // released from memory when the user switches to another tool (not just on
  // Clear / re-select). A useRef mirror avoids a stale-closure of `previewUrl`.
  const previewUrlRef = useRef<string | null>(null)
  useEffect(() => {
    previewUrlRef.current = previewUrl
  }, [previewUrl])
  useEffect(() => () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
  }, [])

  // ── Preview controls ────────────────────────────────
  const togglePlay = () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      v.play()
    } else {
      v.pause()
    }
  }
  const seekToStart = () => {
    const v = videoRef.current
    if (v) v.currentTime = start
  }
  const seekToEnd = () => {
    const v = videoRef.current
    if (v) v.currentTime = end - 0.05
  }
  const toggleCutPreview = () => {
    const v = videoRef.current
    const next = !cutPreviewOpen
    if (v) v.currentTime = start
    if (next) {
      v?.play()
    } else {
      v?.pause()
    }
    setCutPreviewOpen(next)
  }

  // When previewing a cut, stop playback at the B (end) boundary so the user
  // sees exactly the sliced range, not the whole video.
  const handlePreviewTimeUpdate = () => {
    if (!cutPreviewOpen) return
    const v = videoRef.current
    if (v && v.currentTime >= end) {
      v.pause()
      setCutPreviewOpen(false)
      setIsPlaying(false)
    }
  }

  // ── Lossless export ─────────────────────────────────
  const handleExport = async () => {
    if (!file || !info || processing) return
    const validation = validateRange(start, end, info.duration)
    if (!validation.ok) {
      toast.push(validation.error, { variant: 'error' })
      return
    }
    const { range } = validation
    setProcessing(true)
    setStatus('processing')
    setError(null)
    setProgress(0)
    try {
      const { trimVideo } = await loadVideoMedia()
      setTrimPhase('loading')
      const result = await trimVideo(
        file,
        range.start,
        range.end,
        (p) => setProgress(p),
        (phase) => setTrimPhase(phase),
      )
      const filename = makeSliceFilename(file.name, range.start, range.end)
      setResult({ blob: result.blob, filename })
      setStatus('ok')
      toast.push(`Sliced · ${formatBytes(result.size)} · lossless — check preview`, {
        variant: 'success',
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setError(msg)
      setStatus('error')
      toast.push(`Slice failed: ${msg}`, { variant: 'error' })
    } finally {
      setProcessing(false)
    }
  }

  // ── Split into N parts ──────────────────────────────
  const handleSplit = async () => {
    if (!file || !info || processing) return
    const n = Math.max(MIN_SPLIT_PARTS, Math.min(MAX_SPLIT_PARTS, Math.round(partCount)))
    setProcessing(true)
    setStatus('processing')
    setError(null)
    setProgress(0)
    setProgressLabel('')
    setSplit(null)
    try {
      const { splitVideo } = await loadVideoMedia()
      setTrimPhase('loading')
      const outcome = await splitVideo({
        file,
        parts: n,
        duration: info.duration,
        onProgress: (fraction, label) => {
          setProgress(fraction)
          setProgressLabel(label)
        },
        onPhase: (phase) => setTrimPhase(phase === 'loading' ? 'loading' : 'slicing'),
      })
      setSplit(outcome)
      setStatus('ok')
      toast.push(
        outcome.fewerThanAsked
          ? `${outcome.parts.length} parts — the keyframes allow only that many`
          : `${outcome.parts.length} parts ready · lossless, seams tile exactly`,
        { variant: outcome.fewerThanAsked ? 'info' : 'success' },
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setError(msg)
      setStatus('error')
      toast.push(`Split failed: ${msg}`, { variant: 'error' })
    } finally {
      setProcessing(false)
    }
  }

  const savePart = (part: SplitPart) => {
    saveBlob(part.blob, part.filename)
  }

  const saveAllParts = async () => {
    if (!split) return
    for (const part of split.parts) {
      saveBlob(part.blob, part.filename)
      // Browsers drop a burst of simultaneous downloads; space them out.
      await new Promise((r) => setTimeout(r, 400))
    }
    toast.push(`Saving ${split.parts.length} files`, { variant: 'info' })
  }

  // ── Drag & drop ─────────────────────────────────────
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files?.[0])
  }

  // ── Lossless flag ──────────────────────────────────
  const isLossless = info ? true : false

  // ── Render ──────────────────────────────────────────
  const rangeValid = info ? validateRange(start, end, info.duration).ok : false
  const selectedSecs = info && rangeValid ? end - start : 0

  return (
    <div className="flex h-full flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e: ChangeEvent<HTMLInputElement>) => handleFile(e.target.files?.[0])}
      />

      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-y-1 px-3 pt-3">
        <div className="flex items-center gap-2">
          <Clapperboard className="h-4 w-4 text-honey-400" />
          <span className="text-xs font-500 text-ink-300">Video Slicer</span>
          {info && (
            <span className="text-[11px] text-ink-500">
              · {info.width && info.height ? `${info.width}×${info.height} ` : ''}
              {formatBytes(info.size)}
              {info.hasAudio && <span className="ml-1 inline-flex items-center gap-0.5"><Volume2 className="h-2.5 w-2.5" />audio</span>}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 rounded-md border border-ink-700 px-2 py-1 text-[11px] text-ink-400 hover:text-honey-300 transition-colors"
          >
            <FileVideo className="h-3 w-3" /> Open
          </button>
          <button
            onClick={() => {
              setFile(null)
              setInfo(null)
              if (previewUrl) URL.revokeObjectURL(previewUrl)
              setPreviewUrl(null)
              setResult(null)
              setError(null)
              setStatus('idle')
              toast.push('Cleared', { variant: 'info' })
            }}
            disabled={!file}
            className="rounded-md border border-ink-700 px-2 py-1 text-[11px] text-ink-400 hover:text-red-400 transition-colors disabled:opacity-40 disabled:hover:text-ink-400"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 px-3 pt-3 pb-3">
        {!supported ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="max-w-md rounded-lg border border-ink-700 bg-ink-900/40 p-6 text-center">
              <Video className="mx-auto mb-3 h-8 w-8 text-ink-500" />
              <p className="text-sm text-ink-300">
                Your browser doesn't support <strong>WebAssembly</strong>, which lossless video
                slicing requires. Try the latest Chrome, Edge, Safari, or Firefox.
              </p>
            </div>
          </div>
        ) : !file ? (
          /* Drop zone / placeholder */
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            className={`m-3 flex h-[calc(100%-1.5rem)] min-h-[18rem] cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-6 text-center transition-all ${
              dragging
                ? 'border-honey-400 bg-honey-400/5 scale-[1.01]'
                : 'border-ink-700 hover:border-honey-500/50 hover:bg-ink-800/30'
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-ink-700 bg-ink-800/50">
              <Scissors className="h-6 w-6 text-honey-400" />
            </div>
            <div className="text-sm">
              <span className="text-ink-200">Drop an MP4 video</span>
              <span className="text-ink-500"> or </span>
              <span className="text-honey-300 underline-offset-2 hover:underline">browse</span>
            </div>
            <div className="max-w-xs text-xs text-ink-500">
              <strong className="text-emerald-400">Lossless</strong> — trim a range or split the file
              into N equal parts. Both are stream-copied: no re-encode, no quality loss. Time inputs accept millisecond precision
              (e.g. <span className="font-mono text-ink-300">1:05.250</span>). Handled 100% on your
              device. <span className="text-ink-600">Note: stream copy seeks to the nearest keyframe, so the
              exact cut point may land a frame earlier.</span>
            </div>
          </div>
        ) : (
          /* Loaded video: preview + range + export */
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            {/* Preview */}
            <div className="flex items-center justify-center overflow-hidden rounded-lg border border-ink-800 bg-black/40">
              <video
                ref={videoRef}
                src={previewUrl ?? undefined}
                className="max-h-[38vh] w-full object-contain"
                controls={false}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onTimeUpdate={handlePreviewTimeUpdate}
              />
            </div>

            {/* Transport controls */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={seekToStart}
                title="Seek to start (A)"
                className="flex items-center gap-1 rounded-md border border-ink-700 px-2.5 py-1 text-[11px] text-ink-300 hover:text-honey-300 transition-colors"
              >
                <Rewind className="h-3 w-3" /> A
              </button>
              <button
                onClick={togglePlay}
                title={isPlaying ? 'Pause' : 'Play'}
                className="flex items-center gap-1 rounded-md border border-ink-700 px-3 py-1 text-[11px] text-ink-200 hover:text-honey-300 transition-colors"
              >
                {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                onClick={seekToEnd}
                title="Seek to end (B)"
                className="flex items-center gap-1 rounded-md border border-ink-700 px-2.5 py-1 text-[11px] text-ink-300 hover:text-honey-300 transition-colors"
              >
                B <Rewind className="h-3 w-3 rotate-180" />
              </button>
              <button
                onClick={toggleCutPreview}
                title={cutPreviewOpen ? 'Stop preview' : 'Preview the sliced range'}
                className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] transition-colors ${
                  cutPreviewOpen
                    ? 'border-honey-500/60 bg-honey-500/20 text-honey-300'
                    : 'border-ink-700 text-ink-300 hover:text-honey-300'
                }`}
              >
                {cutPreviewOpen ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {cutPreviewOpen ? 'Stop' : 'Preview cut'}
              </button>
            </div>

            {/* Mode switch: one range, or N equal parts */}
            <div className="flex self-center items-center gap-0.5 rounded-lg border border-ink-800 bg-ink-900/40 p-0.5">
              {(['trim', 'split'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] transition-colors ${
                    mode === m ? 'bg-honey-500/15 text-honey-300' : 'text-ink-400 hover:text-ink-200'
                  }`}
                >
                  {m === 'trim' ? (
                    <Scissors className="h-3 w-3" />
                  ) : (
                    <SquareSplitHorizontal className="h-3 w-3" />
                  )}
                  {m === 'trim' ? 'Trim' : 'Split'}
                </button>
              ))}
            </div>

            {/* Split: N equal parts, cut on keyframes */}
            {mode === 'split' && info && (
              <div className="rounded-lg border border-ink-800 bg-ink-900/40 p-3">
                <div className="mb-2 flex items-center justify-between text-[11px] text-ink-500">
                  <span>Split into equal parts</span>
                  <span className="font-mono text-ink-300">{formatTime(info.duration)} total</span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={MIN_SPLIT_PARTS}
                    max={MAX_SPLIT_PARTS}
                    step={1}
                    value={partCount}
                    onChange={(e) => setPartCount(Number(e.target.value))}
                    className="flex-1 accent-honey-400"
                    aria-label="Number of parts"
                  />
                  <input
                    type="number"
                    min={MIN_SPLIT_PARTS}
                    max={MAX_SPLIT_PARTS}
                    value={partCount}
                    onChange={(e) => {
                      const n = Number(e.target.value)
                      if (Number.isFinite(n)) {
                        setPartCount(Math.max(MIN_SPLIT_PARTS, Math.min(MAX_SPLIT_PARTS, Math.round(n))))
                      }
                    }}
                    className="w-14 rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-center font-mono text-[11px] text-ink-200 focus:border-honey-500/60 focus:outline-none"
                    aria-label="Parts"
                  />
                  <span className="text-[11px] text-ink-400">parts</span>
                </div>

                <p className="mt-1.5 text-[10px] leading-relaxed text-ink-500">
                  {splitAccuracyHint(info.duration, partCount)}
                </p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-ink-600">
                  Every part starts on a keyframe and the parts tile end to end, so joining them back
                  reproduces the original frame for frame. Peak memory ≈{' '}
                  {formatBytes(estimateSplitPeakBytes(info.size))} while it works.
                </p>

                {error && status === 'error' && (
                  <div className="mt-2 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-[11px] text-red-300">
                    {error}
                  </div>
                )}

                <div className="mt-3 flex items-center gap-3">
                  <button
                    onClick={handleSplit}
                    disabled={processing}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-500 transition-all active:scale-95 ${
                      !processing
                        ? 'bg-honey-500 text-ink-950 hover:bg-honey-400'
                        : 'cursor-not-allowed bg-ink-800 text-ink-500'
                    }`}
                  >
                    {processing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <SquareSplitHorizontal className="h-4 w-4" />
                    )}
                    {processing ? progressLabel || 'Splitting…' : `Split into ${partCount} parts`}
                  </button>
                  {processing && (
                    <span className="text-[11px] text-honey-400">{Math.round(progress * 100)}%</span>
                  )}
                </div>

                {split && (
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-[11px] text-ink-500">
                      <span>
                        {split.parts.length} parts ·{' '}
                        {formatBytes(split.parts.reduce((sum, part) => sum + part.size, 0))} total
                      </span>
                      <button
                        onClick={saveAllParts}
                        className="rounded border border-ink-700 px-2 py-0.5 text-[10px] text-ink-300 hover:text-honey-300 transition-colors"
                      >
                        Download all
                      </button>
                    </div>

                    {split.fewerThanAsked && (
                      <p className="mb-1 text-[10px] leading-relaxed text-amber-300/90">
                        This file only has enough keyframes for {split.parts.length} parts. A lossless
                        cut can only land on a keyframe, so {split.requested} was not possible.
                      </p>
                    )}

                    <ul className="divide-y divide-ink-800 rounded-md border border-ink-800">
                      {split.parts.map((part) => (
                        <li key={part.index} className="flex items-center gap-2 px-2 py-1.5">
                          <span className="w-5 shrink-0 text-[10px] font-700 text-honey-400">
                            {part.index + 1}
                          </span>
                          <span
                            className="min-w-0 flex-1 truncate text-[11px] text-ink-300"
                            title={part.filename}
                          >
                            {part.filename}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-ink-500">
                            {part.duration ? clock(part.duration) : '—'} ·{' '}
                            {formatBytes(part.size)}
                          </span>
                          <button
                            onClick={() => savePart(part)}
                            className="shrink-0 rounded border border-ink-700 px-1.5 py-0.5 text-[10px] text-ink-300 hover:text-honey-300 transition-colors"
                          >
                            Save
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Trim range — hidden while the split panel is up */}
            <div className={`rounded-lg border border-ink-800 bg-ink-900/40 p-3 ${mode === 'split' ? 'hidden' : ''}`}>
              <div className="mb-1 flex items-center justify-between text-[11px] text-ink-500">
                <span>Trim range</span>
                <span className="font-mono text-ink-300">
                  {formatTimeMs(start)} — {formatTimeMs(end)}
                  {rangeValid && <span className="ml-2 text-honey-300">{formatTimeMs(selectedSecs)}</span>}
                </span>
              </div>

              {/* Start row */}
              <div className="flex items-center gap-2 py-1">
                <span className="w-4 text-center text-[11px] font-700 text-honey-400">A</span>
                <input
                  type="range"
                  min={0}
                  max={info ? info.duration : 0}
                  step={0.001}
                  value={start}
                  onChange={(e) => handleStartSlider(Number(e.target.value))}
                  className="flex-1 accent-honey-400"
                />
                <input
                  type="text"
                  value={startText}
                  onChange={(e) => handleStartTextChange(e.target.value)}
                  onBlur={() => setStartText(formatTimeMs(start))}
                  className="w-20 rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 font-mono text-[11px] text-ink-200 focus:border-honey-500/60 focus:outline-none"
                  aria-label="Start time"
                />
                <button
                  onClick={setStartFromCurrent}
                  title="Set start from current playback position"
                  className="rounded border border-ink-700 px-1.5 py-0.5 text-[10px] text-ink-400 hover:text-honey-300 transition-colors"
                >
                  set A
                </button>
              </div>

              {/* End row */}
              <div className="flex items-center gap-2 py-1">
                <span className="w-4 text-center text-[11px] font-700 text-honey-400">B</span>
                <input
                  type="range"
                  min={0}
                  max={info ? info.duration : 0}
                  step={0.001}
                  value={end}
                  onChange={(e) => handleEndSlider(Number(e.target.value))}
                  className="flex-1 accent-honey-400"
                />
                <input
                  type="text"
                  value={endText}
                  onChange={(e) => handleEndTextChange(e.target.value)}
                  onBlur={() => setEndText(formatTimeMs(end))}
                  className="w-20 rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 font-mono text-[11px] text-ink-200 focus:border-honey-500/60 focus:outline-none"
                  aria-label="End time"
                />
                <button
                  onClick={setEndFromCurrent}
                  title="Set end from current playback position"
                  className="rounded border border-ink-700 px-1.5 py-0.5 text-[10px] text-ink-400 hover:text-honey-300 transition-colors"
                >
                  set B
                </button>
              </div>

              {/* Error */}
              {error && status === 'error' && (
                <div className="mt-2 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-[11px] text-red-300">
                  {error}
                </div>
              )}

              {/* Export */}
              <div className="mt-3 flex items-center gap-3">
                <button
                  onClick={handleExport}
                  disabled={!rangeValid || processing}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-500 transition-all active:scale-95 ${
                    rangeValid && !processing
                      ? 'bg-honey-500 text-ink-950 hover:bg-honey-400'
                      : 'cursor-not-allowed bg-ink-800 text-ink-500'
                  }`}
                >
                  {processing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      Slice
                    </>
                  )}
                </button>
                <div className="hidden h-5 items-center gap-1.5 sm:flex sm:items-center">
                  {processing ? (
                    trimPhase === 'loading' ? (
                      <span className="text-[11px] text-ink-400">
                        Preparing ffmpeg engine… <Loader2 className="inline h-3 w-3 animate-spin" />
                      </span>
                    ) : (
                      <span className="text-[11px] text-honey-400">
                        Slicing… {Math.round(progress * 100)}%
                      </span>
                    )
                  ) : (
                    <span className="hidden text-[11px] text-emerald-400/80 sm:flex sm:items-center sm:gap-1">
                      <Scissors className="h-3 w-3" />
                      {isLossless ? 'lossless' : ''}
                    </span>
                  )}
                </div>
              </div>

              {result ? (
                <ResultPreview
                  key={result.filename + result.blob.size}
                  kind={processing ? 'loading' : 'video'}
                  blob={processing ? undefined : result.blob}
                  filename={result.filename}
                  phaseLabel={processing ? (trimPhase === 'loading' ? 'Preparing engine…' : `Slicing… ${Math.round(progress * 100)}%`) : undefined}
                  hint="Range is stream-copied losslessly (no re-encode)."
                  reRunLabel="Slice again"
                  onReRun={() => { setResult(null); handleExport() }}
                />
              ) : null}
            </div>
          </div>
        )}
      </div>

      <StatusBar
        inputChars={info ? info.size : 0}
        outputChars={info ? Math.round(selectedSecs) : 0}
        wasmLabel="ffmpeg.wasm"
        status={status === 'processing' ? 'processing' : !file ? 'empty' : error ? 'error' : 'ok'}
        error={error}
        durationMs={null}
      />
    </div>
  )
}