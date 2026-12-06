registerTools([
  {
    id: 'zip-studio',
    name: 'ZIP Creator & Extractor',
    desc: 'Bundle files into a ZIP archive or inspect and extract existing ZIPs locally.',
    category: 'files',
    icon: 'zip',
    accepts: ['zip', '*'],
    keywords: ['zip', 'archive', 'extract', 'unzip', 'bundle'],
    mount(el, payload) {
      const inc = payload && payload.file ? payload.file : null;
      let mode = inc && inc.name.toLowerCase().endsWith('.zip') ? 'extract' : 'create';
      let files = mode === 'create' && inc ? [inc] : [];
      el.innerHTML = `
        <div class="tab-row">
          <button class="btn" id="ztC">Create ZIP</button>
          <button class="btn" id="ztE">Inspect / Extract ZIP</button>
        </div>
        <div id="zpC">
          <label class="file-picker"><input type="file" multiple class="hidden" id="zAdd" /><strong>Add files to bundle into a ZIP</strong></label>
          <div id="zList" style="margin:14px 0;"></div>
          <button class="btn btn-primary" id="zBuild" style="width:100%;padding:12px;" disabled>Create & Download ZIP</button>
        </div>
        <div id="zpE" class="hidden">
          <label class="file-picker"><input type="file" accept=".zip,application/zip" class="hidden" id="zOpen" /><strong>Choose a .ZIP archive to inspect</strong></label>
          <div id="zEnt" style="margin-top:14px;max-height:280px;overflow-y:auto;"></div>
        </div>
      `;
      const tc = el.querySelector('#ztC'), te = el.querySelector('#ztE'), pc = el.querySelector('#zpC'), pe = el.querySelector('#zpE');
      const setMode = (m) => {
        mode = m;
        tc.className = m === 'create' ? 'btn btn-primary' : 'btn btn-surface';
        te.className = m === 'extract' ? 'btn btn-primary' : 'btn btn-surface';
        pc.classList.toggle('hidden', m !== 'create');
        pe.classList.toggle('hidden', m !== 'extract');
      };
      const renderF = () => {
        const l = el.querySelector('#zList'); l.innerHTML = '';
        files.forEach((f, i) => {
          const r = document.createElement('div'); r.className = 'list-item';
          r.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;">${f.name} (${fmtBytes(f.size)})</span><button class="btn btn-danger" style="padding:4px 8px;font-size:11px;" data-x="${i}">✕</button>`;
          l.appendChild(r);
        });
        l.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { files.splice(+b.dataset.x, 1); renderF(); }; });
        el.querySelector('#zBuild').disabled = !files.length;
      };
      const inspect = async (f) => {
        await loadScriptOnce(CDN.jszip);
        const zip = await JSZip.loadAsync(f);
        const box = el.querySelector('#zEnt'); box.innerHTML = '';
        zip.forEach((path, entry) => {
          if (entry.dir) return;
          const r = document.createElement('div'); r.className = 'list-item';
          r.innerHTML = `<span class="mono" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;">${path}</span><button class="btn btn-primary" style="padding:5px 10px;font-size:11.5px;">Extract</button>`;
          r.querySelector('button').onclick = async () => downloadBlob(await entry.async('blob'), path.split('/').pop());
          box.appendChild(r);
        });
      };
      tc.onclick = () => setMode('create'); te.onclick = () => setMode('extract');
      el.querySelector('#zAdd').onchange = (e) => { files.push(...Array.from(e.target.files || [])); e.target.value = ''; renderF(); };
      el.querySelector('#zBuild').onclick = async () => {
        await loadScriptOnce(CDN.jszip);
        const zip = new JSZip(); files.forEach((f) => zip.file(f.name, f));
        downloadBlob(await zip.generateAsync({ type: 'blob' }), 'mintkit-archive.zip');
      };
      el.querySelector('#zOpen').onchange = (e) => e.target.files[0] && inspect(e.target.files[0]);
      setMode(mode); renderF(); if (mode === 'extract' && inc) inspect(inc);
    },
  },

  {
    id: 'csv-json',
    name: 'CSV ⇄ JSON & Table Viewer',
    desc: 'Convert between CSV and JSON cleanly and inspect rows in a crisp table.',
    category: 'files',
    icon: 'chart',
    accepts: ['csv', 'json', 'text'],
    keywords: ['csv', 'json', 'table', 'excel', 'convert', 'data'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="tab-row">
          <button class="btn btn-primary" id="cjToJson">CSV → JSON</button>
          <button class="btn btn-butter" id="cjToCsv">JSON → CSV</button>
          <button class="btn btn-surface" id="cjTable" style="margin-left:auto;">Preview Table</button>
        </div>
        <div class="control-grid">
          <div><label class="field-label">CSV</label><textarea id="cjCsv" rows="8" class="textarea mono">name,city,score\nRudra,Kanpur,95\nAarav,Delhi,88\nMeera,Pune,92</textarea></div>
          <div><label class="field-label">JSON</label><textarea id="cjJson" rows="8" class="textarea mono"></textarea></div>
        </div>
        <div id="cjTblWrap" class="panel hidden" style="overflow-x:auto;margin-top:12px;"></div>
      `;
      const csvIn = el.querySelector('#cjCsv'), jsonIn = el.querySelector('#cjJson'), tbl = el.querySelector('#cjTblWrap');
      const parseCsv = (txt) => {
        const lines = txt.trim().split(/\r?\n/).filter(Boolean);
        if (!lines.length) return [];
        const headers = lines[0].split(',').map((h) => h.trim());
        return lines.slice(1).map((l) => {
          const vals = l.split(',').map((v) => v.trim());
          const obj = {}; headers.forEach((h, i) => { obj[h] = vals[i] || ''; }); return obj;
        });
      };
      const toJson = () => { jsonIn.value = JSON.stringify(parseCsv(csvIn.value), null, 2); };
      const toCsv = () => {
        try {
          const arr = JSON.parse(jsonIn.value);
          if (!Array.isArray(arr) || !arr.length) return;
          const keys = Object.keys(arr[0]);
          csvIn.value = [keys.join(','), ...arr.map((o) => keys.map((k) => o[k] ?? '').join(','))].join('\n');
        } catch {}
      };
      const showTable = () => {
        const rows = parseCsv(csvIn.value);
        if (!rows.length) return;
        const keys = Object.keys(rows[0]);
        tbl.innerHTML = `<table class="data-table"><thead><tr>${keys.map((k) => `<th>${escapeHtml(k)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${keys.map((k) => `<td>${escapeHtml(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
        tbl.classList.remove('hidden');
      };
      el.querySelector('#cjToJson').onclick = toJson;
      el.querySelector('#cjToCsv').onclick = toCsv;
      el.querySelector('#cjTable').onclick = showTable;
      if (payload && payload.file) {
        payload.file.text().then((t) => {
          if (payload.file.name.endsWith('.json')) { jsonIn.value = t; toCsv(); }
          else { csvIn.value = t; toJson(); }
        });
      } else toJson();
    },
  },

  {
    id: 'file-inspector',
    name: 'File Inspector & SHA-256 Checksum',
    desc: 'Inspect any file’s true MIME type, hex magic bytes & verify SHA-256 checksum locally.',
    category: 'files',
    icon: 'shield',
    accepts: ['*'],
    keywords: ['inspector', 'checksum', 'sha256', 'hash', 'magic bytes', 'verify'],
    mount(el, payload) {
      el.innerHTML = `
        <label class="file-picker"><input type="file" class="hidden" id="fiFile" /><strong>Drop or pick any file to inspect</strong><span style="font-size:12px;color:var(--text-muted);">Computes SHA-256 & reads file signature bytes locally</span></label>
        <div id="fiOut" class="panel mono hidden" style="margin-top:14px;font-size:12px;line-height:1.7;word-break:break-all;"></div>
      `;
      async function inspect(f) {
        const buf = await f.arrayBuffer();
        const bytes = new Uint8Array(buf.slice(0, 12));
        const magic = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
        const hashBuf = await crypto.subtle.digest('SHA-256', buf);
        const sha = Array.from(new Uint8Array(hashBuf)).map((b) => b.toString(16).padStart(2, '0')).join('');
        const out = el.querySelector('#fiOut');
        out.innerHTML = `
          <div><strong>Name:</strong> ${escapeHtml(f.name)}</div>
          <div><strong>Size:</strong> ${fmtBytes(f.size)} (${f.size.toLocaleString()} bytes)</div>
          <div><strong>MIME Type:</strong> ${f.type || 'Unknown'}</div>
          <div><strong>Last Modified:</strong> ${new Date(f.lastModified).toLocaleString()}</div>
          <div><strong>Magic Bytes (First 12):</strong> ${magic}</div>
          <div style="margin-top:6px;"><strong>SHA-256:</strong> ${sha}</div>
        `;
        out.classList.remove('hidden');
      }
      el.querySelector('#fiFile').onchange = (e) => e.target.files[0] && inspect(e.target.files[0]);
      if (payload && payload.file) inspect(payload.file);
    },
  },

  {
    id: 'file-locker',
    name: 'Client-Side File Locker (AES-256)',
    desc: 'Password-encrypt any file into .mintlock via Web Crypto AES-256-GCM and decrypt it back.',
    category: 'files',
    icon: 'lock',
    accepts: ['encrypted', '*'],
    keywords: ['encrypt', 'decrypt', 'aes', 'password', 'lock', 'privacy', 'mintlock'],
    mount(el, payload) {
      let file = payload && payload.file ? payload.file : null;
      el.innerHTML = `
        <label class="file-picker"><input type="file" class="hidden" id="flFile" /><strong>Choose any file (to Encrypt) or .mintlock (to Decrypt)</strong><span id="flName" style="font-size:12px;color:var(--text-muted);">Uses native AES-256-GCM + PBKDF2 (100k iterations)</span></label>
        <div class="field-group" style="margin-top:14px;"><label class="field-label">Secret Password</label><input type="password" id="flPass" class="input" placeholder="Enter a strong password..." /></div>
        <div id="flErr" class="error-box hidden"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button class="btn btn-primary" id="flEnc" disabled>🔒 Encrypt (.mintlock)</button>
          <button class="btn btn-butter" id="flDec" disabled>🔓 Decrypt File</button>
        </div>
      `;
      const encBtn = el.querySelector('#flEnc'), decBtn = el.querySelector('#flDec'), err = el.querySelector('#flErr');
      const setF = (f) => { file = f; el.querySelector('#flName').textContent = `${f.name} (${fmtBytes(f.size)})`; encBtn.disabled = false; decBtn.disabled = false; };
      el.querySelector('#flFile').onchange = (e) => e.target.files[0] && setF(e.target.files[0]);

      async function deriveKey(password, salt) {
        const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      }

      encBtn.onclick = async () => {
        err.classList.add('hidden');
        const pass = el.querySelector('#flPass').value;
        if (!pass) { err.textContent = 'Enter a password first.'; err.classList.remove('hidden'); return; }
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveKey(pass, salt);
        const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await file.arrayBuffer());
        downloadBlob(new Blob([salt, iv, encrypted], { type: 'application/octet-stream' }), `${file.name}.mintlock`);
      };

      decBtn.onclick = async () => {
        err.classList.add('hidden');
        const pass = el.querySelector('#flPass').value;
        if (!pass) { err.textContent = 'Enter the decryption password.'; err.classList.remove('hidden'); return; }
        try {
          const buf = new Uint8Array(await file.arrayBuffer());
          const salt = buf.slice(0, 16), iv = buf.slice(16, 28), data = buf.slice(28);
          const key = await deriveKey(pass, salt);
          const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
          downloadBlob(new Blob([plain]), file.name.replace(/\.mintlock$/i, '') || 'decrypted-file');
        } catch {
          err.textContent = 'Decryption failed—wrong password or invalid .mintlock file.';
          err.classList.remove('hidden');
        }
      };
      if (file) setF(file);
    },
  },

  {
    id: 'quick-chart',
    name: 'Quick Chart Maker (PNG)',
    desc: 'Turn label-value pairs into clean Neo-Brutalist Bar or Pie charts & download PNG.',
    category: 'files',
    icon: 'chart',
    accepts: ['csv'],
    keywords: ['chart', 'bar', 'pie', 'graph', 'data', 'png'],
    mount(el) {
      el.innerHTML = `
        <div class="control-grid">
          <div>
            <label class="field-label">Data (Label, Value per line)</label>
            <textarea id="qcData" rows="7" class="textarea mono">Rent, 6500\nFood, 4200\nTravel, 1800\nBooks, 1200\nSavings, 3500</textarea>
            <div style="display:flex;gap:8px;margin-top:10px;">
              <select id="qcType" class="select"><option value="bar">Bar Chart</option><option value="pie">Pie Chart</option></select>
              <button class="btn btn-primary" id="qcDl" style="flex-shrink:0;">Export PNG</button>
            </div>
          </div>
          <div class="panel" style="display:flex;align-items:center;justify-content:center;">
            <canvas id="qcCan" width="440" height="300" style="max-width:100%;"></canvas>
          </div>
        </div>
      `;
      const dataIn = el.querySelector('#qcData'), typeIn = el.querySelector('#qcType'), can = el.querySelector('#qcCan'), ctx = can.getContext('2d');
      const colors = ['#34D399', '#FDE047', '#38BDF8', '#FB7185', '#A78BFA', '#FDBA74'];
      function draw() {
        const rows = dataIn.value.trim().split(/\r?\n/).map((l) => { const [k, v] = l.split(','); return { k: (k || '').trim(), v: Math.max(0, Number(v) || 0) }; }).filter((r) => r.k);
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, can.width, can.height);
        if (!rows.length) return;
        if (typeIn.value === 'bar') {
          const max = Math.max(...rows.map((r) => r.v), 1);
          const bw = Math.min(56, (can.width - 60) / rows.length - 12);
          rows.forEach((r, i) => {
            const x = 40 + i * (bw + 16);
            const h = (r.v / max) * 200;
            const y = 250 - h;
            ctx.fillStyle = '#111827'; ctx.fillRect(x + 4, y + 4, bw, h);
            ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(x, y, bw, h);
            ctx.strokeStyle = '#111827'; ctx.lineWidth = 2; ctx.strokeRect(x, y, bw, h);
            ctx.fillStyle = '#111827'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(r.k.slice(0, 8), x + bw / 2, 270);
            ctx.fillText(String(r.v), x + bw / 2, y - 6);
          });
        } else {
          const sum = rows.reduce((a, r) => a + r.v, 0) || 1;
          let ang = -Math.PI / 2;
          rows.forEach((r, i) => {
            const slice = (r.v / sum) * Math.PI * 2;
            ctx.beginPath(); ctx.moveTo(150, 150); ctx.arc(150, 150, 105, ang, ang + slice); ctx.closePath();
            ctx.fillStyle = colors[i % colors.length]; ctx.fill();
            ctx.strokeStyle = '#111827'; ctx.lineWidth = 2.5; ctx.stroke();
            ang += slice;
            ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(285, 45 + i * 28, 14, 14);
            ctx.strokeRect(285, 45 + i * 28, 14, 14);
            ctx.fillStyle = '#111827'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`${r.k} (${Math.round(r.v / sum * 100)}%)`, 306, 57 + i * 28);
          });
        }
      }
      dataIn.oninput = draw; typeIn.onchange = draw;
      el.querySelector('#qcDl').onclick = () => can.toBlob((b) => downloadBlob(b, 'mintkit-chart.png'), 'image/png');
      draw();
    },
  },
]);
