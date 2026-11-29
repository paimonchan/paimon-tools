import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent, PointerEvent as ReactPointerEvent } from 'react'
import { Download, Loader2, Music, Pause, Play, Scissors, SquareSplitHorizontal, Trash2 } from 'lucide-react'

import {
  EXPLICIT_FORMATS,
  FADE_CHOICES,
  MAX_SPLIT_PARTS,
  MIN_SPLIT_PARTS,
  codecLabel,
  defaultCutMode,
  estimateAudioBytes,
  estimateSplitPeakBytes,
  formatClock,
  frameGranularityMs,
  isLosslessCodec,
  makeAudioPartFilename,
  makeAudioSliceFilename,
  parseClock,
  planCut,
  sameAsSource,
  splitAccuracyHint,
  splitRanges,
  type AudioFormatId,
  type CutMode,
} from '../engine/audio-slice'
import {
  decodeWaveform,
  probeDurationNative,
  probeAudio,
  splitAudio,
  trimAudio,
  waveCostLine,
  type AudioInfo,
  type Waveform,
} from '../lib/audio-slice'
import { formatBytes } from '../engine/video-slice'
import { useToast } from '../stores/toast-store'
import StatusBar from './StatusBar'

/** Soft warning: past this much in the wasm filesystem, say something. */
const RAM_SOFT_WARN = 512 * 1024 * 1024

interface ResultItem {
  id: string
  filename: string
  blob: Blob
  url: string
  duration: number
  note?: string
}

