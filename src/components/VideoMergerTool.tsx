/**
 * VideoMergerTool — combine multiple videos into one, losslessly in-browser.
 *
 * Lazy-loaded ref tool. Uses ffmpeg.wasm (single-threaded core) to losslessly
 * concatenate MP4s that share the same stream specs via the concat demuxer:
 *   -f concat -safe 0 -i concat_list.txt -c copy -fflags +genpts
 * (stream copy, no re-encode). 100% client-side, videos never leave device.
 *
 * Flow: drop ≥2 files → probe specs (lazy wasm) → show per-file spec + detect
 * mismatch → Merge.
 *
 * Two modes:
 *   - Lossless (default): every clip must match the first, then all of them are
 *     stream-copied. A mismatch blocks the merge with the field-level reason.
 *   - Re-encode: clips that don't match are re-encoded to the first one's spec,
 *     then the whole set is stream-copied again. Only the odd clips lose a
 *     generation, and the UI says so plainly. Same lazy ffmpeg core as every
 *     other tool here — nothing extra is fetched at page load.
 */

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { ArrowUp, ArrowDown, Combine, Download, FileVideo, Loader2, Merge, Video, X } from 'lucide-react'

import {
  averageRatesDiffer,
  buildFfmpegRecipe,
  checkCompatibility,
  makeMergedFilename,
  mergeMemoryEstimate,
  planMerge,
  sanitizeFsName,
} from '../engine/video-merge'
import type { MergeMode, ReencodePreset, SpecMismatch, VideoSpec } from '../engine/video-merge'
import { formatBytes } from '../engine/video-slice'
import { useToast } from '../stores/toast-store'
import StatusBar from './StatusBar'
import ResultPreview from './ResultPreview'

// ── Constants ─────────────────────────────────────────

const ACCEPT = 'video/mp4,.mp4,.mov'
const LS_ORDER = 'video-merge-order'
/** Soft warning / hard block thresholds (total input bytes) — see DEC-015. */
const SOFT_SIZE_LIMIT = 512 * 1024 * 1024
const HARD_SIZE_LIMIT = 1024 * 1024 * 1024

type Status = 'idle' | 'ok' | 'error' | 'processing'
type MergePhase = 'loading' | 'probing' | 'writing' | 'normalizing' | 'concatenating'

