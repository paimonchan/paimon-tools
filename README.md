<div align="center">

<img src="public/og-image.png" alt="Paimon Tools — private, in-browser tools for data & code" width="100%" />

# 🍯 Paimon Tools

### Private, in-browser tools for data & code — nothing ever leaves your device.

<a href="https://paimonchan.github.io/paimon-tools/"><img src="docs/readme/btn-open.svg" alt="Open the App" height="52"></a>
<a href="https://paimonchan.github.io/paimon-tools/code/"><img src="docs/readme/btn-playground.svg" alt="Code Playground" height="52"></a>
<a href="https://github.com/paimonchan/paimon-tools"><img src="docs/readme/btn-github.svg" alt="Star on GitHub" height="52"></a>

[![Deploy](https://img.shields.io/github/actions/workflow/status/paimonchan/paimon-tools/deploy.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=Deploy&color=423d35)](https://github.com/paimonchan/paimon-tools/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-eec35a?style=for-the-badge&logo=opensourceinitiative&logoColor=white)](LICENSE)
[![Stars](https://img.shields.io/github/stars/paimonchan/paimon-tools?style=for-the-badge&logo=github&logoColor=white&color=955217)](https://github.com/paimonchan/paimon-tools/stargazers)

[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Zustand](https://img.shields.io/badge/Zustand-5-443e38?style=for-the-badge)](https://github.com/pmndrs/zustand)

</div>

---

> **No backend. No uploads. No tracking.**
> Every tool runs entirely in your browser — paste your data, run your code,
> and nothing ever touches a server. That's not a feature, it's the whole point.

## ✨ Why use this?

Most online converters and code-runners send your data to a server you don't
control. If you're converting a config file with secrets, a customer list, or
running a script — **that's a problem**.

Paimon Tools ships the entire engine to your browser. Data is processed locally
and discarded when you close the tab.

| 🛡️ Private by design | ⚡ Instant | 🌙 Works offline | 🆓 Free & open source |
|:---:|:---:|:---:|:---:|
| Zero network requests during conversion | No upload/download round-trip | Once loaded, needs no connection | Audit the code yourself |

## 🧰 Tools

**34 tools** across seven categories, plus a multi-language code playground.

### 🔄 Convert

| Tool | What it does |
|------|--------------|
| [JSON → CSV](https://paimonchan.github.io/paimon-tools/json-to-csv/) | JSON array to CSV table (and back) |
| [CSV → JSON](https://paimonchan.github.io/paimon-tools/csv-to-json/) | CSV table (with header row) to JSON array |
| [JSON → Excel](https://paimonchan.github.io/paimon-tools/json-to-excel/) | JSON to downloadable `.xlsx` (and back) |
| [Excel → JSON](https://paimonchan.github.io/paimon-tools/excel-to-json/) | `.xlsx` first sheet to JSON array |
| [CSV → Excel](https://paimonchan.github.io/paimon-tools/csv-to-excel/) | CSV to `.xlsx` (and back) |
| [Excel → CSV](https://paimonchan.github.io/paimon-tools/excel-to-csv/) | `.xlsx` first sheet to CSV |
| [YAML → JSON](https://paimonchan.github.io/paimon-tools/yaml-to-json/) | YAML ↔ JSON conversion |
| [JSON → YAML](https://paimonchan.github.io/paimon-tools/json-to-yaml/) | JSON ↔ YAML conversion |
| [Base64 Encode](https://paimonchan.github.io/paimon-tools/base64-encode/) | Text ↔ Base64 (UTF-8 safe, emoji-friendly) |
| [Base64 Decode](https://paimonchan.github.io/paimon-tools/base64-decode/) | Base64 back to readable text |

### 🧹 Format

| Tool | What it does |
|------|--------------|
| [JSON Formatter](https://paimonchan.github.io/paimon-tools/json-formatter/) | Format / pretty-print JSON with adjustable indentation |
| [JSON Minifier](https://paimonchan.github.io/paimon-tools/json-minifier/) | Minify JSON to the smallest size |

Both JSON tools support **Lenient mode** (JSON5) — single quotes, trailing
commas, and comments are accepted.

### 🎬 Media

| Tool | What it does |
|------|--------------|
| [Video Slicer](https://paimonchan.github.io/paimon-tools/video-slice/) | Trim MP4 losslessly, or split it into N equal parts that join back seamlessly |
| [Video Merger](https://paimonchan.github.io/paimon-tools/video-merge/) | Merge MP4s losslessly, or re-encode the odd clip to match |
| [Video Audio Extractor](https://paimonchan.github.io/paimon-tools/video-audio-extract/) | Extract or convert audio from a video (MP3/Opus/M4A) |
| [Video Audio Mixer](https://paimonchan.github.io/paimon-tools/video-audio-mix/) | Add or replace the audio track on a video |
| [Video Muter](https://paimonchan.github.io/paimon-tools/video-mute/) | Remove the audio track from a video, keep video lossless |
| [Video Frame Grabber](https://paimonchan.github.io/paimon-tools/video-frame-grabber/) | Extract any frame from a video, or grab the last one, as PNG/JPEG (no ffmpeg) |
| [Video Resizer](https://paimonchan.github.io/paimon-tools/video-resize/) | Reduce a video's resolution to 1080p/720p/480p/360p for a much smaller file |
| [Video FPS Reducer](https://paimonchan.github.io/paimon-tools/video-fps/) | Lower a video's frame rate (120 → 60, 60 → 30, 24, 15 fps) without changing its length, speed or resolution |
| [Video Compressor](https://paimonchan.github.io/paimon-tools/video-compress/) | Compress a video to a target size (25 MB, 16 MB) with a two-pass encode — or pad the bitrate up to a platform minimum |
| [Video Metadata](https://paimonchan.github.io/paimon-tools/video-metadata/) | Inspect a video's codec, profile, resolution, exact frame count, real bitrates and tags — instant for MP4/MOV, full ffmpeg report on request |
| [Video Compare](https://paimonchan.github.io/paimon-tools/video-compare/) | Play two clips frame-locked on one canvas — side by side, swipe, difference or blink — with PSNR and a difference metric |
| [Image to Video](https://paimonchan.github.io/paimon-tools/image-to-video/) | Turn a photo plus an audio track into an MP4 (landscape or vertical) |
| [Music Video Builder](https://paimonchan.github.io/paimon-tools/music-video/) | Loop a cover video under a playlist of songs + YouTube chapter list |

### 🖼️ Image

| Tool | What it does |
|------|--------------|
| [Image Resizer](https://paimonchan.github.io/paimon-tools/image-resize/) | Resize one image or a batch by megapixels (48 MP → 8 MP) or exact width — JPEG/PNG/WebP out, EXIF rotation fixed, never upscaled, no ffmpeg |

### 🎵 Audio

| Tool | What it does |
|------|--------------|
| [Audio Slicer](https://paimonchan.github.io/paimon-tools/audio-slice/) | Cut a clip out of an audio file, or split it into equal parts — lossless cut (bit-identical samples, MP3 snaps to a 26 ms frame) or exact cut (to the millisecond); MP3/WAV/FLAC/M4A/Opus/Ogg out, fades, waveform |

### 🛠️ Utilities

| Tool | What it does |
|------|--------------|
| [SHA-256 Hash](https://paimonchan.github.io/paimon-tools/hash-generator/) | Generate a SHA-256 digest of any text |
| [UUID Generator](https://paimonchan.github.io/paimon-tools/uuid-generator/) | Create one or many UUID v4 identifiers |
| [Combine Files](https://paimonchan.github.io/paimon-tools/combine-files/) | Merge multiple CSV/Excel files into one (append rows, union columns) |
| [Diff Tool](https://paimonchan.github.io/paimon-tools/diff-tool/) | Compare two texts side-by-side with color-coded changes |
| [Text Delimiter](https://paimonchan.github.io/paimon-tools/text-delimiter/) | Split/join text with custom delimiters, like delim.co |
| [Code Playground](https://paimonchan.github.io/paimon-tools/code/) | Run JS / TypeScript / Python / HTML in a sandboxed worker + iframe |

### 🗄️ Database

| Tool | What it does |
|------|--------------|
| [PostgreSQL EXPLAIN Visualizer](https://paimonchan.github.io/paimon-tools/postgres-explain/) | Visualize PostgreSQL `EXPLAIN` plans as a tree |

> More database tools planned — MySQL EXPLAIN is next on the list.

## 💻 Code Playground

A browser-native REPL with no backend:

- **JavaScript & TypeScript** — run via a Web Worker sandbox, with an in-browser
  ESM bundler (esbuild-wasm) so `import` works
- **Python** — executed via Pyodide (WebAssembly CPython, lazy-loaded from CDN)
- **HTML** — live preview in a sandboxed iframe (`allow-scripts`, no origin)
- **Share via URL** — code is compressed (lz-string) into the URL hash
- **CodeMirror 6** editor with per-language syntax highlighting

## ⭐ Features

- **Command palette** (`⌘K` / `Ctrl K`) to jump between tools
- **Resizable split panes** — input and output side by side
- **Live conversion** as you type, with timing stats
- **Keyboard shortcuts** — `⌘S` download · `⌘⇧S` swap · `⌘⇧C` copy
- **Persistent state** — your work survives a reload
- **Dark & light themes** — defaults to dark
- **Drag & drop** file uploads, with sample data baked into every tool
- **Per-tool deep links** — every tool has a clean, crawlable URL (`/json-to-csv/`, etc.)
- **SEO-ready** — JSON-LD structured data + prerendered static HTML per page
- **Fully typed** — TypeScript throughout, zero `any`
- **Code-split bundles** — heavy deps (SheetJS, CodeMirror, Pyodide) load on demand

## 🗂️ Project structure

```
src/
├── engine/                    Pure conversion logic (zero React, zero DOM)
│   ├── converters/
│   │   ├── json-io.ts         JSON parse / format / minify
│   │   ├── csv-io.ts          CSV ↔ JSON
│   │   ├── xlsx-io.ts         Excel read/write (SheetJS)
│   │   ├── yaml-io.ts         YAML ↔ JSON
│   │   ├── base64-io.ts       Base64 encode/decode
│   │   ├── hash-gen.ts        SHA-256 (pure JS)
│   │   ├── uuid-gen.ts        UUID v4
│   │   ├── excel-merge.ts     Combine-files engine
│   │   ├── diff-engine.ts     Line diff engine
│   │   ├── delimiter-tool.ts  Text delimiter engine
│   │   ├── explain-parser.ts  PostgreSQL EXPLAIN plan parser
│   │   ├── video-slice.ts     Video slice range/validation logic
│   │   ├── video-merge.ts     Video merge spec detection + concat logic
│   │   ├── video-audio.ts     Video audio extract modes + format presets
│   │   └── video-audio-mux.ts Video+audio mux mode detect + estimate
│   ├── registry.ts            Tool definitions (config-driven, discriminated union)
│   └── result.ts              Result<T> = Ok<T> | Err
├── playground/                Code playground (lazy-loaded route)
│   ├── PlaygroundTool.tsx     Orchestrator
│   ├── engines/
│   │   ├── worker-engine.ts   JS/TS execution via Web Worker + timeout
│   │   ├── bundler-engine.ts  ESM bundling via esbuild-wasm
│   │   ├── pyodide-engine.ts  Python via Pyodide WASM
│   │   └── html-engine.ts     HTML preview engine
│   └── worker/sandbox-worker.ts   Isolated execution worker
├── components/                React UI (one default export per file)
│   ├── ConversionTool.tsx     Generic converter workspace
│   ├── PlaygroundTool / DiffTool / CombineFilesTool / VideoSlicerTool / VideoMergerTool / VideoAudioExtractorTool / VideoAudioMixerTool / VideoMuterTool   Custom tool UIs
│   ├── Panes / Sidebar / CommandPalette / …           Shared chrome
├── stores/                    Zustand state (theme + toast)
├── hooks/usePersistentState.ts   localStorage-backed state
├── lib/                       Browser I/O + adapters (no JSX)
│   ├── files.ts / router.ts / makeFilename.ts / icon-map.ts
│   ├── video-media.ts         Video inspect + ffmpeg.wasm trim/merge/extract/mux/mute wrapper
│   ├── ffmpeg-core/           @ffmpeg/core wasm (Vite ?url, lazy runtime fetch)
│   ├── playground-share.ts    URL share via lz-string
│   └── seo.js                 Per-tool SEO metadata (plain JS, used by prerender)
├── App.tsx                    Root shell + routing
└── main.tsx                   Entry point
```

See [`AGENTS.md`](AGENTS.md) for the full layer rules and conventions.

## 🚀 Deploy it yourself

The build is a fully static site — host it anywhere.

```bash
git clone https://github.com/paimonchan/paimon-tools.git
cd paimon-tools
npm install
npm run build     # → ./dist
```

Then serve the `dist/` folder from any static host (GitHub Pages, Netlify,
Vercel, Cloudflare Pages, or even `python -m http.server`).

### GitHub Pages (one-push deploy)

This repo includes a [deploy workflow](.github/workflows/deploy.yml) that builds
and publishes on every push to `main`. Enable **Settings → Pages → Source:
GitHub Actions** to activate it. The [prerender script](scripts/prerender.mjs)
generates a static HTML page per tool route and the sitemap automatically.

## ➕ Adding a tool

### Converter

The engine is pure functions and the UI is config-driven. To add a converter:

1. Write a **converter function** in `engine/converters/` (pure, typed, returns `Result<T>`)
2. Add a **registry entry** in `engine/registry.ts` with `type: 'converter'`

The sidebar, command palette, URL routing, SEO, and keyboard shortcuts pick it
up automatically — no UI changes.

### Non-converter tool (Playground, Diff, …)

1. Add a registry entry with `type: 'ref'`
2. Create a lazy-loaded component with `React.lazy()`
3. Route it in `App.tsx`

## 🧱 Built with

- **[TypeScript 7](https://www.typescriptlang.org/)** — fully typed
- **[React 19](https://react.dev/)** + **[Vite 8](https://vite.dev/)** (Rolldown)
- **[Zustand 5](https://github.com/pmndrs/zustand)** — state management
- **[Tailwind CSS 4](https://tailwindcss.com/)** — `@theme` tokens, `@import` syntax
- **[PapaParse](https://www.papaparse.com/)** — CSV
- **[SheetJS](https://docs.sheetjs.com/)** — Excel
- **[js-yaml](https://github.com/nodeca/js-yaml)** — YAML
- **[JSON5](https://json5.org/)** — lenient JSON
- **[diff](https://github.com/kpdecker/jsdiff)** — line diffing
- **[CodeMirror 6](https://codemirror.net/)** — playground editor
- **[esbuild-wasm](https://esbuild.github.io/)** — in-browser ESM bundler
- **[lz-string](https://github.com/pieroxy/lz-string)** — URL share compression
- **[ffmpeg.wasm](https://ffmpegwasm.netlify.app/)** — lossless Video Slicer, Merger, Audio Extractor, Mixer & Muter (single-threaded core, lazy-loaded)

## 🤝 Contributing

PRs welcome. The codebase is structured so most changes are local — touching a
converter never involves the UI, and vice versa. See [`AGENTS.md`](AGENTS.md)
for conventions.

## 📄 License

MIT — do whatever you want.
