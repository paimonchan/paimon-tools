/**
 * seo.js - per-tool SEO metadata, kept in a dependency-free module so it can
 * be imported both by the app (registry.ts) and by the prerender build script
 * (which runs in plain Node, no JSX/bundler).
 *
 * This is the single source of truth for titles, descriptions and keywords.
 * registry.ts and the prerender script both derive from it.
 */

/** Base site URL - used for canonical URLs, OG, sitemap. */
export const SITE_URL = 'https://paimonchan.github.io/paimon-tools'

const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.webp`
const DEFAULT_OG_ALT = 'Paimon Tools - convert JSON, CSV and Excel data, 100% in your browser'

export const HOME_SEO = {
  title: 'Paimon Tools - Free JSON, CSV & Excel Converter',
  description:
    'Free, private, in-browser data converter: JSON to CSV, CSV to Excel, Excel to JSON, JSON formatter and minifier. No sign-up, no uploads - your data never leaves your device. Open source.',
  path: '',
  ogImage: DEFAULT_OG_IMAGE,
  ogImageAlt: DEFAULT_OG_ALT,
  bodyHtml: `<h1>Paimon Tools - Free Converter for JSON, CSV &amp; Excel</h1>
<p>Convert between <strong>JSON, CSV, and Excel</strong> entirely in your browser - no uploads, no sign-up, no servers. Your data never leaves your device.</p>
<h2>Available conversion tools</h2>
<ul>
  <li><a href="json-to-csv/">JSON to CSV</a> - convert JSON arrays to CSV tables</li>
  <li><a href="csv-to-json/">CSV to JSON</a> - convert CSV tables to JSON arrays</li>
  <li><a href="json-to-excel/">JSON to Excel (.xlsx)</a> - export JSON as spreadsheets</li>
  <li><a href="excel-to-json/">Excel to JSON</a> - extract JSON from .xlsx files</li>
  <li><a href="csv-to-excel/">CSV to Excel</a> - turn CSV into .xlsx</li>
  <li><a href="excel-to-csv/">Excel to CSV</a> - extract CSV from .xlsx sheets</li>
  <li><a href="json-formatter/">JSON Formatter</a> - pretty-print and validate JSON</li>
  <li><a href="json-minifier/">JSON Minifier</a> - compress JSON by stripping whitespace</li>
  <li><a href="code/">Code Playground</a> - run JavaScript, Python &amp; HTML online</li>
  <li><a href="base64-encode/">Base64 Encode</a> - encode text to Base64</li>
  <li><a href="base64-decode/">Base64 Decode</a> - decode Base64 back to text</li>
  <li><a href="yaml-to-json/">YAML to JSON</a> - convert YAML to JSON</li>
  <li><a href="json-to-yaml/">JSON to YAML</a> - convert JSON to YAML</li>
  <li><a href="hash-generator/">SHA-256 Hash</a> - generate SHA-256 checksum</li>
  <li><a href="combine-files/">Combine Files</a> - merge multiple CSV &amp; Excel files into one
  <li><a href="diff-tool/">Diff Tool</a> - compare two texts side by side
  <li><a href="video-slice/">Video Slicer</a> - losslessly trim and cut MP4 videos, or split one into N equal parts
  <li><a href="video-merge/">Video Merger</a> - combine multiple MP4 videos into one
  <li><a href="video-audio-extract/">Video Audio Extractor</a> - extract or convert the audio from a video
  <li><a href="video-audio-mix/">Video Audio Mixer</a> - add, mix or replace the audio track on a video
  <li><a href="video-mute/">Video Muter</a> - remove the audio track from a video, keep the video lossless
  <li><a href="video-frame-grabber/">Video Frame Grabber</a> - extract any frame from a video, or grab the last frame, as PNG or JPEG
  <li><a href="video-resize/">Video Resizer</a> - reduce a video's resolution to 720p, 480p or 360p for a much smaller file</li>
  <li><a href="video-fps/">Video FPS Reducer</a> - lower a video's frame rate to 30, 24 or 15 fps without changing its length or speed</li>
  <li><a href="video-compress/">Video Compressor</a> - compress a video to a target size (25 MB, 16 MB) with a two-pass encode</li>
  <li><a href="video-metadata/">Video Metadata</a> - inspect a video's codec, bitrate, resolution, frame count and tags — instantly for MP4/MOV</li>
  <li><a href="video-compare/">Video Compare</a> - play two videos side by side, frame-locked, with a difference view and PSNR</li>
  <li><a href="image-to-video/">Image to Video</a> - turn a photo and an audio track into an MP4, with vertical presets for Reels and Shorts
  <li><a href="music-video/">Music Video Builder</a> - loop a cover video under a playlist of songs and get the YouTube chapter list
  <li><a href="image-resize/">Image Resizer</a> - resize a photo by megapixels or exact width, in your browser
  <li><a href="audio-slice/">Audio Slicer</a> - cut a clip out of an audio file, or split it into equal parts
  <li><a href="postgres-explain/">PostgreSQL EXPLAIN Visualizer</a> - visualize query plans
</ul>
<p><em>100% client-side, open source, privacy-first. Enable JavaScript for the full interactive experience.</em></p>`,
}

/**
 * Per-tool SEO. `path` is the URL segment (e.g. 'json-to-csv' → /json-to-csv).
 * Keep these aligned with the `id` field in registry.ts.
 */
export const TOOL_SEO = {
  'json-to-csv': {
    title: 'JSON to CSV Converter - Free, Private, In-Browser | Paimon Tools',
    description:
      'Convert JSON to CSV instantly in your browser. Paste a JSON array and get a clean CSV table - no uploads, no sign-up, your data never leaves your device.',
    path: 'json-to-csv',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'JSON to CSV Converter',
    breadcrumb: 'Convert / JSON to CSV',
    preloads: ['converter'],
    bodyHtml: `<h2>JSON to CSV Converter</h2>
<p>Convert a JSON array to a CSV table entirely in your browser. Paste your JSON data and get clean CSV output - no uploads, no sign-up, fully private.</p>
<p>Example input: <code>[{"name":"Alice","age":30},{"name":"Bob","age":25}]</code></p>
<h3>Common Use Cases</h3>
<ul>
  <li>Export API response data to spreadsheet-friendly CSV format</li>
  <li>Convert MongoDB/Airtable exports from JSON to tabular data</li>
  <li>Prepare JSON data for import into Google Sheets or Excel</li>
</ul>
<h3>How It Works</h3>
<p>Paste a JSON array of objects into the input pane. Keys become CSV column headers, values become rows. Nested objects are stringified. All processing happens locally in your browser.</p>
<h3>Related Tools</h3>
<ul>
  <li><a href="../csv-to-json/">CSV to JSON Converter</a> - reverse conversion back to JSON</li>
  <li><a href="../json-to-excel/">JSON to Excel Converter</a> - export JSON as .xlsx spreadsheet</li>
  <li><a href="../json-formatter/">JSON Formatter</a> - pretty-print and validate JSON first</li>
