/**
 * registry.ts — typed tool registry.
 *
 * Two discrimated types:
 *   ConverterTool — full conversion pipeline (input, output, convert)
 *   ToolRef       — references a non-converter tool (e.g. Playground, Diff)
 *                   rendered via a separate component, not ConversionTool.
 *
 * Both share base fields (id, name, category, icon) for sidebar/palette.
 */
import type { Result } from './result'
import { encodeBase64, decodeBase64 } from './converters/base64-io'
import { csvToJson, jsonToCsv } from './converters/csv-io'
import { generateUuid, generateUuids } from './converters/uuid-gen'
import { sha256 } from './converters/hash-gen'
import { formatJson, minifyJson } from './converters/json-io'
import { jsonToXlsx, xlsxToJson, csvToXlsx, xlsxToCsv } from './converters/xlsx-io'
import { yamlToJson, jsonToYaml } from './converters/yaml-io'
// ── Types ─────────────────────────────────────────────
export type ToolId = string
export interface ToolInput {
  type: 'text' | 'file'
  accept?: string
  label: string
  placeholder?: string
}
export interface ToolOutput {
  type: 'text' | 'file'
  label: string
  ext?: string
}
/** Fields shared by every tool — enough for sidebar rendering & palette search. */
export type IconName =
  | 'arrow-left-right'
  | 'braces'
  | 'file-code'
  | 'file-spreadsheet'
  | 'file-json'
  | 'file-text'
  | 'fingerprint'
  | 'git-branch'
  | 'git-compare'
  | 'hash'
  | 'layers'
  | 'minimize-2'
  | 'play'
  | 'list'
  | 'scissors'
  | 'merge'
  | 'music'
  | 'clapperboard'
  | 'volume-x'
  | 'image'
  | 'scaling'
  | 'image-play'
  | 'list-music'
  | 'gauge'
  | 'chevrons-down-up'
  | 'file-search'
  | 'columns-2'
  | 'images'
  | 'waveform'
