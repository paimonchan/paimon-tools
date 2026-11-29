/**
 * App — root component.
 *
 * Shell manages all top-level UI state. ThemeEffect syncs the dark class on
 * <html>, and ToastContainer renders toast notifications from the Zustand store.
 */

import { createElement, useEffect, useState, Suspense, type LazyExoticComponent, type ComponentType } from 'react'
import { Moon, Sun } from 'lucide-react'

import CommandPalette from './components/CommandPalette'
import ConversionTool from './components/ConversionTool'
import type { ToolActions } from './components/ConversionTool'
import MobileBar from './components/MobileBar'
import Sidebar from './components/Sidebar'
import ToastContainer from './components/ToastContainer'
import { TOOLS_BY_ID } from './engine/registry'
import type { ToolId } from './engine/registry'
import { toolIdFromLocation, pushTool, syncDocumentTitle } from './lib/router'
import { ThemeEffect, useTheme } from './stores/theme-store'

// Lazy imports (with retry — GH Pages asset swap during deploy briefly 404s a
// chunk; retry makes navigation resilient).
import { lazyWithRetry } from './lib/lazyWithRetry'
const PlaygroundTool = lazyWithRetry(() => import('./playground/PlaygroundTool'))
const CombineFilesTool = lazyWithRetry(() => import('./components/CombineFilesTool'))
const DiffTool = lazyWithRetry(() => import('./components/DiffTool'))
const TextDelimiterTool = lazyWithRetry(() => import('./components/TextDelimiterTool'))
const ExplainTool = lazyWithRetry(() => import('./components/ExplainTool'))
const VideoSlicerTool = lazyWithRetry(() => import('./components/VideoSlicerTool'))
const VideoMergerTool = lazyWithRetry(() => import('./components/VideoMergerTool'))
const VideoAudioExtractorTool = lazyWithRetry(() => import('./components/VideoAudioExtractorTool'))
const VideoAudioMixerTool = lazyWithRetry(() => import('./components/VideoAudioMixerTool'))
const VideoMuterTool = lazyWithRetry(() => import('./components/VideoMuterTool'))
const VideoFrameGrabberTool = lazyWithRetry(() => import('./components/VideoFrameGrabberTool'))
const VideoResizerTool = lazyWithRetry(() => import('./components/VideoResizerTool'))
const ImageToVideoTool = lazyWithRetry(() => import('./components/ImageToVideoTool'))
const MusicVideoBuilderTool = lazyWithRetry(() => import('./components/MusicVideoBuilderTool'))
const VideoFpsReducerTool = lazyWithRetry(() => import('./components/VideoFpsReducerTool'))
const VideoCompressorTool = lazyWithRetry(() => import('./components/VideoCompressorTool'))
const VideoMetadataTool = lazyWithRetry(() => import('./components/VideoMetadataTool'))
const VideoCompareTool = lazyWithRetry(() => import('./components/VideoCompareTool'))
const ImageResizerTool = lazyWithRetry(() => import('./components/ImageResizerTool'))
const AudioSlicerTool = lazyWithRetry(() => import('./components/AudioSlicerTool'))

// Registry pattern for ref tools — add new tools here, routing auto-works
const REF_TOOLS: Record<string, LazyExoticComponent<ComponentType<any>>> = {
  'combine-files': CombineFilesTool,
  'diff-tool': DiffTool,
  'playground': PlaygroundTool,
  'text-delimiter': TextDelimiterTool,
  'postgres-explain': ExplainTool,
  'video-slice': VideoSlicerTool,
  'video-merge': VideoMergerTool,
  'video-audio-extract': VideoAudioExtractorTool,
  'video-audio-mix': VideoAudioMixerTool,
  'video-mute': VideoMuterTool,
  'video-frame-grabber': VideoFrameGrabberTool,
  'video-resize': VideoResizerTool,
  'image-to-video': ImageToVideoTool,
  'music-video': MusicVideoBuilderTool,
  'video-fps': VideoFpsReducerTool,
  'video-compress': VideoCompressorTool,
  'video-metadata': VideoMetadataTool,
  'video-compare': VideoCompareTool,
  'image-resize': ImageResizerTool,
  'audio-slice': AudioSlicerTool,
}

function Shell() {
  const { theme, toggleTheme } = useTheme()

  // On first load, prefer the URL (deep link) over the persisted tool so a
  // direct visit to /json-to-csv opens that tool.
  const [activeId, setActiveId] = useState<ToolId>(() => {
    const fromUrl = toolIdFromLocation()
    // Fallback to the first converter tool
    return fromUrl || Object.keys(TOOLS_BY_ID).find((id) => TOOLS_BY_ID[id]?.type === 'converter') || 'json-to-csv'
  })
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Selecting a tool from the UI: update state, push a URL entry, sync the tab title.
  const selectTool = (id: ToolId) => {
    setActiveId(id)
    pushTool(id)
    syncDocumentTitle(id)
  }

  // Keep the URL + tab title in sync whenever the active tool changes, and
  // handle browser back/forward.
  useEffect(() => {
    syncDocumentTitle(activeId)
    const onPop = () => {
      const fromUrl = toolIdFromLocation()
      if (fromUrl) setActiveId(fromUrl)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [activeId])

  // Global ⌘K to open the command palette.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // ---- toolbar action up-lift binding (reserved for global shortcuts) ----
  const registerActions = (_actions: ToolActions) => {}

  return (
    <div className="flex h-screen overflow-hidden bg-ink-950 text-ink-100">
      <Sidebar
        activeId={activeId}
        onSelect={selectTool}
        onOpenPalette={() => setPaletteOpen(true)}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <MobileBar onMenuClick={() => setSidebarOpen(true)} onOpenPalette={() => setPaletteOpen(true)} />

        {/* Desktop top-right controls */}
        <div className="hidden items-center justify-between px-6 pt-3 md:flex">
          <div className="flex items-center gap-2 text-[11px] text-ink-500">
            <span>Press</span>
            <span className="kbd">⌘</span>
            <span className="kbd">K</span>
            <span>to search ·</span>
            <span className="kbd">⌘</span>
            <span className="kbd">S</span>
            <span>to download</span>
          </div>
          <button
            onClick={toggleTheme}
            className="flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-800/50 px-2.5 py-1.5 text-xs font-500 text-ink-200 transition-colors hover:border-honey-500/50 hover:text-honey-200"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>

        {/* Workspace */}
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 md:p-6 md:pt-3">
          {activeId.startsWith('playground-') ? (
            <Suspense
              fallback={
                <div className="flex flex-1 items-center justify-center">
                  <div className="text-sm text-ink-400">Loading playground…</div>
                </div>
              }
            >
              <PlaygroundTool
                initialLanguage={
                  activeId.startsWith('playground-')
                    ? (activeId.slice('playground-'.length) as 'javascript' | 'python' | 'html' | 'json')
                    : undefined
                }
              />
            </Suspense>
          ) : REF_TOOLS[activeId] ? (
            <Suspense
              fallback={
                <div className="flex flex-1 items-center justify-center">
                  <div className="text-sm text-ink-400">Loading…</div>
                </div>
              }
            >
              {createElement(REF_TOOLS[activeId])}
            </Suspense>
          ) : TOOLS_BY_ID[activeId]?.type === 'converter' ? (
            <ConversionTool key={activeId} tool={TOOLS_BY_ID[activeId]} onSwap={selectTool} registerActions={registerActions} />
          ) : null}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelect={selectTool}
        activeId={activeId}
      />
    </div>
  )
}

export default function App() {
  return (
    <>
      <ThemeEffect />
      <Shell />
      <ToastContainer />
    </>
  )
}
