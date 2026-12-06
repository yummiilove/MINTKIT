registerTools([
  {
    id: 'merge-pdf',
    name: 'Merge PDF',
    desc: 'Combine multiple PDFs and reorder them locally.',
    category: 'pdf',
    icon: 'pdf',
    accepts: ['pdf'],
    keywords: ['merge', 'combine', 'join', 'pdf'],
    mount(el, payload) {
      let files = payload && payload.file ? [payload.file] : [];
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="application/pdf" multiple class="hidden" id="mpFiles" />
          <strong>Add PDF files (2 or more)</strong>
          <span style="font-size:12px;color:var(--text-muted);">Processed offline with pdf-lib</span>
        </label>
        <div id="mpList" style="margin:14px 0;"></div>
        <div id="mpErr" class="error-box hidden"></div>
        <button class="btn btn-primary" id="mpRun" style="width:100%;padding:12px;" disabled>Merge & Download PDF</button>
      `;
      const list = el.querySelector('#mpList'), err = el.querySelector('#mpErr'), run = el.querySelector('#mpRun');
      function render() {
        list.innerHTML = '';
        files.forEach((f, i) => {
          const r = document.createElement('div'); r.className = 'list-item';
          r.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;">${i + 1}. ${f.name}</span><div style="display:flex;gap:5px;"><button class="btn btn-surface" style="padding:4px 8px;font-size:11px;" data-u="${i}">↑</button><button class="btn btn-surface" style="padding:4px 8px;font-size:11px;" data-d="${i}">↓</button><button class="btn btn-danger" style="padding:4px 8px;font-size:11px;" data-x="${i}">✕</button></div>`;
          list.appendChild(r);
        });
        list.querySelectorAll('[data-u]').forEach((b) => { b.onclick = () => { const i = +b.dataset.u; if (i > 0) { [files[i - 1], files[i]] = [files[i], files[i - 1]]; render(); } }; });
        list.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { const i = +b.dataset.d; if (i < files.length - 1) { [files[i + 1], files[i]] = [files[i], files[i + 1]]; render(); } }; });
        list.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { files.splice(+b.dataset.x, 1); render(); }; });
        run.disabled = files.length < 2;
        run.textContent = files.length >= 2 ? `Merge ${files.length} PDFs & Download` : 'Add at least 2 PDFs';
      }
      el.querySelector('#mpFiles').onchange = (e) => { files.push(...Array.from(e.target.files || [])); e.target.value = ''; render(); };
      run.onclick = async () => {
        err.classList.add('hidden'); run.disabled = true; run.textContent = 'Merging...';
        try {
          await loadScriptOnce(CDN.pdfLib);
          const merged = await PDFLib.PDFDocument.create();
          for (const f of files) {
            const doc = await PDFLib.PDFDocument.load(await f.arrayBuffer());
            const pages = await merged.copyPages(doc, doc.getPageIndices());
            pages.forEach((p) => merged.addPage(p));
          }
          downloadBlob(new Blob([await merged.save()], { type: 'application/pdf' }), 'mintkit-merged.pdf');
        } catch (e) { err.textContent = e.message || 'Merge failed.'; err.classList.remove('hidden'); }
        finally { render(); }
      };
      render();
    },
  },

  {
    id: 'images-to-pdf',
    name: 'Images to PDF',
    desc: 'Turn photos, HEIC, WebP, or notes into one clean PDF document.',
    category: 'pdf',
    icon: 'image',
    accepts: ['image'],
    keywords: ['images', 'pdf', 'heic', 'photos', 'scan'],
    mount(el, payload) {
      let files = payload && payload.file ? [payload.file] : [];
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*,.heic,.heif" multiple class="hidden" id="i2pFiles" />
          <strong>Add images (JPG, PNG, WebP, HEIC)</strong>
          <span style="font-size:12px;color:var(--text-muted);">Each image becomes one PDF page</span>
        </label>
        <div id="i2pList" style="margin:14px 0;"></div>
        <button class="btn btn-primary" id="i2pRun" style="width:100%;padding:12px;" disabled>Create & Download PDF</button>
      `;
      const list = el.querySelector('#i2pList'), run = el.querySelector('#i2pRun');
      function render() {
        list.innerHTML = '';
        files.forEach((f, i) => {
          const r = document.createElement('div'); r.className = 'list-item';
          r.innerHTML = `<span>${i + 1}. ${f.name}</span><button class="btn btn-danger" style="padding:4px 8px;font-size:11px;" data-x="${i}">✕</button>`;
          list.appendChild(r);
        });
        list.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { files.splice(+b.dataset.x, 1); render(); }; });
        run.disabled = !files.length;
      }
      el.querySelector('#i2pFiles').onchange = (e) => { files.push(...Array.from(e.target.files || [])); e.target.value = ''; render(); };
      run.onclick = async () => {
        run.disabled = true; run.textContent = 'Building PDF...';
        try {
          await loadScriptOnce(CDN.pdfLib);
          const pdf = await PDFLib.PDFDocument.create();
          for (const f of files) {
            const img = await loadAnyImage(f);
            const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
            const ctx = c.getContext('2d'); ctx.fillStyle = '#FFF'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0);
            const jpgBlob = await exportCanvas(c, 'image/jpeg', 0.9);
            const emb = await pdf.embedJpg(await jpgBlob.arrayBuffer());
            const page = pdf.addPage([emb.width, emb.height]);
            page.drawImage(emb, { x: 0, y: 0, width: emb.width, height: emb.height });
          }
          downloadBlob(new Blob([await pdf.save()], { type: 'application/pdf' }), 'mintkit-images.pdf');
        } finally { run.textContent = 'Create & Download PDF'; render(); }
      };
      render();
    },
  },

  {
    id: 'split-pdf',
    name: 'Split / Extract PDF',
    desc: 'Extract specific page ranges (e.g. 1-3, 5) into a new PDF.',
    category: 'pdf',
    icon: 'split',
    accepts: ['pdf'],
    keywords: ['split', 'extract', 'pages', 'cut', 'pdf'],
    mount(el, payload) {
      let file = payload && payload.file ? payload.file : null, total = 0;
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="application/pdf" class="hidden" id="spFile" />
          <strong>Choose a PDF file</strong>
          <span id="spInfo" style="font-size:12px;color:var(--text-muted);">Extract exact pages locally</span>
        </label>
        <div id="spBody" class="hidden" style="margin-top:14px;">
          <div class="field-group"><label class="field-label" id="spLbl">Pages</label><input type="text" id="spRange" class="input mono" value="1" /></div>
          <div id="spErr" class="error-box hidden"></div>
          <button class="btn btn-primary" id="spRun" style="width:100%;padding:12px;">Extract Pages & Download</button>
        </div>
      `;
      async function load(f) {
        file = f;
        await loadScriptOnce(CDN.pdfLib);
        const doc = await PDFLib.PDFDocument.load(await f.arrayBuffer());
        total = doc.getPageCount();
        el.querySelector('#spInfo').textContent = `${f.name} (${total} pages)`;
        el.querySelector('#spLbl').textContent = `Pages (1 to ${total}) — e.g. 1-3, 5`;
        el.querySelector('#spRange').value = total > 1 ? `1-${Math.min(2, total)}` : '1';
        el.querySelector('#spBody').classList.remove('hidden');
      }
      el.querySelector('#spFile').onchange = (e) => e.target.files[0] && load(e.target.files[0]);
      el.querySelector('#spRun').onclick = async () => {
        const err = el.querySelector('#spErr'); err.classList.add('hidden');
        const set = new Set();
        el.querySelector('#spRange').value.split(',').forEach((p) => {
          const t = p.trim();
          if (t.includes('-')) {
            const [a, b] = t.split('-').map((n) => parseInt(n, 10));
            if (!isNaN(a) && !isNaN(b)) for (let i = Math.max(1, a); i <= Math.min(total, b); i++) set.add(i - 1);
          } else {
            const n = parseInt(t, 10);
            if (!isNaN(n) && n >= 1 && n <= total) set.add(n - 1);
          }
        });
        const idx = Array.from(set).sort((a, b) => a - b);
        if (!idx.length) { err.textContent = 'Enter valid pages.'; err.classList.remove('hidden'); return; }
        const src = await PDFLib.PDFDocument.load(await file.arrayBuffer());
        const out = await PDFLib.PDFDocument.create();
        (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
        downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), `extracted-${file.name}`);
      };
      if (file) load(file);
    },
  },

  {
    id: 'pdf-to-images',
    name: 'PDF to Images (PNG/JPG)',
    desc: 'Render every PDF page into crisp PNG/JPG images locally and download as ZIP.',
    category: 'pdf',
    icon: 'image',
    accepts: ['pdf'],
    keywords: ['pdf', 'png', 'jpg', 'render', 'export', 'pages'],
    mount(el, payload) {
      let file = payload && payload.file ? payload.file : null;
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="application/pdf" class="hidden" id="p2iFile" />
          <strong>Select a PDF file</strong>
          <span id="p2iName" style="font-size:12px;color:var(--text-muted);">Renders locally with pdf.js</span>
        </label>
        <div class="control-grid">
          <div class="panel"><label class="field-label">Format</label><select id="p2iFmt" class="select"><option value="image/png">PNG (Crisp)</option><option value="image/jpeg">JPEG (Lighter)</option></select></div>
          <div class="panel"><label class="field-label">Resolution Scale</label><select id="p2iScale" class="select"><option value="1.5">1.5x (Standard)</option><option value="2">2x (HD)</option></select></div>
        </div>
        <button class="btn btn-primary" id="p2iRun" style="width:100%;padding:12px;" disabled>Render Pages & Download ZIP</button>
      `;
      const btn = el.querySelector('#p2iRun');
      const setF = (f) => { file = f; el.querySelector('#p2iName').textContent = f.name; btn.disabled = false; };
      el.querySelector('#p2iFile').onchange = (e) => e.target.files[0] && setF(e.target.files[0]);
      btn.onclick = async () => {
        btn.disabled = true; btn.textContent = 'Rendering pages...';
        try {
          await loadScriptOnce(CDN.pdfJs);
          await loadScriptOnce(CDN.jszip);
          pdfjsLib.GlobalWorkerOptions.workerSrc = CDN.pdfJsWorker;
          const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
          const zip = new JSZip();
          const fmt = el.querySelector('#p2iFmt').value;
          const ext = fmt === 'image/png' ? 'png' : 'jpg';
          const scale = Number(el.querySelector('#p2iScale').value);
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const vp = page.getViewport({ scale });
            const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
            await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
            zip.file(`page-${i}.${ext}`, await exportCanvas(c, fmt, 0.9));
          }
          downloadBlob(await zip.generateAsync({ type: 'blob' }), `${file.name.replace(/\.pdf$/i, '')}-pages.zip`);
        } finally { btn.disabled = false; btn.textContent = 'Render Pages & Download ZIP'; }
      };
      if (file) setF(file);
    },
  },

  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    desc: 'Reduce large scanned PDF sizes locally with adjustable DPI & JPEG quality.',
    category: 'pdf',
    icon: 'pdf',
    accepts: ['pdf'],
    keywords: ['compress', 'shrink', 'reduce', 'size', 'pdf'],
    mount(el, payload) {
      let file = payload && payload.file ? payload.file : null;
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="application/pdf" class="hidden" id="cpFile" />
          <strong>Select a PDF to compress</strong>
          <span id="cpName" style="font-size:12px;color:var(--text-muted);">Best for heavy scanned PDFs & notes</span>
        </label>
        <div class="panel" style="margin:14px 0;">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:6px;">
            <span>Compression Quality</span><span id="cpQV" class="mono">60%</span>
          </div>
          <input type="range" id="cpQ" min="25" max="90" step="5" value="60" style="width:100%;accent-color:#10B981;" />
        </div>
        <button class="btn btn-primary" id="cpRun" style="width:100%;padding:12px;" disabled>Compress & Download PDF</button>
        <div id="cpRes" class="result-banner hidden"></div>
      `;
      const btn = el.querySelector('#cpRun'), qIn = el.querySelector('#cpQ');
      qIn.oninput = () => { el.querySelector('#cpQV').textContent = qIn.value + '%'; };
      const setF = (f) => { file = f; el.querySelector('#cpName').textContent = `${f.name} (${fmtBytes(f.size)})`; btn.disabled = false; };
      el.querySelector('#cpFile').onchange = (e) => e.target.files[0] && setF(e.target.files[0]);
      btn.onclick = async () => {
        btn.disabled = true; btn.textContent = 'Compressing locally...';
        try {
          await loadScriptOnce(CDN.pdfJs);
          await loadScriptOnce(CDN.pdfLib);
          pdfjsLib.GlobalWorkerOptions.workerSrc = CDN.pdfJsWorker;
          const src = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
          const outPdf = await PDFLib.PDFDocument.create();
          const q = Number(qIn.value) / 100;
          for (let i = 1; i <= src.numPages; i++) {
            const page = await src.getPage(i);
            const vp = page.getViewport({ scale: 1.25 });
            const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
            await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
            const jpg = await exportCanvas(c, 'image/jpeg', q);
            const emb = await outPdf.embedJpg(await jpg.arrayBuffer());
            const np = outPdf.addPage([vp.width, vp.height]);
            np.drawImage(emb, { x: 0, y: 0, width: vp.width, height: vp.height });
          }
          const bytes = await outPdf.save();
          const blob = new Blob([bytes], { type: 'application/pdf' });
          el.querySelector('#cpRes').innerHTML = `<strong>Done!</strong> ${fmtBytes(file.size)} → <strong>${fmtBytes(blob.size)}</strong>`;
          el.querySelector('#cpRes').classList.remove('hidden');
          downloadBlob(blob, `compressed-${file.name}`);
        } finally { btn.disabled = false; btn.textContent = 'Compress & Download PDF'; }
      };
      if (file) setF(file);
    },
  },

  {
    id: 'rotate-delete-pdf',
    name: 'Rotate & Delete PDF Pages',
    desc: 'Rotate all/selected pages 90°/180°/270° or delete unwanted pages locally.',
    category: 'pdf',
    icon: 'convert',
    accepts: ['pdf'],
    keywords: ['rotate', 'delete', 'remove', 'pages', 'pdf'],
    mount(el, payload) {
      let file = payload && payload.file ? payload.file : null;
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="application/pdf" class="hidden" id="rdFile" />
          <strong>Select a PDF file</strong>
          <span id="rdName" style="font-size:12px;color:var(--text-muted);">Rotate or drop pages cleanly</span>
        </label>
        <div class="control-grid">
          <div class="panel"><label class="field-label">Rotate All Pages</label><select id="rdAng" class="select"><option value="0">0° (No rotation)</option><option value="90">90° Clockwise</option><option value="180">180° Flip</option><option value="270">270° Counter-CW</option></select></div>
          <div class="panel"><label class="field-label">Delete Pages (Optional, e.g. 2, 5)</label><input type="text" id="rdDel" class="input mono" placeholder="e.g. 1, 4" /></div>
        </div>
        <button class="btn btn-primary" id="rdRun" style="width:100%;padding:12px;" disabled>Apply & Download PDF</button>
      `;
      const btn = el.querySelector('#rdRun');
      const setF = (f) => { file = f; el.querySelector('#rdName').textContent = f.name; btn.disabled = false; };
      el.querySelector('#rdFile').onchange = (e) => e.target.files[0] && setF(e.target.files[0]);
      btn.onclick = async () => {
        await loadScriptOnce(CDN.pdfLib);
        const doc = await PDFLib.PDFDocument.load(await file.arrayBuffer());
        const delSet = new Set(el.querySelector('#rdDel').value.split(',').map((n) => parseInt(n.trim(), 10) - 1).filter((n) => !isNaN(n)));
        const ang = Number(el.querySelector('#rdAng').value);
        for (let i = doc.getPageCount() - 1; i >= 0; i--) {
          if (delSet.has(i) && doc.getPageCount() > 1) doc.removePage(i);
        }
        if (ang) doc.getPages().forEach((p) => p.setRotation(PDFLib.degrees((p.getRotation().angle + ang) % 360)));
        downloadBlob(new Blob([await doc.save()], { type: 'application/pdf' }), `edited-${file.name}`);
      };
      if (file) setF(file);
    },
  },

  {
    id: 'watermark-pdf',
    name: 'Watermark & Page Numbers PDF',
    desc: 'Stamp diagonal watermark text and auto page numbers across every PDF page.',
    category: 'pdf',
    icon: 'shield',
    accepts: ['pdf'],
    keywords: ['watermark', 'page numbers', 'stamp', 'confidential', 'pdf'],
    mount(el, payload) {
      let file = payload && payload.file ? payload.file : null;
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="application/pdf" class="hidden" id="wpFile" />
          <strong>Select a PDF file</strong>
          <span id="wpName" style="font-size:12px;color:var(--text-muted);">Adds text watermark & optional footer page numbers</span>
        </label>
        <div class="control-grid">
          <div class="panel"><label class="field-label">Watermark Text</label><input type="text" id="wpText" class="input" value="CONFIDENTIAL" /></div>
          <div class="panel" style="display:flex;align-items:center;"><label style="font-weight:700;font-size:13px;"><input type="checkbox" id="wpNums" checked /> Add Page Numbers (1 / N)</label></div>
        </div>
        <button class="btn btn-primary" id="wpRun" style="width:100%;padding:12px;" disabled>Stamp & Download PDF</button>
      `;
      const btn = el.querySelector('#wpRun');
      const setF = (f) => { file = f; el.querySelector('#wpName').textContent = f.name; btn.disabled = false; };
      el.querySelector('#wpFile').onchange = (e) => e.target.files[0] && setF(e.target.files[0]);
      btn.onclick = async () => {
        await loadScriptOnce(CDN.pdfLib);
        const doc = await PDFLib.PDFDocument.load(await file.arrayBuffer());
        const font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
        const wm = el.querySelector('#wpText').value.trim();
        const addNums = el.querySelector('#wpNums').checked;
        const pages = doc.getPages();
        pages.forEach((p, idx) => {
          const { width, height } = p.getSize();
          if (wm) {
            p.drawText(wm, { x: width * 0.18, y: height * 0.45, size: 42, font, color: PDFLib.rgb(0.6, 0.6, 0.6), opacity: 0.28, rotate: PDFLib.degrees(35) });
          }
          if (addNums) {
            p.drawText(`${idx + 1} / ${pages.length}`, { x: width / 2 - 15, y: 18, size: 11, font, color: PDFLib.rgb(0.25, 0.25, 0.25) });
          }
        });
        downloadBlob(new Blob([await doc.save()], { type: 'application/pdf' }), `stamped-${file.name}`);
      };
      if (file) setF(file);
    },
  },

  {
    id: 'pdf-signer',
    name: 'PDF Signer (Draw Signature)',
    desc: 'Draw your signature locally and place it onto any page of a PDF—zero uploads.',
    category: 'pdf',
    icon: 'pen',
    accepts: ['pdf'],
    keywords: ['sign', 'signature', 'pdf', 'agreement', 'contract', 'draw'],
    mount(el, payload) {
      let file = payload && payload.file ? payload.file : null;
      let drawing = false;
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="application/pdf" class="hidden" id="psFile" />
          <strong>Select PDF to sign</strong>
          <span id="psName" style="font-size:12px;color:var(--text-muted);">100% private local signing</span>
        </label>
        <div class="panel" style="margin:14px 0;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span class="field-label" style="margin:0;">Draw Signature Below</span>
            <button class="btn btn-surface" id="psClear" style="padding:4px 10px;font-size:11.5px;">Clear</button>
          </div>
          <canvas id="psPad" width="520" height="150" style="width:100%;height:140px;background:#FFF;border:2px solid var(--ink);border-radius:10px;cursor:crosshair;touch-action:none;"></canvas>
        </div>
        <div class="control-grid">
          <div class="panel"><label class="field-label">Page Number (0 = Last Page)</label><input type="number" id="psPage" class="input mono" value="0" min="0" /></div>
          <div class="panel"><label class="field-label">Position</label><select id="psPos" class="select"><option value="br">Bottom Right</option><option value="bl">Bottom Left</option><option value="bc">Bottom Center</option></select></div>
        </div>
        <button class="btn btn-primary" id="psRun" style="width:100%;padding:12px;" disabled>Sign & Download PDF</button>
      `;
      const pad = el.querySelector('#psPad'), ctx = pad.getContext('2d'), btn = el.querySelector('#psRun');
      ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = '#111827';
      const pos = (e) => {
        const r = pad.getBoundingClientRect();
        return { x: ((e.clientX - r.left) / r.width) * pad.width, y: ((e.clientY - r.top) / r.height) * pad.height };
      };
      pad.onpointerdown = (e) => { drawing = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); pad.setPointerCapture(e.pointerId); };
      pad.onpointermove = (e) => { if (!drawing) return; const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
      pad.onpointerup = () => { drawing = false; };
      el.querySelector('#psClear').onclick = () => ctx.clearRect(0, 0, pad.width, pad.height);
      const setF = (f) => { file = f; el.querySelector('#psName').textContent = f.name; btn.disabled = false; };
      el.querySelector('#psFile').onchange = (e) => e.target.files[0] && setF(e.target.files[0]);
      btn.onclick = async () => {
        await loadScriptOnce(CDN.pdfLib);
        const doc = await PDFLib.PDFDocument.load(await file.arrayBuffer());
        const pngBlob = await exportCanvas(pad, 'image/png');
        const sig = await doc.embedPng(await pngBlob.arrayBuffer());
        const pNum = Number(el.querySelector('#psPage').value);
        const targetIdx = pNum === 0 ? doc.getPageCount() - 1 : Math.min(doc.getPageCount() - 1, Math.max(0, pNum - 1));
        const page = doc.getPage(targetIdx);
        const { width } = page.getSize();
        const sw = 160, sh = 46;
        const align = el.querySelector('#psPos').value;
        const x = align === 'bl' ? 48 : align === 'bc' ? (width - sw) / 2 : width - sw - 48;
        page.drawImage(sig, { x, y: 42, width: sw, height: sh });
        downloadBlob(new Blob([await doc.save()], { type: 'application/pdf' }), `signed-${file.name}`);
      };
      if (file) setF(file);
    },
  },
]);