</ul>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'What JSON format is supported?',
        a: 'Standard JSON arrays of objects. Keys become column headers, values become rows. Nested objects are stringified in the output.',
      },
      {
        q: 'Is my data uploaded anywhere?',
        a: 'No. Everything runs entirely in your browser. Your data never leaves your device.',
      },
    ],
  },
  'csv-to-json': {
    title: 'CSV to JSON Converter - Free, Private, In-Browser | Paimon Tools',
    description:
      'Convert CSV to JSON online, entirely in your browser. Paste a CSV table with headers and get a JSON array - no uploads, no sign-up, fully private.',
    path: 'csv-to-json',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'CSV to JSON Converter',
    breadcrumb: 'Convert / CSV to JSON',
    preloads: ['converter'],
    bodyHtml: `<h2>CSV to JSON Converter</h2>
<p>Convert a CSV table to a JSON array entirely in your browser. Paste CSV data with headers and get clean JSON - no uploads, no sign-up, fully private.</p>
<p>Example input: <code>name,age\\nAlice,30\\nBob,25</code></p>
<h3>Common Use Cases</h3>
<ul>
  <li>Transform CSV reports from Google Sheets into JSON for web apps</li>
  <li>Convert legacy database exports into structured JSON data</li>
  <li>Parse downloaded CSV data from analytics platforms into JSON objects</li>
</ul>
<h3>How It Works</h3>
<p>Paste CSV data with a header row. The first row defines object keys; subsequent rows become array values. Supports quoted fields, escaped commas, and empty cells (become null). All processing is local.</p>
<h3>Related Tools</h3>
<ul>
  <li><a href="../json-to-csv/">JSON to CSV Converter</a> - reverse conversion back to CSV</li>
  <li><a href="../excel-to-json/">Excel to JSON Converter</a> - extract JSON from .xlsx files</li>
  <li><a href="../csv-to-excel/">CSV to Excel Converter</a> - convert CSV to .xlsx instead</li>
</ul>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Does it support escaped commas/quotes?',
        a: 'Yes. Standard CSV escaping with quoted fields and escaped quotes is fully supported.',
      },
      { q: 'What about empty cells?', a: 'Empty cells become null values in the JSON output.' },
    ],
  },
  'json-to-excel': {
    title: 'JSON to Excel (.xlsx) Converter - Free & Private | Paimon Tools',
    description:
      'Convert JSON to Excel (.xlsx) instantly in your browser. Export a JSON array as a downloadable spreadsheet - no uploads, no sign-up, your data stays local.',
    path: 'json-to-excel',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'JSON to Excel Converter',
    breadcrumb: 'Convert / JSON to Excel',
    preloads: ['converter'],
    bodyHtml: `<h2>JSON to Excel (.xlsx) Converter</h2>
<p>Export a JSON array as a downloadable Excel spreadsheet (.xlsx) entirely in your browser. Your data is processed locally - no uploads, no sign-up, fully private.</p>
<h3>Common Use Cases</h3>
<ul>
  <li>Convert API JSON responses into formatted Excel reports for stakeholders</li>
  <li>Create shareable .xlsx files from JSON datasets for non-technical teams</li>
  <li>Generate Excel-compatible reports from database export JSON</li>
</ul>
<h3>How It Works</h3>
<p>Paste a JSON array of objects. SheetJS creates a .xlsx workbook in your browser with data in a sheet named "Data". Click download - all processing is local.</p>
<h3>Related Tools</h3>
<ul>
  <li><a href="../excel-to-json/">Excel to JSON Converter</a> - reverse: extract JSON from .xlsx</li>
  <li><a href="../json-to-csv/">JSON to CSV Converter</a> - export as CSV instead</li>
  <li><a href="../csv-to-excel/">CSV to Excel Converter</a> - convert CSV to .xlsx</li>
</ul>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
  },
  'excel-to-json': {
    title: 'Excel to JSON Converter - Free & Private, In-Browser | Paimon Tools',
    description:
      'Convert Excel (.xlsx) to JSON in your browser. Drop a spreadsheet and get a JSON array of its first sheet - no uploads, no sign-up, fully private.',
    path: 'excel-to-json',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'Excel to JSON Converter',
    breadcrumb: 'Convert / Excel to JSON',
    preloads: ['converter'],
    bodyHtml: `<h2>Excel to JSON Converter</h2>
<p>Extract JSON data from an Excel (.xlsx) spreadsheet entirely in your browser. Drop a file and get a JSON array from the first sheet - no uploads, no sign-up, fully private.</p>
<h3>Common Use Cases</h3>
<ul>
  <li>Extract spreadsheet data from clients for use in web applications</li>
  <li>Convert .xlsx reports into JSON for data processing pipelines</li>
  <li>Parse Excel exports into structured JSON without any server upload</li>
</ul>
<h3>How It Works</h3>
<p>Drop or select an .xlsx file. SheetJS reads the first sheet in your browser and converts each row to a JSON object. Header row defines the keys. All processing is local.</p>
<h3>Related Tools</h3>
<ul>
  <li><a href="../json-to-excel/">JSON to Excel Converter</a> - reverse: convert JSON to .xlsx</li>
  <li><a href="../excel-to-csv/">Excel to CSV Converter</a> - extract CSV instead</li>
  <li><a href="../combine-files/">Combine Files</a> - merge multiple Excel files</li>
</ul>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
  },
  'csv-to-excel': {
    title: 'CSV to Excel (.xlsx) Converter - Free & Private | Paimon Tools',
    description:
      'Convert CSV to Excel (.xlsx) instantly in your browser. Turn a CSV table into a downloadable spreadsheet - no uploads, no sign-up, your data stays local.',
    path: 'csv-to-excel',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'CSV to Excel Converter',
    breadcrumb: 'Convert / CSV to Excel',
    preloads: ['converter'],
    bodyHtml: `<h2>CSV to Excel (.xlsx) Converter</h2>
<p>Turn a CSV table into a downloadable Excel spreadsheet (.xlsx) entirely in your browser. Your data is processed locally - no uploads, no sign-up, fully private.</p>
<h3>Common Use Cases</h3>
<ul>
  <li>Convert CSV reports from analytics into professional .xlsx spreadsheets</li>
  <li>Create formatted Excel files from plain CSV data for presentations</li>
  <li>Transform database CSV exports into Excel for client delivery</li>
</ul>
<h3>How It Works</h3>
<p>Paste CSV data with headers. SheetJS creates a .xlsx file preserving your data structure. Click download - all processing is local with no uploads.</p>
<h3>Related Tools</h3>
<ul>
  <li><a href="../excel-to-csv/">Excel to CSV Converter</a> - reverse: extract CSV from .xlsx</li>
  <li><a href="../csv-to-json/">CSV to JSON Converter</a> - convert CSV to JSON instead</li>
  <li><a href="../json-to-excel/">JSON to Excel Converter</a> - convert JSON to .xlsx</li>
</ul>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
  },
  'excel-to-csv': {
    title: 'Excel to CSV Converter - Free & Private, In-Browser | Paimon Tools',
    description:
      'Convert Excel (.xlsx) to CSV in your browser. Drop a spreadsheet and get CSV from its first sheet - no uploads, no sign-up, fully private.',
    path: 'excel-to-csv',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'Excel to CSV Converter',
    breadcrumb: 'Convert / Excel to CSV',
    preloads: ['converter'],
    bodyHtml: `<h2>Excel to CSV Converter</h2>
<p>Extract CSV data from an Excel (.xlsx) spreadsheet entirely in your browser. Drop a file and get CSV from the first sheet - no uploads, no sign-up, fully private.</p>
<h3>Common Use Cases</h3>
<ul>
  <li>Convert Excel spreadsheets to CSV for database import pipelines</li>
  <li>Extract raw tabular data from .xlsx files for legacy systems</li>
  <li>Prepare Excel data for ETL processes that only accept CSV input</li>
</ul>
<h3>How It Works</h3>
<p>Drop or select an .xlsx file. SheetJS reads the first sheet and converts rows to CSV format preserving headers. All processing happens locally.</p>
<h3>Related Tools</h3>
<ul>
  <li><a href="../csv-to-excel/">CSV to Excel Converter</a> - reverse: convert CSV to .xlsx</li>
  <li><a href="../excel-to-json/">Excel to JSON Converter</a> - extract JSON instead</li>
  <li><a href="../combine-files/">Combine Files</a> - merge multiple Excel files</li>
</ul>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
  },
  'json-formatter': {
    title: 'JSON Formatter & Beautifier - Pretty Print JSON Free | Paimon Tools',
    description:
      'Format and beautify JSON online, in your browser. Validate syntax and pretty-print with 2 spaces, 4 spaces, or tabs - no uploads, fully private.',
    keywords: 'json formatter, json beautifier, pretty print json, format json, json validator, indent json',
    path: 'json-formatter',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'JSON Formatter & Beautifier',
    breadcrumb: 'Format / JSON Formatter',
    bodyHtml: `<h2>JSON Formatter &amp; Beautifier</h2>
     <p>Format, beautify, and validate JSON entirely in your browser. Pretty-print with 2 spaces, 4 spaces, or tabs - your data never leaves your device.</p>
     <p>Validates JSON syntax on the fly, highlighting errors as you type.</p>
    <h3>Common Use Cases</h3>
    <ul>
    <li>Clean up minified JSON from API responses for debugging</li>
    <li>Validate JSON syntax before deploying configuration files</li>
    <li>Apply consistent indentation to JSON for code review</li>
    </ul>
    <h3>Related Tools</h3>
    <ul>
    <li><a href="../json-minifier/">JSON Minifier</a> - compress JSON by stripping whitespace</li>
    <li><a href="../json-to-yaml/">JSON to YAML Converter</a> - convert JSON to YAML</li>
    <li><a href="../json-to-csv/">JSON to CSV Converter</a> - convert JSON data to tabular format</li>
    </ul>
     <p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Does it validate as I type?',
        a: 'Yes. JSON is auto-validated on every keystroke with inline error messages showing exactly where the error is.',
      },
      {
        q: 'What indentation options are available?',
        a: '2 spaces, 4 spaces, or tabs. Choose from the dropdown above the output pane.',
      },
    ],
  },
  'json-minifier': {
    title: 'JSON Minifier - Compress & Minify JSON Free | Paimon Tools',
    description:
      'Minify JSON online, in your browser. Strip all whitespace to compress your JSON - validates syntax as it goes - no uploads, fully private.',
    path: 'json-minifier',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'JSON Minifier',
    breadcrumb: 'Format / JSON Minifier',
    bodyHtml: `<h2>JSON Minifier</h2>
<p>Minify and compress JSON entirely in your browser. Strips all unnecessary whitespace to reduce file size - validates syntax as it goes. No uploads, fully private.</p>
<h3>Common Use Cases</h3>
<ul>
  <li>Reduce JSON payload size for API requests and storage</li>
  <li>Compact configuration files for production deployment</li>
  <li>Prepare JSON for bandwidth-constrained environments</li>
</ul>
<h3>How It Works</h3>
<p>Paste your JSON and get an instantly minified version with all whitespace removed. Syntax is validated during compression. All processing is local.</p>
<h3>Related Tools</h3>
<ul>
  <li><a href="../json-formatter/">JSON Formatter</a> - reverse: pretty-print minified JSON</li>
  <li><a href="../json-to-csv/">JSON to CSV Converter</a> - convert JSON to tabular format</li>
</ul>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
  },
  'base64-encode': {
    title: 'Base64 Encode - Free Online Base64 Encoder | Paimon Tools',
    description:
      'Encode text to Base64 online, free. UTF-8 safe - handles Unicode, emoji & special characters. 100% in-browser, no uploads, no sign-up, fully private.',
    path: 'base64-encode',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'Base64 Encode',
    breadcrumb: 'Convert / Base64 Encode',
    bodyHtml: `<h2>Base64 Encode</h2>
<p>Encode any text to Base64 entirely in your browser. UTF-8 safe - handles Unicode, emoji, and special characters. No uploads, no sign-up, fully private.</p>
<p>Example input: <code>Hello, World!</code> → <code>SGVsbG8sIFdvcmxkIQ==</code></p>
<h3>Common Use Cases</h3>
<ul>
  <li>Encode binary data for embedding in JSON or HTML documents</li>
  <li>Prepare data for HTTP headers that require Base64 encoding</li>
  <li>Convert credentials or tokens for basic auth headers</li>
</ul>
<h3>How It Works</h3>
<p>Type or paste text in the input pane. The browser's built-in btoa() function with UTF-8 encoding converts it to Base64 instantly. All processing is local.</p>
<h3>Related Tools</h3>
<ul>
  <li><a href="../base64-decode/">Base64 Decode</a> - reverse: decode Base64 back to text</li>
  <li><a href="../hash-generator/">SHA-256 Hash Generator</a> - generate secure hashes</li>
</ul>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
  },
  'base64-decode': {
    title: 'Base64 Decode - Free Online Base64 Decoder | Paimon Tools',
    description:
      'Decode Base64 to text online, free. Convert Base64 strings back to readable text - 100% in-browser, no uploads, no sign-up, fully private.',
    path: 'base64-decode',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'Base64 Decode',
    breadcrumb: 'Convert / Base64 Decode',
    bodyHtml: `<h2>Base64 Decode</h2>
<p>Decode Base64 strings back to readable text entirely in your browser. Supports standard Base64 encoded strings. No uploads, no sign-up, fully private.</p>
<p>Example input: <code>SGVsbG8sIFdvcmxkIQ==</code> → <code>Hello, World!</code></p>
<h3>Common Use Cases</h3>
<ul>
  <li>Decode Base64 data from API responses and JWT token payloads</li>
  <li>Read Base64-encoded environment variables and config values</li>
  <li>Convert inline image data URLs back to readable text</li>
</ul>
<h3>How It Works</h3>
<p>Paste a Base64 string in the input pane. The browser's built-in atob() function decodes it back to readable text with full UTF-8 support. Results update instantly.</p>
<h3>Related Tools</h3>
<ul>
  <li><a href="../base64-encode/">Base64 Encode</a> - reverse: encode text to Base64</li>
  <li><a href="../hash-generator/">SHA-256 Hash Generator</a> - generate secure hashes</li>
</ul>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
  },
  'uuid-generator': {
    title: 'UUID Generator - Free Online UUID v4 Generator | Paimon Tools',
    description:
      'Generate UUID v4 identifiers online, free. Create random UUIDs instantly - 100% in-browser, no uploads, no sign-up, fully private.',
    path: 'uuid-generator',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'UUID Generator',
    breadcrumb: 'Tools / UUID Generator',
    bodyHtml: `<h2>UUID Generator</h2>
<p>Generate random UUID v4 identifiers entirely in your browser. Click to generate - no uploads, no sign-up, fully private.</p>
<h3>Common Use Cases</h3>
<ul>
  <li>Generate unique primary keys for database records and APIs</li>
  <li>Create session tokens, request IDs, and correlation IDs</li>
  <li>Generate identifiers for distributed system entities</li>
</ul>
<h3>How It Works</h3>
<p>Uses the Web Crypto API's crypto.randomUUID() for cryptographically secure UUID v4 generation. Generate individually or in batch mode. All processing is local.</p>
<h3>Related Tools</h3>
<ul>
  <li><a href="../hash-generator/">SHA-256 Hash Generator</a> - generate secure hashes</li>
  <li><a href="../base64-encode/">Base64 Encode</a> - encode UUIDs to Base64</li>
</ul>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
  },
  'yaml-to-json': {
    title: 'YAML to JSON Converter - Free Online | Paimon Tools',
    description:
      'Convert YAML to JSON online, free. Paste YAML and get formatted JSON - 100% in-browser, no uploads, no sign-up, fully private.',
    path: 'yaml-to-json',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'YAML to JSON Converter',
    breadcrumb: 'Convert / YAML to JSON',
    bodyHtml: `<h2>YAML to JSON Converter</h2>
    <p>Convert YAML to JSON entirely in your browser. Paste YAML and get clean, formatted JSON - no uploads, no sign-up, fully private.</p>
<h3>Common Use Cases</h3>
<ul>
  <li>Convert Docker Compose and Kubernetes YAML to JSON for scripting</li>
  <li>Transform CI/CD pipeline configurations between formats</li>
  <li>Parse YAML config files for use in JavaScript applications</li>
</ul>
<h3>Related Tools</h3>
<ul>
  <li><a href="../json-to-yaml/">JSON to YAML Converter</a> - reverse: convert JSON to YAML</li>
  <li><a href="../json-formatter/">JSON Formatter</a> - pretty-print the resulting JSON</li>
</ul>
    <p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'What YAML features are supported?',
        a: 'Standard YAML 1.2 - strings, numbers, booleans, arrays, nested objects, and multiline strings.',
      },
    ],
  },
  'json-to-yaml': {
    title: 'JSON to YAML Converter - Free Online | Paimon Tools',
    description:
      'Convert JSON to YAML online, free. Paste JSON and get clean YAML output - 100% in-browser, no uploads, no sign-up, fully private.',
    path: 'json-to-yaml',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'JSON to YAML Converter',
    breadcrumb: 'Convert / JSON to YAML',
    bodyHtml: `<h2>JSON to YAML Converter</h2>
   <p>Convert JSON to YAML entirely in your browser. Paste JSON and get clean, readable YAML output - no uploads, no sign-up, fully private.</p>
   <h3>Common Use Cases</h3>
   <ul>
   <li>Convert JSON API documentation examples to YAML format</li>
   <li>Transform app config files from JSON to YAML for Ansible, Docker</li>
   <li>Prepare JSON data for platforms that prefer YAML format</li>
   </ul>
   <h3>How It Works</h3>
   <p>Paste valid JSON in the input pane. The js-yaml library converts it to clean YAML output preserving your data structure. All processing is local.</p>
   <h3>Related Tools</h3>
   <ul>
   <li><a href="../yaml-to-json/">YAML to JSON Converter</a> - reverse: convert YAML to JSON</li>
   <li><a href="../json-formatter/">JSON Formatter</a> - pretty-print JSON before conversion</li>
   </ul>
   <p><a href="../">← Back to all Paimon Tools</a></p>`,
  },
  'hash-generator': {
    title: 'SHA-256 Hash Generator - Free Online | Paimon Tools',
    description:
      'Generate SHA-256 hash of any text online, free. Pure JS implementation - 100% in-browser, no uploads, no sign-up, fully private.',
    path: 'hash-generator',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'SHA-256 Hash Generator',
    breadcrumb: 'Tools / Hash Generator',
    bodyHtml: `<h2>SHA-256 Hash Generator</h2>
   <p>Generate SHA-256 hash of any text entirely in your browser. Pure JavaScript implementation using the Web Crypto API - your data never leaves your device. No uploads, no sign-up, fully private.</p>
   <h3>Common Use Cases</h3>
   <ul>
   <li>Verify file integrity by comparing SHA-256 checksums</li>
   <li>Generate password hashes for secure storage and testing</li>
   <li>Create content-addressed identifiers for deduplication</li>
   </ul>
   <h3>How It Works</h3>
   <p>Type or paste text (or drop a file) and the Web Crypto API computes its SHA-256 hash instantly. The same algorithm used in HTTPS and Git. All processing is local.</p>
   <h3>Related Tools</h3>
   <ul>
   <li><a href="../uuid-generator/">UUID Generator</a> - generate random identifiers</li>
   <li><a href="../base64-encode/">Base64 Encode</a> - encode hash output to Base64</li>
   </ul>
   <p><a href="../">← Back to all Paimon Tools</a></p>`,
  },
  'combine-files': {
    title: 'Free Online File Combiner - Merge CSV & Excel Files | Paimon Tools',
    description:
      'Combine multiple CSV and Excel files into one, free. Append rows from 2+ files, auto-detect format, union columns - 100% in your browser, no uploads, no sign-up.',
    path: 'combine-files',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'Combine CSV & Excel Files',
    breadcrumb: 'Tools / Combine Files',
    preloads: ['converter'],
    bodyHtml: `<h2>Combine CSV &amp; Excel Files</h2>
   <p>Merge multiple CSV, TSV and Excel files into one file entirely in your browser. Append rows from 2+ files, auto-detect format, union columns - no uploads, no sign-up, fully private. Supports mixed formats.</p>
   <h3>Common Use Cases</h3>
   <ul>
   <li>Merge monthly CSV reports into a single annual dataset</li>
   <li>Combine Excel spreadsheets from different departments into one file</li>
   <li>Union CSV exports from multiple sources for unified analysis</li>
   </ul>
   <h3>How It Works</h3>
   <p>Add two or more files (CSV, TSV, or Excel). The tool auto-detects each format, unions all columns, and appends rows. Download as CSV or Excel. All processing is local.</p>
   <h3>Related Tools</h3>
   <ul>
   <li><a href="../csv-to-excel/">CSV to Excel Converter</a> - convert individual CSVs to .xlsx</li>
   <li><a href="../excel-to-csv/">Excel to CSV Converter</a> - extract CSV from .xlsx files</li>
   <li><a href="../diff-tool/">Diff Tool</a> - compare two files side by side</li>
   </ul>
   <p><a href="../">← Back to all Paimon Tools</a></p>`,
  },
  'diff-tool': {
    title: 'Free Online Diff Tool - Compare Text Files Side by Side | Paimon Tools',
    description:
      'Compare two texts or files online free. Side-by-side diff viewer with color-coded lines. Paste text or drop files - 100% in your browser, no uploads, no limits, no sign-up.',
    path: 'diff-tool',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_ALT,
    h1: 'Diff Tool - Compare Text Side by Side',
    breadcrumb: 'Tools / Diff Tool',
    bodyHtml: `<h2>Diff Tool - Compare Text Side by Side</h2>
    <p>Compare two texts or files entirely in your browser. Side-by-side or unified diff view with color-coded added/removed lines. Paste text or drop files - no uploads, no sign-up, fully private. Unlimited size.</p>
<h3>Common Use Cases</h3>
<ul>
  <li>Compare code revisions to see exactly what changed</li>
  <li>Review document edits before and after modifications</li>
  <li>Find discrepancies between config files across environments</li>
</ul>
<h3>How It Works</h3>
<p>Paste text A in the left pane and text B in the right pane. The diff engine compares them line by line with word-level tokenization. Added lines appear in green, removed in red, modified in yellow.</p>
<h3>Related Tools</h3>
<ul>
  <li><a href="../text-delimiter/">Text Delimiter Tool</a> - join and wrap list items</li>
  <li><a href="../combine-files/">Combine Files</a> - merge multiple files into one</li>
</ul>
    <p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'What is the maximum file size?',
        a: 'There is no hard limit. Diffs are processed entirely in your browser - larger texts may take slightly longer but are fully supported.',
      },
    ],
  },
  'text-delimiter': {
    title: 'Text Delimiter Tool - Join & Wrap List Items Free | Paimon Tools',
    description:
      'Join list items with custom delimiter, quotes, and wrapping. Perfect for SQL IN clauses, HTML lists, and array literals. 100% in your browser, no uploads, free.',
    path: 'text-delimiter',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Text Delimiter - join list items with custom separator',
    h1: 'Text Delimiter Tool',
    breadcrumb: 'Tools / Text Delimiter',
    bodyHtml: `<h2>Text Delimiter Tool</h2>
<p>Join list items with custom delimiter, quotes, and wrapping - entirely in your browser. Perfect for SQL IN clauses, HTML lists (with &lt;li&gt; wrapping), and array literals.</p>
<h2>Common Use Cases</h2>
<ul>
  <li>Generate SQL <code>IN ('a', 'b', 'c')</code> from a list</li>
  <li>Create HTML lists with <code>&lt;li&gt;</code> tags</li>
  <li>Build JavaScript array literals <code>["a", "b", "c"]</code></li>
  <li>Convert column data to pipe-separated values</li>
</ul>
<h2>How It Works</h2>
<p>Paste your items (one per line), choose a delimiter and optional quoting/wrapping. The output updates instantly. All processing happens locally - no uploads, fully private.</p>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
  },
  playground: {
    title: 'Online Code Playground - Free In-Browser Code Editor | Paimon Tools',
    description:
      'Write and run JavaScript, Python & HTML online, free. Code playground with live preview, Pyodide WASM Python (fetched from CDN, cached locally), syntax highlighting, and sandboxed execution - 100% client-side, no sign-up.',
    path: 'code',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Code Playground - run JavaScript, Python & HTML in your browser',
    h1: 'Online Code Playground',
    breadcrumb: 'Tools / Playground',
    bodyHtml: `<h2>Online Code Playground</h2>
<p>Write and run code in your browser. Choose from <strong>JavaScript</strong> (sandboxed execution), <strong>Python</strong> (via Pyodide WASM), <strong>HTML</strong> (live iframe preview), or <strong>JSON</strong> (format &amp; validate). Everything runs locally - no uploads, no sign-up, fully private.</p>
<p><strong>Try a specific language:</strong></p>
<ul>
  <li><a href="code/javascript/">JavaScript Playground</a> - sandboxed JS execution</li>
  <li><a href="code/typescript/">TypeScript Playground</a> - transpile & run via esbuild</li>
  <li><a href="code/python/">Python Playground</a> - Pyodide WASM Python</li>
  <li><a href="code/html/">HTML Playground</a> - live iframe preview</li>
  <li><a href="code/json/">JSON Playground</a> - format &amp; validate</li>
</ul>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
  },

  // Per-language playground sub-pages (deep links at /code/<language>/)
  'playground-javascript': {
    title: 'JavaScript Online - Run JS Code in Browser | Paimon Tools',
    description:
      'Write and run JavaScript online, free. Code playground with sandboxed execution, console output, syntax highlighting, and instant results - 100% in your browser, no sign-up.',
    path: 'code/javascript',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'JavaScript Online Playground - run JS code in your browser, free',
    h1: 'JavaScript Online Playground',
    breadcrumb: 'Playground / JavaScript',
    preloads: ['playground'],
    bodyHtml: `<h2>JavaScript Online Playground</h2>
<p>Write and run JavaScript code in your browser. Sandboxed execution (Web Worker) with full console output, CodeMirror syntax highlighting, and instant results - no uploads, no sign-up, fully private.</p>
<h2>Features</h2>
<ul>
  <li>Sandboxed execution via Web Worker - your code runs in isolation with no DOM access</li>
  <li>Async callback capture - setTimeout, setInterval, fetch.then tracked automatically</li>
  <li>CodeMirror 6 with oneDark theme, bracket matching, and line numbers</li>
  <li>Share code via compressed URL hash (lz-string) - no server needed</li>
</ul>
<h2>Example: Fetch API with Async/Await</h2>
<pre>async function getData() {
  const res = await fetch('https://api.example.com/data');
  const json = await res.json();
  console.log(json);
}
getData();</pre>
<h2>How It Works</h2>
<p>Your JavaScript runs in a dedicated Web Worker with its own event loop. Console output is streamed back in real time. Async callbacks are tracked - the playground waits for them to complete before finalizing. Everything is sandboxed: no DOM access, no localStorage, no cross-origin requests beyond standard fetch.</p>
<p><a href="../../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Does the playground support setTimeout and fetch?',
        a: 'Yes. Async callbacks are tracked automatically via API instrumentation. The playground waits for all pending operations before finalizing.',
      },
      {
        q: 'Can I use ES modules?',
        a: 'In Plain JavaScript, use dynamic import(). For full npm import support, switch to the TypeScript playground which bundles via esbuild-wasm.',
      },
    ],
  },

  'playground-typescript': {
    title: 'TypeScript Online - Run TS Code in Browser | Paimon Tools',
    description:
      'Write and run TypeScript online, free. Transpiled via esbuild-wasm with npm import support, sandboxed execution, console output, and syntax highlighting - 100% in your browser, no sign-up.',
    path: 'code/typescript',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TypeScript Online Playground - transpile and run TS code in your browser, free',
    h1: 'TypeScript Online Playground',
    breadcrumb: 'Playground / TypeScript',
    preloads: ['playground'],
    bodyHtml: `<h2>TypeScript Online Playground</h2>
<p>Write and run TypeScript code in your browser. Powered by <strong>esbuild-wasm</strong> for fast transpilation with npm import support via esm.sh CDN. Sandboxed execution, full console output, and CodeMirror syntax highlighting - no uploads, no sign-up, fully private.</p>
<h2>Features</h2>
<ul>
  <li>TypeScript transpilation via esbuild-wasm - runs in your browser, no server</li>
  <li>npm import support via esm.sh CDN - use any npm package</li>
  <li>Sandboxed execution (Web Worker) with full console capture</li>
  <li>CodeMirror 6 with TypeScript syntax highlighting</li>
</ul>
<h2>Example: Using an npm Package</h2>
<pre>import lodash from 'lodash';
const arr = [1, 2, 3, 4, 5];
console.log(lodash.chunk(arr, 2));</pre>
<h2>Example: TypeScript Types</h2>
<pre>interface User { id: number; name: string; }
const user: User = { id: 1, name: 'Alice' };
console.log(user);</pre>
<p><a href="../../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Does it support npm imports?',
        a: 'Yes. Bare imports are bundled via esbuild-wasm with packages resolved from esm.sh CDN.',
      },
      {
        q: 'Is compilation server-side?',
        a: 'No. esbuild-wasm runs entirely in your browser as a WebAssembly binary.',
      },
    ],
  },

  'playground-python': {
    title: 'Python Online - Run Python in Browser (Pyodide) | Paimon Tools',
    description:
      'Write and run Python online in your browser, free. Powered by Pyodide WASM (fetched from CDN, cached locally) - no server, no setup. Full Python with syntax highlighting and stdout output.',
    path: 'code/python',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Python Online Playground - Pyodide WASM Python in your browser',
    h1: 'Python Online Playground',
    breadcrumb: 'Playground / Python',
    preloads: ['playground'],
    bodyHtml: `<h2>Python Online Playground</h2>
<p>Write and run Python code in your browser, powered by <strong>Pyodide WASM</strong> (fetched from CDN, cached locally). Full Python with syntax highlighting and stdout output - no server, no setup, fully private.</p>
<h2>Features</h2>
<ul>
  <li>Full CPython runtime via Pyodide WASM (~12 MB, cached after first load)</li>
  <li>Standard library support: math, json, random, statistics, collections</li>
  <li>Print output captured and displayed in real time</li>
  <li>CodeMirror 6 with Python syntax highlighting</li>
</ul>
<h2>Example: List Comprehensions</h2>
<pre>squares = [x**2 for x in range(10)]
print(f"Squares: {squares}")</pre>
<h2>Example: JSON Processing</h2>
<pre>import json
data = {"name": "Paimon", "tools": ["JSON", "CSV", "Excel"]}
print(json.dumps(data, indent=2))</pre>
<p><a href="../../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Does it include numpy or pandas?',
        a: 'Pyodide includes many scientific libraries, but numpy and pandas are not bundled by default. Standard library modules (math, json, random, statistics) are fully supported.',
      },
      {
        q: 'Why is the first run slow?',
        a: 'The first Python run downloads the Pyodide WASM binary (~12 MB). After that, it is cached by your browser and subsequent runs are instant.',
      },
    ],
  },

  'playground-html': {
    title: 'HTML Online - Live Preview HTML Editor | Paimon Tools',
    description:
      'Write HTML online with live iframe preview, free. Edit HTML, CSS and JavaScript in a live-reload sandbox - no uploads, no sign-up, 100% in your browser.',
    path: 'code/html',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'HTML Online Playground - live preview HTML editor in your browser',
    h1: 'HTML Online Playground',
    breadcrumb: 'Playground / HTML',
    preloads: ['playground'],
    bodyHtml: `<h2>HTML Online Playground</h2>
<p>Write HTML, CSS and JavaScript with a live iframe preview - updates in real time. Edit and see results instantly, no uploads, no sign-up, fully private.</p>
<h2>Features</h2>
<ul>
  <li>Live iframe preview with srcdoc - edit HTML/CSS/JS and see changes instantly</li>
  <li>Sandboxed execution - your page runs in isolation from the parent</li>
  <li>Supports full HTML documents including &lt;style&gt; and &lt;script&gt; tags</li>
  <li>CodeMirror 6 with HTML syntax highlighting</li>
</ul>
<h2>Example: Interactive Page</h2>
<pre>&lt;!DOCTYPE html&gt;
&lt;html&gt;
&lt;head&gt;
  &lt;style&gt;body { font-family: system-ui; }&lt;/style&gt;
&lt;/head&gt;
&lt;body&gt;
  &lt;h1&gt;Hello!&lt;/h1&gt;
  &lt;button onclick="alert('Hi')"&gt;Click&lt;/button&gt;
  &lt;script&gt;console.log('loaded');&lt;/script&gt;
&lt;/body&gt;
&lt;/html&gt;</pre>
<p><a href="../../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Is the HTML preview sandboxed?',
        a: 'Yes. The preview runs in a sandboxed iframe using srcdoc. It has no access to the parent page, cookies, or localStorage.',
      },
    ],
  },

  'playground-json': {
    title: 'JSON Online - Format, Validate & Edit JSON | Paimon Tools',
    description:
      'Format, validate and edit JSON online, free. Syntax highlighting, auto-validation, and pretty-printing - 100% client-side, no uploads, fully private.',
    path: 'code/json',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'JSON Online Playground - format, validate and edit JSON in your browser',
    h1: 'JSON Online Playground',
    breadcrumb: 'Playground / JSON',
    preloads: ['playground'],
    bodyHtml: `<h2>JSON Online Playground</h2>
<p>Format, validate and edit JSON in your browser. Syntax highlighting with auto-validation, pretty-printing, and formatting tools - no uploads, no sign-up, fully private.</p>
<h2>Features</h2>
<ul>
  <li>Real-time JSON validation with inline error highlighting</li>
  <li>Auto-formatting with configurable indentation</li>
  <li>CodeMirror 6 with JSON syntax highlighting and bracket matching</li>
</ul>
<h2>Example</h2>
<pre>{
  "name": "Paimon Tools",
  "version": "1.0",
  "features": ["JSON", "CSV", "Excel"]
}</pre>
<p><a href="../../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Does it validate as I type?',
        a: 'Yes. JSON is auto-validated on every keystroke with inline error messages.',
      },
    ],
  },

  'postgres-explain': {
    title: 'PostgreSQL EXPLAIN Visualizer - Visualize EXPLAIN Output Online | Paimon Tools',
    description:
      'Free, private PostgreSQL EXPLAIN plan visualizer. Paste query plan output, see interactive tree with costs, rows, bottlenecks, and node details. 100% in your browser, no uploads, no sign-up.',
    path: 'postgres-explain',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools PostgreSQL EXPLAIN Visualizer - visualize PostgreSQL EXPLAIN plans as interactive trees',
    h1: 'PostgreSQL EXPLAIN Visualizer',
    breadcrumb: 'Tools / PostgreSQL EXPLAIN Visualizer',
    bodyHtml: `<h2>PostgreSQL EXPLAIN Visualizer</h2>
<p>Paste your PostgreSQL EXPLAIN output and get an interactive tree visualization. Each node shows cost, rows, and width — the bottleneck (highest cost node) is highlighted in red. Hover any node for details: actual time, buffers, loops, and annotations.</p>
<h2>How to Use</h2>
<ol>
  <li>Run <code>EXPLAIN (ANALYZE, BUFFERS) your_query;</code> in PostgreSQL</li>
  <li>Copy the output and paste it into the input pane</li>
  <li>The tree auto-renders — pan & zoom to explore</li>
  <li>Share via URL hash, download as SVG, or copy as text</li>
</ol>
<h2>Features</h2>
<ul>
  <li>Interactive tree with pan &amp; zoom (D3.js)</li>
  <li>Color-coded nodes: scan (blue), join (green), sort (purple), and more</li>
  <li>Bottleneck detection — highest cost node highlighted</li>
  <li>Hover tooltip with cost, rows, buffers, annotations</li>
  <li>Share plans via compressed URL hash</li>
  <li>Download as SVG or copy as indented text</li>
  <li>100% client-side — your query plans never leave your device</li>
</ul>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
  },

  'video-slice': {
    title: 'Video Slicer - Lossless MP4 Trimmer & Splitter Online | Paimon Tools',
    description:
      'Trim an MP4 or split it into N equal parts, losslessly, in your browser. Stream-copied with no re-encode and no quality loss, and the parts join back into the original frame for frame. Free, 100% client-side — your video never leaves your device.',
    path: 'video-slice',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Video Slicer - losslessly trim an MP4 or split it into equal parts',
    h1: 'Video Slicer - Lossless MP4 Trimmer & Splitter',
    breadcrumb: 'Video / Video Slicer',
    keywords: [
      'trim video lossless',
      'split video into parts',
      'cut mp4 without re-encoding',
      'split video into equal parts',
      'divide video into segments',
      'lossless video cutter online',
      'split mp4 online free',
    ],
    bodyHtml: `<h2>Video Slicer - Lossless MP4 Trimmer &amp; Splitter</h2>
<p>Two jobs, one tool: set a start and end time to cut out a clip, or ask for <strong>N equal parts</strong> and get the whole file divided. Both are lossless — the encoded samples are stream-copied into fresh MP4s, so there is <strong>no re-encode and no quality loss</strong>. Your video never leaves your device.</p>
<h2>Trim a range</h2>
<ol>
  <li>Drop an MP4 video or click to browse</li>
  <li>Set the start (A) and end (B) points — sliders, timestamp inputs, or "set A / set B" from the playhead</li>
  <li>Optionally hit "Preview cut" to watch just the selected range</li>
  <li>Click "Slice" — the clip is trimmed losslessly and saved as MP4</li>
</ol>
<h2>Split into N equal parts</h2>
<ol>
  <li>Switch the mode toggle to <strong>Split</strong></li>
  <li>Pick how many parts you want (2-30)</li>
  <li>Click "Split into N parts" — every part is listed with its real length and size, ready to save one at a time or all at once</li>
</ol>
<p>Each part starts on a keyframe, which is what makes a lossless cut possible at all. That also means the boundaries land on the nearest keyframe rather than on a millisecond — so parts are even to within the file's keyframe spacing, not to the frame. The tool shows each part's actual length rather than claiming an exact division.</p>
<p><strong>Rejoining works.</strong> The parts tile end to end: no frame appears in two parts and none falls between them, and each part is trimmed to its exact video length so a joiner does not offset the next part by an audio tail. Concatenating the parts reproduces the original frame for frame — verified by comparing a per-frame hash of every source frame against the rejoined file.</p>
<h2>Features</h2>
<ul>
  <li><strong>Lossless, both modes</strong> — stream copy, no re-encode, no quality loss (unlike online editors that re-compress)</li>
  <li><strong>Split into 2-30 parts</strong> — cut points snap to the nearest keyframe to keep the parts as even as the file allows</li>
  <li><strong>Join-ready parts</strong> — each part is trimmed to its exact video length, so putting them back together adds no gap and no duplicate frame</li>
  <li>Millisecond-precise range control: sliders, timestamp inputs, or set from the playhead</li>
  <li>In-browser preview with play, pause, and cut-preview</li>
  <li>100% client-side (ffmpeg.wasm) — your video is never uploaded anywhere</li>
</ul>
<p><strong>Related:</strong> <a href="video-merge/">Video Merger</a> — combine multiple clips into one video.</p>
<h2>FAQs</h2>
<p><strong>Does it re-encode my video?</strong> No. Both trimming and splitting use stream copy — the original encoded frames are kept intact. There is no quality loss.</p>
<p><strong>Why are the parts not exactly equal?</strong> A lossless cut can only start on a keyframe. The tool picks the keyframe nearest each even boundary, so parts are within one keyframe interval of equal — and it reports each part's real length.</p>
<p><strong>If I join the parts again, will there be a glitch at the seams?</strong> No. The parts are cut in a single pass so they tile exactly, and each is trimmed to its exact video length so a joiner does not insert a gap. The rejoined video matches the original frame for frame.</p>
<p><strong>What formats are supported?</strong> MP4 and MOV (H.264/AAC) are supported for lossless slicing and splitting.</p>
<p><strong>Is my video uploaded?</strong> No. Everything runs locally in your browser via ffmpeg.wasm. Your video never leaves your device.</p>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Does it re-encode my video?',
        a: 'No. Both trimming and splitting use stream copy — the original encoded frames are kept intact. There is no quality loss.',
      },
      {
        q: 'Can I split a video into equal parts?',
        a: 'Yes. Switch to Split mode and pick 2-30 parts. Cut points land on the nearest keyframe, so parts are even to within the keyframe spacing, and each part shows its real length.',
      },
      {
        q: 'Will joining the parts back cause glitches at the seams?',
        a: 'No. The parts are cut in one pass so they tile end to end, and each part is trimmed to its exact video length. Concatenating them reproduces the original frame for frame.',
      },
      {
        q: 'What formats are supported?',
        a: 'MP4 and MOV (H.264/AAC) are supported for lossless slicing and splitting.',
      },
      {
        q: 'Is my video uploaded?',
        a: 'No. Everything runs locally in your browser via ffmpeg.wasm. Your video never leaves your device.',
      },
    ],
  },

  'video-merge': {
    title: 'Video Merger - Combine MP4 Videos Online Losslessly | Paimon Tools',
    description:
      'Merge multiple MP4 videos into one file in your browser, free. Clips with the same resolution, frame rate & codec are joined losslessly (stream copy, no re-encode); clips that differ can be re-encoded to match the first one, with no upload and no quality loss on the clips that already matched. 100% client-side.',
    path: 'video-merge',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Video Merger - combine several MP4 videos into one in your browser',
    h1: 'Video Merger - Combine MP4 Videos Losslessly',
    breadcrumb: 'Video / Video Merger',
    bodyHtml: `<h2>Video Merger - Combine MP4 Videos</h2>
<p>Merge or combine several MP4 videos into a single file, entirely in your browser. When your clips share the same resolution, frame rate and codec, they are <strong>joined losslessly</strong> — the encoded streams are concatenated (stream copy, no re-encode), so there is <strong>no quality loss</strong>. Your videos never leave your device.</p>
<h2>How to Use</h2>
<ol>
  <li>Drop 2 or more MP4/MOV videos, or click to browse (drag them into the order you want)</li>
  <li>The tool reads each file's resolution, frame rate &amp; codec and shows them per clip</li>
  <li>Use the up/down arrows to set the merge order and remove any unwanted clip</li>
  <li>Click "Merge &amp; Download" — the clips are concatenated losslessly and saved as one MP4</li>
</ol>
<h2>Two modes</h2>
<ul>
  <li><strong>Lossless</strong> (default) — every clip is stream-copied. Identical packets, no decode, no generation loss. A clip that does not match is blocked with the exact field that differs, because a copy cannot change a resolution.</li>
  <li><strong>Re-encode &amp; merge</strong> — clips that differ from the first one are re-encoded to match it (resolution, frame rate, pixel format, rotation, audio), then the whole set is stream-copied. Only the clips that needed fixing lose one generation; the matching ones are still copied untouched.</li>
</ul>
<p>Matching specs is what lets a player decode one continuous stream. Two clips with different resolutions are two different decode configurations, so no lossless join can exist between them — one side has to be redrawn. That is what the second mode does, and the tool always tells you which clips were re-encoded.</p>
<h2>Features</h2>
<ul>
  <li><strong>Lossless merging</strong> — stream concat, no re-encode, no quality loss when specs match</li>
  <li><strong>Re-encode mode</strong> for clips that differ, with an honest per-clip report of what changed</li>
  <li>Per-clip spec badges (resolution · fps · codec) so you can see mismatches instantly</li>
  <li>A live time estimate while re-encoding, measured from your own machine's speed</li>
  <li>The same job as copy-pasteable ffmpeg commands for clips too large for a browser tab</li>
  <li>Reorder clips with up/down arrows and remove any clip</li>
  <li>100% client-side (ffmpeg.wasm) — your videos are never uploaded anywhere</li>
</ul>
<h2>FAQs</h2>
<p><strong>Does merging re-encode my videos?</strong> No. When your clips share the same resolution, frame rate &amp; codec, the tool concatenates the encoded streams losslessly — no quality loss.</p>
<p><strong>Can I merge videos with different resolutions?</strong> Not losslessly — a copy cannot change a resolution, and forcing one produced a file whose second half did not decode. Switch to <em>Re-encode &amp; merge</em> and the odd clip is redrawn to match the first one, then everything is stream-copied. The tool names exactly which clip was re-encoded.</p>
<p><strong>How much memory does it use?</strong> About twice your total file size (inputs + output) in your browser's memory. Very large batches may warn you first.</p>
<p><strong>Are my videos uploaded?</strong> No. Everything runs locally in your browser via ffmpeg.wasm. Your videos never leave your device.</p>
<p><strong>Related:</strong> <a href="video-slice/">Video Slicer</a> — trim or cut a clip before merging.</p>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Does merging re-encode my videos?',
        a: 'Not in Lossless mode: when your clips share the same resolution, frame rate and codec, the tool concatenates the encoded streams as-is — no quality loss. In Re-encode mode, only the clips that differ from the first one are re-encoded to match it; the rest are still copied untouched.',
      },
      {
        q: 'Can I merge videos with different resolutions?',
        a: 'Not losslessly — one continuous stream can only have one decode configuration, so a stream-copied merge of two different resolutions produces corrupt results. Use Re-encode & merge: the odd clip is redrawn to the first clip resolution and then everything is stream-copied.',
      },
      {
        q: 'How slow is the re-encode mode?',
        a: 'Much slower than a copy, and it depends on your machine — the tool shows a live estimate once the encode starts. On a weak machine a 4K clip can take tens of minutes, so for very large files the tool also prints the equivalent ffmpeg commands to run on your own computer.',
      },
      {
        q: 'How much memory does it use?',
        a: 'About twice your total file size (inputs + output) in your browser memory. Very large batches may warn you first.',
      },
      {
        q: 'Are my videos uploaded?',
        a: 'No. Everything runs locally in your browser via ffmpeg.wasm. Your videos never leave your device.',
      },
    ],
  },

  'video-audio-extract': {
    title: 'Video Audio Extractor - Extract Audio from Video Online | Paimon Tools',
    description:
      'Extract the audio track from an MP4/MOV video in your browser, free. Keep it losslessly (stream-copied to M4A, no quality loss) or export as MP3, Opus, or Ogg. 100% client-side, no uploads.',
    path: 'video-audio-extract',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Video Audio Extractor - extract or convert the audio from a video in your browser',
    h1: 'Video Audio Extractor - Extract & Convert Audio',
    breadcrumb: 'Video / Video Audio Extractor',
    bodyHtml: `<h2>Video Audio Extractor - Extract Audio from Video</h2>
<p>Extract or convert the audio track from an MP4/MOV video, entirely in your browser. Choose <strong>lossless</strong> to keep the original audio exactly as-is (stream-copied to M4A, no re-encode, no quality loss), or <strong>convert</strong> to export as MP3, Opus, or Ogg — great for "video to MP3". Your video is never uploaded; everything runs on your device via ffmpeg.wasm.</p>
<h2>How to Use</h2>
<ol>
  <li>Drop an MP4/MOV video that has an audio track, or click to browse</li>
  <li>Pick an output: M4A (lossless, as-is) to keep the original quality, or MP3 / Opus / Ogg to convert</li>
  <li>Choose a bitrate if you're converting (higher = bigger file but better quality)</li>
  <li>Click "Extract Audio" — the audio is extracted and downloaded</li>
</ol>
<h2>Features</h2>
<ul>
  <li><strong>Lossless extract</strong> — stream copy, no re-encode, quality identical to the source</li>
  <li>Convert to MP3, Opus, Vorbis/Ogg, or AAC/M4A at your chosen bitrate</li>
  <li>Audio-only processing is fast in your browser — no large uploads</li>
  <li>No account, no limits, no watermark</li>
  <li>100% client-side (ffmpeg.wasm) — your video is never uploaded anywhere</li>
</ul>
<h2>FAQs</h2>
<p><strong>Does it re-encode my audio?</strong> Only if you choose a conversion format. The default "M4A (lossless, as-is)" stream-copies the original audio without re-encoding, so there is no quality loss.</p>
<p><strong>Why can't I get a lossless MP3?</strong> MP4 files don't carry an MP3 audio track — the original audio is usually AAC. To get an MP3 you must convert (re-encode) it, which changes the file but is still fast.</p>
<p><strong>What formats can I export?</strong> M4A (lossless), MP3, Opus, and Vorbis/Ogg.</p>
<p><strong>Are my videos uploaded?</strong> No. Everything runs locally in your browser via ffmpeg.wasm. Your video never leaves your device.</p>
<p><strong>Related:</strong> <a href="video-audio-mix/">Video Audio Mixer</a> — add music to a video, <a href="video-slice/">Video Slicer</a> — trim a clip.</p>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Does it re-encode my audio?',
        a: 'Only if you choose a conversion format. The default M4A (lossless, as-is) stream-copies the original audio without re-encoding, so there is no quality loss.',
      },
      {
        q: 'Why can I not get a lossless MP3?',
        a: 'MP4 files do not carry an MP3 audio track — the original audio is usually AAC. To get an MP3 you must convert (re-encode) it, which changes the file but is still fast.',
      },
      { q: 'What formats can I export?', a: 'M4A (lossless), MP3, Opus, and Vorbis/Ogg.' },
      {
        q: 'Are my videos uploaded?',
        a: 'No. Everything runs locally in your browser via ffmpeg.wasm. Your video never leaves your device.',
      },
    ],
  },

  'video-audio-mix': {
    title: 'Video Audio Mixer - Add, Mix or Replace Video Audio | Paimon Tools',
    description:
      'Add music to a video or replace its audio in your browser, free. Mix an MP3, M4A, AAC, Opus or WAV file with the video\u2019s original sound \u2014 or swap it out. The video stream is never re-encoded. 100% client-side, no uploads.',
    path: 'video-audio-mix',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Video Audio Mixer - add, mix or replace the audio track on a video in your browser',
    h1: 'Video Audio Mixer - Add or Mix Audio on a Video',
    breadcrumb: 'Video / Video Audio Mixer',
    bodyHtml: `<h2>Video Audio Mixer - Add, Mix or Replace Audio on a Video</h2>
<p>Put an audio track onto a video, entirely in your browser. Drop a video (MP4/MOV) and an audio file (MP3, M4A, AAC, Opus, WAV…), pick a mode, and export one MP4. In <strong>Mix</strong> mode the video's own audio is kept and blended with the track you add, with a separate volume level for each; in <strong>Replace</strong> mode the incoming track becomes the only audio. The <strong>video stream is always kept losslessly</strong> — stream-copied, never re-encoded. Everything runs on your device via ffmpeg.wasm, nothing is uploaded.</p>
<h2>How to Use</h2>
<ol>
  <li>Drop an MP4/MOV video file</li>
  <li>Drop an audio file (MP3, M4A, AAC, Opus, WAV…)</li>
  <li>Choose <strong>Replace</strong> (swap the sound) or <strong>Mix</strong> (keep the original and blend the new audio in)</li>
  <li>In Mix mode, set the volume for the original and the new audio</li>
  <li>Click "Replace &amp; Download" or "Mix &amp; Download" — the combined MP4 is saved</li>
</ol>
<h2>Features</h2>
<ul>
  <li><strong>Keeps the original sound</strong> — Mix mode blends the video's own audio with the track you add, with independent volume levels</li>
  <li><strong>Video never re-encoded</strong> — the video stream is copied as-is, zero quality loss</li>
  <li>Fully lossless replacement when your audio is AAC/M4A (both streams copied, no re-encode)</li>
  <li>Choose an AAC bitrate when the audio has to be converted</li>
  <li>100% client-side (ffmpeg.wasm) — your files are never uploaded anywhere</li>
</ul>
<h2>FAQs</h2>
<p><strong>Can I keep the video's original audio?</strong> Yes — use Mix mode. Your video's own sound is blended with the track you add, and you can set a separate volume for each (handy for quiet background music under speech).</p>
<p><strong>Does it remove the audio from the video?</strong> Only in Replace mode, which swaps the original sound for the file you dropped. Mix mode throws nothing away.</p>
<p><strong>Is my video re-encoded?</strong> No. The video stream is always stream-copied (-c:v copy), so the picture quality is identical. Only the audio may be re-encoded to AAC — always in Mix mode, and in Replace mode when your audio isn't AAC.</p>
<p><strong>What audio formats can I use?</strong> MP3, M4A, AAC, Opus, Vorbis/Ogg, WAV, FLAC and more. AAC/M4A input can be copied fully losslessly in Replace mode; other formats are converted to AAC.</p>
<p><strong>What if video and audio are different lengths?</strong> The output is cut at the shorter of the two (-shortest), so the combined file stays in sync.</p>
<p><strong>Are my files uploaded?</strong> No. Everything runs locally in your browser via ffmpeg.wasm. Your files never leave your device.</p>
<p><strong>Related:</strong> <a href="video-audio-extract/">Video Audio Extractor</a> — pull the audio out, <a href="video-mute/">Video Muter</a> — remove the sound, and <a href="video-merge/">Video Merger</a> — combine video clips.</p>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: "Can I keep the video's original audio?",
        a: "Yes — use Mix mode. Your video's own sound is blended with the track you add, and you can set a separate volume for each (handy for quiet background music under speech).",
      },
      {
        q: 'Does it remove the audio from the video?',
        a: 'Only in Replace mode, which swaps the original sound for the file you dropped. Mix mode throws nothing away.',
      },
      {
        q: 'Is my video re-encoded?',
        a: "No. The video stream is always stream-copied (-c:v copy), so the picture quality is identical. Only the audio may be re-encoded to AAC — always in Mix mode, and in Replace mode when your audio isn't AAC.",
      },
      {
        q: 'What audio formats can I use?',
        a: 'MP3, M4A, AAC, Opus, Vorbis/Ogg, WAV, FLAC and more. AAC/M4A input can be copied fully losslessly in Replace mode; other formats are converted to AAC.',
      },
      {
        q: 'What if video and audio are different lengths?',
        a: 'The output is cut at the shorter of the two (-shortest), so the combined file stays in sync.',
      },
      {
        q: 'Are my files uploaded?',
        a: 'No. Everything runs locally in your browser via ffmpeg.wasm. Your files never leave your device.',
      },
    ],
  },

  'video-mute': {
    title: 'Video Muter - Remove Audio from Video Online, Lossless | Paimon Tools',
    description:
      'Remove the audio track from an MP4/MOV video in your browser, free. Strip the sound while keeping the video losslessly (stream-copied, never re-encoded) — a clean silent video. Supports H.264. 100% client-side, no uploads.',
    path: 'video-mute',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Video Muter - remove the audio track from a video, keeping the video sharp',
    h1: 'Video Muter - Remove Audio from a Video',
    breadcrumb: 'Video / Video Muter',
    bodyHtml: `<h2>Video Muter - Remove the Audio from a Video</h2>
<p>Strip the audio track from an MP4/MOV video, entirely in your browser, keeping the picture quality <strong>identical</strong>. Unlike re-encoding (which degrades the video), this tool stream-copies the video as-is and simply drops the sound — so you get a clean silent video at the same quality, usually a smaller file. Everything runs on your device via ffmpeg.wasm, nothing is uploaded.</p>
<h2>How to Use</h2>
<ol>
  <li>Drop an MP4/MOV video (H.264) or click to browse</li>
  <li>See the audio track status and the smaller output estimate</li>
  <li>If the video has audio, click "Mute &amp; Download"</li>
  <li>The silent video is saved with "-muted" appended to its name</li>
</ol>
<h2>Features</h2>
<ul>
  <li><strong>Video never re-encoded</strong> — the video stream is copied as-is, zero quality loss</li>
  <li>Removes the audio track entirely (no silent empty track left behind)</li>
  <li>Smaller file — the audio stream is stripped out</li>
  <li>Handy before adding your own sound with the Video Audio Mixer</li>
  <li>100% client-side (ffmpeg.wasm) — your video is never uploaded anywhere</li>
</ul>
<h2>FAQs</h2>
<p><strong>Is my video re-encoded?</strong> No. The video stream is stream-copied, so the picture quality is identical. Only the audio is removed.</p>
<p><strong>What's the difference from the Audio Extractor?</strong> The Extractor pulls the audio <em>out</em> and gives it to you as a separate file; the Muter removes the audio from the video entirely so you get a silent video.</p>
<p><strong>What if my video already has no audio?</strong> The tool detects this and disables the button — there is nothing to remove.</p>
<p><strong>What formats does it support?</strong> H.264 video in MP4/MOV. Other video codecs are shown as unsupported rather than being silently re-encoded.</p>
<p><strong>Are my videos uploaded?</strong> No. Everything runs locally in your browser via ffmpeg.wasm. Your video never leaves your device.</p>
<p><strong>Related:</strong> <a href="video-audio-mix/">Video Audio Mixer</a> — add your own sound after muting, and <a href="video-audio-extract/">Video Audio Extractor</a> — pull the audio out instead.</p>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Is my video re-encoded?',
        a: 'No. The video stream is stream-copied, so the picture quality is identical. Only the audio is removed.',
      },
      {
        q: 'What is the difference from the Audio Extractor?',
        a: 'The Extractor pulls the audio out and gives it to you as a separate file; the Muter removes the audio from the video entirely so you get a silent video.',
      },
      {
        q: 'What if my video already has no audio?',
        a: 'The tool detects this and disables the button — there is nothing to remove.',
      },
      {
        q: 'What formats does it support?',
        a: 'H.264 video in MP4/MOV. Other video codecs are shown as unsupported rather than being silently re-encoded.',
      },
      {
        q: 'Are my videos uploaded?',
        a: 'No. Everything runs locally in your browser via ffmpeg.wasm. Your video never leaves your device.',
      },
    ],
  },

  'video-frame-grabber': {
    title: 'Video Frame Grabber - Extract Frames & Get Last Frame Online | Paimon Tools',
    description:
      'Extract any frame from a video, or grab its very last frame — 100% in your browser, free, no upload, no ffmpeg, no servers. Save as PNG or JPEG. Instant and private.',
    path: 'video-frame-grabber',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Video Frame Grabber - extract frames from a video, or grab the last frame',
    h1: 'Video Frame Grabber - Extract Frames from a Video',
    breadcrumb: 'Video / Video Frame Grabber',
    bodyHtml: `<h2>Video Frame Grabber - Grab Any Frame, or the Last One</h2>
<p>Pull any frame out of a video and save it as a PNG or JPEG image — entirely in your browser. Unlike most tools, this needs <strong>no ffmpeg and no upload</strong>: it captures the frame straight from the playing video using your browser's own canvas, so it's instant, private, and works 100% on your device. Scrub to any moment to preview its exact frame, or use the dedicated button to grab the very last frame of the video.</p>
<h2>How to Use</h2>
<ol>
  <li>Drop a video (MP4, MOV, WEBM) or click to browse</li>
  <li>Scrub the timeline to a moment — the live frame preview updates as you go</li>
  <li>Choose PNG (lossless) or JPEG (smaller), and JPEG quality if needed</li>
  <li>Click "Download frame @ time" for the current moment, or "Download last frame" for the final frame</li>
</ol>
<h2>Features</h2>
<ul>
  <li><strong>Extract any frame</strong> at any time — live preview before you save</li>
  <li><strong>Download last frame</strong> with a single button</li>
  <li><strong>No ffmpeg, no servers, no upload</strong> — captured by the browser's own canvas</li>
  <li>PNG (lossless) or JPEG (compressed) with a quality slider</li>
  <li>Great for video thumbnails, profile frames, or grabbing a moment from a review clip</li>
  <li>100% client-side — your video never leaves your device</li>
</ul>
<h2>FAQs</h2>
<p><strong>Do I need to upload my video?</strong> No. Everything runs locally in your browser. Your video never leaves your device.</p>
<p><strong>Does it use ffmpeg?</strong> No. This tool grabs the frame directly from the playing video via your browser's canvas — no ffmpeg, so it's instant, with no large engine to load.</p>
<p><strong>Can I extract the exact last frame?</strong> Yes — the "Download last frame" button seeks to the end of the video and captures the final frame.</p>
<p><strong>What image formats?</strong> PNG (lossless) and JPEG (with a quality slider for file size control).</p>
<p><strong>What videos are supported?</strong> Any video your browser can play — MP4, MOV, WEBM and more.</p>
<p><strong>Related:</strong> <a href="video-slice/">Video Slicer</a> — trim a video into a clip, and <a href="video-merge/">Video Merger</a> — combine clips into one.</p>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Do I need to upload my video?',
        a: 'No. Everything runs locally in your browser. Your video never leaves your device.',
      },
      {
        q: 'Does it use ffmpeg?',
        a: "No. This tool grabs the frame directly from the playing video via your browser's canvas — no ffmpeg, so it is instant.",
      },
      {
        q: 'Can I extract the exact last frame?',
        a: 'Yes — the "Download last frame" button seeks to the end and captures the final frame.',
      },
      {
        q: 'What image formats are supported?',
        a: 'PNG (lossless) and JPEG (with a quality slider for file size control).',
      },
    ],
  },
  'video-fps': {
    title: 'Video FPS Reducer - Lower a Video\u2019s Frame Rate (120 to 60, 60 to 30) | Paimon Tools',
    description:
      'Lower a video\u2019s frame rate to 120, 60, 50, 30, 25, 24, 15 or 10 fps in your browser, free — the length, the speed and the resolution all stay exactly the same. Re-encodes on your device, never uploaded, with an honest size and time estimate before you start.',
    path: 'video-fps',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Video FPS Reducer - lower a video\u2019s frame rate to 60 or 30 fps in your browser',
    h1: 'Video FPS Reducer - Lower a Video\u2019s Frame Rate',
    breadcrumb: 'Video / Video FPS Reducer',
    bodyHtml: `<h2>Video FPS Reducer - Change a Video\u2019s Frame Rate</h2>
<p>Drop a clip\u2019s frame rate to 120, 60, 50, 30, 25, 24, 15 or 10 fps in your browser \u2014 120 fps footage down to 60, or 60 down to 30. The resolution is never touched; only frames are removed. Frames are dropped, so <strong>the length and the playback speed stay exactly the same</strong> \u2014 this is not slow motion. It\u2019s the tool for making a heavyweight clip play more easily on an old device, giving footage a 24 fps film feel, or bringing two clips onto the same rate so they can be <a href="video-merge/">merged losslessly</a>. Like the Video Resizer, the picture is decoded and re-encoded, so it runs on your device via ffmpeg.wasm and takes a moment.</p>
<h2>How to Use</h2>
<ol>
  <li>Drop an MP4/MOV video (or click to browse)</li>
  <li>The tool reads the clip\u2019s real frame rate from the file itself and suggests a target</li>
  <li>Pick a lower frame rate \u2014 rates at or above the source are not offered</li>
  <li>Check the estimated output size and time, then click "Drop to N fps"</li>
  <li>Preview the result and download it</li>
</ol>
<h2>Features</h2>
<ul>
  <li><strong>Real frame-rate detection</strong> \u2014 the rate is read from the container, so 29.97 and 23.976 are reported honestly rather than rounded to a friendly number</li>
  <li><strong>Duration and speed preserved</strong> \u2014 the <code>fps</code> filter drops frames instead of retiming them, so a 6.000s clip stays 6.000s (the naive output-rate option drifts to 6.067s and slides out of sync with the audio)</li>
  <li><strong>Never raises the frame rate</strong> \u2014 duplicating frames cannot invent detail, it only inflates the file, so higher targets are disabled</li>
  <li><strong>Audio untouched</strong> \u2014 because the duration does not change, the soundtrack is stream-copied</li>
  <li><strong>Honest expectations</strong> \u2014 the panel states up front that frame rate is a weak lever for file size (measured: \u221223% for half the frames) and points at Video Resizer when size is the goal</li>
  <li>Web-optimised output (faststart) and 100% client-side \u2014 your video is never uploaded</li>
</ul>
<h2>FAQs</h2>
<p><strong>Does this make my video smaller?</strong> A little. Measured on a high-motion 720p clip at the same quality setting: 60 to 30 fps saved 23%, 60 to 24 saved 32%, 60 to 15 saved 45%. Halving the frames does <em>not</em> halve the file \u2014 at a fixed quality each remaining frame simply gets a bigger bit budget. If a much smaller file is what you want, use <a href="video-resize/">Video Resizer</a>.</p>
<p><strong>Does the video get slower or longer?</strong> No. The duration and the speed are identical to the original \u2014 frames are removed, not stretched. If you want slow motion, that is a different operation and this tool deliberately does not do it.</p>
<p><strong>Is it lossless?</strong> No. Dropping frames means every surviving frame has to be re-derived and encoded, so the picture is re-encoded with H.264. Our Video Slicer, Video Muter and Video Merger keep video lossless because they only remux streams.</p>
<p><strong>Will the audio be affected?</strong> No. The audio stream is copied byte-for-byte, because changing the frame rate does not change the duration.</p>
<p><strong>Why is it slower than a trim or a mute?</strong> Because re-encoding every frame is real work, and the browser cannot use multi-threaded WebAssembly on GitHub Pages. Fewer output frames does mean less work, so a lower target finishes faster \u2014 the estimate reflects that.</p>
<p><strong>Can I raise the frame rate instead, e.g. 30 to 60?</strong> Not with this tool. Repeating frames cannot create detail that was never captured, it only makes the file bigger. Anything at or above your source is disabled.</p>
<p><strong>Why is 30 fps not offered for my 29.97 fps video?</strong> Because 29.97 is genuinely <em>below</em> 30 \u2014 treating them as equal would duplicate frames while claiming to reduce them. The tool compares against the real rate, so you get 25, 24, 15 or 10 instead.</p>
<p><strong>What is this useful for besides smaller files?</strong> Matching frame rates across clips so the Video Merger will concatenate them losslessly, giving gameplay or screen recordings a cinematic 24 fps feel, and making old recordings easier for a weak player to decode.</p>
<p><strong>Related:</strong> <a href="video-resize/">Video Resizer</a> \u2014 shrink the picture instead, <a href="video-merge/">Video Merger</a> \u2014 join clips losslessly once they match, and <a href="video-slice/">Video Slicer</a> \u2014 cut the clip down first.</p>`,
    faq: [
      {
        q: 'Does this make my video smaller?',
        a: 'A little. Measured at the same quality setting: 60 to 30 fps saved 23%, 60 to 24 saved 32%, 60 to 15 saved 45% on a high-motion 720p clip. Halving the frames does not halve the file. If a much smaller file is the goal, use Video Resizer instead.',
      },
      {
        q: 'Does the video get slower or longer?',
        a: 'No. Duration and playback speed are identical to the original — frames are removed, not stretched. Slow motion is a different operation and this tool deliberately does not do it.',
      },
      {
        q: 'Is it lossless?',
        a: 'No. Dropping frames means every surviving frame has to be re-encoded, so the picture is encoded again with H.264. Video Slicer, Video Muter and Video Merger stay lossless because they only remux streams.',
      },
      {
        q: 'Will the audio be affected?',
        a: 'No. The audio stream is copied byte-for-byte, because the duration does not change.',
      },
      {
        q: 'Why is it slower than your other video tools?',
        a: 'Because re-encoding frames is real work and GitHub Pages cannot use multi-threaded WebAssembly. A lower target rate means less work and finishes sooner, and the tool shows an estimate before you start.',
      },
      {
        q: 'Can I raise the frame rate instead, e.g. 30 to 60?',
        a: 'Not with this tool. Repeating frames cannot invent detail that was never captured, it just inflates the file, so anything at or above your source rate is disabled.',
      },
      {
        q: 'Why is 30 fps not offered for my 29.97 fps video?',
        a: 'Because 29.97 is genuinely below 30 — treating them as equal would duplicate frames while claiming to reduce them. The tool compares against the real rate, so you get 25, 24, 15 or 10 instead.',
      },
      {
        q: 'What else is this good for?',
        a: 'Matching frame rates across clips so the Video Merger will concatenate them losslessly, giving recordings a cinematic 24 fps feel, and making heavy clips easier for a weak player to decode.',
      },
    ],
  },
  'video-compress': {
    title: 'Video Compressor - Compress a Video to a Target Size (25 MB, 16 MB) | Paimon Tools',
    description:
      'Compress a video to the size you name \u2014 25 MB for email, 16 MB for WhatsApp \u2014 with a real two-pass encode that lands under the limit. Ask for a higher bitrate instead and it pads the stream up to hold that floor. Runs in your browser, never uploaded, and shows the plan before it starts.',
    path: 'video-compress',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Video Compressor - compress a video to a target file size in your browser',
    h1: 'Video Compressor - Compress a Video to a Target Size',
    breadcrumb: 'Video / Video Compressor',
    bodyHtml: `<h2>Video Compressor - Hit a Size, Not a Guess</h2>\n<p>Name the size you need \u2014 16 MB for WhatsApp, 25 MB for an email, 10 MB for Discord \u2014 and this tool does a genuine <strong>two-pass encode</strong> to land under it. It also works upwards: a target bigger than the file, or a bitrate above the source, re-encodes at that floor (CBR-padded) for platforms that demand a minimum. Two passes matter: a single pass cannot know how much this particular footage wants, so it either overshoots (measured: 9.8% over the budget on a 720p clip) or comes out far under. Pass one measures, pass two spends. The picture is re-encoded with H.264 on your device via ffmpeg.wasm, so nothing is uploaded and it takes a moment.</p>\n<h2>How to Use</h2>\n<ol>\n  <li>Drop an MP4/MOV video (or click to browse)</li>\n  <li>The tool reads the real bitrate of each stream and defaults the target to half the file</li>\n  <li>Type a size in MB, or switch to bitrate mode and name a rate \u2014 or pick a quick target</li>\n  <li>Check the plan: picture bitrate, what happens to the audio, estimated time</li>\n  <li>Compress, preview the result, download it</li>\n</ol>\n<h2>Features</h2>\n<ul>\n  <li><strong>Lands under the limit</strong> \u2014 measured 1.0% under the requested budget, because the budget is a ceiling the encoder cannot cross (plain one-pass ABR went 9.8% OVER, which is the side that breaks a 16 MB chat limit)</li>\n  <li><strong>Honest about quality</strong> \u2014 compressing shrinks, never sharpens. A file already below your target is called out rather than quietly re-encoded into something bigger and worse</li>\n  <li><strong>Audio paid first</strong> \u2014 an AAC track is copied untouched when it fits inside a quarter of the budget; otherwise it is re-encoded at 128, 96, 64 or 48 kbps so the picture keeps the room</li>\n  <li><strong>Both units</strong> \u2014 name a size (MB) or a bitrate (kbps); the tool converts and shows the split either way</li>\n  <li><strong>Quick targets</strong> \u2014 half the size, 10 MB, 16 MB, 25 MB, 100 MB, filtered to the ones that would actually shrink this file</li>\n  <li><strong>Reads the source first</strong> \u2014 real stream bitrates from the container, with a size-derived fallback when the container will not state them</li>\n  <li><strong>Both directions</strong> \u2014 name a size below the file and it shrinks; name a bitrate above it and the stream is CBR-padded up to hold that floor (the extra bytes are filler \u2014 useful for a platform minimum, never for the picture)</li>\n  <li>Web-optimised output (faststart) and 100% client-side \u2014 your video is never uploaded</li>\n</ul>\n<h2>FAQs</h2>\n<p><strong>Will compressing make my video look better?</strong> No, and no tool can. Measured here: a 147 kbps clip re-encoded as mathematically lossless (51x the bitrate) scored SSIM 0.9115 against the original \u2014 exactly the same as the low-bitrate source did, a gain of 0.0000. The detail was discarded at the first encode; a later pass has nothing to recover. Compressing only ever removes quality, which is why the tool warns you when a target sits at or above the current size.</p>\n<p><strong>Why does it encode twice?</strong> Because one pass cannot know the footage. On a 720p test clip a single pass overshot the budget by 9.8%; two passes with a capped rate landed 1.0% under. The cost is time \u2014 two passes is roughly double \u2014 which is the trade for actually hitting the number you asked for.</p>\n<p><strong>Will the file be exactly the size I asked for?</strong> At most, not exactly. The budget is a ceiling: bits are only spent where the picture asks for them, so simple footage (a talking head on a still background) can come out well under the target. You will see the real size before you download.</p>\n<p><strong>Is it lossless?</strong> No. This is a real H.264 re-encode. Our Video Slicer, Video Muter and Video Merger stay lossless because they only remux streams \u2014 use those when you are cutting or stripping audio instead of resizing.</p>\n<p><strong>What happens to the audio?</strong> If the track is AAC and costs less than a quarter of your budget it is stream-copied, byte for byte. If it is another codec, or too expensive for the target, it is re-encoded to AAC at 128, 96, 64 or 48 kbps so the picture keeps room. When the audio alone would swallow the budget the tool says so.</p>\n<p><strong>Why is it slow?</strong> Two passes of a real re-encode, in single-threaded WebAssembly \u2014 GitHub Pages sends no COOP/COEP headers, so the multi-threaded build cannot run. A one-minute 720p clip is minutes, not seconds, and lower targets do not get faster (the work is the frames, not the bits). The estimate is shown before you commit.</p>\n<p><strong>My file is already smaller than the target \u2014 what happens?</strong> The tool tells you plainly that there is nothing to win, because re-encoding can only cost a generation of quality for a file that is already below your number. A target just under the current size gets the same warning: expect a real quality cost for a small saving.</p>\n<p><strong>Should I use this or the Video Resizer?</strong> Resizer when the picture is simply too big \u2014 dropping 720p to 360p cut 81% on a test clip. Compressor when you have a number to hit and want the tool to work backwards to it, which is what a chat or email limit actually is. Doing both in order is a valid plan: resize, then compress.</p>\n<p><strong>Related:</strong> <a href=\"video-resize/\">Video Resizer</a> \u2014 shrink the picture, <a href=\"video-fps/\">Video FPS Reducer</a> \u2014 drop frames instead, and <a href=\"video-slice/\">Video Slicer</a> \u2014 cut the clip down losslessly first.</p>`,
    faq: [
      {
        q: 'Will compressing make my video look better?',
        a: 'No, and no tool can. Measured here: a 147 kbps clip re-encoded as mathematically lossless (51x the bitrate) scored SSIM 0.9115 against the original — exactly the same as the low-bitrate source, a gain of 0.0000. Compressing only ever removes quality.',
      },
      {
        q: 'Why does it encode twice?',
        a: 'One pass cannot know how much the footage wants: on a 720p test clip a single pass overshot by 9.8%, while two passes with a capped rate landed 1.0% under. The cost is roughly double the time.',
      },
      {
        q: 'Will the file be exactly the size I asked for?',
        a: 'At most, not exactly. The budget is a ceiling — bits are only spent where the picture asks for them, so simple footage can come out well under the target. The real size is shown before you download.',
      },
      {
        q: 'Is it lossless?',
        a: 'No, it is a real H.264 re-encode. Video Slicer, Video Muter and Video Merger are lossless because they only remux streams — use those to cut or strip audio instead of resizing.',
      },
      {
        q: 'What happens to the audio?',
        a: 'An AAC track costing under a quarter of your budget is copied byte for byte. Otherwise it is re-encoded to AAC at 128, 96, 64 or 48 kbps so the picture keeps room, and the tool tells you when the audio alone would swallow the budget.',
      },
      {
        q: 'Why is it slow?',
        a: 'Two passes of a real re-encode in single-threaded WebAssembly — GitHub Pages cannot use the multi-threaded build. A one-minute 720p clip takes minutes, and the estimate is shown before you start.',
      },
      {
        q: 'My file is already smaller than the target — what happens?',
        a: 'The tool says plainly that there is nothing to win, since re-encoding can only cost a generation of quality. A target just under the current size gets the same warning.',
      },
      {
        q: 'Can it raise the bitrate to a minimum a platform demands?',
        a: "Yes. Ask for a bitrate above the source and the stream is CBR-padded up to hold it (measured 93-116% of the request on this tool's own tests). Be clear about what that buys: the extra bytes are filler and the picture is unchanged. Raising is for meeting a requirement, never for improving quality — measured, a 147 kbps clip re-encoded lossless at 51x the bitrate gained 0.0000 SSIM.",
      },
      {
        q: 'Should I use this or the Video Resizer?',
        a: 'Resizer when the picture is simply too big (720p to 360p cut 81% on a test clip). Compressor when you have a size to hit — a chat or email limit — and want the tool to work backwards to it. Doing both in order works.',
      },
    ],
  },
  'video-metadata': {
    title: 'Video Metadata - Inspect a Video\u2019s Codec, Bitrate, Frame Count and Tags | Paimon Tools',
    description:
      'See everything a video file knows about itself \u2014 container, codecs, profile, resolution, frame rate, the exact frame count, real per-stream bitrates and embedded tags. MP4 and MOV are read straight from their own index box, so the answer appears instantly with no ffmpeg download; other containers get a full ffmpeg report on request. 100% client-side.',
    path: 'video-metadata',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt:
      'Paimon Tools Video Metadata - inspect a video\u2019s codec, bitrate, frame count and tags in your browser',
    h1: 'Video Metadata - See What a Video Really Is',
    breadcrumb: 'Video / Video Metadata',
    bodyHtml: `<h2>Video Metadata - Read a Video\u2019s Own Report</h2>
<p>Every video carries a description of itself, and this tool reads it out: container and brand list, video codec with its profile and level, resolution, frame rate, the exact frame count, the real bitrate of each stream, and the tags baked in by the encoder or the editor. <strong>MP4 and MOV return instantly</strong>, because those facts live in the file\u2019s own index box and are read without decoding a single frame \u2014 no ffmpeg download at all. Other containers get a full ffmpeg report on request.</p>
<h2>How to Use</h2>
<ol>
  <li>Drop an MP4/MOV video (or click to browse)</li>
  <li>The metadata appears at once \u2014 read straight from the file\u2019s index box</li>
  <li>Copy it as text or as JSON, ready for a ticket or a forum post</li>
  <li>Want the full ffmpeg report \u2014 pixel format, aspect ratio, colour info, chapters, subtitle streams? Ask for it once</li>
  <li>Switch between the two views to compare them</li>
</ol>
<h2>Features</h2>
<ul>
  <li><strong>Instant for MP4/MOV</strong> \u2014 the box table is parsed directly from the file\u2019s bytes. Nothing is decoded, nothing is uploaded, and the ffmpeg core is never fetched</li>
  <li><strong>Exact frame count</strong> \u2014 counted from the sample table. Even <code>ffmpeg -i</code> does not print this number</li>
  <li><strong>Exact stream bitrates</strong> \u2014 computed by summing every encoded sample instead of trusting a header, so the video and audio rates are the real payload</li>
  <li><strong>Codec detail</strong> \u2014 H.264 profile and level, AAC object type, sample rate, channel layout, track rotation, and the container\u2019s brand list</li>
  <li><strong>Honest about limits</strong> \u2014 the instant view names exactly what a box table cannot carry (pixel format, SAR/DAR, colour information, subtitle and attachment streams, chapters, every container tag) rather than showing a guess, and the full read fills them in</li>
  <li><strong>Full ffmpeg report on request</strong> \u2014 the same report the encoding tools work from: every stream with its pixel format, aspect ratio, sample format, language and default flag, plus chapters and attachments</li>
  <li><strong>Copy as text or JSON</strong> \u2014 \u2318\u21e7C copies the whole readout, so a bug report is one paste</li>
  <li>Read-only, and 100% client-side \u2014 your video is never uploaded and never modified</li>
</ul>
<h2>FAQs</h2>
<p><strong>Why is it instant for some files and not others?</strong> MP4 and MOV keep their own description in an index box (moov), so the facts sit in the first few kilobytes and can be read without decoding anything. WebM, MKV and AVI describe themselves differently, so those need ffmpeg to interpret the container \u2014 a one-time ~9.9 MB core download that then stays cached for the session.</p>
<p><strong>Does this change or damage my video?</strong> No. The tool only reads. It never writes a new file and cannot alter the original.</p>
<p><strong>Is the frame count really exact?</strong> Yes for MP4/MOV \u2014 it is the number of entries in the sample table, one per frame. A container can round its duration and its frame rate, but the sample count is what the file actually stores.</p>
<p><strong>Are the bitrates exact?</strong> In the instant read they are the sum of every sample\u2019s size over the track duration \u2014 the real payload. An encoder\u2019s declared bitrate can differ, and the tool shows both so you can see where they disagree.</p>
<p><strong>What does the full read add?</strong> Pixel format (yuv420p and friends), pixel aspect ratio, colour information, subtitle and attachment streams, chapters, and every container tag. None of those are in the box table, which is why the instant view says so out loud.</p>
<p><strong>Why would I need this?</strong> Two reasons. When a tool refuses a file \u2014 a lossless merge needs two clips to match spec \u2014 this readout shows exactly which field differs. And when you need to describe a file precisely: a frame count, a profile and level, a real bitrate.</p>
<p><strong>Are my files uploaded?</strong> No. Everything runs in your browser. Your video never leaves your device.</p>
<p><strong>Related:</strong> <a href="video-compress/">Video Compressor</a> \u2014 hit a target size, <a href="video-resize/">Video Resizer</a> \u2014 shrink the picture, and <a href="video-merge/">Video Merger</a> \u2014 whose lossless merge needs matching specs, which is what this readout reveals.</p>
<p><a href="../">\u2190 Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Why is it instant for some files and not others?',
        a: 'MP4 and MOV keep their description in an index box (moov), so the facts sit in the first few kilobytes and are read without decoding anything. WebM, MKV and AVI need ffmpeg to interpret the container, which costs a one-time ~9.9 MB core download that then stays cached for the session.',
      },
      {
        q: 'Does this change or damage my video?',
        a: 'No. The tool only reads. It never writes a new file and cannot alter the original.',
      },
      {
        q: 'Is the frame count really exact?',
        a: 'Yes for MP4/MOV \u2014 it is the number of entries in the sample table, one per frame. A container can round its duration and frame rate, but the sample count is what the file actually stores.',
      },
      {
        q: 'Are the bitrates exact?',
        a: 'In the instant read they are the sum of every sample size over the track duration \u2014 the real payload. An encoder\u2019s declared bitrate can differ, and both are shown so you can see where they disagree.',
      },
      {
        q: 'What does the full read add?',
        a: 'Pixel format, pixel aspect ratio, colour information, subtitle and attachment streams, chapters, and every container tag \u2014 none of which are in the box table.',
      },
      {
        q: 'Why would I need this?',
        a: 'When a tool refuses a file \u2014 a lossless merge needs two clips to match spec \u2014 this readout shows which field differs. And when you need to describe a file precisely: a frame count, a profile, a real bitrate.',
      },
      { q: 'Are my files uploaded?', a: 'No. Everything runs in your browser. Your video never leaves your device.' },
    ],
  },
  'video-compare': {
    title: 'Video Compare - Play Two Videos Side by Side, Frame-Locked | Paimon Tools',
    description:
      'Compare two videos in your browser: side by side, swipe divider, difference, overlay or blink A/B \u2014 with the frames locked so both sides always show the same one. PSNR, mean difference and the share of pixels that changed are measured live. No ffmpeg, no upload.',
    path: 'video-compare',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Video Compare - play two videos side by side, frame-locked, with a difference view',
    h1: 'Video Compare - Two Clips, One Frame at a Time',
    breadcrumb: 'Video / Video Compare',
    bodyHtml: `<h2>Video Compare - Watch Two Clips Against Each Other</h2>
<p>Drop two videos and they play together on one canvas: <strong>side by side</strong>, through a <strong>swipe divider</strong>, as a <strong>difference image</strong>, as an <strong>overlay</strong>, or as a <strong>blink A/B</strong> flip. Both sides always show the same frame \u2014 that is the whole point, and it is harder than it sounds: two video elements playing next to each other drift by up to a frame (measured here: mean 23 ms, max 33 ms). This tool keeps every clip decoded separately but paints one canvas, and only repaints when the decoders agree on the frame. Measured alignment error: 0.00000 s.</p>
<p>It is the natural companion to the rest of the suite: the <a href="video-compress/">Compressor</a>, <a href="video-resize/">Resizer</a>, <a href="video-fps/">FPS Reducer</a> and <a href="video-mute/">Muter</a> all produce a new file, and this is where you see what that cost. Everything runs on your device \u2014 no ffmpeg, no core download, no upload.</p>
<h2>How to Use</h2>
<ol>
  <li>Drop two videos (up to four clips)</li>
  <li>Pick a view \u2014 side by side, swipe, difference, overlay or blink</li>
  <li>Scrub, play, or step one frame at a time with the arrow keys</li>
  <li>Loop a two-second slice to stare at one artifact</li>
  <li>Read the numbers: PSNR, mean difference, and the share of pixels that changed</li>
  <li>Save the composited frame as a PNG if you need to show someone</li>
</ol>
<h2>Features</h2>
<ul>
  <li><strong>Frame-locked playback</strong> \u2014 the canvas repaints only when every decoder is on the same frame, so a difference you spot is a real difference, not a timing artifact. Presentation follows the slowest clip; the pairing never drifts</li>
  <li><strong>Five views, one clock</strong> \u2014 side by side, swipe divider, difference composite, adjustable overlay, and blink A/B</li>
  <li><strong>Measured, not vibes</strong> \u2014 live PSNR in dB with a plain-language verdict, mean absolute difference, and the percentage of pixels that changed</li>
  <li><strong>Worst PSNR per slice</strong> \u2014 a timeline of the weakest moment in each slice, so damage has a location instead of an average</li>
  <li><strong>Offset detection</strong> \u2014 two recordings of the same thing are rarely aligned; the tool searches for the offset where the frames match best</li>
  <li><strong>Per-clip specs</strong> \u2014 codec, profile, resolution, frame rate, frame count and bitrate for each side, read instantly from the file's own index box</li>
  <li><strong>Frame stepping and 2-second loop</strong> \u2014 inspect one frame, or watch a short slice repeat</li>
  <li><strong>Snapshot</strong> \u2014 save the composited view as a PNG</li>
  <li>100% client-side and <strong>wasm-free</strong> \u2014 nothing is uploaded, and no ffmpeg core is downloaded</li>
</ul>
<h2>FAQs</h2>
<p><strong>Why do my two videos not line up perfectly in other players?</strong> Because two video elements are decoded and presented independently, and their clocks drift \u2014 measured here at a mean of 23 ms and up to 33 ms, roughly one frame at 30fps. This tool sidesteps that by gating every repaint on all decoders being on the same frame.</p>
<p><strong>What is PSNR and should I trust it?</strong> Peak signal-to-noise ratio compares two frames pixel by pixel and reports the difference in decibels \u2014 higher is closer. It is a real, standard measurement, and it is a blunt one: it tracks overall pixel error, not what your eye cares about. Use it to find where quality dropped, then look at the frame yourself. It is not SSIM.</p>
<p><strong>Does the difference view mean my encode is broken?</strong> No. Any re-encode changes pixels; the question is where and how much. Bright areas in the difference view are where the encoder spent the least. Set the compression target lower and watch which regions light up first.</p>
<p><strong>Why does playback sometimes look slower with two clips?</strong> The canvas only paints when both decoders are ready, so it follows the slowest one. That is the trade for a guaranteed identical frame on both sides \u2014 and the tool shows how many frame pairs were drawn versus held back.</p>
<p><strong>What if my clips have different frame rates?</strong> The tool pairs by frame index when the rates match, and by time when they do not \u2014 and it says which rule is in use, so you always know what you are looking at.</p>
<p><strong>Which files can it play?</strong> Whatever your browser can decode. HEVC in Chrome, ProRes, and some MKV files are not supported by the built-in player, and the tool will name the file it could not open instead of showing a black pane.</p>
<p><strong>Are my files uploaded?</strong> No. Everything runs in your browser. Your videos never leave your device, and no ffmpeg core is downloaded for this tool.</p>
<p><strong>Related:</strong> <a href="video-metadata/">Video Metadata</a> \u2014 the full spec readout, <a href="video-compress/">Video Compressor</a> \u2014 make the file you are about to compare, and <a href="video-frame-grabber/">Video Frame Grabber</a> \u2014 pull a single frame out.</p>
<p><a href="../">\u2190 Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Why do two videos not line up perfectly in other players?',
        a: 'Two video elements are decoded and presented independently, so their clocks drift \u2014 measured here at a mean of 23 ms and up to 33 ms, about one frame at 30fps. This tool gates every repaint on all decoders being on the same frame, giving a measured alignment error of 0.00000 s.',
      },
      {
        q: 'What is PSNR and should I trust it?',
        a: 'Peak signal-to-noise ratio compares two frames pixel by pixel and reports the difference in decibels \u2014 higher is closer. It is a real standard measurement and a blunt one: it tracks pixel error, not what your eye cares about. Use it to find where quality dropped, then look at the frame yourself. It is not SSIM.',
      },
      {
        q: 'Does the difference view mean my encode is broken?',
        a: 'No. Any re-encode changes pixels; the question is where and how much. Bright areas are where the encoder spent the least, so lower the target and watch which regions light up first.',
      },
      {
        q: 'Why does playback look slower with two clips?',
        a: 'The canvas paints only when both decoders are ready, so presentation follows the slowest clip. That is the trade for a guaranteed identical frame on both sides, and the tool reports how many frame pairs were drawn versus held back.',
      },
      {
        q: 'What if my clips have different frame rates?',
        a: 'It pairs by frame index when the rates match and by time when they do not \u2014 and it says which rule is active, so you always know what you are comparing.',
      },
      {
        q: 'Which files can it play?',
        a: 'Whatever your browser can decode. HEVC in Chrome, ProRes and some MKV files are outside the built-in player; the tool names the file it could not open instead of showing a black pane.',
      },
      {
        q: 'Are my files uploaded?',
        a: 'No. Everything runs in your browser. Your videos never leave your device, and no ffmpeg core is downloaded for this tool.',
      },
    ],
  },
  'video-resize': {
    title: 'Video Resizer - Reduce Video Resolution Online (720p, 480p) | Paimon Tools',
    description:
      'Downscale a video to 1080p, 720p, 480p or 360p in your browser, free — great for shrinking a clip to fit a size limit. Re-encodes on your device, never uploaded, with an honest size and time estimate before you start.',
    path: 'video-resize',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Video Resizer - reduce a video\u2019s resolution to 720p or 480p in your browser',
    h1: 'Video Resizer - Reduce Video Resolution',
    breadcrumb: 'Video / Video Resizer',
    bodyHtml: `<h2>Video Resizer - Downscale a Video\u2019s Resolution</h2>
<p>Shrink a video by lowering its resolution — 1080p, 720p, 480p or 360p — entirely in your browser. This is the tool to reach for when a clip is too big to send: drop it in, pick a resolution, and export a much smaller MP4. Unlike our other video tools, changing resolution means the picture has to be <strong>decoded and re-encoded</strong>, so it runs on your device via ffmpeg.wasm and takes noticeably longer than a trim or a mute. The tool tells you the estimated output size and time before you commit.</p>
<h2>How to Use</h2>
<ol>
  <li>Drop an MP4/MOV video (or click to browse)</li>
  <li>Pick a resolution — the output dimensions are shown as you choose</li>
  <li>Pick a quality mode: Balanced (recommended), Smallest, or High quality</li>
  <li>Check the estimated output size and time, then click "Resize"</li>
  <li>Preview the result and download it</li>
</ol>
<h2>Features</h2>
<ul>
  <li><strong>Real resolution downscaling</strong> — 1080p, 720p, 480p and 360p presets that keep the source aspect ratio (vertical video included)</li>
  <li><strong>Three quality modes</strong> — Balanced, Smallest, or High quality, mapping to sensible H.264 settings</li>
  <li><strong>Never upscales</strong> — presets larger than your source are disabled, so the picture can only get sharper, never blurrier</li>
  <li><strong>Honest estimates</strong> — estimated output size and encoding time before you start, with a progress bar and time remaining</li>
  <li><strong>Audio preserved</strong> — AAC tracks are copied untouched; other formats are converted to AAC</li>
  <li>Web-optimised output (faststart) and 100% client-side — your video is never uploaded</li>
</ul>
<h2>FAQs</h2>
<p><strong>Does this reduce the file size?</strong> Almost always, and often dramatically — a lower resolution means far less picture data to store. The exact saving depends on the footage and on the quality mode you pick.</p>
<p><strong>Is it lossless?</strong> No, and no tool can be: changing the resolution requires re-encoding the picture. Our <a href="video-slice/">Video Slicer</a>, <a href="video-mute/">Video Muter</a>, and <a href="video-merge/">Video Merger</a> keep video lossless because they only remux streams.</p>
<p><strong>Will it upscale my video?</strong> No. Resolution options larger than your source are disabled, so a small video never gets blown up.</p>
<p><strong>Why is it slower than your other video tools?</strong> Because it re-encodes every frame rather than copying streams. Browsers on GitHub Pages can\u2019t use multi-threaded WebAssembly, so the encoder is single-threaded. On a normal laptop it usually takes a small multiple of the clip length — the tool shows you the estimate up front.</p>
<p><strong>What happens to the audio?</strong> It is kept. An AAC audio track is copied as-is; anything else is converted to AAC so it fits the MP4 container.</p>
<p><strong>Are my files uploaded?</strong> No. Everything runs locally in your browser. Your video never leaves your device.</p>
<p><strong>Related:</strong> <a href="video-slice/">Video Slicer</a> — cut it shorter first, <a href="video-mute/">Video Muter</a> — drop the sound, and <a href="video-audio-extract/">Video Audio Extractor</a> — pull the audio out.</p>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Does this reduce the file size?',
        a: 'Almost always, and often dramatically — a lower resolution means far less picture data to store. The exact saving depends on the footage and the quality mode you pick.',
      },
      {
        q: 'Is it lossless?',
        a: 'No, and no tool can be: changing the resolution requires re-encoding the picture. Our Video Slicer, Video Muter and Video Merger keep video lossless because they only remux streams.',
      },
      {
        q: 'Will it upscale my video?',
        a: 'No. Resolution options larger than your source are disabled, so a small video never gets blown up.',
      },
      {
        q: 'Why is it slower than your other video tools?',
        a: 'Because it re-encodes every frame rather than copying streams. Browsers on GitHub Pages cannot use multi-threaded WebAssembly, so the encoder is single-threaded — the tool shows a time estimate before you start.',
      },
      {
        q: 'What happens to the audio?',
        a: 'It is kept. An AAC track is copied as-is; anything else is converted to AAC so it fits the MP4 container.',
      },
      {
        q: 'Are my files uploaded?',
        a: 'No. Everything runs locally in your browser. Your video never leaves your device.',
      },
    ],
  },
  'image-to-video': {
    title: 'Image to Video - Add Music to a Photo Online | Paimon Tools',
    description:
      'Turn a photo plus a music track into an MP4 in your browser, free. Pick resolution (including vertical for Reels and Shorts), framing and frame rate, then download the video. Upright photos even with EXIF rotation. 100% client-side, nothing uploaded.',
    path: 'image-to-video',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Image to Video - turn a photo and an audio track into an MP4 in your browser',
    h1: 'Image to Video - Turn a Photo and Music into a Video',
    breadcrumb: 'Video / Image to Video',
    bodyHtml: `<h2>Image to Video - Put Music Behind a Photo</h2>
<p>Drop in a photo and an audio track, and get an MP4 back where the picture stays on screen for the whole song. Everything happens in your browser — no upload, no account, no watermark. Useful for cover-art videos, lyric backgrounds, a still frame with a voice-over, or just getting a picture onto a platform that only accepts video.</p>
<h2>How to Use</h2>
<ol>
  <li>Drop a photo (PNG, JPEG, WebP, GIF…) or click to browse</li>
  <li>Drop an audio track (MP3, M4A, WAV, Opus…) — its length sets the video length</li>
  <li>Choose a resolution: 1080p, 720p, 480p, or vertical for Reels/Shorts</li>
  <li>Choose framing — <strong>Fit</strong> shows the whole photo with bars, <strong>Fill</strong> crops it to the edges</li>
  <li>Pick a frame rate, check the size and time estimate, then create</li>
  <li>Preview the result and download it</li>
</ol>
<h2>Features</h2>
<ul>
  <li><strong>The whole photo stays visible</strong> — pick Fit (letterboxed, nothing cropped) or Fill (edge to edge)</li>
  <li><strong>Vertical presets</strong> for TikTok, Reels and Shorts, plus standard landscape sizes</li>
  <li><strong>Photos come out upright</strong> — EXIF rotation from phone cameras is applied, so a portrait shot is not sideways</li>
  <li><strong>Choose your frame rate</strong> — a still image doesn't need 30fps, and a lower rate is 5-21x faster with the same file size and the same picture</li>
  <li>Audio is kept untouched when it is already AAC; other formats are converted</li>
  <li>MP4 (H.264 + AAC) with faststart — plays everywhere, 100% client-side</li>
</ul>
<h2>FAQs</h2>
<p><strong>How long is the video?</strong> Exactly as long as the audio track. Drop a 3-minute song, get a 3-minute video.</p>
<p><strong>Can I add music to a photo for free?</strong> Yes — no account, no watermark, no upload. It runs on your device.</p>
<p><strong>Will my photo come out sideways?</strong> No. Phone cameras often store a rotation tag instead of rotating the pixels; that tag is applied here, so the video matches what you see in your photo app.</p>
<p><strong>Can I use an iPhone HEIC photo?</strong> In Safari, yes — the browser decodes it. In Chrome and Firefox, HEIC is not decodable, so export the photo as JPEG or PNG first. The tool tells you if it can't read a file.</p>
<p><strong>Why is the frame rate an option, and why is it so low by default?</strong> The picture never changes, so extra frames carry no information — they only cost encoding time. Measured on a still image at 1080p: 30fps took 103 seconds for a 30-second video, while 5fps took 18 seconds and 1fps took 5 seconds, all producing roughly the same file size.</p>
<p><strong>Can it animate the photo (zoom, pan, motion)?</strong> No — this tool keeps the image still for the length of the audio. Motion effects are not supported.</p>
<p><strong>Are my files uploaded?</strong> No. Everything runs locally in your browser via ffmpeg.wasm. Your photo and audio never leave your device.</p>
<p><strong>Related:</strong> <a href="video-resize/">Video Resizer</a> — shrink the result, <a href="video-audio-mix/">Video Audio Mixer</a> — swap the sound on an existing video, and <a href="video-frame-grabber/">Video Frame Grabber</a> — pull a frame out of a video.</p>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'How long is the video?',
        a: 'Exactly as long as the audio track. Drop a 3-minute song and you get a 3-minute video.',
      },
      {
        q: 'Can I add music to a photo for free?',
        a: 'Yes — no account, no watermark, no upload. It runs entirely on your device.',
      },
      {
        q: 'Will my photo come out sideways?',
        a: 'No. Phone cameras often store a rotation tag instead of rotating the pixels; that tag is applied here, so the video matches what you see in your photo app.',
      },
      {
        q: 'Can I use an iPhone HEIC photo?',
        a: 'In Safari, yes — the browser decodes it. In Chrome and Firefox HEIC cannot be decoded, so export the photo as JPEG or PNG first. The tool tells you if it cannot read a file.',
      },
      {
        q: 'Why is the frame rate an option, and why is it so low by default?',
        a: 'The picture never changes, so extra frames carry no information — they only cost encoding time. Measured on a still image at 1080p: 30fps took 103 seconds for a 30-second video, while 5fps took 18 seconds and 1fps took 5 seconds, at roughly the same file size.',
      },
      {
        q: 'Can it animate the photo (zoom, pan, motion)?',
        a: 'No — this tool holds the image still for the length of the audio. Motion effects are not supported.',
      },
      {
        q: 'What resolutions can I pick?',
        a: '1080p, 720p and 480p landscape, plus 1080p and 720p vertical for TikTok, Reels and Shorts.',
      },
      {
        q: 'Are my files uploaded?',
        a: 'No. Everything runs locally in your browser via ffmpeg.wasm. Your photo and audio never leave your device.',
      },
    ],
  },
  'music-video': {
    title: 'Music Video Builder - Loop a Cover + Playlist | Paimon Tools',
    description:
      'Turn a looping cover video plus a playlist of songs into one MP4 in your browser, and get a ready-to-paste YouTube chapter list so every track shows up on the progress bar. The cover is never re-encoded. 100% client-side, nothing uploaded.',
    path: 'music-video',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Music Video Builder - a cover video looped under a playlist of songs',
    h1: 'Music Video Builder - Turn a Playlist into One Music Video',
    breadcrumb: 'Video / Music Video Builder',
    bodyHtml: `<h2>Music Video Builder - One Cover, Many Songs, One File</h2>
<p>Drop a cover video and a folder of music, and get a single MP4 back: the cover loops underneath while your tracks play in order, cut to the exact length of the playlist. Alongside the video you get a <strong>chapter list ready to paste into the YouTube description</strong>, so each song appears on the progress bar as its own segment. Nothing is uploaded — the whole job runs in your browser.</p>
<h2>How to Use</h2>
<ol>
  <li>Drop your cover video — the clip that plays on repeat (MP4/H.264 works best)</li>
  <li>Drop your music files — select several at once, or add them in batches</li>
  <li>Arrange the order with the ▲▼ buttons; each row shows the timestamp it will get</li>
  <li>Pick the audio quality, check the size estimate, then build</li>
  <li>Copy the chapter list into your YouTube description at upload time</li>
  <li>Preview the music video and download it</li>
</ol>
<h2>Features</h2>
<ul>
  <li><strong>The cover is never re-encoded.</strong> It is copied and repeated, so looping costs no quality and almost no time — a long music video builds in seconds, not minutes</li>
  <li><strong>Mixed audio formats are fine.</strong> MP3, M4A, WAV, Opus and FLAC can sit in the same playlist; each is normalised before being joined</li>
  <li><strong>Chapter list generated from your playlist</strong>, formatted to YouTube's rules, with a Copy button</li>
  <li><strong>Chapters embedded in the MP4 too</strong>, so VLC and other local players show the track markers</li>
  <li><strong>Live warnings</strong> if YouTube would ignore part of your list — too few chapters, or a track under 10 seconds</li>
  <li>MP4 (H.264 + AAC, faststart), 100% client-side</li>
</ul>
<h2>FAQs</h2>
<p><strong>How do I get chapters on YouTube?</strong> Paste the generated list into your video's description in YouTube Studio. YouTube reads chapters from the description only — it does not read chapter data embedded in the file.</p>
<p><strong>Why won't YouTube show my chapters?</strong> YouTube ignores a chapter list unless all four rules hold: the first timestamp is 00:00, there are at least three entries, they are in ascending order, and every chapter lasts at least 10 seconds. When a rule fails you get no error — the list just does nothing. This tool checks your playlist against those rules before you upload.</p>
<p><strong>Does YouTube recognise the chapters stored in the MP4?</strong> No. Embedded chapters are useful in VLC and other local players, but YouTube's chapter feature only ever reads the description.</p>
<p><strong>Is the cover video re-encoded?</strong> No. The video stream is copied, so the picture is byte-for-byte the same as your original file. Only the audio is re-encoded, because a playlist routinely mixes formats that cannot be joined otherwise.</p>
<p><strong>What audio formats can I use?</strong> MP3, M4A/AAC, WAV, Opus, OGG and FLAC — mixed freely in one playlist.</p>
<p><strong>How big will the file be?</strong> The video is copied, so the size is roughly your cover's bitrate multiplied by the total length. A 4-minute playlist under a 3 Mbit/s cover lands near 90 MB; a 40-minute one would be around 10x that — so the tool shows the length, the projected output size and the memory it needs while building, before you commit to anything. Shrinking the cover first with <a href="video-resize/">Video Resizer</a> is the cheapest way to bring it down.</p>
<p><strong>Can I use any music?</strong> Only music you have the rights to. If you upload copyrighted songs, YouTube's Content ID may claim the video — which can mean ads on it, muting, or blocking in some countries — and that is outside any tool's control. Your own music or royalty-free tracks avoid the issue entirely.</p>
<p><strong>My cover's loop looks jumpy.</strong> That is the cover clip, not the tool: if the first and last frames do not match, every repeat shows a visible jump. Trim a clean loop with <a href="video-slice/">Video Slicer</a> first.</p>
<p><strong>Are my files uploaded?</strong> No. Everything runs locally in your browser via ffmpeg.wasm. Your video and music never leave your device.</p>
<p><strong>Related:</strong> <a href="image-to-video/">Image to Video</a> — one photo instead of a cover clip, <a href="video-resize/">Video Resizer</a> — shrink the result, <a href="video-slice/">Video Slicer</a> — cut a clean loop first.</p>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'How do I get chapters on YouTube?',
        a: 'Paste the list this tool generates into your video description in YouTube Studio. YouTube only reads chapters from the description — it does not read chapter data embedded in the file.',
      },
      {
        q: "Why won't YouTube show my chapters?",
        a: 'YouTube silently ignores a chapter list unless all four rules hold: the first timestamp is 00:00, there are at least three entries, they are in ascending order, and each chapter lasts at least 10 seconds. This tool checks your playlist against those rules before you upload.',
      },
      {
        q: 'Does YouTube recognise the chapters stored inside the MP4?',
        a: "No. Embedded chapters are useful in VLC and other local players, but YouTube's chapter feature only ever reads the description text.",
      },
      {
        q: 'Is the cover video re-encoded?',
        a: 'No. The video stream is copied, so the picture is identical to your original file. Only the audio is re-encoded, because a playlist routinely mixes formats that cannot be joined any other way.',
      },
      {
        q: 'What audio formats can I use?',
        a: 'MP3, M4A/AAC, WAV, Opus, OGG and FLAC — mixed freely in one playlist.',
      },
      {
        q: 'How big will the file be?',
        a: "The video is copied, so the size is roughly your cover's bitrate multiplied by the total length. A 4-minute playlist under a 3 Mbit/s cover lands near 90 MB. Shrinking the cover first with Video Resizer is the cheapest fix.",
      },
      {
        q: 'Can I use any music?',
        a: "Only music you have the rights to. Uploading copyrighted songs can trigger a Content ID claim — ads on the video, muting, or blocking in some countries — which is outside any tool's control. Your own music or royalty-free tracks avoid the issue.",
      },
      {
        q: 'My cover loop looks jumpy.',
        a: 'That is the cover clip rather than the tool: if its first and last frames do not match, each repeat shows a visible jump. Trim a clean loop with Video Slicer first.',
      },
      {
        q: 'Are my files uploaded?',
        a: 'No. Everything runs locally in your browser via ffmpeg.wasm. Your video and music never leave your device.',
      },
    ],
  },
  'image-resize': {
    title: 'Image Resizer - Resize Photos by Megapixels or Width, In Your Browser | Paimon Tools',
    description:
      'Resize one image or a whole batch by megapixels (48 MP to 8 MP) or by an exact width — JPEG, PNG or WebP out, EXIF rotation fixed, never upscaled. No upload, no ffmpeg: the picture is scaled in your browser.',
    path: 'image-resize',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Image Resizer - resize photos by megapixels in your browser',
    h1: 'Image Resizer - Resize Photos by Megapixels or Width',
    breadcrumb: 'Image / Image Resizer',
    keywords: [
      'resize image',
      'resize photo online',
      'image resizer',
      'megapixels to pixels',
      'resize to 8 MP',
      'batch image resize',
      'shrink image file size',
      'convert image to webp',
      'reduce image resolution',
      'set image width',
      'resize photo without uploading',
    ],
    preloads: [],
    bodyHtml: `<h2>Image Resizer - Resize Photos by Megapixels or Width</h2>
<p>Drop one image or a hundred and resize them all in this tab. Set the target in <strong>megapixels</strong> (this photo is 48 MP, I need 8) or as an <strong>exact width</strong>, and every file keeps its own aspect ratio. Your pictures are never uploaded — decoding, scaling and encoding all happen on your device, with no ffmpeg and no server involved.</p>
<h2>How to use it</h2>
<ol>
  <li>Drop your images, or click to browse — batch as many as you like</li>
  <li>Pick the target: <strong>Megapixels</strong> (with one-tap presets) or <strong>Exact width</strong></li>
  <li>Choose the output format — keep it, or convert to JPEG, PNG or WebP</li>
  <li>Hit "Resize" — each result shows the before and after size, and saves in one click</li>
</ol>
<h2>Why megapixels</h2>
<p>Megapixels is how photos actually get described — "12 MP camera", "48 MP sensor". Working in MP keeps the aspect ratio for you: ask for 8 MP from a 4:3 photo and you get 3265×2449, from a 16:9 photo you get 3771×2121. Dimensions have to land on whole pixels, so the result is a fraction under the number you asked for, and each row shows the exact size it will get rather than an approximation.</p>
<h2>Formats and what they cost you</h2>
<ul>
  <li><strong>PNG</strong> — lossless pixels, keeps transparency. Always the bigger file.</li>
  <li><strong>JPEG</strong> — no transparency (transparent areas are filled white), and lossy at any quality below 100%. Best for photos.</li>
  <li><strong>WebP</strong> — smaller than JPEG at the same quality, and keeps transparency.</li>
  <li><strong>Keep format</strong> — stays in whatever you dropped, so a PNG stays a PNG.</li>
</ul>
<p>Resizing an image is <strong>not the same as trimming a video catalog</strong>: there is no stream copy here. Re-encoding is unavoidable when pixels are resampled, so the tool states it plainly instead of pretending otherwise. PNG output is lossless; JPEG and WebP are not, at any quality below 100%.</p>
<h2>Features</h2>
<ul>
  <li><strong>By megapixels or exact width</strong> — never upscaled, presets bigger than your source are disabled</li>
  <li><strong>Batch</strong> — many images at once, all to the same target, each result saved individually or all together</li>
  <li><strong>EXIF rotation honoured</strong> — a phone photo taken sideways comes out upright</li>
  <li><strong>Halving downscale</strong> — big reductions are done in steps rather than one jump, so edges stay clean instead of jagged</li>
  <li><strong>Honest per-file numbers</strong> — source size → output size, source MP → target MP</li>
  <li>100% client-side — no upload, no ffmpeg, nothing sent anywhere</li>
</ul>
<h2>FAQs</h2>
<p><strong>Does it upload my photos?</strong> No. Everything happens in this tab; the pictures never leave your device.</p>
<p><strong>Why is the result slightly under the MP I asked for?</strong> Sizes have to be whole pixels. Ask for 8 MP and you get the nearest dimensions that keep the aspect ratio, which lands a hair under — the exact size is shown on every row.</p>
<p><strong>Does it make my photo bigger?</strong> Never. If the target is larger than the source, the tool leaves the size alone and says so rather than inventing pixels.</p>
<p><strong>Will resizing make my image lossy?</strong> PNG output is lossless. JPEG and WebP re-encode, so they are lossy at any quality below 100% — unavoidable when pixels are resampled.</p>
<p><strong>Can it open HEIC from an iPhone?</strong> Only where the browser has a HEIC decoder (Safari). Desktop Chrome and Firefox cannot decode HEIC at all, and the tool says which file it could not read instead of failing silently.</p>
<p><strong>Anything that will not work?</strong> Images past 16384 pixels on a side, or with an absurd pixel count, are refused up front — that is a hard browser canvas limit, not a choice of this tool.</p>
<p><strong>Related:</strong> <a href="video-frame-grabber/">Video Frame Grabber</a> — pull a still out of a video first, <a href="video-resize/">Video Resizer</a> — the same idea for video, <a href="image-to-video/">Image to Video</a> — turn a resized photo into a video.</p>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Does it upload my photos?',
        a: 'No. Everything happens in this tab: the images are decoded, scaled and encoded on your device and never leave it.',
      },
      {
        q: 'Why is the result slightly under the megapixels I asked for?',
        a: 'Sizes have to be whole pixels. Ask for 8 MP and you get the nearest dimensions that keep the aspect ratio, which lands a fraction under. The exact size is shown on each row before you run it.',
      },
      {
        q: 'Can it make my photo bigger?',
        a: 'No. If the target is larger than the source, the tool leaves the size alone and tells you, rather than inventing pixels.',
      },
      {
        q: 'Will resizing make my image lossy?',
        a: 'PNG output is lossless and keeps transparency. JPEG and WebP re-encode, so they are lossy at any quality below 100% — unavoidable when pixels are resampled.',
      },
      {
        q: 'Can it open HEIC photos from an iPhone?',
        a: 'Only in browsers that have a HEIC decoder, which in practice means Safari. Desktop Chrome and Firefox cannot decode HEIC at all; the tool names the file it could not read rather than failing quietly.',
      },
      {
        q: 'Is there a size limit?',
        a: 'A browser canvas cannot go past 16384 pixels on a side, and very high pixel counts run the tab out of memory, so images beyond that are refused up front with the reason.',
      },
      {
        q: 'Which formats can it write?',
        a: 'JPEG, PNG and WebP everywhere. AVIF is offered only when the browser can genuinely write it — Chrome accepts the request and silently hands back a PNG, so the tool asks the browser with a test encode first and checks the result.',
      },
    ],
  },
  'audio-slice': {
    title: 'Audio Slicer - Cut or Split an MP3, WAV or FLAC in Your Browser | Paimon Tools',
    description:
      'Cut a clip out of any audio file, or split a song into equal parts. A lossless cut copies the samples untouched (MP3 snaps to a 26 ms frame, WAV is sample-exact); an exact cut lands on the millisecond. MP3, WAV, M4A, FLAC, Opus and Ogg out — no upload, all in your browser.',
    path: 'audio-slice',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools Audio Slicer - cut and split audio in your browser',
    h1: 'Audio Slicer - Cut a Clip or Split an Audio File',
    breadcrumb: 'Audio / Audio Slicer',
    keywords: [
      'cut mp3',
      'trim audio',
      'audio cutter',
      'audio trimmer online',
      'split mp3 into parts',
      'mp3 cutter',
      'song cutter',
      'trim wav',
      'flac cutter',
      'cut music without uploading',
      'lossless audio cut',
      'fade in fade out audio',
      'split audio into equal parts',
      'ringtone from a song',
      'remove a section of audio',
    ],
    preloads: [],
    bodyHtml: `<h2>Audio Slicer - Cut a Clip or Split an Audio File</h2>
<p>Drop an MP3, WAV, M4A, FLAC, OGG or Opus file and take a piece out of it — or split the whole thing into equal parts. You get a waveform you can drag on, a lossless cut that leaves the audio untouched, and an exact cut that lands on the millisecond. Nothing is uploaded: the file is read in this tab.</p>
<h2>How to use it</h2>
<ol>
  <li>Drop your audio file, or click to browse</li>
  <li>Drag the two handles on the waveform, type a time, or play until you hear the spot and hit <strong>Set A / Set B</strong></li>
  <li>Pick what the cut costs you: <strong>Lossless cut</strong> (no re-encode) or <strong>Exact cut</strong> (lands on the millisecond)</li>
  <li>Choose an output format if you want one, add a fade, then cut</li>
  <li>For equal parts, switch to <strong>Split</strong>, choose 2–30 parts, and split once</li>
</ol>
<h2>Lossless cut vs exact cut</h2>
<p>Audio has no keyframes, so a lossless cut is far tighter than a lossless video cut — but it is still not free. Measured on this engine, with a cut asked to start at 2.000 s:</p>
<ul>
  <li><strong>Lossless cut</strong> — no audio is re-encoded, so the samples come out <em>bit-identical</em> to the source. The cut point snaps to the codec's frame: about <strong>26 ms</strong> on MP3, 21 ms on AAC, 20 ms on Opus. On WAV and FLAC the cut is sample-exact. This is the default.</li>
  <li><strong>Exact cut</strong> — lands exactly on the times you typed and produces exactly that length, but the audio is encoded again, so a lossy source loses one generation. Use it when the millisecond matters.</li>
</ul>
<p>If your source is already lossless (WAV or FLAC), the exact cut costs you nothing and is used automatically — re-encoding FLAC is lossless, so there is no reason to accept a frame-boundary cut.</p>
<h2>Splitting into equal parts</h2>
<p>Split uses a single pass through the file so the parts tile it exactly — no frame is dropped or repeated where two parts meet, which is what makes them rejoin cleanly later. Parts are numbered <code>track-part-1-of-4.mp3</code> so they sort back into order.</p>
<h2>Formats</h2>
<ul>
  <li><strong>MP3</strong> — universal, lossy. Best when the target device is fussy.</li>
  <li><strong>WAV</strong> — uncompressed PCM, lossless. Big files.</li>
  <li><strong>FLAC</strong> — lossless and about 40% smaller than WAV.</li>
  <li><strong>M4A (AAC)</strong> — the phone-friendly lossy format.</li>
  <li><strong>Opus / Ogg</strong> — small, modern, great for speech.</li>
</ul>
<h2>FAQs</h2>
<p><strong>Is my audio uploaded anywhere?</strong> No. It is read in your browser and never leaves your device.</p>
<p><strong>Does "lossless cut" mean zero quality loss?</strong> Yes — the samples are copied byte for byte, so there is no quality loss at all. The trade-off is where the cut can land: on an MP3 the nearest frame, which can be up to 26 ms away from the time you asked for.</p>
<p><strong>Why does my cut start a tiny bit late?</strong> That is the frame boundary in lossless mode. Pick <strong>Exact cut</strong> if you need the precise millisecond; it re-encodes to get there.</p>
<p><strong>Can I split a song into equal parts?</strong> Yes — 2 to 30 parts, in one pass, at the exact boundaries.</p>
<p><strong>Can I fade in or out?</strong> Yes, and a fade means the audio is re-encoded — a filter cannot be stream-copied. The tool tells you when that happens.</p>
<p><strong>Can it make a ringtone?</strong> Cut the section you want and save it. Exporting to a phone-specific ringtone container is not supported, but MP3 and M4A both work on Android and iPhone.</p>
<p><strong>Related:</strong> <a href="video-audio-extract/">Video Audio Extractor</a> — pull the audio out of a video first, <a href="video-audio-mix/">Video Audio Mixer</a> — put a cut track back under a video, <a href="music-video/">Music Video Builder</a> — loop a cover under a playlist.</p>
<p><a href="../">← Back to all Paimon Tools</a></p>`,
    faq: [
      {
        q: 'Is my audio uploaded anywhere?',
        a: 'No. Your file is read in the browser tab and never leaves your device.',
      },
      {
        q: 'Does a lossless cut lose any quality?',
        a: 'None at all — the samples are copied byte for byte, with no re-encode. What you trade is precision: the cut snaps to the codec frame, which is about 26 ms on MP3, 21 ms on AAC and 20 ms on Opus. WAV and FLAC are sample-exact.',
      },
      {
        q: 'Why does my cut start slightly late (or early)?',
        a: 'That is the frame boundary of lossless mode. Choose "Exact cut" to land precisely on the time you typed — it re-encodes the audio to get there.',
      },
      {
        q: 'Can I split a file into equal parts?',
        a: 'Yes, 2 to 30 parts. The split is done in a single pass so parts tile the source exactly and rejoin without a dropped or duplicated frame.',
      },
      {
        q: 'Will cutting make my MP3 worse?',
        a: 'Not in lossless mode — the bitstream is copied untouched. In exact mode the audio is encoded again, so an MP3 loses one generation, which is why lossless is the default.',
      },
      {
        q: 'Which formats can it read and write?',
        a: 'Reads MP3, WAV, M4A/AAC, FLAC, OGG/Vorbis and Opus (plus a few more ffmpeg knows). Writes MP3, WAV, FLAC, M4A, Opus and Ogg, or keeps the source format.',
      },
      {
        q: 'Can I add a fade in or fade out?',
        a: 'Yes, up to 3 seconds each. A fade is a filter, so the audio is re-encoded — the tool says so before you run it.',
      },
      { q: 'Does it work on iPhone voice memos?', a: 'Yes — .m4a from a phone is read and cut normally.' },
    ],
  },
  404: {
    title: 'Page Not Found - Paimon Tools',
    description:
      'The page you are looking for does not exist. Browse our free JSON, CSV and Excel conversion tools, code playground, and developer utilities.',
    path: '404',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Paimon Tools - page not found',
    h1: 'Page Not Found (404)',
    breadcrumb: 'Error / 404',
    bodyHtml: `<h2>Page Not Found (404)</h2>
<p>The page or tool you are looking for does not exist. It may have been moved or the URL might be incorrect.</p>
<h2>Browse our free tools</h2>
<ul>
  <li><a href="../">Home - all Paimon Tools</a></li>
  <li><a href="../json-to-csv/">JSON to CSV Converter</a></li>
  <li><a href="../csv-to-json/">CSV to JSON Converter</a></li>
  <li><a href="../json-to-excel/">JSON to Excel (.xlsx)</a></li>
  <li><a href="../excel-to-json/">Excel to JSON</a></li>
  <li><a href="../code/">Code Playground</a></li>
  <li><a href="../diff-tool/">Diff Tool</a></li>
  <li><a href="../combine-files/">Combine Files</a></li>
</ul>
<p>Or <a href="../">return to the homepage</a>.</p>`,
  },
}

