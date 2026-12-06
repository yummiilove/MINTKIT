/* Mintkit Core Registry, Lazy CDN Loader & Universal Drop Engine */
window.MINTKIT_TOOLS = [];

const _loadedScripts = {};
function loadScriptOnce(url) {
  if (_loadedScripts[url]) return _loadedScripts[url];
  _loadedScripts[url] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Failed to load library. Connect to the internet once so Mintkit can cache it offline.'));
    document.head.appendChild(s);
  });
  return _loadedScripts[url];
}

const CDN = {
  pdfLib: 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js',
  pdfJs: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
  pdfJsWorker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js',
  jszip: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
  qrcode: 'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js',
  heic2any: 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js',
  tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js',
  jsbarcode: 'https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js',
};

function fmtBytes(b) {
  if (!b || b < 0) return '0 B';
  if (b < 1024) return b + ' B';
  if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
  return (b / (1024 * 1024)).toFixed(2) + ' MB';
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

/* Decode any image file including iPhone HEIC/HEIF into an HTMLImageElement */
async function loadAnyImage(file) {
  let blob = file;
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.heic') || name.endsWith('.heif') || (file.type || '').includes('heic')) {
    await loadScriptOnce(CDN.heic2any);
    const converted = await heic2any({ blob: file, toType: 'image/png' });
    blob = Array.isArray(converted) ? converted[0] : converted;
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Unsupported or corrupted image file.')); };
    img.src = url;
  });
}

/* Encode Canvas to BMP or ICO if requested */
function canvasToIcoBlob(canvas) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  c.getContext('2d').drawImage(canvas, 0, 0, 64, 64);
  return new Promise((resolve) => {
    c.toBlob(async (pngBlob) => {
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
      const header = new ArrayBuffer(22);
      const dv = new DataView(header);
      dv.setUint16(0, 0, true);
      dv.setUint16(2, 1, true);
      dv.setUint16(4, 1, true);
      dv.setUint8(6, 64);
      dv.setUint8(7, 64);
      dv.setUint8(8, 0);
      dv.setUint8(9, 0);
      dv.setUint16(10, 1, true);
      dv.setUint16(12, 32, true);
      dv.setUint32(14, pngBytes.length, true);
      dv.setUint32(18, 22, true);
      resolve(new Blob([header, pngBytes], { type: 'image/x-icon' }));
    }, 'image/png');
  });
}

async function exportCanvas(canvas, mime, quality = 0.9) {
  if (mime === 'image/x-icon') return canvasToIcoBlob(canvas);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) return resolve(blob);
      canvas.toBlob((fallback) => resolve(fallback), 'image/png');
    }, mime, quality);
  });
}

const TOOL_ICONS = {
  image: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>',
  convert: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
  crop: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>',
  shield: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>',
  wand: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m15 4-1 1"/><path d="m19 8-1 1"/><path d="M3 21 14 10"/><path d="m14 6 4 4"/></svg>',
  pdf: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
  split: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" x2="8.12" y1="4" y2="15.88"/><line x1="14.47" x2="20" y1="14.48" y2="20"/><line x1="8.12" x2="12" y1="8.12" y2="12"/></svg>',
  pen: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  json: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"/><path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/></svg>',
  qr: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/></svg>',
  key: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>',
  code: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
  zip: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>',
  lock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  chart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>',
  text: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/></svg>',
  palette: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.12a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.56-2.5 5.56-5.55C21.97 6.01 17.46 2 12 2z"/></svg>',
  media: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
  mic: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>',
  calc: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="8" x2="8" y1="14" y2="14.01"/><line x1="12" x2="12" y1="14" y2="14.01"/><line x1="16" x2="16" y1="14" y2="14.01"/></svg>',
};

const MINTKIT_CATEGORIES = [
  { id: 'all', label: 'All Tools', icon: 'wand', subtitle: 'Every tool organized by category' },
  { id: 'images', label: 'Images & Visual', icon: 'image', subtitle: 'HEIC, AVIF, WebP, Exam Photo Resizer, Redact, Watermark & Avatars' },
  { id: 'pdf', label: 'PDF Studio', icon: 'pdf', subtitle: 'Merge, Split, Compress, Sign, Rotate, Watermark & PDF to Images' },
  { id: 'dev', label: 'Developer', icon: 'code', subtitle: 'JSON, JWT, Regex, Diff, Cron, Secret Sanitizer, Types & CSS' },
  { id: 'files', label: 'Files & Data', icon: 'zip', subtitle: 'ZIP, CSV ⇄ JSON, AES-256 File Locker, Checksum & Quick Charts' },
  { id: 'text', label: 'Text & Design', icon: 'text', subtitle: 'Cleaner, Markdown, Color WCAG, SVG Studio, Scratchpad & Social' },
  { id: 'media', label: 'Media & Everyday', icon: 'media', subtitle: 'Local OCR, Invoices, Screen/Audio Recorder, Video Frames & Calculators' },
];

function registerTools(list) {
  window.MINTKIT_TOOLS.push(...list);
}

/* Universal Drop Auto-Detection Engine */
function detectFileCategory(file) {
  const type = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.mintlock')) return 'encrypted';
  if (name.endsWith('.svg') || type === 'image/svg+xml') return 'svg';
  if (type.startsWith('image/') || /\.(png|jpe?g|webp|avif|gif|bmp|ico|heic|heif)$/.test(name)) return 'image';
  if (type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
  if (type === 'application/json' || name.endsWith('.json')) return 'json';
  if (type === 'text/csv' || name.endsWith('.csv')) return 'csv';
  if (type.includes('zip') || name.endsWith('.zip')) return 'zip';
  if (type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|webm)$/.test(name)) return 'audio';
  if (type.startsWith('video/') || /\.(mp4|mov|webm|mkv)$/.test(name)) return 'video';
  if (type.startsWith('text/') || /\.(txt|md|log|env|js|ts|css|html|xml)$/.test(name)) return 'text';
  return 'other';
}

function matchToolsForFile(file) {
  const cat = detectFileCategory(file);
  const all = window.MINTKIT_TOOLS;
  return all.filter((t) => {
    const acc = t.accepts || [];
    if (cat === 'svg' && (acc.includes('svg') || acc.includes('image'))) return true;
    return acc.includes(cat) || acc.includes('*');
  });
}

function matchToolsForText(text) {
  const trimmed = text.trim();
  const all = window.MINTKIT_TOOLS;
  if (/^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/.test(trimmed)) {
    return all.filter((t) => ['jwt-decoder', 'base64-tool', 'secret-sanitizer'].includes(t.id));
  }
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    return all.filter((t) => ['json-formatter', 'json-to-types', 'csv-json', 'text-cleaner'].includes(t.id));
  }
  if (trimmed.startsWith('<svg')) {
    return all.filter((t) => ['svg-studio', 'text-cleaner', 'base64-tool'].includes(t.id));
  }
  return all.filter((t) => ['text-cleaner', 'markdown-editor', 'qr-generator', 'url-extractor', 'secret-sanitizer', 'social-formatter', 'base64-tool'].includes(t.id));
}