let seq = 0
const nextId = () => `aud-${++seq}`

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export default function AudioSlicerTool() {
  const toast = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const audioRef = useRef<HTMLAudioElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number | null>(null)

  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [info, setInfo] = useState<AudioInfo | null>(null)
  const [procuring, setProcuring] = useState(false)
  const [planError, setPlanError] = useState<string | null>(null)

  const [wave, setWave] = useState<Waveform | null>(null)
  const [waveBusy, setWaveBusy] = useState(false)
  const [waveNote, setWaveNote] = useState<string | null>(null)

  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(0)
  const [mode, setMode] = useState<'trim' | 'split'>('trim')
  const [parts, setParts] = useState(4)
  const [formatId, setFormatId] = useState<AudioFormatId>('same')
  const [cutMode, setCutMode] = useState<CutMode>('copy')
  const [bitrate, setBitrate] = useState(192)
  const [fadeIn, setFadeIn] = useState(0)
  const [fadeOut, setFadeOut] = useState(0)

  const [results, setResults] = useState<ResultItem[]>([])
  const [processing, setProcessing] = useState(false)
  const [phase, setPhase] = useState<string>('')
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState<'idle' | 'ok' | 'error' | 'empty' | 'processing'>('empty')
  const [error, setError] = useState<string | null>(null)
  const [durationMs, setDurationMs] = useState<number | null>(null)

  const [playing, setPlaying] = useState(false)
  const [playhead, setPlayhead] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [dragSr, setDragSr] = useState<'start' | 'end' | null>(null)

  // The time fields are free-typed. `draft` holds exactly what was typed while
  // the field is focused, so a half-finished "1:3" is not parsed, clamped and
  // echoed back under the user's cursor; it is committed on blur or Enter.
  const [draft, setDraft] = useState<{ which: 'start' | 'end'; text: string } | null>(null)
  const [rangeNote, setRangeNote] = useState<string | null>(null)
  const skipCommit = useRef(false)
  const downRef = useRef<{ x: number; t: number } | null>(null)

  // Object URLs must not outlive the component.
  const urlsRef = useRef<string[]>([])
  urlsRef.current = [...(url ? [url] : []), ...results.map((r) => r.url)]
  useEffect(
    () => () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u))
    },
    [],
  )

  const duration = info?.duration ?? 0

  // One place clamps the range, so every control agrees: the slider, the typed
  // field, the transport buttons and the preset. A cut can never end up
  // inverted, which is what silently disabled the Cut button before.
  const applyStart = useCallback(
    (v: number) => {
      if (!duration) return
      setStart(Math.max(0, Math.min(v, end - 0.01)))
    },
    [duration, end],
  )
  const applyEnd = useCallback(
    (v: number) => {
      if (!duration) return
      setEnd(Math.min(duration, Math.max(v, start + 0.01)))
    },
    [duration, start],
  )
  // "Set A/B here" keeps the range valid by clamping — and says so, because the
  // alternative (a button that silently lands short, or goes dead) is what this
  // tool used to do.
  const setHere = useCallback(
    (which: 'start' | 'end') => {
      if (!duration) return
      const eff =
        which === 'start'
          ? Math.max(0, Math.min(playhead, end - 0.01))
          : Math.min(duration, Math.max(playhead, start + 0.01))
      if (which === 'start') setStart(eff)
      else setEnd(eff)
      setRangeNote(
        Math.abs(eff - playhead) < 0.0005
          ? null
          : which === 'start'
            ? `The playhead is past B — A set to ${formatClock(eff)}, right before B`
            : `The playhead is before A — B set to ${formatClock(eff)}, right after A`,
      )
    },
    [duration, playhead, start, end],
  )

  const commitTime = useCallback(
    (which: 'start' | 'end', text: string) => {
      setDraft(null)
      const parsed = parseClock(text)
      if (parsed == null) {
        setRangeNote(
          text.trim()
            ? `"${text.trim()}" is not a time — type seconds (90), 1:30 or 1:02:03`
            : null,
        )
        return
      }
      const eff =
        which === 'start'
          ? Math.max(0, Math.min(parsed, end - 0.01))
          : Math.min(duration, Math.max(parsed, start + 0.01))
      if (which === 'start') setStart(eff)
      else setEnd(eff)
      setRangeNote(
        Math.abs(eff - parsed) < 0.0005
          ? null
          : parsed > duration
            ? `${formatClock(parsed)} is past the end of the file — set to ${formatClock(eff)}`
            : `${formatClock(parsed)} → ${formatClock(eff)} (A has to stay before B)`,
      )
    },
    [duration, start, end],
  )
  const format = useMemo(
    () => EXPLICIT_FORMATS.find((f) => f.id === formatId) ?? sameAsSource(info?.codec ?? null, info?.ext ?? 'bin'),
    [formatId, info],
  )
  const fades = fadeIn > 0 || fadeOut > 0
  const plan = useMemo(
    () =>
      info
        ? planCut({
            sourceCodec: info.codec,
            sourceExt: info.ext,
            format: formatId === 'same' ? sameAsSource(info.codec, info.ext) : format,
            mode: cutMode,
            fades,
          })
        : null,
    [info, format, formatId, cutMode, fades],
  )

  const cutSeconds = Math.max(0, end - start)
  const estimate = info && plan
    ? estimateAudioBytes(cutSeconds, { ...format, codec: plan.codec, ext: plan.ext }, bitrate, info.sampleRate, info.channels)
    : 0

  // ── Load a file ────────────────────────────────────────
  const loadFile = useCallback(
    async (f: File) => {
      if (url) URL.revokeObjectURL(url)
      const objectUrl = URL.createObjectURL(f)
      setFile(f)
      setUrl(objectUrl)
      setInfo(null)
      setWave(null)
      setWaveNote(null)
      setResults((prev) => {
        prev.forEach((r) => URL.revokeObjectURL(r.url))
        return []
      })
      setPlanError(null)
      setError(null)
      setStatus('idle')
      setProcuring(true)
      // A new file means a new timeline: a playhead left over from the last one
      // would draw a line at a time this file never had, and a running
      // animation frame would keep ticking against a paused element.
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      audioRef.current?.pause()
      setPlaying(false)
      setPlayhead(0)
      setStart(0)
      setEnd(0)
      setDraft(null)
      setRangeNote(null)

      // Waveform first: it is wasm-free and gives the user something to look at
      // while ffmpeg (if it is needed at all) is being fetched. The length comes
      // from a native <audio> element so the decode can be sized cheaply.
      setWaveBusy(true)
      try {
        const guess = await probeDurationNative(objectUrl)
        const w = await decodeWaveform(f, guess)
        setWave(w)
        setEnd(w.seconds)
        setStart(0)
        setWaveNote(waveCostLine(w))
      } catch (e) {
        setWave(null)
        setWaveNote(`No waveform preview: ${e instanceof Error ? e.message : String(e)}`)
      } finally {
        setWaveBusy(false)
      }

      try {
        const probed = await probeAudio(f)
        setInfo(probed)
        setCutMode(defaultCutMode(probed.codec))
      } catch (e) {
        setPlanError(`Could not read the audio stream: ${e instanceof Error ? e.message : String(e)}`)
        setStatus('error')
      } finally {
        setProcuring(false)
      }
    },
    [url],
  )

  const clearAll = useCallback(() => {
    if (url) URL.revokeObjectURL(url)
    setResults((prev) => {
      prev.forEach((r) => URL.revokeObjectURL(r.url))
      return []
    })
    setFile(null)
    setUrl(null)
    setInfo(null)
    setWave(null)
    setWaveNote(null)
    setStatus('empty')
    setError(null)
    setPlanError(null)
    setProgress(0)
    setDurationMs(null)
    setPlaying(false)
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    setPlayhead(0)
    setStart(0)
    setEnd(0)
    setDraft(null)
    setRangeNote(null)
  }, [url])

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    const f = e.dataTransfer.files?.[0]
    if (f) void loadFile(f)
  }

  // ── Playback (native element: no wasm, no extra memory) ─
  const stopLoop = () => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
  }

  const tick = useCallback(() => {
    const el = audioRef.current
    if (!el) return
    setPlayhead(el.currentTime)
    if (el.currentTime >= end - 0.005) {
      el.pause()
      setPlaying(false)
      setPlayhead(end)
      stopLoop()
      drawWave()
      return
    }
    drawWave()
    rafRef.current = requestAnimationFrame(tick)
  }, [end])

  const togglePlay = useCallback(() => {
    const el = audioRef.current
    if (!el) return
    if (playing) {
      el.pause()
      setPlaying(false)
      stopLoop()
      return
    }
    if (el.currentTime < start || el.currentTime > end) el.currentTime = start
    void el.play()
    setPlaying(true)
    rafRef.current = requestAnimationFrame(tick)
  }, [playing, start, end, tick])

  useEffect(() => stopLoop, [])

  // ── Waveform drawing ───────────────────────────────────
  const drawWave = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = Math.max(1, Math.floor(w * dpr))
      canvas.height = Math.max(1, Math.floor(h * dpr))
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const mid = h / 2
    // Selection band first, so the peaks read on top of it.
    const x0 = duration ? (start / duration) * w : 0
    const x1 = duration ? (end / duration) * w : w
    ctx.fillStyle = 'rgba(245, 183, 49, 0.10)'
    ctx.fillRect(x0, 0, Math.max(1, x1 - x0), h)

    if (wave) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)'
      const per = w / wave.bucketCount
      for (let b = 0; b < wave.bucketCount; b++) {
        const amp = Math.max(0.5, wave.peaks[b] * (mid - 3))
        ctx.fillRect(b * per, mid - amp, Math.max(1, per), amp * 2)
      }
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.25)'
      ctx.fillRect(0, mid - 1, w, 2)
    }

    // Handles
    ctx.fillStyle = '#f5b731'
    ctx.fillRect(x0 - 1, 0, 2, h)
    ctx.fillRect(x1 - 1, 0, 2, h)

    // Playhead: wherever it is, so a seek outside the range is still visible
    if (playhead > 0 && duration) {
      const px = (Math.min(playhead, duration) / duration) * w
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.fillRect(px, 0, 1, h)
    }
  }, [wave, start, end, playhead, duration])

  useEffect(() => {
    drawWave()
  }, [drawWave])

  // The bitmap is sized from clientWidth, so a layout change (window resize,
  // sidebar toggle, zoom) leaves a stretched, misaligned waveform behind unless
  // it is redrawn. One observer, coalesced through a frame.
  const drawRef = useRef(drawWave)
  drawRef.current = drawWave
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || typeof ResizeObserver === 'undefined') return
    // Redraw synchronously: the observer already fires at most once per frame,
    // and a draw is a few hundred fillRects. Deferring through rAF would also
    // skip the redraw entirely in a background tab.
    const redraw = () => drawRef.current()
    const ro = new ResizeObserver(redraw)
    ro.observe(canvas)
    // The observer covers layout changes inside the element; a window resize is
    // the case that actually bites, and one of the two always fires.
    window.addEventListener('resize', redraw)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', redraw)
    }
  }, [file])

  const timeFromX = useCallback(
    (clientX: number) => {
      const canvas = canvasRef.current
      if (!canvas || !duration) return 0
      const rect = canvas.getBoundingClientRect()
      const x = Math.min(rect.width, Math.max(0, clientX - rect.left))
      return (x / rect.width) * duration
    },
    [duration],
  )

  const onCanvasDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!duration) return
    const t = timeFromX(e.clientX)
    const canvas = canvasRef.current!
    const pxPerSec = canvas.clientWidth / duration
    const nearStart = Math.abs(t - start) * pxPerSec < 8
    const nearEnd = Math.abs(t - end) * pxPerSec < 8
    const el = audioRef.current
    if (el) {
      el.currentTime = t
      setPlayhead(t)
    }
    if (nearStart) setDragSr('start')
    else if (nearEnd) setDragSr('end')
    else {
      // A plain click seeks. A new range only starts once the pointer moves,
      // so "click to seek" no longer wipes the selection.
      downRef.current = { x: e.clientX, t }
      setDragSr(null)
    }
  }

  const onCanvasMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (dragSr) {
      const t = timeFromX(e.clientX)
      if (dragSr === 'start') applyStart(Math.min(t, end - 0.01))
      else applyEnd(Math.max(t, start + 0.01))
      return
    }
    const down = downRef.current
    if (!down || Math.abs(e.clientX - down.x) < 4) return
    const t = timeFromX(e.clientX)
    applyStart(Math.min(down.t, t))
    applyEnd(Math.max(down.t, t))
    setDragSr('end')
    downRef.current = null
  }

  const onCanvasUp = () => {
    downRef.current = null
    setDragSr(null)
  }

  // ── Cut ────────────────────────────────────────────────
  const runTrim = async () => {
    if (!file || !info || !plan) return
    setProcessing(true)
    setStatus('processing')
    setError(null)
    setProgress(0)
    setDurationMs(null)
    setResults((prev) => {
      prev.forEach((r) => URL.revokeObjectURL(r.url))
      return []
    })
    try {
      setPhase('preparing engine')
      const out = await trimAudio(
        file,
        info,
        { start, end, plan, bitrate, fadeIn, fadeOut },
        (p) => setProgress(p),
        (ph) => setPhase(ph === 'loading' ? 'preparing engine' : 'cutting'),
      )
      const filename = makeAudioSliceFilename(file.name, start, end, out.ext)
      setResults([
        { id: nextId(), filename, blob: out.blob, url: URL.createObjectURL(out.blob), duration: cutSeconds },
      ])
      setDurationMs(out.ms)
      setStatus('ok')
      toast.push(`${formatClock(cutSeconds)} cut · ${formatBytes(out.blob.size)}`, { variant: 'success' })
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      setError(msg)
      setStatus('error')
      toast.push(msg, { variant: 'error' })
    } finally {
      setProcessing(false)
      setPhase('')
    }
  }

  const runSplit = async () => {
    if (!file || !info || !plan) return
    setProcessing(true)
    setStatus('processing')
    setError(null)
    setProgress(0)
    setDurationMs(null)
    setResults((prev) => {
      prev.forEach((r) => URL.revokeObjectURL(r.url))
      return []
    })
    try {
      const ranges = splitRanges(info.duration, parts)
      setPhase('preparing engine')
      const out = await splitAudio(
        file,
        info,
        ranges,
        plan,
        { bitrate },
        (done, total) => {
          setProgress(done / total)
          setPhase(`part ${done} of ${total}`)
        },
        (ph) => setPhase(ph === 'loading' ? 'preparing engine' : 'splitting'),
      )
      const items: ResultItem[] = out.parts.map((p, i) => ({
        id: nextId(),
        filename: makeAudioPartFilename(file.name, p.index ?? i, out.parts.length, p.ext),
        blob: p.blob,
        url: URL.createObjectURL(p.blob),
        duration: p.duration,
      }))
      setResults(items)
      setDurationMs(out.ms)
      setStatus('ok')
      toast.push(`${items.length} parts · ${formatBytes(items.reduce((s, r) => s + r.blob.size, 0))}`, { variant: 'success' })
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      setError(msg)
      setStatus('error')
      toast.push(msg, { variant: 'error' })
    } finally {
      setProcessing(false)
      setPhase('')
    }
  }

  const saveAll = async () => {
    for (const r of results) {
      saveBlob(r.blob, r.filename)
      await new Promise((res) => setTimeout(res, 350))
    }
    toast.push(`Saving ${results.length} files`, { variant: 'info' })
  }

  const peakBytes = info ? (mode === 'split' ? estimateSplitPeakBytes(info.size) : (info.size + estimate) * 1.5) : 0
  const heavy = peakBytes > RAM_SOFT_WARN

  const sourceLine = info
    ? `${codecLabel(info.codec)} · ${(info.sampleRate / 1000).toFixed(1)} kHz · ${info.channels === 1 ? 'mono' : 'stereo'}${info.bitrateKbps ? ` · ${info.bitrateKbps} kbps` : ''}`
    : ''

  const bitrateChoices = formatId === 'same'
    ? [128, 192, 256, 320]
    : format.bitrates

  return (
    <div className="flex h-full flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.flac,.ogg,.opus,.aac,.aiff"
        className="hidden"
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          const f = e.target.files?.[0]
          if (f) void loadFile(f)
          e.target.value = ''
        }}
      />

      {url && <audio ref={audioRef} src={url} preload="metadata" className="hidden" onEnded={() => setPlaying(false)} />}

      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-y-1 px-3 pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <Music className="h-4 w-4 shrink-0 text-honey-400" />
          <span className="text-xs font-500 text-ink-300">Audio Slicer</span>
          {file && (
            <span className="truncate text-[11px] text-ink-500" title={file.name}>
              · {file.name} {info ? `· ${formatClock(info.duration)} · ${formatBytes(info.size)}` : ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {file && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="rounded-md border border-ink-700 px-2 py-1 text-[11px] text-ink-400 transition-colors hover:text-honey-300"
            >
              Replace
            </button>
          )}
          {file && (
            <button
              onClick={clearAll}
              className="flex items-center gap-1 rounded-md border border-ink-700 px-2 py-1 text-[11px] text-ink-400 transition-colors hover:text-red-400"
            >
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
        {!file ? (
          <div
            onDragEnter={(e) => {
              e.preventDefault()
              dragDepth.current++
              setDragging(true)
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={() => {
              dragDepth.current = Math.max(0, dragDepth.current - 1)
              if (dragDepth.current === 0) setDragging(false)
            }}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`m-3 flex h-[calc(100%-1.5rem)] min-h-[18rem] cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-6 text-center transition-all ${
              dragging ? 'border-honey-500/60 bg-honey-500/5' : 'border-ink-700 hover:border-ink-600'
            }`}
          >
            <Music className={`h-8 w-8 ${dragging ? 'text-honey-400' : 'text-ink-600'}`} />
            <div>
              <p className="text-sm text-ink-300">Drop an audio file, or click to browse</p>
              <p className="mt-1 text-[11px] text-ink-500">MP3 · WAV · M4A · FLAC · OGG · Opus</p>
            </div>
            <div className="max-w-md text-xs text-ink-500">
              Cut a clip, or split the whole thing into parts. <strong className="text-emerald-400">No upload</strong> —
              your audio is read in this tab and never sent anywhere. A lossless cut copies the
              samples untouched, so it costs nothing; anything else is encoded here on your machine.
            </div>
          </div>
        ) : (
          <>
            {/* Waveform + transport */}
            <div className="rounded-lg border border-ink-800 bg-ink-900/40 p-2">
              <div className="mb-1 flex items-center justify-between text-[10px] text-ink-500">
                <span className="truncate">{sourceLine || 'reading…'}</span>
                <span className="shrink-0 font-mono">
                  {formatClock(playhead)} / {formatClock(duration)}
                </span>
              </div>
              <canvas
                ref={canvasRef}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  onCanvasDown(e)
                }}
                onPointerMove={onCanvasMove}
                onPointerUp={onCanvasUp}
                onPointerCancel={onCanvasUp}
                style={{ touchAction: 'none' }}
                className="h-28 w-full cursor-crosshair rounded bg-ink-950/60"
              />
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <button
                  onClick={togglePlay}
                  disabled={!url}
                  className="flex items-center gap-1 rounded-md border border-ink-700 px-2.5 py-1 text-[11px] text-ink-200 transition-colors hover:text-honey-300 disabled:opacity-40"
                >
                  {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  {playing ? 'Pause' : 'Play selection'}
                </button>
                <button
                  onClick={() => setHere('start')}
                  className="rounded-md border border-ink-700 px-2.5 py-1 text-[11px] text-ink-300 transition-colors hover:text-honey-300"
                >
                  Set A here
                </button>
                <button
                  onClick={() => setHere('end')}
                  className="rounded-md border border-ink-700 px-2.5 py-1 text-[11px] text-ink-300 transition-colors hover:text-honey-300"
                >
                  Set B here
                </button>
                <button
                  onClick={() => {
                    setRangeNote(null)
                    applyStart(0)
                    applyEnd(duration)
                  }}
                  className="rounded-md border border-ink-700 px-2.5 py-1 text-[11px] text-ink-400 transition-colors hover:text-honey-300"
                >
                  Whole track
                </button>
                <span className="ml-auto font-mono text-[10px] text-ink-500">drag the handles · click to seek</span>
              </div>
              {waveBusy && <p className="mt-1 text-[10px] text-honey-400">drawing waveform…</p>}
              {waveNote && !waveBusy && <p className="mt-1 text-[10px] text-ink-600">{waveNote}</p>}
            </div>

            {/* Mode */}
            <div className="flex self-center items-center gap-0.5 rounded-lg border border-ink-800 bg-ink-900/40 p-0.5">
              {(['trim', 'split'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] transition-colors ${
                    mode === m ? 'bg-honey-500/15 text-honey-300' : 'text-ink-400 hover:text-ink-200'
                  }`}
                >
                  {m === 'trim' ? <Scissors className="h-3 w-3" /> : <SquareSplitHorizontal className="h-3 w-3" />}
                  {m === 'trim' ? 'Trim' : 'Split'}
                </button>
              ))}
            </div>

            {/* Output format + bitrate */}
            <div className="rounded-lg border border-ink-800 bg-ink-900/40 p-3">
              <div className="mb-2 flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 text-[11px] text-ink-400">
                  Output
                  <select
                    value={formatId}
                    onChange={(e) => {
                      const id = e.target.value as AudioFormatId
                      setFormatId(id)
                      const f = EXPLICIT_FORMATS.find((x) => x.id === id)
                      if (f && f.bitrates.length) setBitrate(f.defaultBitrate)
                      if (f && f.lossless) setCutMode('exact')
                    }}
                    className="rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-[11px] text-ink-200 focus:border-honey-500/60 focus:outline-none"
                  >
                    <option value="same">Same as the source ({info ? codecLabel(info.codec) : ''})</option>
                    {EXPLICIT_FORMATS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>
                {plan?.reencode && bitrateChoices.length > 0 && (
                  <label className="flex items-center gap-1.5 text-[11px] text-ink-400">
                    Bitrate
                    <select
                      value={bitrate}
                      onChange={(e) => setBitrate(Number(e.target.value))}
                      className="rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-[11px] text-ink-200 focus:border-honey-500/60 focus:outline-none"
                    >
                      {bitrateChoices.map((b) => (
                        <option key={b} value={b}>
                          {b} kbps
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {mode === 'trim' && (
                  <>
                    <label className="flex items-center gap-1.5 text-[11px] text-ink-400">
                      Fade in
                      <select
                        value={fadeIn}
                        onChange={(e) => setFadeIn(Number(e.target.value))}
                        className="rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-[11px] text-ink-200 focus:border-honey-500/60 focus:outline-none"
                      >
                        {FADE_CHOICES.map((f) => (
                          <option key={f} value={f}>
                            {f === 0 ? 'None' : `${f}s`}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center gap-1.5 text-[11px] text-ink-400">
                      Fade out
                      <select
                        value={fadeOut}
                        onChange={(e) => setFadeOut(Number(e.target.value))}
                        className="rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-[11px] text-ink-200 focus:border-honey-500/60 focus:outline-none"
                      >
                        {FADE_CHOICES.map((f) => (
                          <option key={f} value={f}>
                            {f === 0 ? 'None' : `${f}s`}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
              </div>

              {plan && <p className="text-[10px] leading-relaxed text-ink-500">{plan.note}</p>}
              {info && isLosslessCodec(info.codec) && !fades && (
                <p className="mt-1 text-[10px] text-ink-600">
                  This source is lossless ({codecLabel(info.codec)}), so an exact cut is free — no quality is
                  lost by re-encoding it.
                </p>
              )}
            </div>

            {mode === 'trim' ? (
              <div className="rounded-lg border border-ink-800 bg-ink-900/40 p-3">
                <div className="mb-1 flex items-center justify-between text-[11px] text-ink-500">
                  <span>Clip range</span>
                  <span className="font-mono text-ink-400">{formatClock(cutSeconds)} selected</span>
                </div>

                {(['start', 'end'] as const).map((which) => {
                  const isStart = which === 'start'
                  const value = isStart ? start : end
                  const label = isStart ? 'A' : 'B'
                  const set = isStart ? applyStart : applyEnd
                  return (
                    <div key={which} className="mt-1 flex items-center gap-2">
                      <span className="w-4 text-center text-[11px] font-700 text-honey-400">{label}</span>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0.1, duration)}
                        step={0.001}
                        value={value}
                        onChange={(e) => set(Number(e.target.value))}
                        className="flex-1 accent-honey-400"
                        aria-label={isStart ? 'Start time' : 'End time'}
                      />
                      <input
                        type="text"
                        inputMode="decimal"
                        value={draft && draft.which === which ? draft.text : formatClock(value)}
                        onFocus={() => setDraft({ which, text: formatClock(value) })}
                        onChange={(e) => setDraft({ which, text: e.target.value })}
                        onBlur={(e) => {
                          if (skipCommit.current) {
                            skipCommit.current = false
                            setDraft(null)
                            return
                          }
                          commitTime(which, e.target.value)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur()
                          else if (e.key === 'Escape') {
                            skipCommit.current = true
                            e.currentTarget.blur()
                          }
                        }}
                        className="w-24 rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-center font-mono text-[11px] text-ink-200 focus:border-honey-500/60 focus:outline-none"
                        aria-label={isStart ? 'Start time text' : 'End time text'}
                      />
                    </div>
                  )
                })}

                {rangeNote && <p className="mt-1 text-[10px] text-amber-400">{rangeNote}</p>}

                {/* Cut mode: the honest fork */}
                <div className="mt-3 flex items-start gap-2">
                  <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-ink-800 bg-ink-950/40 p-0.5">
                    {(['copy', 'exact'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => setCutMode(m)}
                        className={`rounded-md px-2.5 py-1 text-[11px] transition-colors ${
                          cutMode === m ? 'bg-honey-500/15 text-honey-300' : 'text-ink-400 hover:text-ink-200'
                        }`}
                      >
                        {m === 'copy' ? 'Lossless cut' : 'Exact cut'}
                      </button>
                    ))}
                  </div>
                  <p className="pt-1 text-[10px] leading-relaxed text-ink-500">
                    {cutMode === 'copy'
                      ? `No audio is re-encoded. Samples come out bit-identical${
                          frameGranularityMs(info?.codec) ? `, but the cut snaps to a ${frameGranularityMs(info?.codec).toFixed(0)} ms frame` : ''
                        }.`
                      : isLosslessCodec(info?.codec)
                        ? 'Lands exactly on the times you asked for — and a lossless source is re-encoded losslessly, so nothing is lost.'
                        : 'Lands exactly on the times you asked for — the audio is encoded again, so a lossy source loses one generation.'}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between text-[11px] text-ink-500">
                  <span>
                    ≈ {formatBytes(estimate)} output
                    <span className="text-ink-600">
                      {' '}
                      · needs ~{formatBytes(peakBytes)} in the tab
                      {heavy && <span className="text-amber-400"> — heavy, close other tabs if it stalls</span>}
                    </span>
                  </span>
                </div>

                {error && status === 'error' && (
                  <div className="mt-2 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-[11px] text-red-300">
                    {error}
                  </div>
                )}

                <div className="mt-3 flex items-center gap-3">
                  <button
                    onClick={runTrim}
                    disabled={processing || !plan || cutSeconds < 0.01}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-500 transition-all active:scale-95 ${
                      !processing && plan && cutSeconds >= 0.01
                        ? 'bg-honey-500 text-ink-950 hover:bg-honey-400'
                        : 'cursor-not-allowed bg-ink-800 text-ink-500'
                    }`}
                  >
                    {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scissors className="h-4 w-4" />}
                    {processing ? phase || 'cutting…' : `Cut ${formatClock(cutSeconds)}`}
                  </button>
                  {processing && progress > 0 && (
                    <span className="font-mono text-[11px] text-honey-400">{Math.round(progress * 100)}%</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-ink-800 bg-ink-900/40 p-3">
                <div className="mb-2 flex items-center gap-1 rounded-md border border-ink-800 bg-ink-950/60 p-0.5 text-[11px]">
                  {(['copy', 'exact'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setCutMode(m)}
                      className={`flex-1 rounded px-2 py-1 transition-colors ${
                        cutMode === m ? 'bg-honey-500/15 text-honey-300' : 'text-ink-400 hover:text-ink-200'
                      }`}
                    >
                      {m === 'copy' ? 'Lossless cut' : 'Exact cut'}
                    </button>
                  ))}
                </div>
                <div className="mb-2 flex items-center justify-between text-[11px] text-ink-500">
                  <span>Split into equal parts</span>
                  <span className="font-mono text-ink-400">
                    {info ? `${formatClock(info.duration / Math.max(1, parts))} each` : ''}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={MIN_SPLIT_PARTS}
                    max={MAX_SPLIT_PARTS}
                    step={1}
                    value={parts}
                    onChange={(e) => setParts(Number(e.target.value))}
                    className="flex-1 accent-honey-400"
                    aria-label="Number of parts"
                  />
                  <input
                    type="number"
                    min={MIN_SPLIT_PARTS}
                    max={MAX_SPLIT_PARTS}
                    value={parts}
                    onChange={(e) => {
                      const n = Number(e.target.value)
                      if (Number.isFinite(n)) setParts(Math.min(MAX_SPLIT_PARTS, Math.max(MIN_SPLIT_PARTS, Math.round(n))))
                    }}
                    className="w-14 rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-center font-mono text-[11px] text-ink-200 focus:border-honey-500/60 focus:outline-none"
                  />
                  <span className="text-[11px] text-ink-400">parts</span>
                </div>
                {info && plan && (
                  <p className="mt-2 text-[10px] leading-relaxed text-ink-500">
                    {plan.reencode
                      ? 'Each part is cut exactly on the boundary (the audio is encoded per part).'
                      : `One pass through the file, cut on ${frameGranularityMs(info.codec) ? `${frameGranularityMs(info.codec).toFixed(0)} ms` : 'sample'} frame boundaries, so no frame is dropped or repeated at a join. `}
                    {!plan.reencode && splitAccuracyHint(info.duration, parts, info.codec)}
                  </p>
                )}
                {heavy && (
                  <p className="mt-1 text-[10px] text-amber-400">
                    ≈{formatBytes(peakBytes)} of in-browser memory for the source plus every part.
                  </p>
                )}

                {error && status === 'error' && (
                  <div className="mt-2 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-[11px] text-red-300">
                    {error}
                  </div>
                )}

                <div className="mt-3 flex items-center gap-3">
                  <button
                    onClick={runSplit}
                    disabled={processing || !plan}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-500 transition-all active:scale-95 ${
                      !processing && plan ? 'bg-honey-500 text-ink-950 hover:bg-honey-400' : 'cursor-not-allowed bg-ink-800 text-ink-500'
                    }`}
                  >
                    {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <SquareSplitHorizontal className="h-4 w-4" />}
                    {processing ? phase || 'splitting…' : `Split into ${parts} parts`}
                  </button>
                  {processing && progress > 0 && (
                    <span className="font-mono text-[11px] text-honey-400">{Math.round(progress * 100)}%</span>
                  )}
                </div>
              </div>
            )}

            {/* Results */}
            {results.length > 0 && (
              <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-ink-800 bg-ink-900/40">
                <div className="flex items-center justify-between border-b border-ink-800 px-3 py-1.5 text-[11px] text-ink-500">
                  <span>
                    {results.length} file{results.length === 1 ? '' : 's'} ·{' '}
                    <span className="text-ink-400">{formatBytes(results.reduce((s, r) => s + r.blob.size, 0))}</span>
                  </span>
                  {results.length > 1 && (
                    <button
                      onClick={saveAll}
                      className="flex items-center gap-1 rounded border border-ink-700 px-2 py-0.5 text-[10px] text-ink-300 transition-colors hover:text-honey-300"
                    >
                      <Download className="h-3 w-3" /> Download all
                    </button>
                  )}
                </div>
                <ul className="divide-y divide-ink-800">
                  {results.map((r) => (
                    <li key={r.id} className="flex items-center gap-2 px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11px] text-ink-300" title={r.filename}>
                          {r.filename}
                        </div>
                        <div className="flex items-center gap-2">
                          <audio src={r.url} controls preload="metadata" className="h-7 max-w-[16rem] flex-1" />
                          <span className="shrink-0 font-mono text-[10px] text-ink-500">
                            {formatClock(r.duration)} · {formatBytes(r.blob.size)}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => saveBlob(r.blob, r.filename)}
                        className="shrink-0 rounded border border-ink-700 px-1.5 py-0.5 text-[10px] text-ink-300 transition-colors hover:text-honey-300"
                      >
                        Save
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {planError && (
          <div className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-[11px] text-red-300">
            {planError}
          </div>
        )}
        {procuring && !info && file && (
          <p className="text-center text-[11px] text-ink-500">reading the audio…</p>
        )}
      </div>

      <StatusBar
        inputChars={file?.size ?? 0}
        outputChars={results.reduce((s, r) => s + r.blob.size, 0)}
        status={status}
        error={error}
        durationMs={durationMs}
        wasmLabel="ffmpeg.wasm"
      />
    </div>
  )
}