interface QueuedFile {
  file: File
  spec: VideoSpec | null
  mismatch: SpecMismatch[] | null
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

// ── Component ─────────────────────────────────────────

export default function VideoMergerTool() {
  const toast = useToast()

  const [files, setFiles] = useState<QueuedFile[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [mergePhase, setMergePhase] = useState<MergePhase>('loading')
  const [mode, setMode] = useState<MergeMode>('lossless')
  const [preset, setPreset] = useState<ReencodePreset>('ultrafast')
  const [showRecipe, setShowRecipe] = useState(false)
  const [clock, setClock] = useState(0)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [probed, setProbed] = useState(false)

  // ── Support ─────────────────────────────────────────
  const [supported, setSupported] = useState(true)
  useEffect(() => {
    setSupported(typeof WebAssembly !== 'undefined')
  }, [])

  // One tick a second while merging, so the ETA counts down from measured
  // progress instead of a guessed throughput.
  const startedAtRef = useRef(0)
  useEffect(() => {
    if (!processing) return
    startedAtRef.current = performance.now()
    setClock(0)
    const id = setInterval(() => {
      setClock((performance.now() - startedAtRef.current) / 1000)
    }, 1000)
    return () => clearInterval(id)
  }, [processing])

  // ── Add files ───────────────────────────────────────
  const addFiles = useCallback(
    async (incoming: FileList | File[] | null) => {
      if (!incoming || incoming.length === 0) return
      const list = Array.from(incoming)
      // Only keep MP4/MOV video files.
      const ok = list.filter((f) => /\.(mp4|mov)$/i.test(f.name) || f.type.startsWith('video/'))
      const rejected = list.length - ok.length
      if (rejected > 0) {
        toast.push(`${rejected} non-video file(s) ignored.`, { variant: 'info' })
      }
      if (ok.length === 0) {
        toast.push('Please choose MP4 or MOV video files.', { variant: 'error' })
        return
      }

      setStatus('processing')
      setError(null)

      // Probe every new file's full spec (loads ffmpeg core lazily if needed).
      try {
        const { probeMergeSpecs } = await loadVideoMedia()
        setMergePhase('probing')
        const newFiles = [...files]
        const startIdx = newFiles.length

        // Probe the NEW files (incoming) — sequential inside probeMergeSpecs.
        const specs = await probeMergeSpecs(ok.map((f) => f))
        const queued = ok.map((f, i) => ({
          file: f,
          spec: specs[i],
          mismatch: null as SpecMismatch[] | null,
        }))

        // Keep existing files, then append new ones.
        const all = [...newFiles, ...queued].filter((x) => x.spec !== null)
        const removed = newFiles.length + queued.length - all.length
        setFiles(all)
        setResult(null)

        if (all.length < 2) {
          setStatus('ok')
          setProbed(true)
          if (removed > 0 || queued.some((q) => !q.spec)) {
            toast.push('Some files could not be read as video.', { variant: 'error' })
            setError('One or more files could not be read as MP4/MOV video.')
            setStatus('error')
          } else {
            toast.push('Add at least 2 videos to merge.', { variant: 'info' })
          }
          return
        }

        // Re-run compatibility over the whole list (in case a new file causes it).
        classify(all, startIdx)
        setProbed(true)
        setStatus('ok')
        toast.push(`${queued.length} video(s) added · ${startIdx ? 'order preserved' : ''}`, {
          variant: 'success',
        })
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        setError(msg)
        setStatus('error')
        toast.push(`Could not read videos: ${msg}`, { variant: 'error' })
      } finally {
        setProcessing(false)
      }
    },
    [files, toast]
  )

  const classify = useCallback((list: QueuedFile[], changedFromIdx = 0) => {
    // Build MergableFile[] for the engine check.
    const mergable = list.map((q) => ({
      name: q.file.name,
      spec: q.spec!,
      duration: 0,
      size: q.file.size,
    }))
    const check = checkCompatibility(mergable)
    const next = list.map((q, i) => {
      if (i < changedFromIdx) return q
      let mismatch: SpecMismatch[] | null = null
      if (check.ok === false) mismatch = check.mismatches[String(i)] ?? null
      return { ...q, mismatch }
    })
    setFiles(next)
    return check
  }, [])

  // ── Mutations ───────────────────────────────────────
  const removeAt = (i: number) => {
    const next = files.filter((_, idx) => idx !== i)
    setFiles(next)
    if (next.length < 2) {
      setProbed(false)
      setStatus('ok')
    } else {
      classify(next)
    }
  }

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 0 || j >= files.length) return
    // Reorder and re-classify (mismatch is keyed by index → must refresh).
    const next = [...files]
    ;[next[i], next[j]] = [next[j], next[i]]
    setFiles(next)
    classify(next)
  }

  // Persist the file order (names only) so a reload can hint the order.
  useEffect(() => {
    try {
      localStorage.setItem(`paimon.${LS_ORDER}`, JSON.stringify(files.map((f) => f.file.name)))
    } catch {
      /* ignore */
    }
  }, [files])

  // ── Plan ────────────────────────────────────────────
  // One plan drives both the UI and the merge: which clips must be re-encoded,
  // with which filters, and whether the mode can run at all.
  const mergable = files.map((q) => ({
    name: q.file.name,
    spec: q.spec as VideoSpec,
    duration: 0,
    size: q.file.size,
  }))
  const plan = planMerge(mergable, mode, { preset })
  const totalSize = files.reduce((s2, f) => s2 + f.file.size, 0)
  const memEstimate = mergeMemoryEstimate(totalSize, mode)
  const overSoft = totalSize > SOFT_SIZE_LIMIT
  const overHard = totalSize > HARD_SIZE_LIMIT
  const mismatchCount = files.filter((f) => f.mismatch).length
  const mayMerge =
    files.length >= 2 && files.every((f) => f.spec) && (mode === 'lossless' ? mismatchCount === 0 : !plan.blocked)

