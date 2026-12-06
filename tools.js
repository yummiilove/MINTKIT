/* Mintkit Modular Client-Side Tools — Zero npm install */

const _loadedScripts = {};
function loadScriptOnce(url) {
  if (_loadedScripts[url]) return _loadedScripts[url];
  _loadedScripts[url] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load library. Connect to the internet once so Mintkit can cache it offline.'));
    document.head.appendChild(s);
  });
  return _loadedScripts[url];
}

const CDN = {
  pdfLib: 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js',
  jszip: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
  qrcode: 'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js',
};

function fmtBytes(b) {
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
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const TOOL_ICONS = {
  image: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>',
  convert: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
  merge: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6"/><path d="M9 15h6"/></svg>',
  split: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" x2="8.12" y1="4" y2="15.88"/><line x1="14.47" x2="20" y1="14.48" y2="20"/><line x1="8.12" x2="12" y1="8.12" y2="12"/></svg>',
  json: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"/><path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/></svg>',
  qr: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/></svg>',
  key: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>',
  zip: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>',
  text: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/></svg>',
  palette: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',
  code: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
};

const CATEGORIES = [
  { id: 'all', label: 'All Tools (12)' },
  { id: 'images', label: 'Images' },
  { id: 'pdf', label: 'PDF' },
  { id: 'dev', label: 'Developer' },
  { id: 'files', label: 'Files' },
  { id: 'text', label: 'Text & Design' },
];

const TOOLS = [
  {
    id: 'image-compressor',
    name: 'Image Compressor',
    desc: 'Shrink JPG, PNG & WebP with live quality slider and preview.',
    category: 'images',
    icon: 'image',
    accepts: ['image'],
    keywords: ['compress', 'optimize', 'kb', 'photo', 'jpg', 'png', 'webp'],
    mount(el, payload) {
      let currentFile = payload && payload.file ? payload.file : null;
      let outBlob = null;

      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*" class="hidden" id="icFile" />
          <strong>Click to choose an image</strong>
          <span id="icName" style="font-size:12px;color:var(--text-muted);">JPG, PNG, or WebP</span>
        </label>
        <div id="icControls" class="hidden">
          <div class="control-grid">
            <div class="panel">
              <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:8px;">
                <span>Quality</span><span id="icQualVal" class="mono">75%</span>
              </div>
              <input type="range" id="icQual" min="10" max="95" step="5" value="75" style="width:100%;accent-color:#10B981;" />
            </div>
            <div class="panel">
              <label class="field-label">Output Format</label>
              <select id="icFmt" class="select">
                <option value="image/jpeg">JPEG (Best for photos)</option>
                <option value="image/webp">WebP (Smallest size)</option>
              </select>
            </div>
          </div>
          <div class="result-banner">
            <div id="icStats" style="font-size:13.5px;font-weight:600;"></div>
            <button class="btn btn-primary" id="icDownload">Download Image</button>
          </div>
          <div class="panel" style="text-align:center;">
            <img id="icPreview" class="preview-img" alt="Compressed preview" />
          </div>
        </div>
      `;

      const fileInput = el.querySelector('#icFile');
      const nameEl = el.querySelector('#icName');
      const controls = el.querySelector('#icControls');
      const qual = el.querySelector('#icQual');
      const qualVal = el.querySelector('#icQualVal');
      const fmt = el.querySelector('#icFmt');
      const stats = el.querySelector('#icStats');
      const preview = el.querySelector('#icPreview');
      const dlBtn = el.querySelector('#icDownload');

      function process() {
        if (!currentFile) return;
        controls.classList.remove('hidden');
        nameEl.textContent = `${currentFile.name} (${fmtBytes(currentFile.size)})`;
        qualVal.textContent = qual.value + '%';
        const img = new Image();
        const url = URL.createObjectURL(currentFile);
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (fmt.value === 'image/jpeg') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(img, 0, 0);
          canvas.toBlob((blob) => {
            if (!blob) return;
            outBlob = blob;
            const saved = Math.round((1 - blob.size / currentFile.size) * 100);
            stats.innerHTML = `${fmtBytes(currentFile.size)} → <strong>${fmtBytes(blob.size)}</strong> ${saved > 0 ? `<span class="kbd" style="margin-left:6px;">-${saved}%</span>` : ''}`;
            preview.src = URL.createObjectURL(blob);
          }, fmt.value, Number(qual.value) / 100);
          URL.revokeObjectURL(url);
        };
        img.src = url;
      }

      fileInput.onchange = (e) => { if (e.target.files[0]) { currentFile = e.target.files[0]; process(); } };
      qual.oninput = process;
      fmt.onchange = process;
      dlBtn.onclick = () => {
        if (!outBlob) return;
        const ext = fmt.value === 'image/webp' ? 'webp' : 'jpg';
        downloadBlob(outBlob, `compressed-${currentFile.name.replace(/\.[^.]+$/, '')}.${ext}`);
      };
      if (currentFile) process();
    },
  },

  {
    id: 'image-converter',
    name: 'Image Converter',
    desc: 'Convert between PNG, JPEG & WebP instantly in your browser.',
    category: 'images',
    icon: 'convert',
    accepts: ['image'],
    keywords: ['convert', 'png', 'jpg', 'webp', 'format'],
    mount(el, payload) {
      let currentFile = payload && payload.file ? payload.file : null;
      let target = 'image/png';
      let outBlob = null;

      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*" class="hidden" id="convFile" />
          <strong>Select an image to convert</strong>
          <span id="convName" style="font-size:12px;color:var(--text-muted);">PNG, JPG, WebP, GIF</span>
        </label>
        <div id="convBar" class="result-banner hidden">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:12.5px;font-weight:700;">Convert to:</span>
            <button class="btn btn-primary conv-fmt" data-fmt="image/png">PNG</button>
            <button class="btn btn-surface conv-fmt" data-fmt="image/jpeg">JPEG</button>
            <button class="btn btn-surface conv-fmt" data-fmt="image/webp">WEBP</button>
          </div>
          <button class="btn btn-butter" id="convDl">Download</button>
        </div>
      `;

      const bar = el.querySelector('#convBar');
      const nameEl = el.querySelector('#convName');
      const dlBtn = el.querySelector('#convDl');

      function convert() {
        if (!currentFile) return;
        bar.classList.remove('hidden');
        nameEl.textContent = currentFile.name;
        const img = new Image();
        const url = URL.createObjectURL(currentFile);
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (target === 'image/jpeg') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(img, 0, 0);
          canvas.toBlob((blob) => {
            outBlob = blob;
            const ext = target.split('/')[1].replace('jpeg', 'jpg').toUpperCase();
            dlBtn.textContent = `Download .${ext}`;
          }, target, 0.92);
          URL.revokeObjectURL(url);
        };
        img.src = url;
      }

      el.querySelector('#convFile').onchange = (e) => { if (e.target.files[0]) { currentFile = e.target.files[0]; convert(); } };
      el.querySelectorAll('.conv-fmt').forEach((btn) => {
        btn.onclick = () => {
          target = btn.dataset.fmt;
          el.querySelectorAll('.conv-fmt').forEach((b) => {
            b.className = b === btn ? 'btn btn-primary conv-fmt' : 'btn btn-surface conv-fmt';
          });
          convert();
        };
      });
      dlBtn.onclick = () => {
        if (!outBlob) return;
        const ext = target.split('/')[1].replace('jpeg', 'jpg');
        downloadBlob(outBlob, `${currentFile.name.replace(/\.[^.]+$/, '')}.${ext}`);
      };
      if (currentFile) convert();
    },
  },

  {
    id: 'merge-pdf',
    name: 'Merge PDF',
    desc: 'Combine multiple PDFs and reorder them locally.',
    category: 'pdf',
    icon: 'merge',
    accepts: ['pdf'],
    keywords: ['merge', 'combine', 'join', 'pdf'],
    mount(el, payload) {
      let files = payload && payload.file ? [payload.file] : [];

      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="application/pdf" multiple class="hidden" id="mpFiles" />
          <strong>Add PDF files (select 2 or more)</strong>
          <span style="font-size:12px;color:var(--text-muted);">Processed locally using pdf-lib</span>
        </label>
        <div id="mpList" style="margin:16px 0;"></div>
        <div id="mpErr" class="error-box hidden"></div>
        <button class="btn btn-primary" id="mpRun" style="width:100%;padding:12px;" disabled>Merge & Download PDF</button>
      `;

      const listEl = el.querySelector('#mpList');
      const errEl = el.querySelector('#mpErr');
      const runBtn = el.querySelector('#mpRun');

      function render() {
        listEl.innerHTML = '';
        files.forEach((f, i) => {
          const row = document.createElement('div');
          row.className = 'list-item';
          row.innerHTML = `
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${i + 1}. ${f.name}</span>
            <div style="display:flex;gap:6px;flex-shrink:0;">
              <button class="btn btn-surface" style="padding:4px 8px;font-size:11px;" data-up="${i}">↑</button>
              <button class="btn btn-surface" style="padding:4px 8px;font-size:11px;" data-dn="${i}">↓</button>
              <button class="btn btn-danger" style="padding:4px 8px;font-size:11px;" data-rm="${i}">✕</button>
            </div>
          `;
          listEl.appendChild(row);
        });
        listEl.querySelectorAll('[data-up]').forEach((b) => {
          b.onclick = () => {
            const i = Number(b.dataset.up);
            if (i > 0) { [files[i - 1], files[i]] = [files[i], files[i - 1]]; render(); }
          };
        });
        listEl.querySelectorAll('[data-dn]').forEach((b) => {
          b.onclick = () => {
            const i = Number(b.dataset.dn);
            if (i < files.length - 1) { [files[i + 1], files[i]] = [files[i], files[i + 1]]; render(); }
          };
        });
        listEl.querySelectorAll('[data-rm]').forEach((b) => {
          b.onclick = () => { files.splice(Number(b.dataset.rm), 1); render(); };
        });
        runBtn.disabled = files.length < 2;
        runBtn.textContent = files.length >= 2 ? `Merge ${files.length} PDFs & Download` : 'Add at least 2 PDFs to merge';
      }

      el.querySelector('#mpFiles').onchange = (e) => {
        files.push(...Array.from(e.target.files || []));
        e.target.value = '';
        render();
      };

      runBtn.onclick = async () => {
        errEl.classList.add('hidden');
        runBtn.disabled = true;
        runBtn.textContent = 'Merging...';
        try {
          await loadScriptOnce(CDN.pdfLib);
          const merged = await PDFLib.PDFDocument.create();
          for (const f of files) {
            const doc = await PDFLib.PDFDocument.load(await f.arrayBuffer());
            const pages = await merged.copyPages(doc, doc.getPageIndices());
            pages.forEach((p) => merged.addPage(p));
          }
          const out = await merged.save();
          downloadBlob(new Blob([out], { type: 'application/pdf' }), 'mintkit-merged.pdf');
        } catch (err) {
          errEl.textContent = err.message || 'Could not merge PDFs. Make sure none are password-protected.';
          errEl.classList.remove('hidden');
        } finally {
          render();
        }
      };

      render();
    },
  },

  {
    id: 'images-to-pdf',
    name: 'Images to PDF',
    desc: 'Turn photos, receipts, or notes into one clean PDF file.',
    category: 'pdf',
    icon: 'image',
    accepts: ['image'],
    keywords: ['images', 'pdf', 'scan', 'photos', 'notes'],
    mount(el, payload) {
      let files = payload && payload.file ? [payload.file] : [];

      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*" multiple class="hidden" id="i2pFiles" />
          <strong>Add images (JPG, PNG, WebP)</strong>
          <span style="font-size:12px;color:var(--text-muted);">Each image becomes a crisp PDF page</span>
        </label>
        <div id="i2pList" style="margin:16px 0;"></div>
        <button class="btn btn-primary" id="i2pRun" style="width:100%;padding:12px;" disabled>Create & Download PDF</button>
      `;

      const listEl = el.querySelector('#i2pList');
      const runBtn = el.querySelector('#i2pRun');

      function render() {
        listEl.innerHTML = '';
        files.forEach((f, i) => {
          const row = document.createElement('div');
          row.className = 'list-item';
          row.innerHTML = `<span>${i + 1}. ${f.name}</span><button class="btn btn-danger" style="padding:4px 8px;font-size:11px;" data-rm="${i}">✕</button>`;
          listEl.appendChild(row);
        });
        listEl.querySelectorAll('[data-rm]').forEach((b) => {
          b.onclick = () => { files.splice(Number(b.dataset.rm), 1); render(); };
        });
        runBtn.disabled = files.length === 0;
      }

      const toJpgBytes = (file) => new Promise((res, rej) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0);
          c.toBlob(async (b) => {
            URL.revokeObjectURL(url);
            res(await b.arrayBuffer());
          }, 'image/jpeg', 0.9);
        };
        img.onerror = rej;
        img.src = url;
      });

      el.querySelector('#i2pFiles').onchange = (e) => {
        files.push(...Array.from(e.target.files || []));
        e.target.value = '';
        render();
      };

      runBtn.onclick = async () => {
        runBtn.disabled = true;
        runBtn.textContent = 'Building PDF...';
        try {
          await loadScriptOnce(CDN.pdfLib);
          const pdf = await PDFLib.PDFDocument.create();
          for (const f of files) {
            const bytes = await toJpgBytes(f);
            const emb = await pdf.embedJpg(bytes);
            const page = pdf.addPage([emb.width, emb.height]);
            page.drawImage(emb, { x: 0, y: 0, width: emb.width, height: emb.height });
          }
          const out = await pdf.save();
          downloadBlob(new Blob([out], { type: 'application/pdf' }), 'mintkit-images.pdf');
        } finally {
          runBtn.textContent = 'Create & Download PDF';
          render();
        }
      };

      render();
    },
  },

  {
    id: 'split-pdf',
    name: 'Split / Extract PDF',
    desc: 'Extract exact page ranges (e.g. 1-3, 5) into a new PDF.',
    category: 'pdf',
    icon: 'split',
    accepts: ['pdf'],
    keywords: ['split', 'extract', 'pages', 'cut', 'pdf'],
    mount(el, payload) {
      let currentFile = payload && payload.file ? payload.file : null;
      let totalPages = 0;

      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="application/pdf" class="hidden" id="spFile" />
          <strong>Choose a PDF file</strong>
          <span id="spInfo" style="font-size:12px;color:var(--text-muted);">Extract specific pages offline</span>
        </label>
        <div id="spControls" class="hidden" style="margin-top:16px;">
          <div class="field-group">
            <label class="field-label" id="spLabel">Pages to extract</label>
            <input type="text" id="spRange" class="input mono" value="1" />
          </div>
          <div id="spErr" class="error-box hidden"></div>
          <button class="btn btn-primary" id="spRun" style="width:100%;padding:12px;">Extract Pages & Download</button>
        </div>
      `;

      const info = el.querySelector('#spInfo');
      const controls = el.querySelector('#spControls');
      const label = el.querySelector('#spLabel');
      const rangeInput = el.querySelector('#spRange');
      const errEl = el.querySelector('#spErr');

      async function loadPdf(f) {
        currentFile = f;
        errEl.classList.add('hidden');
        try {
          await loadScriptOnce(CDN.pdfLib);
          const doc = await PDFLib.PDFDocument.load(await f.arrayBuffer());
          totalPages = doc.getPageCount();
          info.textContent = `${f.name} (${totalPages} pages)`;
          label.textContent = `Pages to extract (1 to ${totalPages}) — e.g. 1-3, 5`;
          rangeInput.value = totalPages > 1 ? `1-${Math.min(2, totalPages)}` : '1';
          controls.classList.remove('hidden');
        } catch {
          errEl.textContent = 'Could not read PDF. Ensure it is not password-protected.';
          errEl.classList.remove('hidden');
        }
      }

      el.querySelector('#spFile').onchange = (e) => { if (e.target.files[0]) loadPdf(e.target.files[0]); };

      el.querySelector('#spRun').onclick = async () => {
        errEl.classList.add('hidden');
        const set = new Set();
        rangeInput.value.split(',').forEach((part) => {
          const t = part.trim();
          if (t.includes('-')) {
            const [a, b] = t.split('-').map((n) => parseInt(n, 10));
            if (!isNaN(a) && !isNaN(b)) {
              for (let i = Math.max(1, a); i <= Math.min(totalPages, b); i++) set.add(i - 1);
            }
          } else {
            const n = parseInt(t, 10);
            if (!isNaN(n) && n >= 1 && n <= totalPages) set.add(n - 1);
          }
        });
        const indices = Array.from(set).sort((a, b) => a - b);
        if (!indices.length) {
          errEl.textContent = 'Enter valid page numbers like 1-3 or 1,4.';
          errEl.classList.remove('hidden');
          return;
        }
        const src = await PDFLib.PDFDocument.load(await currentFile.arrayBuffer());
        const out = await PDFLib.PDFDocument.create();
        const copied = await out.copyPages(src, indices);
        copied.forEach((p) => out.addPage(p));
        downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), `extracted-${currentFile.name}`);
      };

      if (currentFile) loadPdf(currentFile);
    },
  },

  {
    id: 'json-formatter',
    name: 'JSON Formatter',
    desc: 'Beautify, minify, validate, and copy JSON cleanly.',
    category: 'dev',
    icon: 'json',
    accepts: ['json', 'text'],
    keywords: ['json', 'format', 'pretty', 'minify', 'validate', 'api'],
    mount(el, payload) {
      el.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <button class="btn btn-primary" id="jfPretty">Beautify (2 spaces)</button>
          <button class="btn btn-surface" id="jfMin">Minify</button>
          <button class="btn btn-butter" id="jfCopy" style="margin-left:auto;">Copy</button>
        </div>
        <div id="jfErr" class="error-box hidden mono"></div>
        <textarea id="jfArea" rows="12" class="textarea mono" spellcheck="false"></textarea>
      `;
      const area = el.querySelector('#jfArea');
      const err = el.querySelector('#jfErr');
      const defaultJson = JSON.stringify({ app: 'Mintkit', theme: 'Neo-Brutalism', local: true, tools: 12 }, null, 2);
      area.value = payload && payload.text ? payload.text : defaultJson;
      if (payload && payload.file) {
        payload.file.text().then((t) => { area.value = t; });
      }

      function fmt(spaces) {
        try {
          area.value = JSON.stringify(JSON.parse(area.value), null, spaces);
          err.classList.add('hidden');
        } catch (e) {
          err.textContent = 'Invalid JSON: ' + e.message;
          err.classList.remove('hidden');
        }
      }
      el.querySelector('#jfPretty').onclick = () => fmt(2);
      el.querySelector('#jfMin').onclick = () => fmt(0);
      el.querySelector('#jfCopy').onclick = async (e) => {
        await navigator.clipboard.writeText(area.value);
        e.target.textContent = 'Copied!';
        setTimeout(() => { e.target.textContent = 'Copy'; }, 1500);
      };
    },
  },

  {
    id: 'qr-generator',
    name: 'QR Code Generator',
    desc: 'Create crisp downloadable PNG QR codes for links, text, or UPI.',
    category: 'dev',
    icon: 'qr',
    accepts: ['text'],
    keywords: ['qr', 'barcode', 'upi', 'link', 'scan'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="control-grid" style="align-items:center;">
          <div>
            <div class="field-group">
              <label class="field-label">URL, Text, or UPI Link</label>
              <textarea id="qrText" rows="4" class="textarea" placeholder="https://mintkit.vercel.app"></textarea>
            </div>
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
              <label class="field-label" style="margin:0;">QR Color:</label>
              <input type="color" id="qrColor" value="#111827" style="width:40px;height:40px;border:2px solid var(--ink);border-radius:8px;cursor:pointer;" />
            </div>
            <button class="btn btn-primary" id="qrDl">Download PNG</button>
          </div>
          <div class="panel" style="display:flex;justify-content:center;padding:24px;">
            <div style="background:#fff;padding:14px;border-radius:14px;border:2px solid #111827;box-shadow:3px 3px 0 #111827;" id="qrMount"></div>
          </div>
        </div>
      `;
      const input = el.querySelector('#qrText');
      const color = el.querySelector('#qrColor');
      const mount = el.querySelector('#qrMount');
      input.value = payload && payload.text ? payload.text : 'https://mintkit.vercel.app';

      async function renderQr() {
        await loadScriptOnce(CDN.qrcode);
        mount.innerHTML = '';
        if (!input.value.trim()) return;
        new QRCode(mount, {
          text: input.value.trim(),
          width: 210,
          height: 210,
          colorDark: color.value,
          colorLight: '#FFFFFF',
          correctLevel: QRCode.CorrectLevel.M,
        });
      }
      input.oninput = renderQr;
      color.oninput = renderQr;
      el.querySelector('#qrDl').onclick = () => {
        const canvas = mount.querySelector('canvas');
        const img = mount.querySelector('img');
        const dataUrl = canvas ? canvas.toDataURL('image/png') : (img ? img.src : null);
        if (!dataUrl) return;
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = 'mintkit-qr.png';
        a.click();
      };
      renderQr();
    },
  },

  {
    id: 'password-generator',
    name: 'Password Generator',
    desc: 'Generate cryptographically secure passwords via Web Crypto.',
    category: 'dev',
    icon: 'key',
    accepts: [],
    keywords: ['password', 'security', 'random', 'strong'],
    mount(el) {
      el.innerHTML = `
        <div class="list-item" style="padding:14px 16px;margin-bottom:16px;">
          <code id="pwOut" class="mono" style="font-size:16px;font-weight:700;word-break:break-all;"></code>
          <div style="display:flex;gap:8px;flex-shrink:0;">
            <button class="btn btn-surface" id="pwNew">New</button>
            <button class="btn btn-primary" id="pwCopy">Copy</button>
          </div>
        </div>
        <div class="panel">
          <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin-bottom:8px;">
            <span>Length</span><span id="pwLenVal" class="mono">16 chars</span>
          </div>
          <input type="range" id="pwLen" min="8" max="48" value="16" style="width:100%;accent-color:#10B981;margin-bottom:14px;" />
          <div style="display:flex;flex-wrap:wrap;gap:16px;font-size:13px;font-weight:600;">
            <label><input type="checkbox" id="pwUpper" checked /> Uppercase (A-Z)</label>
            <label><input type="checkbox" id="pwNum" checked /> Numbers (0-9)</label>
            <label><input type="checkbox" id="pwSym" checked /> Symbols (!@#$)</label>
          </div>
        </div>
      `;
      const out = el.querySelector('#pwOut');
      const len = el.querySelector('#pwLen');
      const lenVal = el.querySelector('#pwLenVal');
      const up = el.querySelector('#pwUpper');
      const num = el.querySelector('#pwNum');
      const sym = el.querySelector('#pwSym');

      function gen() {
        lenVal.textContent = len.value + ' chars';
        let chars = 'abcdefghijklmnopqrstuvwxyz';
        if (up.checked) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (num.checked) chars += '0123456789';
        if (sym.checked) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';
        const arr = new Uint32Array(Number(len.value));
        crypto.getRandomValues(arr);
        out.textContent = Array.from(arr, (n) => chars[n % chars.length]).join('');
      }

      [len, up, num, sym].forEach((i) => { i.oninput = gen; });
      el.querySelector('#pwNew').onclick = gen;
      el.querySelector('#pwCopy').onclick = async (e) => {
        await navigator.clipboard.writeText(out.textContent);
        e.target.textContent = 'Copied!';
        setTimeout(() => { e.target.textContent = 'Copy'; }, 1500);
      };
      gen();
    },
  },

  {
    id: 'zip-studio',
    name: 'ZIP Creator & Extractor',
    desc: 'Bundle files into a ZIP archive or inspect and extract existing ZIPs.',
    category: 'files',
    icon: 'zip',
    accepts: ['zip', '*'],
    keywords: ['zip', 'archive', 'extract', 'unzip', 'bundle'],
    mount(el, payload) {
      const incomingFile = payload && payload.file ? payload.file : null;
      let mode = incomingFile && incomingFile.name.toLowerCase().endsWith('.zip') ? 'extract' : 'create';
      let files = mode === 'create' && incomingFile ? [incomingFile] : [];

      el.innerHTML = `
        <div style="display:flex;gap:8px;margin-bottom:16px;">
          <button class="btn" id="zipTabCreate">Create ZIP</button>
          <button class="btn" id="zipTabExtract">Inspect / Extract ZIP</button>
        </div>
        <div id="zipCreatePane">
          <label class="file-picker">
            <input type="file" multiple class="hidden" id="zipAddFiles" />
            <strong>Add files to bundle into a ZIP</strong>
            <span style="font-size:12px;color:var(--text-muted);">Any file type supported</span>
          </label>
          <div id="zipFileList" style="margin:14px 0;"></div>
          <button class="btn btn-primary" id="zipBuildBtn" style="width:100%;padding:12px;" disabled>Create & Download ZIP</button>
        </div>
        <div id="zipExtractPane" class="hidden">
          <label class="file-picker">
            <input type="file" accept=".zip,application/zip" class="hidden" id="zipOpenFile" />
            <strong>Choose a .ZIP archive to inspect</strong>
            <span style="font-size:12px;color:var(--text-muted);">Extract individual files locally</span>
          </label>
          <div id="zipEntries" style="margin-top:14px;max-height:280px;overflow-y:auto;"></div>
        </div>
      `;

      const tabC = el.querySelector('#zipTabCreate');
      const tabE = el.querySelector('#zipTabExtract');
      const paneC = el.querySelector('#zipCreatePane');
      const paneE = el.querySelector('#zipExtractPane');
      const listEl = el.querySelector('#zipFileList');
      const buildBtn = el.querySelector('#zipBuildBtn');
      const entriesEl = el.querySelector('#zipEntries');

      function setMode(m) {
        mode = m;
        tabC.className = m === 'create' ? 'btn btn-primary' : 'btn btn-surface';
        tabE.className = m === 'extract' ? 'btn btn-primary' : 'btn btn-surface';
        paneC.classList.toggle('hidden', m !== 'create');
        paneE.classList.toggle('hidden', m !== 'extract');
      }

      function renderFiles() {
        listEl.innerHTML = '';
        files.forEach((f, i) => {
          const r = document.createElement('div');
          r.className = 'list-item';
          r.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${f.name} (${fmtBytes(f.size)})</span><button class="btn btn-danger" style="padding:4px 8px;font-size:11px;" data-rm="${i}">✕</button>`;
          listEl.appendChild(r);
        });
        listEl.querySelectorAll('[data-rm]').forEach((b) => {
          b.onclick = () => { files.splice(Number(b.dataset.rm), 1); renderFiles(); };
        });
        buildBtn.disabled = files.length === 0;
      }

      async function inspectZip(file) {
        await loadScriptOnce(CDN.jszip);
        const zip = await JSZip.loadAsync(file);
        entriesEl.innerHTML = '';
        zip.forEach((path, entry) => {
          if (entry.dir) return;
          const r = document.createElement('div');
          r.className = 'list-item';
          r.innerHTML = `<span class="mono" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;">${path}</span><button class="btn btn-primary" style="padding:5px 10px;font-size:11.5px;">Extract</button>`;
          r.querySelector('button').onclick = async () => {
            const blob = await entry.async('blob');
            downloadBlob(blob, path.split('/').pop());
          };
          entriesEl.appendChild(r);
        });
      }

      tabC.onclick = () => setMode('create');
      tabE.onclick = () => setMode('extract');
      el.querySelector('#zipAddFiles').onchange = (e) => {
        files.push(...Array.from(e.target.files || []));
        e.target.value = '';
        renderFiles();
      };
      buildBtn.onclick = async () => {
        await loadScriptOnce(CDN.jszip);
        const zip = new JSZip();
        files.forEach((f) => zip.file(f.name, f));
        downloadBlob(await zip.generateAsync({ type: 'blob' }), 'mintkit-archive.zip');
      };
      el.querySelector('#zipOpenFile').onchange = (e) => { if (e.target.files[0]) inspectZip(e.target.files[0]); };

      setMode(mode);
      renderFiles();
      if (mode === 'extract' && incomingFile) inspectZip(incomingFile);
    },
  },

  {
    id: 'text-cleaner',
    name: 'Text Cleaner & Counter',
    desc: 'Word count, reading time, dedupe lines, sort A–Z, trim & case.',
    category: 'text',
    icon: 'text',
    accepts: ['text'],
    keywords: ['word', 'counter', 'text', 'clean', 'dedupe', 'sort'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="stats-grid">
          <div class="stat-box"><div class="stat-val" id="tcW">0</div><div class="stat-lbl">Words</div></div>
          <div class="stat-box"><div class="stat-val" id="tcC">0</div><div class="stat-lbl">Chars</div></div>
          <div class="stat-box"><div class="stat-val" id="tcL">0</div><div class="stat-lbl">Lines</div></div>
          <div class="stat-box"><div class="stat-val" id="tcR">0 min</div><div class="stat-lbl">Read Time</div></div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <button class="btn btn-surface" data-act="trim">Trim Spaces</button>
          <button class="btn btn-surface" data-act="empty">Remove Empty</button>
          <button class="btn btn-surface" data-act="dedupe">Dedupe Lines</button>
          <button class="btn btn-surface" data-act="sort">Sort A–Z</button>
          <button class="btn btn-surface" data-act="upper">UPPER</button>
          <button class="btn btn-surface" data-act="lower">lower</button>
          <button class="btn btn-primary" id="tcCopy" style="margin-left:auto;">Copy</button>
        </div>
        <textarea id="tcArea" rows="10" class="textarea" placeholder="Paste or type your text here..."></textarea>
      `;
      const area = el.querySelector('#tcArea');
      if (payload && payload.text) area.value = payload.text;
      if (payload && payload.file) payload.file.text().then((t) => { area.value = t; update(); });

      function update() {
        const t = area.value;
        const words = t.trim() ? t.trim().split(/\s+/).length : 0;
        el.querySelector('#tcW').textContent = words;
        el.querySelector('#tcC').textContent = t.length;
        el.querySelector('#tcL').textContent = t ? t.split(/\r?\n/).length : 0;
        el.querySelector('#tcR').textContent = words ? `~${Math.max(1, Math.ceil(words / 200))} min` : '0 min';
      }

      const ops = {
        trim: (t) => t.split('\n').map((l) => l.trim()).join('\n').trim(),
        empty: (t) => t.split(/\r?\n/).filter((l) => l.trim() !== '').join('\n'),
        dedupe: (t) => [...new Set(t.split(/\r?\n/))].join('\n'),
        sort: (t) => t.split(/\r?\n/).sort((a, b) => a.localeCompare(b)).join('\n'),
        upper: (t) => t.toUpperCase(),
        lower: (t) => t.toLowerCase(),
      };

      el.querySelectorAll('[data-act]').forEach((b) => {
        b.onclick = () => { area.value = ops[b.dataset.act](area.value); update(); };
      });
      area.oninput = update;
      el.querySelector('#tcCopy').onclick = async (e) => {
        await navigator.clipboard.writeText(area.value);
        e.target.textContent = 'Copied!';
        setTimeout(() => { e.target.textContent = 'Copy'; }, 1500);
      };
      update();
    },
  },

  {
    id: 'color-studio',
    name: 'Color & Contrast Studio',
    desc: 'Inspect HEX/RGB values and check WCAG AA/AAA readability.',
    category: 'text',
    icon: 'palette',
    accepts: [],
    keywords: ['color', 'hex', 'rgb', 'contrast', 'wcag', 'design'],
    mount(el) {
      el.innerHTML = `
        <div class="control-grid">
          <div class="panel" style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <div class="field-label" style="margin:0;">Text Color</div>
              <div id="csFgHex" class="mono" style="font-weight:700;">#111827</div>
            </div>
            <input type="color" id="csFg" value="#111827" style="width:44px;height:44px;border:2px solid var(--ink);border-radius:10px;cursor:pointer;" />
          </div>
          <div class="panel" style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <div class="field-label" style="margin:0;">Background</div>
              <div id="csBgHex" class="mono" style="font-weight:700;">#D1FAE5</div>
            </div>
            <input type="color" id="csBg" value="#D1FAE5" style="width:44px;height:44px;border:2px solid var(--ink);border-radius:10px;cursor:pointer;" />
          </div>
        </div>
        <div id="csPreview" style="padding:24px;border-radius:14px;border:2px solid var(--ink);box-shadow:var(--shadow-sm);margin-bottom:14px;">
          <div style="font-family:var(--font-display);font-size:21px;font-weight:700;">Mintkit Contrast Preview</div>
          <div style="font-size:13.5px;margin-top:4px;">High-contrast typography stays crisp and readable indoors and in daylight.</div>
        </div>
        <div id="csBadges" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;"></div>
      `;
      const fg = el.querySelector('#csFg');
      const bg = el.querySelector('#csBg');
      const prev = el.querySelector('#csPreview');
      const badges = el.querySelector('#csBadges');

      const toRgb = (hex) => {
        const n = parseInt(hex.slice(1), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      };
      const lum = ([r, g, b]) => {
        const a = [r, g, b].map((v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
      };

      function update() {
        el.querySelector('#csFgHex').textContent = fg.value.toUpperCase();
        el.querySelector('#csBgHex').textContent = bg.value.toUpperCase();
        prev.style.color = fg.value;
        prev.style.backgroundColor = bg.value;
        const l1 = lum(toRgb(fg.value));
        const l2 = lum(toRgb(bg.value));
        const ratio = ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
        badges.innerHTML = `
          <span class="panel mono" style="padding:7px 12px;font-weight:700;">Ratio ${ratio}:1</span>
          <span class="btn" style="cursor:default;background:${ratio >= 4.5 ? 'var(--mint)' : 'var(--danger-soft)'};color:#111827;">WCAG AA ${ratio >= 4.5 ? 'PASS' : 'FAIL'}</span>
          <span class="btn" style="cursor:default;background:${ratio >= 7 ? 'var(--mint)' : 'var(--butter)'};color:#111827;">WCAG AAA ${ratio >= 7 ? 'PASS' : 'FAIL'}</span>
        `;
      }
      fg.oninput = update;
      bg.oninput = update;
      update();
    },
  },

  {
    id: 'base64-tool',
    name: 'Base64 Encoder / Decoder',
    desc: 'Convert text or any file into Base64 / Data URLs and back.',
    category: 'dev',
    icon: 'code',
    accepts: ['*'],
    keywords: ['base64', 'encode', 'decode', 'dataurl'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="field-group">
          <label class="field-label">Plain Text</label>
          <textarea id="b64Plain" rows="4" class="textarea">Hello Mintkit!</textarea>
        </div>
        <div class="field-group">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <label class="field-label" style="margin:0;">Base64 Output</label>
            <button class="btn btn-butter" id="b64Copy" style="padding:5px 10px;font-size:11.5px;">Copy Base64</button>
          </div>
          <textarea id="b64Enc" rows="5" class="textarea mono">SGVsbG8gTWludGtpdCE=</textarea>
        </div>
        <div id="b64Err" class="error-box hidden"></div>
      `;
      const plain = el.querySelector('#b64Plain');
      const enc = el.querySelector('#b64Enc');
      const err = el.querySelector('#b64Err');

      if (payload && payload.file) {
        const r = new FileReader();
        r.onload = () => {
          plain.value = `Loaded file: ${payload.file.name} (${fmtBytes(payload.file.size)})`;
          enc.value = String(r.result || '');
        };
        r.readAsDataURL(payload.file);
      } else if (payload && payload.text) {
        plain.value = payload.text;
        enc.value = btoa(unescape(encodeURIComponent(payload.text)));
      }

      plain.oninput = () => {
        err.classList.add('hidden');
        try { enc.value = btoa(unescape(encodeURIComponent(plain.value))); }
        catch { err.textContent = 'Encoding failed.'; err.classList.remove('hidden'); }
      };
      enc.oninput = () => {
        err.classList.add('hidden');
        try { plain.value = decodeURIComponent(escape(atob(enc.value.trim()))); }
        catch { err.textContent = 'Invalid Base64 string.'; err.classList.remove('hidden'); }
      };
      el.querySelector('#b64Copy').onclick = async (e) => {
        await navigator.clipboard.writeText(enc.value);
        e.target.textContent = 'Copied!';
        setTimeout(() => { e.target.textContent = 'Copy Base64'; }, 1500);
      };
    },
  },
];

/* Universal Auto-Detection Engine */
function detectFileCategory(file) {
  const type = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  if (type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif)$/.test(name)) return 'image';
  if (type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
  if (type === 'application/json' || name.endsWith('.json')) return 'json';
  if (type.includes('zip') || name.endsWith('.zip')) return 'zip';
  if (type.startsWith('text/') || /\.(txt|md|csv|log|js|css|html|xml)$/.test(name)) return 'text';
  return 'other';
}

function matchToolsForFile(file) {
  const cat = detectFileCategory(file);
  return TOOLS.filter((t) => t.accepts.includes(cat) || t.accepts.includes('*'));
}

function matchToolsForText(text) {
  const trimmed = text.trim();
  const isJson = (trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'));
  if (isJson) {
    return TOOLS.filter((t) => ['json-formatter', 'text-cleaner', 'base64-tool'].includes(t.id));
  }
  return TOOLS.filter((t) => ['text-cleaner', 'qr-generator', 'base64-tool', 'json-formatter'].includes(t.id));
}