/**
 * Build BreadcrumbList JSON-LD for a tool page.
 */
export function breadcrumbLdFor(toolId) {
  const items = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Paimon Tools',
      item: `${SITE_URL}/`,
    },
  ]

  if (toolId && TOOL_SEO[toolId]) {
    const seo = TOOL_SEO[toolId]
    const parts = seo.breadcrumb.split(' / ')
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: parts[0],
      // Link position 2 to the nearest actual page:
      // "Playground" → /code/, everything else → home
      item: parts[0].toLowerCase() === 'playground' ? `${SITE_URL}/code/` : `${SITE_URL}/`,
    })
    items.push({
      '@type': 'ListItem',
      position: 3,
      name: seo.h1,
      item: `${SITE_URL}/${seo.path}/`,
    })
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items,
  }
}

/**
 * Build FAQPage JSON-LD for a tool page with FAQ content.
 */
export function faqLdFor(toolId) {
  const seo = TOOL_SEO[toolId]
  if (!seo || !seo.faq || seo.faq.length === 0) return null

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: seo.faq.map((f, i) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a,
      },
    })),
  }
}

/**
 * Build HowTo JSON-LD for converter tools (step-by-step workflow).
 */
export function howToLdFor(toolId) {
  const CONVERTER_TOOLS = new Set([
    'json-to-csv',
    'csv-to-json',
    'json-to-excel',
    'excel-to-json',
    'csv-to-excel',
    'excel-to-csv',
    'yaml-to-json',
    'json-to-yaml',
  ])
  if (!CONVERTER_TOOLS.has(toolId)) return null

  const seo = TOOL_SEO[toolId]
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: seo.h1,
    description: seo.description,
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Add your data',
        text: 'Type or paste your data into the input area, or upload a file from your device. All processing happens locally in your browser.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Convert',
        text: 'The conversion happens instantly as you type or paste. View the results in the output pane alongside your input.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Download or copy',
        text: 'Download the converted result as a file, or copy the output to your clipboard. Your data never leaves your device.',
      },
    ],
  }
}