export interface ToolBase {
  id: ToolId
  name: string
  /** Optional shorter label for tight UI (sidebar, palette). Falls back to `name`. */
  shortName?: string
  category: 'Convert' | 'Format' | 'Video' | 'Audio' | 'Image' | 'Tools' | 'Database'
  icon: IconName
  keywords: string[]
  description: string
}
/** A full converter tool — rendered via ConversionTool. */
export interface ConverterTool extends ToolBase {
  type: 'converter'
  swap?: ToolId
  input: ToolInput
  output: ToolOutput
  sample?: string
  hasOptions?: boolean
  acceptsLenient?: boolean
  convert: (value: unknown, opts?: Record<string, unknown>) => Result<unknown>
}
/** A non-converter tool — rendered via its own component (PlaygroundTool, etc.). */
export interface ToolRef extends ToolBase {
  type: 'ref'
  /** Ref tools are rendered by matching their id to a lazy-loaded component. */
}
export type ToolDefinition = ConverterTool | ToolRef
// ── Sample data ───────────────────────────────────────
const SAMPLE = {
  json: `[
{ "id": 1, "name": "Paimon", "role": "Guide", "joined": "2020-09-28" },
{ "id": 2, "name": "Lumine", "role": "Traveler", "joined": "2020-09-28" },
{ "id": 3, "name": "Zhongli", "role": "Consultant", "joined": "2020-12-01" }
]`,
  csv: `id,name,role,joined
1,Paimon,Guide,2020-09-28
2,Lumine,Traveler,2020-09-28
3,Zhongli,Consultant,2020-12-01`,
  uglyJson: `{"id":1,"name":"Paimon","role":"Guide","stats":{"hp":10164,"atk":311,"def":1234},"tags":["emergency","food","best"]}`,
}
// ── Categories ────────────────────────────────────────
export const CATEGORIES = ['Convert', 'Format', 'Video', 'Audio', 'Image', 'Tools', 'Database'] as const
// ── Tool registry ─────────────────────────────────────
export const TOOLS: ToolDefinition[] = [
  {
    id: 'json-to-csv',
    name: 'JSON to CSV',
    category: 'Convert',
    type: 'converter',
    icon: 'arrow-left-right',
    keywords: ['export', 'table', 'flatten', 'excel'],
    description: 'Flatten an array of JSON objects into a comma-separated values table.',
    swap: 'csv-to-json',
    input: { type: 'text', label: 'JSON input', accept: '.json', placeholder: 'Paste JSON, or drop a .json file' },
    output: { type: 'text', label: 'CSV output', ext: 'csv' },
    sample: SAMPLE.json,
    acceptsLenient: true,
    convert: (v, opts) => jsonToCsv(v as string, opts ?? {}),
  },
  {
    id: 'csv-to-json',
    name: 'CSV to JSON',
    category: 'Convert',
    type: 'converter',
    icon: 'arrow-left-right',
    keywords: ['parse', 'import', 'table'],
    description: 'Parse a CSV table (with header row) into an array of JSON objects.',
    swap: 'json-to-csv',
    input: { type: 'text', label: 'CSV input', accept: '.csv,.txt', placeholder: 'Paste CSV, or drop a .csv file' },
    output: { type: 'text', label: 'JSON output', ext: 'json' },
    sample: SAMPLE.csv,
    convert: (v) => csvToJson(v as string),
  },
  {
    id: 'json-to-excel',
    name: 'JSON to Excel',
    category: 'Convert',
    type: 'converter',
    icon: 'file-spreadsheet',
    keywords: ['xlsx', 'spreadsheet', 'export', 'workbook'],
    description: 'Export an array of JSON objects into a downloadable .xlsx workbook.',
    swap: 'excel-to-json',
    input: { type: 'text', label: 'JSON input', accept: '.json', placeholder: 'Paste JSON, or drop a .json file' },
    output: { type: 'file', label: '.xlsx download', ext: 'xlsx' },
    sample: SAMPLE.json,
    acceptsLenient: true,
    convert: (v, opts) => jsonToXlsx(v, opts ?? {}),
  },
  {
    id: 'excel-to-json',
    name: 'Excel to JSON',
    category: 'Convert',
    type: 'converter',
    icon: 'file-json',
    keywords: ['xlsx', 'spreadsheet', 'import', 'workbook'],
    description: 'Read the first sheet of an .xlsx file into an array of JSON objects.',
    swap: 'json-to-excel',
    input: { type: 'file', label: 'Drop an .xlsx file', accept: '.xlsx,.xls' },
    output: { type: 'text', label: 'JSON output', ext: 'json' },
    convert: (v) => xlsxToJson(v as ArrayBuffer),
  },
  {
    id: 'csv-to-excel',
    name: 'CSV to Excel',
    category: 'Convert',
    type: 'converter',
    icon: 'file-spreadsheet',
    keywords: ['xlsx', 'spreadsheet', 'export', 'workbook'],
    description: 'Convert a CSV table into a downloadable .xlsx workbook.',
    swap: 'excel-to-csv',
    input: { type: 'text', label: 'CSV input', accept: '.csv,.txt', placeholder: 'Paste CSV, or drop a .csv file' },
    output: { type: 'file', label: '.xlsx download', ext: 'xlsx' },
    sample: SAMPLE.csv,
    convert: (v) => csvToXlsx(v as string),
  },
  {
    id: 'excel-to-csv',
    name: 'Excel to CSV',
    category: 'Convert',
    type: 'converter',
    icon: 'file-text',
    keywords: ['xlsx', 'spreadsheet', 'import'],
    description: 'Read the first sheet of an .xlsx file and emit CSV.',
    swap: 'csv-to-excel',
    input: { type: 'file', label: 'Drop an .xlsx file', accept: '.xlsx,.xls' },
    output: { type: 'text', label: 'CSV output', ext: 'csv' },
    convert: (v) => xlsxToCsv(v as ArrayBuffer),
  },
  {
    id: 'json-formatter',
    name: 'JSON Formatter',
    category: 'Format',
    type: 'converter',
    icon: 'braces',
    keywords: ['beautify', 'prettify', 'pretty', 'validate', 'indent'],
    description: 'Validate and pretty-print JSON. Choose your indentation below.',
    input: { type: 'text', label: 'JSON input', accept: '.json', placeholder: 'Paste JSON to format' },
    output: { type: 'text', label: 'Formatted JSON', ext: 'json' },
    hasOptions: true,
    acceptsLenient: true,
    sample: SAMPLE.uglyJson,
    convert: (v, opts) => formatJson(v as string, opts ?? {}),
  },
  {
    id: 'json-minifier',
    name: 'JSON Minifier',
    category: 'Format',
    type: 'converter',
    icon: 'minimize-2',
    keywords: ['compact', 'compress', 'minify', 'uglify'],
    description: 'Strip all whitespace from JSON. Validates syntax in the process.',
    input: { type: 'text', label: 'JSON input', accept: '.json', placeholder: 'Paste JSON to minify' },
    output: { type: 'text', label: 'Minified JSON', ext: 'json' },
    acceptsLenient: true,
    sample: SAMPLE.json,
    convert: (v, opts) => minifyJson(v as string, opts ?? {}),
  },
  {
    id: 'base64-encode',
    name: 'Base64 Encode',
    category: 'Convert',
    type: 'converter',
    icon: 'file-code',
    keywords: ['base64', 'encode', 'text to base64', 'base64 encoder'],
    description: 'Encode any text to Base64. UTF-8 safe — handles Unicode, emoji, and special characters.',
    input: {
      type: 'text',
      label: 'Text input',
      placeholder: 'Paste text to encode to Base64',
    },
    output: { type: 'text', label: 'Base64 output', ext: 'txt' },
    sample: 'Hello, Paimon! 👋',
    convert: (v) => encodeBase64(v as string),
  },
  {
    id: 'base64-decode',
    name: 'Base64 Decode',
    category: 'Convert',
    type: 'converter',
    icon: 'file-code',
    keywords: ['base64', 'decode', 'base64 to text', 'base64 decoder'],
    description: 'Decode Base64 back to readable text. Supports standard Base64 encoded strings.',
    input: {
      type: 'text',
      label: 'Base64 input',
      placeholder: 'Paste Base64 string to decode',
    },
    output: { type: 'text', label: 'Decoded text', ext: 'txt' },
    sample: 'SGVsbG8sIFBhaW1vbiEg8J+Riw==',
    convert: (v) => decodeBase64(v as string),
  },
  {
    id: 'yaml-to-json',
    name: 'YAML to JSON',
    category: 'Convert',
    type: 'converter',
    icon: 'arrow-left-right',
    swap: 'json-to-yaml',
    keywords: ['yaml', 'yml', 'to json', 'yaml converter', 'parse yaml'],
    description: 'Convert YAML to JSON. Paste YAML and get formatted JSON — 100% in your browser, no uploads.',
    input: { type: 'text', label: 'YAML input', placeholder: 'Paste YAML, or drop a .yaml file' },
    output: { type: 'text', label: 'JSON output', ext: 'json' },
    sample: 'name: Paimon\nrole: Guide\nskills:\n  - flying\n  - cooking',
    convert: (v) => yamlToJson(v as string),
  },
  {
    id: 'json-to-yaml',
    name: 'JSON to YAML',
    category: 'Convert',
    type: 'converter',
    icon: 'arrow-left-right',
    swap: 'yaml-to-json',
    keywords: ['json', 'to yaml', 'yml', 'json converter', 'json to yml'],
    description: 'Convert JSON to YAML. Paste JSON and get clean YAML output — 100% in your browser, no uploads.',
    input: { type: 'text', label: 'JSON input', accept: '.json', placeholder: 'Paste JSON' },
    output: { type: 'text', label: 'YAML output', ext: 'yaml' },
    sample: '{"name": "Paimon", "role": "Guide", "skills": ["flying", "cooking"]}',
    convert: (v) => jsonToYaml(v as string),
  },
  {
    id: 'hash-generator',
    name: 'SHA-256 Hash',
    category: 'Tools',
    type: 'converter',
    icon: 'hash',
    keywords: ['sha256', 'hash', 'sha-256', 'checksum', 'fingerprint', 'digest'],
    description:
      'Generate SHA-256 hash of any text. Pure JS implementation — 100% in your browser, no uploads, no sign-up.',
    input: { type: 'text', label: 'Text input', placeholder: 'Paste text to hash' },
    output: { type: 'text', label: 'SHA-256 hash', ext: 'txt' },
    sample: 'Hello, Paimon!',
    convert: (v) => sha256(v as string),
  },
  {
    id: 'uuid-generator',
    name: 'UUID Generator',
    category: 'Tools',
    type: 'converter',
    icon: 'fingerprint',
    keywords: ['uuid', 'guid', 'id', 'generator', 'uuid v4', 'random'],
    description:
      'Generate UUID v4 (random) identifiers. Create one or multiple UUIDs instantly — 100% in your browser, no uploads.',
    input: { type: 'text', label: 'Count (optional)', placeholder: 'Leave empty for 1, or enter a number (1-100)' },
    output: { type: 'text', label: 'UUID output', ext: 'txt' },
    convert: (v) => {
      const input = (v as string)?.trim()
      if (!input) return generateUuid()
      const count = parseInt(input, 10)
      if (isNaN(count) || count < 1) return generateUuid()
      return generateUuids(count)
    },
  },
  {
    id: 'playground',
    name: 'Playground',
    category: 'Tools',
    type: 'ref',
    icon: 'play',
    keywords: ['code', 'run', 'javascript', 'python', 'html', 'editor', 'script', 'playground'],
    description:
      'Write and run JavaScript, Python & HTML in your browser. JS via sandboxed Worker, Python via Pyodide WASM (fetched from CDN, cached locally), HTML with live iframe preview — 100% client-side, no sign-up.',
  },
  {
    id: 'combine-files',
    name: 'Combine Files',
    category: 'Tools',
    type: 'ref',
    icon: 'layers',
    keywords: ['merge', 'combine', 'excel', 'csv', 'xlsx', 'append', 'concat', 'gabung', 'join', 'multiple files'],
    description:
      'Merge multiple CSV and Excel files into one. Append rows from 2+ files, auto-detect format, union columns — 100% client-side, no uploads, no sign-up.',
  },
  {
    id: 'diff-tool',
    name: 'Diff Tool',
    category: 'Tools',
    type: 'ref',
    icon: 'git-compare',
    keywords: [
      'diff',
      'compare',
      'text compare',
      'side by side',
      'file comparison',
      'patch',
      'unified diff',
      'code compare',
    ],
    description:
      'Compare two texts side by side. Paste text or drop files, see line-by-line differences with color-coded added/removed lines — 100% client-side, no uploads, no sign-up.',
  },
  {
    id: 'text-delimiter',
    name: 'Text Delimiter',
    category: 'Tools',
    type: 'ref',
    icon: 'list',
    keywords: [
      'delimiter',
      'separator',
      'comma separator',
      'list to comma',
      'sql in clause',
      'html list',
      'array literal',
      'join text',
      'wrap text',
      'quote text',
    ],
    description:
      'Convert a list of items into delimited text. Choose separator, quoting, and wrapping — perfect for SQL IN clauses, HTML lists, and array literals. 100% client-side.',
  },
  {
    id: 'postgres-explain',
    name: 'PostgreSQL EXPLAIN Visualizer',
    shortName: 'PG EXPLAIN',
    category: 'Database',
    type: 'ref',
    icon: 'git-branch',
    keywords: [
      'explain',
      'postgresql',
      'postgres',
      'query plan',
      'database',
      'sql explain',
      'plan visualizer',
      'performance',
      'bottleneck',
    ],
    description:
      'Visualize PostgreSQL EXPLAIN plans as interactive trees. Paste EXPLAIN output, see node costs, rows, and bottlenecks — 100% client-side, no uploads, no sign-up.',
  },
  {
    id: 'video-slice',
    name: 'Video Slicer',
    shortName: 'Video Slicer',
    category: 'Video',
    type: 'ref',
    icon: 'scissors',
    keywords: [
      'video',
      'slice',
      'trim',
      'cut',
      'mp4',
      'clip',
      'lossless',
      'video cutter',
      'trim mp4',
      'cut video',
      'range',
    ],
    description:
      'Trim an MP4 to a start/end range, or split it into N equal parts — both lossless stream copies. Every part starts on a keyframe and the parts tile end to end, so joining them back reproduces the original. 100% client-side, nothing uploaded.',
  },
  {
    id: 'video-merge',
    name: 'Video Merger',
    shortName: 'Video Merger',
    category: 'Video',
    type: 'ref',
    icon: 'merge',
    keywords: [
      'video',
      'merge',
      'combine',
      'join',
      'mp4',
      'concat',
      'merge videos',
      'combine mp4',
      'join videos',
      'video merger',
      'different resolution',
    ],
    description:
      'Merge multiple MP4 videos into one in your browser. Matching specs are joined losslessly (stream copy, no re-encode); clips that differ can be re-encoded to match the first one. 100% client-side.',
  },
  {
    id: 'video-audio-extract',
    name: 'Video Audio Extractor',
    shortName: 'Audio Extractor',
    category: 'Video',
    type: 'ref',
    icon: 'music',
    keywords: [
      'video',
      'audio',
      'extract',
      'mp3',
      'mp4 to mp3',
      'extract audio',
      'audio extractor',
      'video to mp3',
      'remove video keep audio',
      'aac',
      'opus',
    ],
    description:
      'Extract the audio track from an MP4/MOV video in your browser. Keep it losslessly (stream-copied to M4A) or export as MP3, Opus, or Ogg. 100% client-side, nothing uploaded.',
  },
  {
    id: 'video-audio-mix',
    name: 'Video Audio Mixer',
    shortName: 'Audio Mixer',
    category: 'Video',
    type: 'ref',
    icon: 'clapperboard',
    keywords: [
      'video',
      'audio',
      'mix',
      'mux',
      'add audio to video',
      'replace audio',
      'video audio mixer',
      'attach music to video',
      'add music',
      'background music',
      'soundtrack',
    ],
    description:
      'Mux an audio track onto a video in your browser. Add or replace the sound on an MP4 with an MP3, M4A, AAC, Opus or WAV file — the video is kept losslessly (never re-encoded). 100% client-side.',
  },
  {
    id: 'video-mute',
    name: 'Video Muter',
    shortName: 'Video Muter',
    category: 'Video',
    type: 'ref',
    icon: 'volume-x',
    keywords: [
      'video',
      'mute',
      'remove audio from video',
      'remove sound from video',
      'video without sound',
      'strip audio',
      'silent video',
      'mute video',
      'delete audio track',
      'video no audio',
    ],
    description:
      'Remove the audio track from an MP4/MOV video in your browser. The video stream is kept losslessly (stream-copied, never re-encoded) — just a silent video. Supports H.264. 100% client-side, nothing uploaded.',
  },
  {
    id: 'video-frame-grabber',
    name: 'Video Frame Grabber',
    shortName: 'Frame Grabber',
    category: 'Video',
    type: 'ref',
    icon: 'image',
    keywords: [
      'video',
      'frame',
      'extract frame from video',
      'video to image',
      'get last frame of video',
      'last frame',
      'video thumbnail',
      'video screenshot',
      'frame grabber',
      'video snapshot',
    ],
    description:
      'Extract any frame from a video, or download its very last frame — 100% in your browser, no upload, no ffmpeg, no servers. Save as PNG or JPEG. Fully client-side and instant.',
  },
  {
    id: 'video-resize',
    name: 'Video Resizer',
    shortName: 'Video Resizer',
    category: 'Video',
    type: 'ref',
    icon: 'scaling',
    keywords: [
      'video',
      'resize',
      'resolution',
      'downscale',
      'shrink video',
      'reduce video size',
      'make video smaller',
      'compress video',
      '720p',
      '480p',
      'change video resolution',
      'scale video',
      'smaller video file',
    ],
    description:
      'Downscale a video’s resolution to 1080p, 720p, 480p or 360p in your browser — great for shrinking a clip to fit a size limit. Re-encodes the video (never uploads it) with an honest size and time estimate up front. 100% client-side.',
  },
  {
    id: 'video-fps',
    name: 'Video FPS Reducer',
    shortName: 'Video FPS Reducer',
    category: 'Video',
    type: 'ref',
    icon: 'gauge',
    keywords: [
      'fps',
      'frame rate',
      'reduce fps',
      'lower fps',
      'change fps',
      'convert fps',
      '120 to 60 fps',
      '60 to 30 fps',
      '24 fps',
      'cinematic',
      'drop frames',
      'reduce framerate',
      'framerate',
      'frames per second',
      'smoother playback',
      'match frame rate',
      'video lighter',
    ],
    description:
      'Lower a video’s frame rate to 120, 60, 50, 30, 25, 24, 15 or 10 fps in your browser — the length and the speed stay exactly the same, and the resolution is never touched. Handy for taking 120 fps gameplay down to 60, for making a clip play lighter, or for matching two clips so they can be merged losslessly. 100% client-side.',
  },
  {
    id: 'video-compress',
    name: 'Video Compressor',
    shortName: 'Video Compressor',
    category: 'Video',
    type: 'ref',
    icon: 'chevrons-down-up',
    keywords: [
      'compress video',
      'video compressor',
      'reduce video size',
      'shrink video',
      'video under 25mb',
      'whatsapp video size',
      'email attachment video',
      'target file size',
      'video bitrate',
      'make video smaller',
      'video too large',
      'compress mp4',
      'smaller mp4',
      'video size reducer',
      '25 mb video',
    ],
    description:
      'Compress a video to a target size you name — 25 MB for an email, 16 MB for WhatsApp — with a real two-pass encode that lands under the limit instead of overshooting it. Going the other way works too: ask for a higher bitrate and it pads the stream up to hold that floor for a platform minimum. Runs on your device, never uploaded, and shows the plan before you start. 100% client-side.',
  },
  {
    id: 'video-metadata',
    name: 'Video Metadata',
    shortName: 'Video Metadata',
    category: 'Video',
    type: 'ref',
    icon: 'file-search',
    keywords: [
      'video metadata',
      'video info',
      'media info',
      'mediainfo',
      'video details',
      'codec',
      'bitrate',
      'frame count',
      'resolution',
      'video properties',
      'inspect video',
      'file info',
      'container',
      'probe video',
      'video specs',
    ],
    description:
      'See everything a video knows about itself — container, codecs, profile, resolution, frame rate, exact frame count, per-stream bitrates and tags. MP4 and MOV files are read straight from their own index box, so it appears instantly with no ffmpeg download at all; other containers get a full ffmpeg report on request. 100% client-side.',
  },
  {
    id: 'video-compare',
    name: 'Video Compare',
    shortName: 'Video Compare',
    category: 'Video',
    type: 'ref',
    icon: 'columns-2',
    keywords: [
      'compare video',
      'video comparison',
      'side by side video',
      'video diff',
      'compare two videos',
      'before after video',
      'video quality check',
      'psnr',
      'difference video',
      'swipe compare',
      'a b compare video',
      'check compression quality',
    ],
    description:
      'Play two videos against each other on one canvas — side by side, swipe divider, difference, overlay or blink A/B — and see the numbers next to the pictures: PSNR, mean difference and the pixels that changed. Frames are locked, so both sides always show the same frame. Compares straight off your disk with no ffmpeg and no upload. 100% client-side.',
  },
  {
    id: 'image-to-video',
    name: 'Image to Video',
    shortName: 'Image to Video',
    category: 'Video',
    type: 'ref',
    icon: 'image-play',
    keywords: [
      'image to video',
      'photo to video',
      'picture to video',
      'add music to photo',
      'photo with music',
      'still image video',
      'make video from image',
      'image music video',
      'static video',
      'slideshow single image',
      'audio to video',
      'cover art video',
      'lyric video background',
    ],
    description:
      'Turn a photo plus an audio track into an MP4 in your browser — the image is shown for the whole song. Pick resolution (including vertical for Reels/Shorts), framing (fit or fill) and frame rate. EXIF-rotated photos come out upright. 100% client-side, nothing uploaded.',
  },
  {
    id: 'music-video',
    name: 'Music Video Builder',
    shortName: 'Music Video Builder',
    category: 'Video',
    type: 'ref',
    icon: 'list-music',
    keywords: [
      'music video',
      'mv builder',
      'loop video',
      'cover loop',
      'playlist to video',
      'album video',
      'add music to video',
      'song list video',
      'youtube chapters',
      'chapter timestamps',
      'video chapters',
      'album cover video',
      'full album video',
      'music compilation video',
    ],
    description:
      'Loop one cover video under a playlist of songs and get a single MP4, plus a ready-to-paste YouTube chapter list so each song shows up on the progress bar. The cover is never re-encoded. 100% client-side, nothing uploaded.',
  },
  {
    id: 'image-resize',
    name: 'Image Resizer',
    shortName: 'Image Resizer',
    category: 'Image',
    type: 'ref',
    icon: 'images',
    keywords: [
      'resize image',
      'resize photo',
      'image resizer',
      'megapixels',
      'mp',
      'shrink photo',
      'scale image',
      'downscale image',
      'batch resize',
      'resize multiple images',
      'convert image',
      'jpeg',
      'png',
      'webp',
      'avif',
      'photo too big',
      'reduce image size',
      'image dimensions',
      'set image width',
      'heic',
    ],
    description:
      'Resize one image or a whole batch in your browser — by megapixels (says 48 MP, wants 8) or by an exact width. Keeps the aspect ratio, honours EXIF rotation, never upscales, and can write JPEG, PNG or WebP. No ffmpeg, no upload: the picture is decoded, scaled and encoded on your device.',
  },
  {
    id: 'audio-slice',
    name: 'Audio Slicer',
    shortName: 'Audio Slicer',
    category: 'Audio',
    type: 'ref',
    icon: 'waveform',
    keywords: [
      'cut mp3',
      'trim audio',
      'audio cutter',
      'audio trimmer',
      'slice audio',
      'split mp3',
      'mp3 cutter',
      'song cutter',
      'trim wav',
      'flac cutter',
      'ringtone maker',
      'cut music',
      'audio editor',
      'remove part of song',
      'split audio into parts',
      'lossless audio cut',
      'fade in fade out',
    ],
    description:
      'Cut a clip out of any audio file, or split it into equal parts. A lossless cut copies the samples untouched (MP3 snaps to a 26 ms frame, WAV is sample-exact); an exact cut lands on the millisecond and re-encodes. 100% client-side — nothing is uploaded.',
  },
]
// ── Lookup helpers ────────────────────────────────────

export const TOOLS_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t])) as Record<string, ToolDefinition>

export const TOOLS_BY_CATEGORY = CATEGORIES.map((cat) => ({
  category: cat,
  tools: TOOLS.filter((t) => t.category === cat),
}))
