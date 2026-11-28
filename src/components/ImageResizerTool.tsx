import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { Download, ImagePlus, Images, Loader2, Trash2, X } from 'lucide-react'

import {
  DEFAULT_QUALITY,
  MP_PRESETS,
  formatDimensions,
  formatMegapixels,
  formatNote,
  isNoopPlan,
  megapixels,
  outputFilename,
  oversizeReason,
  planResize,
  qualityApplies,
  resolveFormat,
  estimateMemoryBytes,
  type FormatChoice,
  type SizeMode,
} from '../engine/image-resize'
import {
  detectEncodeSupport,
  readImageSize,
  resizeImage,
  type EncodeSupport,
} from '../lib/image-resize'
import { formatBytes } from '../engine/video-slice'
import { useToast } from '../stores/toast-store'
import StatusBar from './StatusBar'

/** One file the user dropped, with the size we read off it. */
interface SourceItem {
  id: string
  file: File
  /** object URL of the original, for the row thumbnail */
  url: string
  /** null while the size is still being read */
  width: number | null
  height: number | null
  /** set when the file can't be handled at all (undecodable, or past the canvas limit) */
  error?: string
}

/** One finished image. */
interface OutputItem {
  id: string
  filename: string
  blob: Blob
  url: string
  width: number
  height: number
  srcName: string
  srcBytes: number
  srcWidth: number
  srcHeight: number
  mime: string
  /** set when the browser wrote a different format than asked */
  substituted: string | null
}

const ACCEPT = 'image/*'

/** MP slider bounds. 0.1 MP is a thumbnail, 24 MP is past most phone sensors. */
const MP_MIN = 0.1
const MP_MAX = 24
/** Width-mode bounds, in pixels. */
const WIDTH_MIN = 16
const WIDTH_MAX = 16384

let seq = 0
const nextId = () => `img-${++seq}`

/** Save a blob. Local only — nothing is uploaded. */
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