/**
 * Build JSON-LD structured data for a tool (or home) page. Read from raw HTML
 * by Google regardless of client-side rendering. Includes WebApplication,
 * optional FAQPage, and optional HowTo schemas.
 */
export function jsonLdFor(toolId) {
  const base = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Paimon Tools',
    url: `${SITE_URL}/`,
    applicationCategory: 'DeveloperApplication',
    applicationSubCategory: 'Data Conversion',
    operatingSystem: 'Any (web browser)',
    browserRequirements: 'Requires a modern web browser with JavaScript enabled.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    isAccessibleForFree: true,
    author: { '@type': 'Person', name: 'paimonchan' },
    publisher: { '@type': 'Person', name: 'paimonchan' },
    inLanguage: 'en',
  }

  if (!toolId || !TOOL_SEO[toolId]) {
    // Home page (no toolId) — tell crawlers about every sub-tool via hasPart
    const subTools = Object.entries(TOOL_SEO)
      .filter(([id]) => id !== '404')
      .map(([, seo]) => ({
        '@type': 'SoftwareApplication',
        name: seo.h1 || seo.title.split(' — ')[0] || seo.title.split(' | ')[0],
        url: `${SITE_URL}/${seo.path}/`,
        description: seo.description,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any (web browser)',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      }))

    return {
      ...base,
      '@type': 'SoftwareApplication',
      description: HOME_SEO.description,
      hasPart: subTools,
    }
  }

  // 404 page - not a WebApplication, just a generic WebPage
  if (toolId === '404') {
    return {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: '404 - Page Not Found',
      description: TOOL_SEO['404'].description,
      url: `${SITE_URL}/404/`,
      isPartOf: { '@type': 'WebApplication', name: 'Paimon Tools', url: `${SITE_URL}/` },
    }
  }

  const seo = TOOL_SEO[toolId]
  const baseForTool = {
    ...base,
    name: seo.h1,
    url: `${SITE_URL}/${seo.path}/`,
    description: seo.description,
    isPartOf: { '@type': 'WebApplication', name: 'Paimon Tools', url: `${SITE_URL}/` },
  }

  const schemas = [baseForTool]
  const faqLd = faqLdFor(toolId)
  if (faqLd) schemas.push(faqLd)
  const howToLd = howToLdFor(toolId)
  if (howToLd) schemas.push(howToLd)

  return schemas.length === 1 ? schemas[0] : { '@context': 'https://schema.org', '@graph': schemas }
}

/** Crawlable noscript body for a tool (or home) page. */
export function noscriptBodyFor(toolId) {
  if (!toolId || !TOOL_SEO[toolId]) {
    return `<h1>Paimon Tools - Free In-Browser Data Converter</h1>
      <p>Convert between <strong>JSON, CSV, and Excel</strong> entirely in your browser.
        No backend, no uploads, no sign-up - your data never leaves your device.</p>
      <h2>Available tools</h2>
      <ul>
        <li><a href="${SITE_URL}/json-to-csv/">JSON to CSV converter</a></li>
        <li><a href="${SITE_URL}/csv-to-json/">CSV to JSON converter</a></li>
        <li><a href="${SITE_URL}/json-to-excel/">JSON to Excel (.xlsx) converter</a></li>
        <li><a href="${SITE_URL}/excel-to-json/">Excel to JSON converter</a></li>
        <li><a href="${SITE_URL}/csv-to-excel/">CSV to Excel converter</a></li>
        <li><a href="${SITE_URL}/excel-to-csv/">Excel to CSV converter</a></li>
        <li><a href="${SITE_URL}/json-formatter/">JSON formatter and beautifier</a></li>
        <li><a href="${SITE_URL}/json-minifier/">JSON minifier</a></li>
        <li><a href="${SITE_URL}/base64-encode/">Base64 encoder</a></li>
        <li><a href="${SITE_URL}/base64-decode/">Base64 decoder</a></li>
        <li><a href="${SITE_URL}/yaml-to-json/">YAML to JSON converter</a></li>
        <li><a href="${SITE_URL}/json-to-yaml/">JSON to YAML converter</a></li>
        <li><a href="${SITE_URL}/hash-generator/">SHA-256 hash generator</a></li>
        <li><a href="${SITE_URL}/combine-files/">Combine Files</a> - merge multiple CSV &amp; Excel files</li>
        <li><a href="${SITE_URL}/diff-tool/">Diff Tool</a> - compare two texts side by side</li>
        <li><a href="${SITE_URL}/video-slice/">Video Slicer</a> - losslessly trim and cut MP4 videos</li>
        <li><a href="${SITE_URL}/image-resize/">Image Resizer</a> - resize a photo by megapixels or exact width</li>
        <li><a href="${SITE_URL}/audio-slice/">Audio Slicer</a> - cut a clip from an audio file, or split it into parts</li>
        <li><a href="${SITE_URL}/postgres-explain/">PostgreSQL EXPLAIN Visualizer</a> - visualize query plans</li>
        <li><a href="${SITE_URL}/code/">Code Playground</a> - run JavaScript, Python &amp; HTML</li>
      </ul>
      <p>Open-source and privacy-first. Enable JavaScript to use it.</p>`
  }

  const seo = TOOL_SEO[toolId]
  return `<h1>${seo.h1}</h1>
      <p>${seo.description}</p>
      <p>This tool runs entirely in your browser - no uploads, no sign-up.
        Enable JavaScript to use it, or return to the
        <a href="${SITE_URL}/">full list of data conversion tools</a>.</p>`
}