  // ── Merge ───────────────────────────────────────────
  const isReady = mayMerge

  const handleMerge = async () => {
    if (!isReady || processing) return
    const reencoded = plan.reencodeCount
    setProcessing(true)
    setStatus('processing')
    setError(null)
    setProgress(0)
    try {
      const { mergeVideos } = await loadVideoMedia()
      const input = files.map((q, i) => ({
        file: q.file,
        fsName: sanitizeFsName(q.file.name, i),
      }))
      const result = await mergeVideos(
        input,
        (p) => setProgress(p),
        (phase) => setMergePhase(phase),
        { mode, plan }
      )
      const filename = makeMergedFilename(files[0]?.file?.name ?? '', files.length)
      setResult({ blob: result.blob, filename })
      setStatus('ok')
      toast.push(
        reencoded > 0
          ? `Merged ${files.length} videos · ${reencoded} re-encoded to match · ${formatBytes(result.size)} (not lossless) — check preview`
          : `Merged ${files.length} videos · ${formatBytes(result.size)} · lossless — check preview`,
        { variant: 'success' }
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setError(msg)
      setStatus('error')
      toast.push(`Merge failed: ${msg}`, { variant: 'error' })
    } finally {
      setProcessing(false)
    }
  }

  const clearAll = () => {
    setFiles([])
    setStatus('idle')
    setError(null)
    setProbed(false)
    setResult(null)
    setProgress(0)
    toast.push('Cleared', { variant: 'info' })
  }

  // ── Derived ─────────────────────────────────────────
  // (plan, sizes and the RAM guards are computed above, next to isReady)

  // Variable frame rate: the averaged rates disagree while the base rate agrees,
  // which is exactly the case a copy merge handles fine. Say so instead of
  // leaving the different numbers on screen unexplained.
  const rateFacts = (() => {
    const specs = files.map((f) => f.spec).filter((s): s is VideoSpec => !!s)
    if (specs.length < 2) return null
    const mergable = specs.map((spec, i) => ({
      name: files[i]?.file.name ?? '',
      spec,
      duration: 0,
      size: files[i]?.file.size ?? 0,
    }))
    if (!averageRatesDiffer(mergable)) return null
    const averages = [
      ...new Set(specs.filter((s) => s.fpsDen > 0 && s.fpsNum > 0).map((s) => (s.fpsNum / s.fpsDen).toFixed(2))),
    ]
    const base = specs.find((s) => (s.baseFpsNum ?? 0) > 0 && (s.baseFpsDen ?? 0) > 0)
    const baseLabel = base
      ? `${((base.baseFpsNum ?? 0) / (base.baseFpsDen ?? 1)).toFixed(2).replace(/\.00$/, '')} fps`
      : null
    return { averages, baseLabel }
  })()

  // Spec badge for a file, or the mismatch reason.
  const specLabel = (q: QueuedFile): string => {
    const s = q.spec
    if (!s) return 'unreadable'
    const res = `${s.width}×${s.height}`
    const fps = s.fpsDen !== 0 && s.fpsNum !== 0 ? `${(s.fpsNum / s.fpsDen).toFixed(2).replace(/\.00$/, '')}fps` : 'var'
    return `${res} · ${fps} · ${s.videoCodec}${s.audioCodec ? ` · ${s.audioCodec}` : ''}`
  }

  // Live ETA from measured progress — never a guess at the machine's speed.
  const etaLabel = (() => {
    if (!processing || progress < 0.03 || clock < 3) return null
    const remaining = (clock / progress) * (1 - progress)
    if (!Number.isFinite(remaining) || remaining <= 0) return null
    return remaining < 90 ? `~${Math.round(remaining)}s left` : `~${Math.round(remaining / 60)} min left`
  })()

  const phaseLabel =
    mergePhase === 'loading'
      ? 'Preparing ffmpeg engine…'
      : mergePhase === 'probing'
        ? 'Reading video specs…'
        : mergePhase === 'writing'
          ? 'Writing files…'
          : mergePhase === 'normalizing'
            ? `Re-encoding clip ${Math.min(
                plan.reencodeCount,
                Math.floor(progress * (plan.reencodeCount + 1)) + 1
              )}/${plan.reencodeCount}… ${Math.round(progress * 100)}%${etaLabel ? ` · ${etaLabel}` : ''}`
            : `Concatenating… ${Math.round(progress * 100)}%`

  // ── Render ──────────────────────────────────────────
  return (
    <div className="flex h-full flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT}
        multiple
        className="hidden"
        onChange={(e: ChangeEvent<HTMLInputElement>) => addFiles(e.target.files)}
      />

      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-y-1 px-3 pt-3">
        <div className="flex items-center gap-2">
          <Merge className="h-4 w-4 text-honey-400" />
          <span className="text-xs font-500 text-ink-300">Video Merger</span>
          {files.length > 0 && (
            <span className="text-[11px] text-ink-500">
              · {files.length} video{files.length > 1 ? 's' : ''} · {formatBytes(totalSize)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 rounded-md border border-ink-700 px-2 py-1 text-[11px] text-ink-400 hover:text-honey-300 transition-colors"
          >
            <FileVideo className="h-3 w-3" /> Add
          </button>
          <button
            onClick={clearAll}
            disabled={files.length === 0}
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
                Your browser doesn't support <strong>WebAssembly</strong>, which lossless video merging requires. Try
                the latest Chrome, Edge, Safari, or Firefox.
              </p>
            </div>
          </div>
        ) : files.length === 0 ? (
          /* Drop zone / placeholder */
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e: DragEvent) => {
              e.preventDefault()
              setDragging(false)
              addFiles(e.dataTransfer.files)
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            className={`flex flex-1 min-h-[18rem] cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-6 text-center transition-all ${
              dragging
                ? 'border-honey-400 bg-honey-400/5 scale-[1.01]'
                : 'border-ink-700 hover:border-honey-500/50 hover:bg-ink-800/30'
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-ink-700 bg-ink-800/50">
              <Combine className="h-6 w-6 text-honey-400" />
            </div>
            <div className="text-sm">
              <span className="text-ink-200">Drop 2+ videos here</span>
              <span className="text-ink-500"> or </span>
              <span className="text-honey-300 underline-offset-2 hover:underline">browse</span>
            </div>
            <div className="max-w-xs text-xs text-ink-500">
              Identical specs merge <strong>losslessly</strong>. Clips that differ can be matched by re-encoding them to
              the first one (not lossless). Handled 100% on your device — never uploaded.
            </div>
          </div>
        ) : (
          /* Loaded files: list + merge */
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            {/* Mode: how the merge is allowed to spend quality */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex overflow-hidden rounded-md border border-ink-700">
                {(['lossless', 'reencode'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    disabled={processing}
                    className={`px-2.5 py-1 text-[11px] transition-colors disabled:opacity-60 ${
                      mode === m ? 'bg-honey-500 text-ink-950' : 'text-ink-400 hover:text-honey-300'
                    }`}
                  >
                    {m === 'lossless' ? 'Lossless' : 'Re-encode & merge'}
                  </button>
                ))}
              </div>
              {mode === 'reencode' && (
                <label className="flex items-center gap-1 text-[10px] text-ink-500">
                  speed
                  <select
                    value={preset}
                    onChange={(e) => setPreset(e.target.value as ReencodePreset)}
                    disabled={processing}
                    className="rounded border border-ink-700 bg-ink-900 px-1 py-0.5 text-[10px] text-ink-300"
                  >
                    <option value="ultrafast">fastest</option>
                    <option value="veryfast">better</option>
                  </select>
                </label>
              )}
              <span className="text-[10px] text-ink-500">
                {mode === 'lossless'
                  ? 'Every clip copied untouched — needs identical specs.'
                  : 'Clips that differ are re-encoded to match #1. Not lossless, and slow.'}
              </span>
            </div>
            {/* File list */}
            <div className="rounded-lg border border-ink-800 bg-ink-900/40">
              <div className="flex items-center justify-between border-b border-ink-800 px-3 py-1.5 text-[11px] text-ink-500">
                <span>Videos · merge in listed order</span>
                {overHard ? (
                  <span className="text-red-400">too large to merge in-browser</span>
                ) : overSoft ? (
                  <span className="text-amber-400">large — may use a lot of memory</span>
                ) : null}
              </div>
              <ul className="divide-y divide-ink-800/60">
                {files.map((q, i) => {
                  const bad = !!q.mismatch
                  const match = !!q.spec && !q.mismatch
                  return (
                    <li
                      key={i}
                      className={`flex items-center gap-2 px-3 py-2 ${
                        bad
                          ? mode === 'reencode' && !plan.blocked
                            ? 'border-l-2 border-sky-500/60 bg-sky-500/5'
                            : 'border-l-2 border-red-500/60 bg-red-500/5'
                          : ''
                      }`}
                    >
                      <span className="w-5 shrink-0 text-center font-mono text-[11px] text-ink-500">#{i + 1}</span>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-xs text-ink-200">{q.file.name}</span>
                        <span
                          className={`text-[10px] font-mono ${
                            bad ? 'text-red-400' : match ? 'text-emerald-400/80' : 'text-ink-500'
                          }`}
                        >
                          {specLabel(q)}
                          {bad && q.mismatch && (
                            <span
                              className={`font-normal ${
                                mode === 'reencode' && !plan.blocked ? 'text-sky-300/90' : 'text-red-300'
                              }`}
                            >
                              {' '}
                              — {q.mismatch.map((m) => `${m.field} ${m.baseline}≠${m.actual}`).join('; ')}
                              {mode === 'reencode' && plan.steps[i]?.needed
                                ? ` → ${plan.steps[i].reasons.join('; ')}`
                                : ''}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          onClick={() => move(i, -1)}
                          disabled={i === 0}
                          aria-label={`Move ${q.file.name} up`}
                          title="Move up"
                          className="rounded border border-ink-700 p-1 text-ink-400 hover:text-honey-300 disabled:opacity-30 disabled:hover:text-ink-400"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => move(i, 1)}
                          disabled={i === files.length - 1}
                          aria-label={`Move ${q.file.name} down`}
                          title="Move down"
                          className="rounded border border-ink-700 p-1 text-ink-400 hover:text-honey-300 disabled:opacity-30 disabled:hover:text-ink-400"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => removeAt(i)}
                          aria-label={`Remove ${q.file.name}`}
                          title="Remove"
                          className="rounded border border-ink-700 p-1 text-ink-400 hover:text-red-400"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>

            {/* Mismatch banner: a hard stop in lossless mode, a plan in re-encode mode */}
            {mismatchCount > 0 && mode === 'lossless' && (
              <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">
                <span className="font-semibold">⛔ Videos don't match — can't merge losslessly.</span> Highlighted
                file(s) differ from the first one (resolution / frame rate / codec). Remove or replace them, or switch
                to <strong>Re-encode &amp; merge</strong> to match them to clip #1.
              </div>
            )}
            {mismatchCount > 0 && mode === 'reencode' && !plan.blocked && (
              <div className="rounded-md border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-[11px] text-sky-200">
                <span className="font-semibold">
                  {plan.reencodeCount} clip{plan.reencodeCount > 1 ? 's' : ''} will be re-encoded to match clip #1 (
                  {files.length - plan.reencodeCount} copied untouched).
                </span>{' '}
                Not lossless — the re-encoded clip loses one generation. It is also slow: a live estimate appears once
                the encode starts.
              </div>
            )}
            {mode === 'reencode' && plan.blocked && (
              <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
                <span className="font-semibold">⛔ Can't re-encode these clips into one stream.</span> {plan.blocked}
              </div>
            )}

            {/* Variable frame rate note — mergeable, just not evenly timed */}
            {mismatchCount === 0 && rateFacts && (
              <div className="rounded-md border border-ink-700/60 bg-ink-900/40 px-3 py-2 text-[11px] text-ink-400">
                <span className="font-semibold text-ink-300">Variable frame rate.</span> These clips average{' '}
                {rateFacts.averages.join(' / ')} fps
                {rateFacts.baseLabel ? `, but they all share the same ${rateFacts.baseLabel} base rate` : ''} — chunks
                of one recording. The copy merge is still exact: every frame is kept.
              </div>
            )}

            {/* Memory estimate + the local escape hatch for heavy jobs */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-[10px] text-ink-500">
              {!overHard && (
                <span className={overSoft ? 'text-amber-400' : ''}>
                  ~{formatBytes(memEstimate)} in-browser memory needed
                  {mode === 'reencode' && ' (re-encode holds a second copy of each clip it rewrites)'}
                  {overSoft && ' — consider removing files on a low-RAM device'}
                </span>
              )}
              {(plan.reencodeCount > 0 || overHard) && (
                <button
                  onClick={() => setShowRecipe((v) => !v)}
                  className="text-honey-400/80 underline-offset-2 hover:text-honey-300 hover:underline"
                >
                  {showRecipe ? 'hide' : 'show'} the ffmpeg commands for this
                </button>
              )}
            </div>
            {showRecipe && (
              <pre className="max-h-52 overflow-auto rounded-md border border-ink-800 bg-ink-950/60 p-2 text-[10px] leading-relaxed text-ink-400">
                {buildFfmpegRecipe(mergable, plan)}
              </pre>
            )}

            {/* Error */}
            {error && status === 'error' && (
              <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
                {error}
              </div>
            )}

            {/* Merge */}
            <div className="mt-auto flex items-center gap-3">
              <button
                onClick={handleMerge}
                disabled={!isReady || processing || overHard}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-500 transition-all active:scale-95 ${
                  isReady && !processing && !overHard
                    ? 'bg-honey-500 text-ink-950 hover:bg-honey-400'
                    : 'cursor-not-allowed bg-ink-800 text-ink-500'
                }`}
              >
                {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Combine className="h-4 w-4" />}
                {processing
                  ? phaseLabel
                  : mode === 'reencode' && plan.reencodeCount > 0
                    ? `Normalise ${plan.reencodeCount} clip${plan.reencodeCount > 1 ? 's' : ''} & merge`
                    : 'Merge'}
              </button>
            </div>

            {result ? (
              <ResultPreview
                key={result.filename + result.blob.size}
                kind={processing ? 'loading' : 'video'}
                blob={processing ? undefined : result.blob}
                filename={result.filename}
                phaseLabel={
                  processing
                    ? mergePhase === 'loading'
                      ? 'Preparing engine…'
                      : mergePhase === 'normalizing'
                        ? `Re-encoding… ${Math.round(progress * 100)}%`
                        : `Concatenating… ${Math.round(progress * 100)}%`
                    : undefined
                }
                hint={
                  mode === 'reencode' && plan.reencodeCount > 0
                    ? `${plan.reencodeCount} clip${plan.reencodeCount > 1 ? 's were' : ' was'} re-encoded to match clip #1; the rest were stream-copied. Not lossless.`
                    : 'Clips concatenated losslessly (stream copy, no re-encode).'
                }
                reRunLabel="Merge again"
                onReRun={() => {
                  setResult(null)
                  handleMerge()
                }}
              />
            ) : null}
          </div>
        )}
      </div>

      <StatusBar
        inputChars={totalSize}
        outputChars={files.length}
        wasmLabel="ffmpeg.wasm"
        status={status === 'processing' ? 'processing' : files.length === 0 ? 'empty' : error ? 'error' : 'ok'}
        error={error}
        durationMs={null}
      />
    </div>
  )
}