export default function ImageResizerTool() {
  const toast = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)

  const [sources, setSources] = useState<SourceItem[]>([])
  const [outputs, setOutputs] = useState<OutputItem[]>([])
  const [dragging, setDragging] = useState(false)
  const [reading, setReading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [progressLabel, setProgressLabel] = useState('')
  const [status, setStatus] = useState<'idle' | 'ok' | 'error' | 'empty' | 'processing'>('empty')
  const [error, setError] = useState<string | null>(null)
  const [durationMs, setDurationMs] = useState<number | null>(null)

  const [mode, setMode] = useState<SizeMode>('mp')
  const [mpTarget, setMpTarget] = useState(2)
  const [widthTarget, setWidthTarget] = useState(1920)
  const [format, setFormat] = useState<FormatChoice>('keep')
  const [quality, setQuality] = useState(DEFAULT_QUALITY)
  const [support, setSupport] = useState<EncodeSupport | null>(null)

  // What this browser can actually write (AVIF often says no).
  useEffect(() => {
    let alive = true
    detectEncodeSupport().then((s) => {
      if (alive) setSupport(s)
    })
    return () => {
      alive = false
    }
  }, [])

  // Release every object URL we hold, so navigating away doesn't leave them behind.
  const sourcesRef = useRef<SourceItem[]>([])
  const outputsRef = useRef<OutputItem[]>([])
  sourcesRef.current = sources
  outputsRef.current = outputs
  useEffect(
    () => () => {
      sourcesRef.current.forEach((s) => URL.revokeObjectURL(s.url))
      outputsRef.current.forEach((o) => URL.revokeObjectURL(o.url))
    },
    [],
  )

  // ── Derived ─────────────────────────────────────────
  const ready = sources.filter((s) => s.width && s.height && !s.error)
  const totalInBytes = sources.reduce((sum, s) => sum + s.file.size, 0)
  const totalOutBytes = outputs.reduce((sum, o) => sum + o.blob.size, 0)

  /** Plan + format for one source. */
  const planFor = useCallback(
    (s: SourceItem) => {
      if (!s.width || !s.height) return null
      const plan = planResize(s.width, s.height, mode, mpTarget, widthTarget)
      if (!plan) return null
      const mime = resolveFormat(format, s.file.type)
      const noop = isNoopPlan(plan, s.width, s.height) && mime === (s.file.type || mime)
      return { plan, mime, noop }
    },
    [mode, mpTarget, widthTarget, format],
  )

  const planned = ready.map((s) => ({ source: s, entry: planFor(s) }))
  const actionable = planned.filter((p) => p.entry && !p.entry.noop)
  const skipped = planned.length - actionable.length
  const memoryBytes = estimateMemoryBytes(
    ready.map((s) => ({ width: s.width ?? 0, height: s.height ?? 0, bytes: s.file.size })),
  )
  const effectiveMime = useMemo(() => {
    const first = ready[0]
    return first ? resolveFormat(format, first.file.type) : resolveFormat(format, '')
  }, [ready, format])

  // ── Files in ────────────────────────────────────────
  const addFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return
      const incoming = Array.from(files).filter((f) => /^image\//.test(f.type) || /\.(jpe?g|png|webp|avif|heic|heif|gif|bmp)$/i.test(f.name))
      if (incoming.length === 0) {
        toast.push('Those files are not images', { variant: 'error' })
        return
      }
      const items: SourceItem[] = incoming.map((file) => ({
        id: nextId(),
        file,
        url: URL.createObjectURL(file),
        width: null,
        height: null,
      }))
      setSources((prev) => [...prev, ...items])
      setOutputs((prev) => {
        prev.forEach((o) => URL.revokeObjectURL(o.url))
        return []
      })
      setReading(true)
      setStatus('idle')
      setError(null)

      for (const item of items) {
        try {
          const info = await readImageSize(item.file)
          const oversize = oversizeReason(info.width, info.height)
          setSources((prev) =>
            prev.map((s) =>
              s.id === item.id
                ? { ...s, width: info.width, height: info.height, error: oversize ?? undefined }
                : s,
            ),
          )
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err)
          setSources((prev) => prev.map((s) => (s.id === item.id ? { ...s, error: msg } : s)))
        }
      }
      setReading(false)
      setStatus('idle')
    },
    [toast],
  )

  const removeAt = useCallback((id: string) => {
    setSources((prev) => {
      const item = prev.find((s) => s.id === id)
      if (item) URL.revokeObjectURL(item.url)
      return prev.filter((s) => s.id !== id)
    })
  }, [])

  const clearAll = useCallback(() => {
    setSources((prev) => {
      prev.forEach((s) => URL.revokeObjectURL(s.url))
      return []
    })
    setOutputs((prev) => {
      prev.forEach((o) => URL.revokeObjectURL(o.url))
      return []
    })
    setStatus('empty')
    setError(null)
    setProgress(0)
    setDurationMs(null)
    toast.push('Cleared', { variant: 'info' })
  }, [toast])

  // ── Drag & drop ─────────────────────────────────────
  const onDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      dragDepth.current = 0
      setDragging(false)
      void addFiles(e.dataTransfer.files)
    },
    [addFiles],
  )

  // ── Resize ──────────────────────────────────────────
  const handleResize = async () => {
    if (processing || actionable.length === 0) return
    setProcessing(true)
    setStatus('processing')
    setError(null)
    setProgress(0)
    setDurationMs(null)
    setOutputs((prev) => {
      prev.forEach((o) => URL.revokeObjectURL(o.url))
      return []
    })
    const started = performance.now()
    const done: OutputItem[] = []
    let failures = 0
    try {
      for (let i = 0; i < actionable.length; i++) {
        const { source, entry } = actionable[i]
        if (!entry || !source.width || !source.height) continue
        setProgressLabel(`Resizing ${i + 1} of ${actionable.length}…`)
        try {
          const result = await resizeImage(
            source.file,
            entry.plan.width,
            entry.plan.height,
            entry.mime,
            quality,
          )
          done.push({
            id: nextId(),
            filename: outputFilename(source.file.name, result.width, result.height, result.mime),
            blob: result.blob,
            url: URL.createObjectURL(result.blob),
            width: result.width,
            height: result.height,
            srcName: source.file.name,
            srcBytes: source.file.size,
            srcWidth: source.width,
            srcHeight: source.height,
            mime: result.mime,
            substituted: result.substituted,
          })
        } catch (err) {
          failures++
          const msg = err instanceof Error ? err.message : String(err)
          setError(msg)
        }
        setProgress((i + 1) / actionable.length)
      }

      setOutputs(done)
      setDurationMs(performance.now() - started)
      setStatus(failures > 0 && done.length === 0 ? 'error' : 'ok')
      const saved = done.reduce((sum, o) => sum + (o.srcBytes - o.blob.size), 0)
      toast.push(
        failures > 0
          ? `${done.length} resized, ${failures} failed — see the notice below`
          : `${done.length} image${done.length === 1 ? '' : 's'} resized · ${formatBytes(Math.max(0, saved))} smaller`,
        { variant: failures > 0 ? 'error' : 'success' },
      )
    } finally {
      setProcessing(false)
      setProgressLabel('')
    }
  }

  const saveAll = async () => {
    if (outputs.length === 0) return
    for (const o of outputs) {
      saveBlob(o.blob, o.filename)
      await new Promise((r) => setTimeout(r, 350))
    }
    toast.push(`Saving ${outputs.length} files`, { variant: 'info' })
  }

  // Formats offered: AVIF only when this browser can really write it.
  const formatOptions: { value: FormatChoice; label: string; disabled?: boolean }[] = [
    { value: 'keep', label: 'Keep format' },
    { value: 'image/jpeg', label: 'JPEG' },
    { value: 'image/png', label: 'PNG' },
    { value: 'image/webp', label: 'WebP' },
    { value: 'image/avif', label: 'AVIF', disabled: support ? !support['image/avif'] : false },
  ]

  return (
    <div className="flex h-full flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT}
        multiple
        className="hidden"
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          void addFiles(e.target.files)
          e.target.value = ''
        }}
      />

      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-y-1 px-3 pt-3">
        <div className="flex items-center gap-2">
          <Images className="h-4 w-4 text-honey-400" />
          <span className="text-xs font-500 text-ink-300">Image Resizer</span>
          {sources.length > 0 && (
            <span className="text-[11px] text-ink-500">
              · {sources.length} image{sources.length > 1 ? 's' : ''} · {formatBytes(totalInBytes)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 rounded-md border border-ink-700 px-2 py-1 text-[11px] text-ink-400 transition-colors hover:text-honey-300"
          >
            <ImagePlus className="h-3 w-3" /> Add
          </button>
          {sources.length > 0 && (
            <button
              onClick={clearAll}
              className="flex items-center gap-1 rounded-md border border-ink-700 px-2 py-1 text-[11px] text-ink-400 transition-colors hover:text-red-400"
            >
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
        {sources.length === 0 ? (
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
            className={`flex h-full min-h-[18rem] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
              dragging ? 'border-honey-500/60 bg-honey-500/5' : 'border-ink-700 hover:border-ink-600'
            }`}
          >
            <Images className={`h-8 w-8 ${dragging ? 'text-honey-400' : 'text-ink-600'}`} />
            <div>
              <p className="text-sm text-ink-300">Drop images here, or click to browse</p>
              <p className="mt-1 text-[11px] text-ink-500">
                Resize by megapixels, or set an exact width. Batch as many as you like.
              </p>
            </div>
            <div className="max-w-md text-xs text-ink-500">
              <strong className="text-emerald-400">No upload.</strong> Decoding, scaling and encoding
              all happen in this tab — no ffmpeg, no server, nothing sent anywhere. Re-encoding is
              never free: PNG stays lossless, JPEG and WebP at any quality below 100% do not.
            </div>
          </div>
        ) : (
          <>
            {/* Sources */}
            <div className="max-h-[38%] overflow-y-auto rounded-lg border border-ink-800 bg-ink-900/40">
              <div className="flex items-center justify-between border-b border-ink-800 px-3 py-1.5 text-[11px] text-ink-500">
                <span>Images · all resized to the same target</span>
                {reading && <span className="text-honey-400">reading sizes…</span>}
              </div>
              <ul className="divide-y divide-ink-800">
                {planned.map(({ source, entry }) => (
                  <li key={source.id} className="flex items-center gap-2 px-3 py-2">
                    <img
                      src={source.url}
                      alt=""
                      className="h-9 w-9 shrink-0 rounded border border-ink-800 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11px] text-ink-300" title={source.file.name}>
                        {source.file.name}
                      </div>
                      <div className="truncate font-mono text-[10px] text-ink-500">
                        {source.error ? (
                          <span className="text-amber-400">{source.error}</span>
                        ) : source.width && source.height ? (
                          <>
                            {formatDimensions(source.width, source.height)} ·{' '}
                            {formatMegapixels(megapixels(source.width, source.height))} ·{' '}
                            {formatBytes(source.file.size)}
                            {entry && !entry.noop && (
                              <span className="text-honey-400">
                                {' → '}
                                {formatDimensions(entry.plan.width, entry.plan.height)} ·{' '}
                                {formatMegapixels(entry.plan.megapixels)}
                              </span>
                            )}
                            {entry?.noop && (
                              <span className="text-ink-600"> → already this size, skipped</span>
                            )}
                          </>
                        ) : (
                          'reading…'
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => removeAt(source.id)}
                      title="Remove"
                      className="shrink-0 rounded border border-ink-700 p-1 text-ink-400 transition-colors hover:text-red-400"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Target + options */}
            <div className="rounded-lg border border-ink-800 bg-ink-900/40 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-0.5 rounded-lg border border-ink-800 bg-ink-950/40 p-0.5">
                  {(['mp', 'width'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setMode(m)}
                      className={`rounded-md px-2.5 py-1 text-[11px] transition-colors ${
                        mode === m ? 'bg-honey-500/15 text-honey-300' : 'text-ink-400 hover:text-ink-200'
                      }`}
                    >
                      {m === 'mp' ? 'Megapixels' : 'Exact width'}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-ink-500">
                  {actionable.length} to resize
                  {skipped > 0 && ` · ${skipped} skipped`}
                </span>
              </div>

              {mode === 'mp' ? (
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={MP_MIN}
                    max={MP_MAX}
                    step={0.1}
                    value={mpTarget}
                    onChange={(e) => setMpTarget(Number(e.target.value))}
                    className="flex-1 accent-honey-400"
                    aria-label="Target megapixels"
                  />
                  <input
                    type="number"
                    min={MP_MIN}
                    max={MP_MAX}
                    step={0.1}
                    value={mpTarget}
                    onChange={(e) => {
                      const n = Number(e.target.value)
                      if (Number.isFinite(n)) setMpTarget(Math.min(MP_MAX, Math.max(MP_MIN, n)))
                    }}
                    className="w-16 rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-center font-mono text-[11px] text-ink-200 focus:border-honey-500/60 focus:outline-none"
                    aria-label="Megapixels"
                  />
                  <span className="text-[11px] text-ink-400">MP</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={WIDTH_MIN}
                    max={WIDTH_MAX}
                    step={1}
                    value={Math.min(WIDTH_MAX, Math.max(WIDTH_MIN, widthTarget))}
                    onChange={(e) => setWidthTarget(Number(e.target.value))}
                    className="flex-1 accent-honey-400"
                    aria-label="Target width"
                  />
                  <input
                    type="number"
                    min={WIDTH_MIN}
                    max={WIDTH_MAX}
                    value={widthTarget}
                    onChange={(e) => {
                      const n = Number(e.target.value)
                      if (Number.isFinite(n)) setWidthTarget(Math.min(WIDTH_MAX, Math.max(WIDTH_MIN, Math.round(n))))
                    }}
                    className="w-20 rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-center font-mono text-[11px] text-ink-200 focus:border-honey-500/60 focus:outline-none"
                    aria-label="Width in pixels"
                  />
                  <span className="text-[11px] text-ink-400">px wide</span>
                </div>
              )}

              {mode === 'mp' && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {MP_PRESETS.map((mp) => {
                    const tooBig = ready.length > 0 && ready.every((s) => megapixels(s.width ?? 0, s.height ?? 0) < mp)
                    return (
                      <button
                        key={mp}
                        disabled={tooBig}
                        onClick={() => setMpTarget(mp)}
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] transition-colors ${
                          tooBig
                            ? 'cursor-not-allowed border-ink-800 text-ink-700'
                            : mpTarget === mp
                              ? 'border-honey-500/50 bg-honey-500/10 text-honey-300'
                              : 'border-ink-700 text-ink-400 hover:text-honey-300'
                        }`}
                        title={tooBig ? 'Bigger than every image you loaded — nothing is ever upscaled' : `Target ${mp} MP`}
                      >
                        {mp} MP
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Format + quality */}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 text-[11px] text-ink-400">
                  Format
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as FormatChoice)}
                    className="rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-[11px] text-ink-200 focus:border-honey-500/60 focus:outline-none"
                  >
                    {formatOptions.map((o) => (
                      <option key={o.value} value={o.value} disabled={o.disabled}>
                        {o.label}
                        {o.disabled ? ' — not in this browser' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                {qualityApplies(effectiveMime) && (
                  <label className="flex flex-1 items-center gap-2 text-[11px] text-ink-400">
                    Quality
                    <input
                      type="range"
                      min={0.4}
                      max={1}
                      step={0.01}
                      value={quality}
                      onChange={(e) => setQuality(Number(e.target.value))}
                      className="min-w-[8rem] flex-1 accent-honey-400"
                    />
                    <span className="w-9 font-mono text-[10px] text-ink-300">
                      {Math.round(quality * 100)}
                    </span>
                  </label>
                )}
              </div>

              <p className="mt-2 text-[10px] leading-relaxed text-ink-500">
                {formatNote(effectiveMime, ready[0]?.file.type ?? '')}{' '}
                {mode === 'mp' && (
                  <span className="text-ink-600">
                    Sizes land on whole pixels, so the result is a hair under the MP you asked for —
                    each row shows the exact size it will get.
                  </span>
                )}
              </p>
              {ready.length > 0 && (
                <p className="mt-1 text-[10px] text-ink-600">
                  ~{formatBytes(memoryBytes)} of in-browser memory while it works (biggest decode +
                  the results held until you save).
                </p>
              )}

              {error && status === 'error' && (
                <div className="mt-2 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-[11px] text-red-300">
                  {error}
                </div>
              )}

              <div className="mt-3 flex items-center gap-3">
                <button
                  onClick={handleResize}
                  disabled={processing || actionable.length === 0}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-500 transition-all active:scale-95 ${
                    !processing && actionable.length > 0
                      ? 'bg-honey-500 text-ink-950 hover:bg-honey-400'
                      : 'cursor-not-allowed bg-ink-800 text-ink-500'
                  }`}
                >
                  {processing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Images className="h-4 w-4" />
                  )}
                  {processing
                    ? progressLabel || 'Resizing…'
                    : actionable.length === 0
                      ? 'Nothing to resize'
                      : `Resize ${actionable.length} image${actionable.length === 1 ? '' : 's'}`}
                </button>
                {processing && (
                  <span className="font-mono text-[11px] text-honey-400">
                    {Math.round(progress * 100)}%
                  </span>
                )}
              </div>
            </div>

            {/* Results */}
            {outputs.length > 0 && (
              <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-ink-800 bg-ink-900/40">
                <div className="flex items-center justify-between border-b border-ink-800 px-3 py-1.5 text-[11px] text-ink-500">
                  <span>
                    {outputs.length} resized ·{' '}
                    <span className="text-ink-400">
                      {formatBytes(totalInBytes)} → {formatBytes(totalOutBytes)}
                    </span>
                  </span>
                  <button
                    onClick={saveAll}
                    className="flex items-center gap-1 rounded border border-ink-700 px-2 py-0.5 text-[10px] text-ink-300 transition-colors hover:text-honey-300"
                  >
                    <Download className="h-3 w-3" /> Download all
                  </button>
                </div>
                <ul className="divide-y divide-ink-800">
                  {outputs.map((o) => {
                    const saved = o.srcBytes - o.blob.size
                    return (
                      <li key={o.id} className="flex items-center gap-2 px-3 py-2">
                        <img
                          src={o.url}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded border border-ink-800 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[11px] text-ink-300" title={o.filename}>
                            {o.filename}
                          </div>
                          <div className="truncate font-mono text-[10px] text-ink-500">
                            {formatDimensions(o.srcWidth, o.srcHeight)} →{' '}
                            {formatDimensions(o.width, o.height)} · {formatBytes(o.srcBytes)} →{' '}
                            <span className={saved > 0 ? 'text-emerald-400' : 'text-ink-400'}>
                              {formatBytes(o.blob.size)}
                            </span>
                            {o.substituted && (
                              <span className="text-amber-400">
                                {' '}
                                · browser wrote {o.mime.replace('image/', '').toUpperCase()} instead
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => saveBlob(o.blob, o.filename)}
                          className="shrink-0 rounded border border-ink-700 px-1.5 py-0.5 text-[10px] text-ink-300 transition-colors hover:text-honey-300"
                        >
                          Save
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      <StatusBar
        inputChars={totalInBytes}
        outputChars={totalOutBytes}
        status={status}
        error={error}
        durationMs={durationMs}
        wasmLabel="no engine needed"
      />
    </div>
  )
}
