registerTools([
  {
    id: 'image-compressor',
    name: 'Image Compressor',
    desc: 'Shrink JPG, PNG, WebP, AVIF & HEIC with live quality or exact Target-KB mode.',
    category: 'images',
    icon: 'image',
    accepts: ['image'],
    keywords: ['compress', 'kb', 'optimize', 'heic', 'webp', 'avif', 'jpg', 'png'],
    mount(el, payload) {
      let file = payload && payload.file ? payload.file : null;
      let loadedImg = null;
      let outBlob = null;

      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*,.heic,.heif,.avif,.webp,.svg" class="hidden" id="icFile" />
          <strong>Choose an image (JPG, PNG, WebP, AVIF, HEIC, SVG)</strong>
          <span id="icName" style="font-size:12px;color:var(--text-muted);">100% local compression</span>
        </label>
        <div id="icBody" class="hidden">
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
                <option value="image/webp">WebP (Smallest web size)</option>
                <option value="image/avif">AVIF (Next-gen)</option>
              </select>
            </div>
            <div class="panel">
              <label class="field-label">Optional Target KB</label>
              <div style="display:flex;gap:6px;">
                <input type="number" id="icTargetKb" class="input mono" placeholder="e.g. 100" min="5" />
                <button class="btn btn-butter" id="icHitKb" style="flex-shrink:0;">Hit KB</button>
              </div>
            </div>
          </div>
          <div class="result-banner">
            <div id="icStats" style="font-size:13.5px;font-weight:600;"></div>
            <button class="btn btn-primary" id="icDl">Download</button>
          </div>
          <div class="panel" style="text-align:center;">
            <img id="icPreview" class="preview-img" alt="Preview" />
          </div>
        </div>
        <div id="icErr" class="error-box hidden"></div>
      `;

      const body = el.querySelector('#icBody');
      const nameEl = el.querySelector('#icName');
      const qual = el.querySelector('#icQual');
      const qualVal = el.querySelector('#icQualVal');
      const fmt = el.querySelector('#icFmt');
      const stats = el.querySelector('#icStats');
      const preview = el.querySelector('#icPreview');
      const err = el.querySelector('#icErr');

      async function render(qOverride) {
        if (!loadedImg) return;
        const q = qOverride !== undefined ? qOverride : Number(qual.value) / 100;
        qualVal.textContent = Math.round(q * 100) + '%';
        const c = document.createElement('canvas');
        c.width = loadedImg.width;
        c.height = loadedImg.height;
        const ctx = c.getContext('2d');
        if (fmt.value === 'image/jpeg') { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(loadedImg, 0, 0);
        outBlob = await exportCanvas(c, fmt.value, q);
        const saved = Math.round((1 - outBlob.size / file.size) * 100);
        stats.innerHTML = `${fmtBytes(file.size)} → <strong>${fmtBytes(outBlob.size)}</strong> ${saved > 0 ? `<span class="kbd" style="margin-left:6px;">-${saved}%</span>` : ''}`;
        preview.src = URL.createObjectURL(outBlob);
      }

      async function handleFile(f) {
        err.classList.add('hidden');
        try {
          file = f;
          nameEl.textContent = 'Decoding ' + f.name + '...';
          loadedImg = await loadAnyImage(f);
          nameEl.textContent = `${f.name} (${loadedImg.width}×${loadedImg.height} · ${fmtBytes(f.size)})`;
          body.classList.remove('hidden');
          await render();
        } catch (e) {
          err.textContent = e.message;
          err.classList.remove('hidden');
        }
      }

      el.querySelector('#icFile').onchange = (e) => e.target.files[0] && handleFile(e.target.files[0]);
      qual.oninput = () => render();
      fmt.onchange = () => render();
      el.querySelector('#icHitKb').onclick = async () => {
        const kb = Number(el.querySelector('#icTargetKb').value);
        if (!kb || !loadedImg) return;
        const targetBytes = kb * 1000;
        let lo = 0.05, hi = 0.95, bestQ = 0.5;
        const c = document.createElement('canvas');
        c.width = loadedImg.width; c.height = loadedImg.height;
        const ctx = c.getContext('2d');
        if (fmt.value === 'image/jpeg') { ctx.fillStyle = '#FFF'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(loadedImg, 0, 0);
        for (let i = 0; i < 8; i++) {
          const mid = (lo + hi) / 2;
          const b = await exportCanvas(c, fmt.value, mid);
          if (b.size <= targetBytes) { bestQ = mid; lo = mid; } else { hi = mid; }
        }
        qual.value = Math.round(bestQ * 100);
        await render(bestQ);
      };
      el.querySelector('#icDl').onclick = () => {
        if (!outBlob) return;
        const ext = fmt.value.split('/')[1].replace('jpeg', 'jpg');
        downloadBlob(outBlob, `compressed-${file.name.replace(/\.[^.]+$/, '')}.${ext}`);
      };
      if (file) handleFile(file);
    },
  },

  {
    id: 'image-converter',
    name: 'Universal Image Converter',
    desc: 'Convert HEIC, AVIF, WebP, PNG, JPG, GIF, BMP & SVG → PNG/JPG/WebP/AVIF/ICO (Batch ZIP).',
    category: 'images',
    icon: 'convert',
    accepts: ['image', 'svg'],
    keywords: ['convert', 'heic', 'avif', 'webp', 'png', 'jpg', 'ico', 'svg', 'batch'],
    mount(el, payload) {
      let files = payload && payload.file ? [payload.file] : [];
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*,.heic,.heif,.avif,.webp,.svg,.bmp,.ico" multiple class="hidden" id="convFiles" />
          <strong>Select 1 or more images (incl. iPhone HEIC & SVG)</strong>
          <span style="font-size:12px;color:var(--text-muted);">Batch converts into a ZIP automatically when 2+ files are added</span>
        </label>
        <div id="convList" style="margin:14px 0;"></div>
        <div class="control-grid">
          <div class="panel">
            <label class="field-label">Target Output Format</label>
            <select id="convFmt" class="select">
              <option value="image/png">PNG (Lossless)</option>
              <option value="image/jpeg">JPEG (Universal)</option>
              <option value="image/webp">WebP (Modern web)</option>
              <option value="image/avif">AVIF (Ultra small)</option>
              <option value="image/x-icon">ICO (64×64 Favicon)</option>
            </select>
          </div>
        </div>
        <div id="convErr" class="error-box hidden"></div>
        <button class="btn btn-primary" id="convRun" style="width:100%;padding:12px;" disabled>Convert & Download</button>
      `;
      const list = el.querySelector('#convList');
      const runBtn = el.querySelector('#convRun');
      const err = el.querySelector('#convErr');

      function renderList() {
        list.innerHTML = '';
        files.forEach((f, i) => {
          const row = document.createElement('div');
          row.className = 'list-item';
          row.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;">${i + 1}. ${f.name} (${fmtBytes(f.size)})</span><button class="btn btn-danger" style="padding:4px 8px;font-size:11px;" data-rm="${i}">✕</button>`;
          list.appendChild(row);
        });
        list.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = () => { files.splice(Number(b.dataset.rm), 1); renderList(); }; });
        runBtn.disabled = files.length === 0;
        runBtn.textContent = files.length > 1 ? `Convert ${files.length} Images & Download ZIP` : 'Convert & Download';
      }

      el.querySelector('#convFiles').onchange = (e) => { files.push(...Array.from(e.target.files || [])); e.target.value = ''; renderList(); };
      runBtn.onclick = async () => {
        err.classList.add('hidden');
        runBtn.disabled = true;
        runBtn.textContent = 'Converting...';
        const mime = el.querySelector('#convFmt').value;
        const ext = mime === 'image/x-icon' ? 'ico' : mime.split('/')[1].replace('jpeg', 'jpg');
        try {
          if (files.length === 1) {
            const img = await loadAnyImage(files[0]);
            const c = document.createElement('canvas');
            c.width = img.width; c.height = img.height;
            const ctx = c.getContext('2d');
            if (mime === 'image/jpeg') { ctx.fillStyle = '#FFF'; ctx.fillRect(0, 0, c.width, c.height); }
            ctx.drawImage(img, 0, 0);
            const blob = await exportCanvas(c, mime, 0.92);
            downloadBlob(blob, `${files[0].name.replace(/\.[^.]+$/, '')}.${ext}`);
          } else {
            await loadScriptOnce(CDN.jszip);
            const zip = new JSZip();
            for (const f of files) {
              const img = await loadAnyImage(f);
              const c = document.createElement('canvas');
              c.width = img.width; c.height = img.height;
              const ctx = c.getContext('2d');
              if (mime === 'image/jpeg') { ctx.fillStyle = '#FFF'; ctx.fillRect(0, 0, c.width, c.height); }
              ctx.drawImage(img, 0, 0);
              const blob = await exportCanvas(c, mime, 0.92);
              zip.file(`${f.name.replace(/\.[^.]+$/, '')}.${ext}`, blob);
            }
            downloadBlob(await zip.generateAsync({ type: 'blob' }), `mintkit-converted-${ext}.zip`);
          }
        } catch (e) {
          err.textContent = e.message;
          err.classList.remove('hidden');
        } finally {
          renderList();
        }
      };
      renderList();
    },
  },

  {
    id: 'image-resizer',
    name: 'Image Resizer & Transform',
    desc: 'Resize by pixels, lock aspect ratio, rotate 90°, flip, or use social presets.',
    category: 'images',
    icon: 'crop',
    accepts: ['image'],
    keywords: ['resize', 'crop', 'rotate', 'flip', 'instagram', 'linkedin', 'dimensions'],
    mount(el, payload) {
      let img = null, file = payload && payload.file ? payload.file : null;
      let rot = 0, flipH = 1, flipV = 1, ratio = 1;

      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*,.heic,.heif" class="hidden" id="irFile" />
          <strong>Select an image to resize or rotate</strong>
          <span id="irInfo" style="font-size:12px;color:var(--text-muted);">Supports aspect-lock & social presets</span>
        </label>
        <div id="irBody" class="hidden">
          <div class="tab-row" style="margin-top:14px;">
            <button class="btn btn-surface ir-pre" data-w="1080" data-h="1080">IG Square (1080)</button>
            <button class="btn btn-surface ir-pre" data-w="1080" data-h="1920">Story / Reel</button>
            <button class="btn btn-surface ir-pre" data-w="1200" data-h="630">OG / LinkedIn</button>
            <button class="btn btn-surface ir-pre" data-w="1280" data-h="720">YouTube Thumb</button>
          </div>
          <div class="control-grid">
            <div class="panel"><label class="field-label">Width (px)</label><input type="number" id="irW" class="input mono" /></div>
            <div class="panel"><label class="field-label">Height (px)</label><input type="number" id="irH" class="input mono" /></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px;">
            <label style="font-size:12.5px;font-weight:700;"><input type="checkbox" id="irLock" checked /> Lock Aspect</label>
            <button class="btn btn-surface" id="irRot">↻ Rotate 90°</button>
            <button class="btn btn-surface" id="irFlipH">⇄ Flip H</button>
            <button class="btn btn-surface" id="irFlipV">⇅ Flip V</button>
            <button class="btn btn-primary" id="irDl" style="margin-left:auto;">Export PNG</button>
          </div>
          <div class="panel" style="text-align:center;"><canvas id="irCanvas" style="max-width:100%;max-height:300px;border:2px solid var(--ink);border-radius:10px;"></canvas></div>
        </div>
      `;

      const wIn = el.querySelector('#irW'), hIn = el.querySelector('#irH'), lock = el.querySelector('#irLock');
      const canvas = el.querySelector('#irCanvas');

      function draw() {
        if (!img) return;
        const w = Math.max(1, Number(wIn.value) || img.width);
        const h = Math.max(1, Number(hIn.value) || img.height);
        const swap = (rot % 180) !== 0;
        canvas.width = swap ? h : w;
        canvas.height = swap ? w : h;
        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rot * Math.PI) / 180);
        ctx.scale(flipH, flipV);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        ctx.restore();
      }

      async function load(f) {
        file = f;
        img = await loadAnyImage(f);
        ratio = img.width / img.height;
        wIn.value = img.width; hIn.value = img.height;
        el.querySelector('#irInfo').textContent = `${f.name} (${img.width}×${img.height})`;
        el.querySelector('#irBody').classList.remove('hidden');
        draw();
      }

      el.querySelector('#irFile').onchange = (e) => e.target.files[0] && load(e.target.files[0]);
      wIn.oninput = () => { if (lock.checked) hIn.value = Math.round(Number(wIn.value) / ratio); draw(); };
      hIn.oninput = () => { if (lock.checked) wIn.value = Math.round(Number(hIn.value) * ratio); draw(); };
      el.querySelector('#irRot').onclick = () => { rot = (rot + 90) % 360; draw(); };
      el.querySelector('#irFlipH').onclick = () => { flipH *= -1; draw(); };
      el.querySelector('#irFlipV').onclick = () => { flipV *= -1; draw(); };
      el.querySelectorAll('.ir-pre').forEach((b) => {
        b.onclick = () => { lock.checked = false; wIn.value = b.dataset.w; hIn.value = b.dataset.h; draw(); };
      });
      el.querySelector('#irDl').onclick = () => canvas.toBlob((b) => downloadBlob(b, `resized-${file.name.replace(/\.[^.]+$/, '')}.png`), 'image/png');
      if (file) load(file);
    },
  },

  {
    id: 'exam-photo-resizer',
    name: 'Exam Photo & Signature Resizer',
    desc: 'Hit exact 20 KB / 50 KB / 100 KB limits for SSC, UPSC, JEE, NEET, GATE & PAN portals.',
    category: 'images',
    icon: 'crop',
    accepts: ['image'],
    keywords: ['exam', 'ssc', 'upsc', 'neet', 'jee', 'passport', 'signature', '20kb', '50kb', '100kb'],
    mount(el, payload) {
      let img = null, file = payload && payload.file ? payload.file : null, outBlob = null;

      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*,.heic,.heif" class="hidden" id="exFile" />
          <strong>Upload Photo or Signature</strong>
          <span id="exInfo" style="font-size:12px;color:var(--text-muted);">Auto-hits strict government & college portal KB limits</span>
        </label>
        <div id="exBody" class="hidden">
          <div class="tab-row" style="margin-top:14px;">
            <button class="btn btn-butter ex-pre" data-w="350" data-h="450" data-kb="50">Passport Photo (≤50 KB)</button>
            <button class="btn btn-surface ex-pre" data-w="350" data-h="450" data-kb="100">NEET / JEE Photo (≤100 KB)</button>
            <button class="btn btn-surface ex-pre" data-w="280" data-h="120" data-kb="20">Signature (≤20 KB)</button>
            <button class="btn btn-surface ex-pre" data-w="213" data-h="213" data-kb="30">PAN Card (≤30 KB)</button>
          </div>
          <div class="control-grid">
            <div class="panel"><label class="field-label">Width (px)</label><input type="number" id="exW" class="input mono" value="350" /></div>
            <div class="panel"><label class="field-label">Height (px)</label><input type="number" id="exH" class="input mono" value="450" /></div>
            <div class="panel"><label class="field-label">Max Size (KB)</label><input type="number" id="exKb" class="input mono" value="50" /></div>
          </div>
          <button class="btn btn-primary" id="exRun" style="width:100%;padding:12px;">Resize & Hit Target KB</button>
          <div id="exRes" class="result-banner hidden">
            <div id="exStats" style="font-size:13.5px;font-weight:700;"></div>
            <button class="btn btn-butter" id="exDl">Download JPG</button>
          </div>
          <div id="exPrevWrap" class="panel hidden" style="text-align:center;"><img id="exPrev" class="preview-img" alt="Result" /></div>
        </div>
      `;

      async function load(f) {
        file = f; img = await loadAnyImage(f);
        el.querySelector('#exInfo').textContent = `${f.name} (${img.width}×${img.height} · ${fmtBytes(f.size)})`;
        el.querySelector('#exBody').classList.remove('hidden');
      }

      async function run() {
        if (!img) return;
        const w = Math.max(20, Number(el.querySelector('#exW').value));
        const h = Math.max(20, Number(el.querySelector('#exH').value));
        const maxBytes = Math.max(5, Number(el.querySelector('#exKb').value)) * 980; // Safe margin under 1000B/KB
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        let lo = 0.05, hi = 0.96, best = null;
        for (let i = 0; i < 9; i++) {
          const mid = (lo + hi) / 2;
          const b = await exportCanvas(c, 'image/jpeg', mid);
          if (b.size <= maxBytes) { best = b; lo = mid; } else { hi = mid; }
        }
        outBlob = best || await exportCanvas(c, 'image/jpeg', 0.05);
        el.querySelector('#exStats').textContent = `Ready: ${w}×${h}px · ${fmtBytes(outBlob.size)} (${outBlob.size.toLocaleString()} bytes)`;
        el.querySelector('#exPrev').src = URL.createObjectURL(outBlob);
        el.querySelector('#exRes').classList.remove('hidden');
        el.querySelector('#exPrevWrap').classList.remove('hidden');
      }

      el.querySelector('#exFile').onchange = (e) => e.target.files[0] && load(e.target.files[0]);
      el.querySelectorAll('.ex-pre').forEach((b) => {
        b.onclick = () => {
          el.querySelector('#exW').value = b.dataset.w;
          el.querySelector('#exH').value = b.dataset.h;
          el.querySelector('#exKb').value = b.dataset.kb;
          run();
        };
      });
      el.querySelector('#exRun').onclick = run;
      el.querySelector('#exDl').onclick = () => outBlob && downloadBlob(outBlob, `exam-ready-${file.name.replace(/\.[^.]+$/, '')}.jpg`);
      if (file) load(file);
    },
  },

  {
    id: 'blur-redact',
    name: 'Blur & Redact Screenshot',
    desc: 'Drag boxes to Pixelate, Blur, or Solid-Black sensitive info before sharing.',
    category: 'images',
    icon: 'shield',
    accepts: ['image'],
    keywords: ['blur', 'redact', 'pixelate', 'hide', 'censor', 'privacy', 'screenshot'],
    mount(el, payload) {
      let img = null, mode = 'pixelate', boxes = [], drawing = null;

      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*" class="hidden" id="brFile" />
          <strong>Drop or select a screenshot to redact</strong>
          <span style="font-size:12px;color:var(--text-muted);">Click & drag directly on the image to hide numbers, UPI IDs, or faces</span>
        </label>
        <div id="brBody" class="hidden" style="margin-top:14px;">
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <button class="btn btn-primary br-mode" data-m="pixelate">Pixelate</button>
            <button class="btn btn-surface br-mode" data-m="blur">Blur</button>
            <button class="btn btn-surface br-mode" data-m="black">Solid Black</button>
            <button class="btn btn-danger" id="brUndo">Undo</button>
            <button class="btn btn-butter" id="brDl" style="margin-left:auto;">Download PNG</button>
          </div>
          <div class="panel" style="text-align:center;overflow:auto;">
            <canvas id="brCanvas" style="max-width:100%;cursor:crosshair;border:2px solid var(--ink);border-radius:10px;touch-action:none;"></canvas>
          </div>
        </div>
      `;

      const canvas = el.querySelector('#brCanvas');
      const ctx = canvas.getContext('2d');

      function render() {
        if (!img) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const allBoxes = drawing ? [...boxes, drawing] : boxes;
        allBoxes.forEach((b) => {
          const x = Math.min(b.x1, b.x2), y = Math.min(b.y1, b.y2);
          const w = Math.abs(b.x2 - b.x1), h = Math.abs(b.y2 - b.y1);
          if (w < 4 || h < 4) return;
          if (b.mode === 'black') {
            ctx.fillStyle = '#111827';
            ctx.fillRect(x, y, w, h);
          } else if (b.mode === 'blur') {
            ctx.save();
            ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
            ctx.filter = 'blur(14px)';
            ctx.drawImage(img, 0, 0);
            ctx.restore();
          } else {
            const block = Math.max(10, Math.round(Math.min(w, h) / 6));
            const tmp = document.createElement('canvas');
            tmp.width = Math.max(1, Math.floor(w / block));
            tmp.height = Math.max(1, Math.floor(h / block));
            tmp.getContext('2d').drawImage(img, x, y, w, h, 0, 0, tmp.width, tmp.height);
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, x, y, w, h);
            ctx.restore();
          }
        });
      }

      function getPos(e) {
        const rect = canvas.getBoundingClientRect();
        const pt = e.touches ? e.touches[0] : e;
        return {
          x: ((pt.clientX - rect.left) / rect.width) * canvas.width,
          y: ((pt.clientY - rect.top) / rect.height) * canvas.height,
        };
      }

      canvas.onpointerdown = (e) => {
        const p = getPos(e);
        drawing = { x1: p.x, y1: p.y, x2: p.x, y2: p.y, mode };
        canvas.setPointerCapture(e.pointerId);
      };
      canvas.onpointermove = (e) => { if (!drawing) return; const p = getPos(e); drawing.x2 = p.x; drawing.y2 = p.y; render(); };
      canvas.onpointerup = () => { if (drawing) { boxes.push(drawing); drawing = null; render(); } };

      async function load(f) {
        img = await loadAnyImage(f);
        boxes = [];
        canvas.width = img.width; canvas.height = img.height;
        el.querySelector('#brBody').classList.remove('hidden');
        render();
      }

      el.querySelector('#brFile').onchange = (e) => e.target.files[0] && load(e.target.files[0]);
      el.querySelectorAll('.br-mode').forEach((b) => {
        b.onclick = () => {
          mode = b.dataset.m;
          el.querySelectorAll('.br-mode').forEach((x) => { x.className = x === b ? 'btn btn-primary br-mode' : 'btn btn-surface br-mode'; });
        };
      });
      el.querySelector('#brUndo').onclick = () => { boxes.pop(); render(); };
      el.querySelector('#brDl').onclick = () => canvas.toBlob((b) => downloadBlob(b, 'mintkit-redacted.png'), 'image/png');
      if (payload && payload.file) load(payload.file);
    },
  },

  {
    id: 'exif-stripper',
    name: 'EXIF & Metadata Stripper',
    desc: 'Inspect file info and strip hidden GPS, camera & EXIF metadata cleanly.',
    category: 'images',
    icon: 'shield',
    accepts: ['image'],
    keywords: ['exif', 'metadata', 'gps', 'strip', 'privacy', 'clean'],
    mount(el, payload) {
      let file = payload && payload.file ? payload.file : null;
      let cleanBlob = null;
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*" class="hidden" id="exfFile" />
          <strong>Select a photo to strip EXIF & GPS metadata</strong>
          <span style="font-size:12px;color:var(--text-muted);">Re-encodes pixel data cleanly with zero hidden headers</span>
        </label>
        <div id="exfOut" class="hidden" style="margin-top:14px;">
          <div id="exfMeta" class="panel mono" style="font-size:12px;margin-bottom:12px;"></div>
          <button class="btn btn-primary" id="exfDl" style="width:100%;padding:12px;">Download Clean Metadata-Free Image</button>
        </div>
      `;
      async function process(f) {
        file = f;
        const img = await loadAnyImage(f);
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        const mime = f.type === 'image/png' ? 'image/png' : 'image/jpeg';
        cleanBlob = await exportCanvas(c, mime, 0.94);
        el.querySelector('#exfMeta').innerHTML = `
          <div><strong>File:</strong> ${escapeHtml(f.name)}</div>
          <div><strong>Dimensions:</strong> ${img.width} × ${img.height} px</div>
          <div><strong>Original Size:</strong> ${fmtBytes(f.size)} → <strong>Cleaned:</strong> ${fmtBytes(cleanBlob.size)}</div>
          <div style="color:var(--mint-deep);margin-top:6px;">✓ All EXIF, Camera, Software & GPS tags stripped.</div>
        `;
        el.querySelector('#exfOut').classList.remove('hidden');
      }
      el.querySelector('#exfFile').onchange = (e) => e.target.files[0] && process(e.target.files[0]);
      el.querySelector('#exfDl').onclick = () => cleanBlob && downloadBlob(cleanBlob, `clean-${file.name}`);
      if (file) process(file);
    },
  },

  {
    id: 'favicon-pack',
    name: 'Favicon & PWA Icon Pack',
    desc: 'Turn 1 logo into 16, 32, 180, 192 & 512px PNG icons + HTML tags in one ZIP.',
    category: 'images',
    icon: 'wand',
    accepts: ['image', 'svg'],
    keywords: ['favicon', 'pwa', 'icons', 'manifest', 'apple-touch-icon'],
    mount(el, payload) {
      let file = payload && payload.file ? payload.file : null;
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*,.svg" class="hidden" id="fpFile" />
          <strong>Select your square logo (PNG, SVG, JPG)</strong>
          <span id="fpName" style="font-size:12px;color:var(--text-muted);">Generates 16, 32, 48, 180, 192, 512px PNGs + HTML snippet</span>
        </label>
        <button class="btn btn-primary" id="fpRun" style="width:100%;padding:12px;margin-top:14px;" disabled>Generate Icon Pack ZIP</button>
      `;
      const btn = el.querySelector('#fpRun');
      const setFile = (f) => { file = f; el.querySelector('#fpName').textContent = f.name; btn.disabled = false; };
      el.querySelector('#fpFile').onchange = (e) => e.target.files[0] && setFile(e.target.files[0]);
      btn.onclick = async () => {
        btn.disabled = true; btn.textContent = 'Generating Pack...';
        await loadScriptOnce(CDN.jszip);
        const img = await loadAnyImage(file);
        const zip = new JSZip();
        const sizes = [16, 32, 48, 180, 192, 512];
        for (const s of sizes) {
          const c = document.createElement('canvas');
          c.width = s; c.height = s;
          c.getContext('2d').drawImage(img, 0, 0, s, s);
          const blob = await exportCanvas(c, 'image/png');
          const fname = s === 180 ? 'apple-touch-icon.png' : `icon-${s}x${s}.png`;
          zip.file(fname, blob);
        }
        zip.file('head-tags.html', `<link rel="icon" type="image/png" sizes="32x32" href="/icon-32x32.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n`);
        downloadBlob(await zip.generateAsync({ type: 'blob' }), 'mintkit-favicon-pack.zip');
        btn.disabled = false; btn.textContent = 'Generate Icon Pack ZIP';
      };
      if (file) setFile(file);
    },
  },

  {
    id: 'screenshot-studio',
    name: 'Screenshot Studio',
    desc: 'Frame screenshots with Neo-Brutal or gradient backdrops, padding & crisp shadows.',
    category: 'images',
    icon: 'image',
    accepts: ['image'],
    keywords: ['screenshot', 'mockup', 'frame', 'shadow', 'background', 'twitter'],
    mount(el, payload) {
      let img = null;
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*" class="hidden" id="ssFile" />
          <strong>Drop or pick a screenshot</strong>
          <span style="font-size:12px;color:var(--text-muted);">Create instant share-ready mockups</span>
        </label>
        <div id="ssBody" class="hidden" style="margin-top:14px;">
          <div class="control-grid">
            <div class="panel">
              <label class="field-label">Backdrop Theme</label>
              <select id="ssBg" class="select">
                <option value="mint">Neo-Brutal Mint</option>
                <option value="butter">Warm Butter</option>
                <option value="grad1">Emerald → Sky</option>
                <option value="grad2">Sunset Peach</option>
                <option value="dark">Carbon Ink</option>
              </select>
            </div>
            <div class="panel">
              <label class="field-label">Padding (<span id="ssPadV">48</span>px)</label>
              <input type="range" id="ssPad" min="16" max="120" value="48" style="width:100%;accent-color:#10B981;" />
            </div>
          </div>
          <button class="btn btn-primary" id="ssDl" style="width:100%;padding:11px;margin-bottom:14px;">Download Framed PNG</button>
          <div class="panel" style="text-align:center;"><canvas id="ssCanvas" style="max-width:100%;max-height:340px;border-radius:10px;"></canvas></div>
        </div>
      `;
      const canvas = el.querySelector('#ssCanvas'), bgSel = el.querySelector('#ssBg'), padIn = el.querySelector('#ssPad');
      function draw() {
        if (!img) return;
        const pad = Number(padIn.value);
        el.querySelector('#ssPadV').textContent = pad;
        canvas.width = img.width + pad * 2;
        canvas.height = img.height + pad * 2;
        const ctx = canvas.getContext('2d');
        const theme = bgSel.value;
        if (theme === 'mint') { ctx.fillStyle = '#34D399'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        else if (theme === 'butter') { ctx.fillStyle = '#FDE68A'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        else if (theme === 'dark') { ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        else {
          const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
          if (theme === 'grad1') { g.addColorStop(0, '#34D399'); g.addColorStop(1, '#38BDF8'); }
          else { g.addColorStop(0, '#FB7185'); g.addColorStop(1, '#FDE047'); }
          ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        // Hard Neo-Brutalist shadow behind screenshot
        ctx.fillStyle = '#111827';
        ctx.fillRect(pad + 10, pad + 10, img.width, img.height);
        ctx.drawImage(img, pad, pad);
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 4;
        ctx.strokeRect(pad, pad, img.width, img.height);
      }
      async function load(f) { img = await loadAnyImage(f); el.querySelector('#ssBody').classList.remove('hidden'); draw(); }
      el.querySelector('#ssFile').onchange = (e) => e.target.files[0] && load(e.target.files[0]);
      bgSel.onchange = draw; padIn.oninput = draw;
      el.querySelector('#ssDl').onclick = () => canvas.toBlob((b) => downloadBlob(b, 'mintkit-framed.png'), 'image/png');
      if (payload && payload.file) load(payload.file);
    },
  },

  {
    id: 'bg-remover',
    name: 'Background Remover (Chroma)',
    desc: 'Click any background color on your photo or logo to erase it into a transparent PNG.',
    category: 'images',
    icon: 'wand',
    accepts: ['image'],
    keywords: ['background', 'remove', 'transparent', 'png', 'cutout', 'signature', 'logo'],
    mount(el, payload) {
      let img = null, targetRgb = [255, 255, 255];
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*" class="hidden" id="bgFile" />
          <strong>Select a photo, logo, or signature</strong>
          <span style="font-size:12px;color:var(--text-muted);">Click anywhere on the image to pick the background color to remove</span>
        </label>
        <div id="bgBody" class="hidden" style="margin-top:14px;">
          <div class="control-grid">
            <div class="panel">
              <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:6px;">
                <span>Tolerance</span><span id="bgTolV" class="mono">42</span>
              </div>
              <input type="range" id="bgTol" min="5" max="150" value="42" style="width:100%;accent-color:#10B981;" />
            </div>
            <div class="panel" style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:12px;font-weight:700;">Picked Color</span>
              <span id="bgSwatch" style="width:32px;height:32px;border-radius:8px;border:2px solid var(--ink);background:#FFFFFF;"></span>
            </div>
          </div>
          <button class="btn btn-primary" id="bgDl" style="width:100%;padding:11px;margin-bottom:14px;">Download Transparent PNG</button>
          <div class="panel" style="text-align:center;background:repeating-conic-gradient(#cbd5e1 0% 25%, #fff 0% 50%) 50% / 16px 16px;">
            <canvas id="bgCanvas" style="max-width:100%;max-height:320px;cursor:crosshair;"></canvas>
          </div>
        </div>
      `;
      const canvas = el.querySelector('#bgCanvas'), ctx = canvas.getContext('2d'), tol = el.querySelector('#bgTol');
      function render() {
        if (!img) return;
        const t = Number(tol.value);
        el.querySelector('#bgTolV').textContent = t;
        canvas.width = img.width; canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        const idata = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = idata.data;
        const [tr, tg, tb] = targetRgb;
        for (let i = 0; i < d.length; i += 4) {
          const dist = Math.hypot(d[i] - tr, d[i + 1] - tg, d[i + 2] - tb);
          if (dist < t) d[i + 3] = 0;
        }
        ctx.putImageData(idata, 0, 0);
      }
      canvas.onclick = (e) => {
        if (!img) return;
        const rect = canvas.getBoundingClientRect();
        const x = Math.floor(((e.clientX - rect.left) / rect.width) * img.width);
        const y = Math.floor(((e.clientY - rect.top) / rect.height) * img.height);
        const tmp = document.createElement('canvas');
        tmp.width = img.width; tmp.height = img.height;
        const tctx = tmp.getContext('2d'); tctx.drawImage(img, 0, 0);
        const px = tctx.getImageData(x, y, 1, 1).data;
        targetRgb = [px[0], px[1], px[2]];
        el.querySelector('#bgSwatch').style.background = `rgb(${px[0]},${px[1]},${px[2]})`;
        render();
      };
      async function load(f) { img = await loadAnyImage(f); el.querySelector('#bgBody').classList.remove('hidden'); render(); }
      el.querySelector('#bgFile').onchange = (e) => e.target.files[0] && load(e.target.files[0]);
      tol.oninput = render;
      el.querySelector('#bgDl').onclick = () => canvas.toBlob((b) => downloadBlob(b, 'mintkit-transparent.png'), 'image/png');
      if (payload && payload.file) load(payload.file);
    },
  },

  {
    id: 'pfp-maker',
    name: 'Profile Picture & Avatar Maker',
    desc: 'Circular crop, zoom, Neo-Brutal ring border & 1:1 high-DPI export for LinkedIn/GitHub.',
    category: 'images',
    icon: 'image',
    accepts: ['image'],
    keywords: ['pfp', 'avatar', 'profile', 'circle', 'linkedin', 'github'],
    mount(el, payload) {
      let img = null;
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*" class="hidden" id="pfpFile" />
          <strong>Select your portrait photo</strong>
          <span style="font-size:12px;color:var(--text-muted);">Exports crisp 600×600 circular PNG avatar</span>
        </label>
        <div id="pfpBody" class="hidden" style="margin-top:14px;">
          <div class="control-grid">
            <div class="panel"><label class="field-label">Zoom</label><input type="range" id="pfpZoom" min="1" max="2.5" step="0.05" value="1" style="width:100%;accent-color:#10B981;" /></div>
            <div class="panel" style="display:flex;justify-content:space-between;align-items:center;">
              <span class="field-label" style="margin:0;">Ring Color</span>
              <input type="color" id="pfpRing" value="#34D399" style="width:40px;height:40px;border:2px solid var(--ink);border-radius:8px;" />
            </div>
          </div>
          <div style="text-align:center;margin:14px 0;"><canvas id="pfpCanvas" width="400" height="400" style="width:220px;height:220px;"></canvas></div>
          <button class="btn btn-primary" id="pfpDl" style="width:100%;padding:12px;">Download 600×600 Avatar PNG</button>
        </div>
      `;
      const canvas = el.querySelector('#pfpCanvas'), zoom = el.querySelector('#pfpZoom'), ring = el.querySelector('#pfpRing');
      function draw(targetCanvas = canvas) {
        if (!img) return;
        const s = targetCanvas.width;
        const ctx = targetCanvas.getContext('2d');
        ctx.clearRect(0, 0, s, s);
        const z = Number(zoom.value);
        const minSide = Math.min(img.width, img.height) / z;
        const sx = (img.width - minSide) / 2, sy = (img.height - minSide) / 2;
        ctx.save();
        ctx.beginPath(); ctx.arc(s / 2, s / 2, s / 2 - 12, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(img, sx, sy, minSide, minSide, 12, 12, s - 24, s - 24);
        ctx.restore();
        ctx.beginPath(); ctx.arc(s / 2, s / 2, s / 2 - 12, 0, Math.PI * 2);
        ctx.lineWidth = 14; ctx.strokeStyle = ring.value; ctx.stroke();
        ctx.beginPath(); ctx.arc(s / 2, s / 2, s / 2 - 4, 0, Math.PI * 2);
        ctx.lineWidth = 4; ctx.strokeStyle = '#111827'; ctx.stroke();
      }
      async function load(f) { img = await loadAnyImage(f); el.querySelector('#pfpBody').classList.remove('hidden'); draw(); }
      el.querySelector('#pfpFile').onchange = (e) => e.target.files[0] && load(e.target.files[0]);
      zoom.oninput = () => draw(); ring.oninput = () => draw();
      el.querySelector('#pfpDl').onclick = () => {
        const hi = document.createElement('canvas'); hi.width = 600; hi.height = 600; draw(hi);
        hi.toBlob((b) => downloadBlob(b, 'mintkit-avatar.png'), 'image/png');
      };
      if (payload && payload.file) load(payload.file);
    },
  },

  {
    id: 'batch-watermark',
    name: 'Batch Image Watermarker',
    desc: 'Stamp © text watermark across multiple photos at once and download as ZIP.',
    category: 'images',
    icon: 'shield',
    accepts: ['image'],
    keywords: ['watermark', 'copyright', 'batch', 'stamp', 'photos'],
    mount(el, payload) {
      let files = payload && payload.file ? [payload.file] : [];
      el.innerHTML = `
        <label class="file-picker">
          <input type="file" accept="image/*" multiple class="hidden" id="bwFiles" />
          <strong>Select 1 or more images to watermark</strong>
          <span id="bwCount" style="font-size:12px;color:var(--text-muted);">No images selected</span>
        </label>
        <div class="control-grid">
          <div class="panel"><label class="field-label">Watermark Text</label><input type="text" id="bwText" class="input" value="© Mintkit Preview" /></div>
          <div class="panel"><label class="field-label">Placement</label><select id="bwPos" class="select"><option value="br">Bottom Right</option><option value="center">Center Diagonal</option><option value="tile">Tiled Grid</option></select></div>
        </div>
        <button class="btn btn-primary" id="bwRun" style="width:100%;padding:12px;" disabled>Apply Watermark & Download</button>
      `;
      const btn = el.querySelector('#bwRun'), count = el.querySelector('#bwCount');
      const refresh = () => { count.textContent = files.length ? `${files.length} image(s) ready` : 'No images selected'; btn.disabled = !files.length; };
      el.querySelector('#bwFiles').onchange = (e) => { files.push(...Array.from(e.target.files || [])); refresh(); };
      btn.onclick = async () => {
        btn.disabled = true; btn.textContent = 'Stamping...';
        const txt = el.querySelector('#bwText').value || '© Mintkit';
        const pos = el.querySelector('#bwPos').value;
        const stampOne = async (f) => {
          const img = await loadAnyImage(f);
          const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
          const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
          const fs = Math.max(18, Math.round(img.width * 0.04));
          ctx.font = `700 ${fs}px sans-serif`;
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.strokeStyle = 'rgba(17,24,39,0.55)';
          ctx.lineWidth = Math.max(2, fs / 12);
          if (pos === 'br') {
            ctx.textAlign = 'right';
            ctx.strokeText(txt, img.width - 24, img.height - 24);
            ctx.fillText(txt, img.width - 24, img.height - 24);
          } else if (pos === 'center') {
            ctx.translate(img.width / 2, img.height / 2); ctx.rotate(-0.4); ctx.textAlign = 'center';
            ctx.strokeText(txt, 0, 0); ctx.fillText(txt, 0, 0);
          } else {
            ctx.rotate(-0.35);
            for (let y = -img.height; y < img.height * 2; y += fs * 5) {
              for (let x = -img.width; x < img.width * 2; x += fs * 12) {
                ctx.strokeText(txt, x, y); ctx.fillText(txt, x, y);
              }
            }
          }
          return exportCanvas(c, 'image/jpeg', 0.92);
        };
        if (files.length === 1) {
          downloadBlob(await stampOne(files[0]), `watermarked-${files[0].name}`);
        } else {
          await loadScriptOnce(CDN.jszip);
          const zip = new JSZip();
          for (const f of files) zip.file(`wm-${f.name}`, await stampOne(f));
          downloadBlob(await zip.generateAsync({ type: 'blob' }), 'mintkit-watermarked.zip');
        }
        btn.textContent = 'Apply Watermark & Download'; refresh();
      };
      refresh();
    },
  },
]);
