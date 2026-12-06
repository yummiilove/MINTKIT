registerTools([
  {
    id: 'ocr-tool',
    name: 'Image to Text (Local OCR)',
    desc: 'Extract editable text from screenshots, bills, or printed notes locally via Tesseract.js.',
    category: 'media',
    icon: 'text',
    accepts: ['image'],
    keywords: ['ocr', 'extract text', 'scan', 'screenshot', 'notes', 'tesseract'],
    mount(el, payload) {
      let file = payload && payload.file ? payload.file : null;
      el.innerHTML = `
        <label class="file-picker"><input type="file" accept="image/*" class="hidden" id="ocrFile" /><strong>Select an image or screenshot</strong><span id="ocrName" style="font-size:12px;color:var(--text-muted);">Runs locally in your browser (downloads ~4MB engine once)</span></label>
        <div style="display:flex;gap:8px;margin:14px 0;">
          <button class="btn btn-primary" id="ocrRun" style="flex:1;padding:11px;" disabled>Extract Text Locally</button>
          <button class="btn btn-butter" id="ocrCp">Copy</button>
        </div>
        <div id="ocrProg" class="mono" style="font-size:12px;color:var(--text-muted);margin-bottom:8px;"></div>
        <textarea id="ocrOut" rows="9" class="textarea" placeholder="Extracted text will appear here..."></textarea>
      `;
      const btn = el.querySelector('#ocrRun'), prog = el.querySelector('#ocrProg'), out = el.querySelector('#ocrOut');
      const setF = (f) => { file = f; el.querySelector('#ocrName').textContent = f.name; btn.disabled = false; };
      el.querySelector('#ocrFile').onchange = (e) => e.target.files[0] && setF(e.target.files[0]);
      btn.onclick = async () => {
        btn.disabled = true; prog.textContent = 'Loading local OCR engine...';
        try {
          await loadScriptOnce(CDN.tesseract);
          const res = await Tesseract.recognize(file, 'eng', {
            logger: (m) => { if (m.status) prog.textContent = `${m.status} (${Math.round((m.progress || 0) * 100)}%)`; },
          });
          out.value = res.data.text;
          prog.textContent = '✓ Done locally!';
        } catch (e) { prog.textContent = 'Error: ' + e.message; }
        finally { btn.disabled = false; }
      };
      el.querySelector('#ocrCp').onclick = async (e) => { await navigator.clipboard.writeText(out.value); e.target.textContent = 'Copied!'; setTimeout(() => { e.target.textContent = 'Copy'; }, 1400); };
      if (file) setF(file);
    },
  },

  {
    id: 'invoice-generator',
    name: 'Invoice & Receipt PDF Generator',
    desc: 'Create clean printable invoices with GST %, ₹/$ currency & optional UPI QR code.',
    category: 'media',
    icon: 'pdf',
    accepts: [],
    keywords: ['invoice', 'receipt', 'bill', 'gst', 'freelance', 'pdf'],
    mount(el) {
      el.innerHTML = `
        <div class="control-grid">
          <div class="panel"><label class="field-label">From (Your Name / Studio)</label><input id="ivFrom" class="input" value="Mintkit Freelance Studio" /></div>
          <div class="panel"><label class="field-label">Bill To (Client Name)</label><input id="ivTo" class="input" value="Client Name" /></div>
        </div>
        <div class="control-grid">
          <div class="panel"><label class="field-label">Currency & GST %</label><div style="display:flex;gap:8px;"><select id="ivCur" class="select"><option value="₹">₹ INR</option><option value="$">$ USD</option></select><input id="ivGst" type="number" class="input mono" value="18" placeholder="GST %" /></div></div>
          <div class="panel"><label class="field-label">Optional UPI ID for Payment QR</label><input id="ivUpi" class="input mono" placeholder="rudsigeamer-1@okicici" /></div>
        </div>
        <div class="field-group"><label class="field-label">Items (Description, Qty, Price per line)</label><textarea id="ivItems" rows="4" class="textarea mono">UI/UX Web Design, 1, 15000\nFrontend PWA Setup, 1, 10000</textarea></div>
        <button class="btn btn-primary" id="ivPrint" style="width:100%;padding:12px;">Preview & Print / Save as PDF</button>
      `;
      el.querySelector('#ivPrint').onclick = () => {
        const cur = el.querySelector('#ivCur').value;
        const gst = Number(el.querySelector('#ivGst').value) || 0;
        const rows = el.querySelector('#ivItems').value.trim().split(/\r?\n/).map((l) => {
          const [desc, q, p] = l.split(',');
          const qty = Number(q) || 1, price = Number(p) || 0;
          return { desc: (desc || '').trim(), qty, price, total: qty * price };
        }).filter((r) => r.desc);
        const sub = rows.reduce((a, r) => a + r.total, 0);
        const tax = (sub * gst) / 100;
        const grand = sub + tax;
        const upi = el.querySelector('#ivUpi').value.trim();
        const w = window.open('', '_blank');
        w.document.write(`
          <html><head><title>Invoice</title><style>body{font-family:sans-serif;max-width:740px;margin:40px auto;color:#111827}table{width:100%;border-collapse:collapse;margin:24px 0}th,td{border:2px solid #111827;padding:10px;text-align:left}th{background:#D1FAE5}</style></head>
          <body>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;">
              <div><h1 style="margin:0;">INVOICE</h1><p style="margin:4px 0;">Date: ${new Date().toLocaleDateString('en-IN')}</p></div>
              <div style="text-align:right;"><strong>${escapeHtml(el.querySelector('#ivFrom').value)}</strong><br/>Bill To: ${escapeHtml(el.querySelector('#ivTo').value)}</div>
            </div>
            <table><thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
            <tbody>${rows.map((r) => `<tr><td>${escapeHtml(r.desc)}</td><td>${r.qty}</td><td>${cur}${r.price.toFixed(2)}</td><td>${cur}${r.total.toFixed(2)}</td></tr>`).join('')}</tbody></table>
            <div style="text-align:right;font-size:15px;">
              <div>Subtotal: <strong>${cur}${sub.toFixed(2)}</strong></div>
              <div>GST (${gst}%): <strong>${cur}${tax.toFixed(2)}</strong></div>
              <div style="font-size:20px;margin-top:6px;">Total: <strong>${cur}${grand.toFixed(2)}</strong></div>
            </div>
            ${upi ? `<p style="margin-top:24px;font-family:monospace;">Pay via UPI: <strong>${escapeHtml(upi)}</strong></p>` : ''}
          </body></html>
        `);
        w.document.close(); w.print();
      };
    },
  },

  {
    id: 'screen-recorder',
    name: 'Zero-Watermark Screen Recorder',
    desc: 'Record any browser tab, window, or full screen natively with zero watermark.',
    category: 'media',
    icon: 'media',
    accepts: [],
    keywords: ['screen', 'record', 'video', 'capture', 'demo', 'webm'],
    mount(el) {
      let rec = null, chunks = [], stream = null;
      el.innerHTML = `
        <div class="panel" style="text-align:center;padding:28px;">
          <p style="margin-bottom:16px;font-size:13.5px;color:var(--text-muted);">Uses your browser’s native Screen Capture API. Video saves directly to your device.</p>
          <div style="display:flex;justify-content:center;gap:10px;">
            <button class="btn btn-primary" id="srStart">● Start Recording</button>
            <button class="btn btn-danger" id="srStop" disabled>■ Stop & Save</button>
          </div>
          <div id="srStat" class="mono" style="margin-top:14px;font-size:12px;"></div>
        </div>
      `;
      const startBtn = el.querySelector('#srStart'), stopBtn = el.querySelector('#srStop'), stat = el.querySelector('#srStat');
      startBtn.onclick = async () => {
        try {
          stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
          chunks = [];
          rec = new MediaRecorder(stream);
          rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
          rec.onstop = () => {
            downloadBlob(new Blob(chunks, { type: 'video/webm' }), `mintkit-recording-${Date.now()}.webm`);
            stream.getTracks().forEach((t) => t.stop());
            startBtn.disabled = false; stopBtn.disabled = true; stat.textContent = '✓ Saved locally as .webm!';
          };
          rec.start();
          startBtn.disabled = true; stopBtn.disabled = false; stat.textContent = '● Recording in progress...';
        } catch (e) { stat.textContent = 'Permission cancelled or unsupported on this device.'; }
      };
      stopBtn.onclick = () => { if (rec && rec.state !== 'inactive') rec.stop(); };
    },
  },

  {
    id: 'audio-trimmer',
    name: 'Local Audio Trimmer (WAV)',
    desc: 'Trim any audio file by start/end seconds using native Web Audio API & export crisp WAV.',
    category: 'media',
    icon: 'mic',
    accepts: ['audio'],
    keywords: ['audio', 'trim', 'cut', 'mp3', 'wav', 'ringtone', 'sound'],
    mount(el, payload) {
      let audioBuf = null, file = payload && payload.file ? payload.file : null;
      el.innerHTML = `
        <label class="file-picker"><input type="file" accept="audio/*" class="hidden" id="atFile" /><strong>Select an audio file (MP3, WAV, OGG, M4A)</strong><span id="atInfo" style="font-size:12px;color:var(--text-muted);">100% browser Web Audio API—zero uploads</span></label>
        <div id="atBody" class="hidden" style="margin-top:14px;">
          <audio id="atPlayer" controls style="width:100%;margin-bottom:12px;"></audio>
          <div class="control-grid">
            <div class="panel"><label class="field-label">Start (seconds)</label><input type="number" id="atS" class="input mono" value="0" min="0" step="0.5" /></div>
            <div class="panel"><label class="field-label">End (seconds)</label><input type="number" id="atE" class="input mono" value="10" min="0.5" step="0.5" /></div>
          </div>
          <button class="btn btn-primary" id="atRun" style="width:100%;padding:12px;">Trim & Export .WAV</button>
        </div>
      `;
      function encodeWav(buffer) {
        const numCh = buffer.numberOfChannels, sr = buffer.sampleRate, len = buffer.length;
        const dataLen = len * numCh * 2;
        const ab = new ArrayBuffer(44 + dataLen), dv = new DataView(ab);
        const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
        ws(0, 'RIFF'); dv.setUint32(4, 36 + dataLen, true); ws(8, 'WAVE'); ws(12, 'fmt ');
        dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, numCh, true);
        dv.setUint32(24, sr, true); dv.setUint32(28, sr * numCh * 2, true);
        dv.setUint16(32, numCh * 2, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, dataLen, true);
        let offset = 44;
        for (let i = 0; i < len; i++) {
          for (let ch = 0; ch < numCh; ch++) {
            const s = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
            dv.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
            offset += 2;
          }
        }
        return new Blob([ab], { type: 'audio/wav' });
      }
      async function load(f) {
        file = f;
        el.querySelector('#atPlayer').src = URL.createObjectURL(f);
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        audioBuf = await ac.decodeAudioData(await f.arrayBuffer());
        el.querySelector('#atInfo').textContent = `${f.name} (${audioBuf.duration.toFixed(1)}s)`;
        el.querySelector('#atE').value = Math.min(audioBuf.duration, 15).toFixed(1);
        el.querySelector('#atBody').classList.remove('hidden');
      }
      el.querySelector('#atFile').onchange = (e) => e.target.files[0] && load(e.target.files[0]);
      el.querySelector('#atRun').onclick = () => {
        if (!audioBuf) return;
        const s = Math.max(0, Number(el.querySelector('#atS').value));
        const e = Math.min(audioBuf.duration, Number(el.querySelector('#atE').value));
        if (e <= s) return;
        const sr = audioBuf.sampleRate;
        const startF = Math.floor(s * sr), endF = Math.floor(e * sr), len = endF - startF;
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const out = ac.createBuffer(audioBuf.numberOfChannels, len, sr);
        for (let ch = 0; ch < audioBuf.numberOfChannels; ch++) {
          out.copyToChannel(audioBuf.getChannelData(ch).slice(startF, endF), ch);
        }
        downloadBlob(encodeWav(out), `trimmed-${file.name.replace(/\.[^.]+$/, '')}.wav`);
      };
      if (file) load(file);
    },
  },

  {
    id: 'video-frame-extractor',
    name: 'Video Frame & Thumbnail Grabber',
    desc: 'Scrub any local MP4/WebM video and capture crisp full-resolution PNG frames.',
    category: 'media',
    icon: 'media',
    accepts: ['video'],
    keywords: ['video', 'frame', 'thumbnail', 'screenshot', 'mp4', 'extract'],
    mount(el, payload) {
      el.innerHTML = `
        <label class="file-picker"><input type="file" accept="video/*" class="hidden" id="vfFile" /><strong>Select a video file (MP4, WebM, MOV)</strong><span style="font-size:12px;color:var(--text-muted);">Pause at any exact moment and capture a lossless PNG</span></label>
        <div id="vfBody" class="hidden" style="margin-top:14px;">
          <video id="vfVid" controls style="width:100%;max-height:340px;border-radius:12px;border:2px solid var(--ink);background:#000;"></video>
          <button class="btn btn-primary" id="vfGrab" style="width:100%;padding:12px;margin-top:12px;">Capture Current Frame as PNG</button>
        </div>
      `;
      const vid = el.querySelector('#vfVid');
      const load = (f) => { vid.src = URL.createObjectURL(f); el.querySelector('#vfBody').classList.remove('hidden'); };
      el.querySelector('#vfFile').onchange = (e) => e.target.files[0] && load(e.target.files[0]);
      el.querySelector('#vfGrab').onclick = () => {
        const c = document.createElement('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight;
        c.getContext('2d').drawImage(vid, 0, 0);
        c.toBlob((b) => downloadBlob(b, `frame-${vid.currentTime.toFixed(2)}s.png`), 'image/png');
      };
      if (payload && payload.file) load(payload.file);
    },
  },

  {
    id: 'speech-to-text',
    name: 'Live Speech-to-Text Dictation',
    desc: 'Dictate notes, ideas, or messages hands-free using your browser’s Web Speech API.',
    category: 'media',
    icon: 'mic',
    accepts: [],
    keywords: ['voice', 'speech', 'dictation', 'mic', 'transcribe', 'notes'],
    mount(el) {
      let recog = null, listening = false;
      el.innerHTML = `
        <div class="tab-row">
          <button class="btn btn-primary" id="stBtn">🎤 Start Dictating</button>
          <select id="stLang" class="select" style="width:auto;"><option value="en-IN">English (India)</option><option value="hi-IN">Hindi (हिन्दी)</option><option value="en-US">English (US)</option></select>
          <button class="btn btn-butter" id="stCp" style="margin-left:auto;">Copy</button>
        </div>
        <div id="stErr" class="error-box hidden"></div>
        <textarea id="stArea" rows="10" class="textarea" placeholder="Tap Start Dictating and speak clearly..."></textarea>
      `;
      const btn = el.querySelector('#stBtn'), area = el.querySelector('#stArea'), err = el.querySelector('#stErr');
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      btn.onclick = () => {
        err.classList.add('hidden');
        if (!SR) { err.textContent = 'Web Speech API is not supported in this browser (try Chrome/Edge).'; err.classList.remove('hidden'); return; }
        if (listening && recog) { recog.stop(); return; }
        recog = new SR();
        recog.lang = el.querySelector('#stLang').value;
        recog.continuous = true;
        recog.interimResults = false;
        recog.onstart = () => { listening = true; btn.textContent = '■ Stop Dictating'; btn.className = 'btn btn-danger'; };
        recog.onresult = (e) => {
          for (let i = e.resultIndex; i < e.results.length; i++) {
            area.value += (area.value ? ' ' : '') + e.results[i][0].transcript;
          }
        };
        recog.onend = () => { listening = false; btn.textContent = '🎤 Start Dictating'; btn.className = 'btn btn-primary'; };
        recog.start();
      };
      el.querySelector('#stCp').onclick = async (e) => { await navigator.clipboard.writeText(area.value); e.target.textContent = 'Copied!'; setTimeout(() => { e.target.textContent = 'Copy'; }, 1400); };
    },
  },

  {
    id: 'barcode-generator',
    name: 'Barcode Generator (Code 128 / EAN)',
    desc: 'Create crisp vector SVG/PNG barcodes for products, labels, or inventory locally.',
    category: 'media',
    icon: 'qr',
    accepts: ['text'],
    keywords: ['barcode', 'code128', 'ean13', 'upc', 'inventory', 'label'],
    mount(el) {
      el.innerHTML = `
        <div class="control-grid">
          <div class="panel"><label class="field-label">Barcode Value</label><input id="bcVal" class="input mono" value="MINTKIT-2026" /></div>
          <div class="panel"><label class="field-label">Format</label><select id="bcFmt" class="select"><option value="CODE128">CODE 128 (Universal)</option><option value="EAN13">EAN-13 (12-13 digits)</option><option value="CODE39">CODE 39</option></select></div>
        </div>
        <div class="panel" style="text-align:center;background:#FFF;padding:20px;margin-bottom:12px;"><svg id="bcSvg"></svg></div>
        <div id="bcErr" class="error-box hidden"></div>
        <button class="btn btn-primary" id="bcDl" style="width:100%;padding:12px;">Download SVG Barcode</button>
      `;
      const val = el.querySelector('#bcVal'), fmt = el.querySelector('#bcFmt'), svg = el.querySelector('#bcSvg'), err = el.querySelector('#bcErr');
      async function draw() {
        err.classList.add('hidden');
        try {
          await loadScriptOnce(CDN.jsbarcode);
          JsBarcode(svg, val.value.trim() || '123456', { format: fmt.value, lineColor: '#111827', width: 2, height: 80, displayValue: true });
        } catch (e) { err.textContent = 'Invalid value for selected barcode format (EAN-13 needs 12–13 digits).'; err.classList.remove('hidden'); }
      }
      val.oninput = draw; fmt.onchange = draw;
      el.querySelector('#bcDl').onclick = () => downloadBlob(new Blob([svg.outerHTML], { type: 'image/svg+xml' }), 'mintkit-barcode.svg');
      draw();
    },
  },

  {
    id: 'smart-calculators',
    name: 'Smart Calculators Pack',
    desc: 'GST & Percentage, SIP / Compound Interest, Unit Converter & Hex/Dec/Bin in one tool.',
    category: 'media',
    icon: 'calc',
    accepts: [],
    keywords: ['calculator', 'gst', 'sip', 'compound interest', 'unit', 'hex', 'binary'],
    mount(el) {
      el.innerHTML = `
        <div class="tab-row">
          <button class="btn btn-primary sc-t" data-t="gst">GST & %</button>
          <button class="btn btn-surface sc-t" data-t="sip">SIP / Compound</button>
          <button class="btn btn-surface sc-t" data-t="base">Hex / Dec / Bin</button>
        </div>
        <div id="scGst">
          <div class="control-grid">
            <div class="panel"><label class="field-label">Base Amount (₹)</label><input type="number" id="gAmt" class="input mono" value="1000" /></div>
            <div class="panel"><label class="field-label">GST Rate (%)</label><input type="number" id="gRate" class="input mono" value="18" /></div>
          </div>
          <div id="gRes" class="result-banner" style="font-weight:700;"></div>
        </div>
        <div id="scSip" class="hidden">
          <div class="control-grid">
            <div class="panel"><label class="field-label">Monthly SIP (₹)</label><input type="number" id="sMon" class="input mono" value="5000" /></div>
            <div class="panel"><label class="field-label">Annual Return (%)</label><input type="number" id="sRet" class="input mono" value="12" /></div>
            <div class="panel"><label class="field-label">Years</label><input type="number" id="sYrs" class="input mono" value="10" /></div>
          </div>
          <div id="sRes" class="result-banner" style="font-weight:700;"></div>
        </div>
        <div id="scBase" class="hidden">
          <div class="control-grid">
            <div class="panel"><label class="field-label">Decimal</label><input id="bDec" class="input mono" value="255" /></div>
            <div class="panel"><label class="field-label">Hexadecimal</label><input id="bHex" class="input mono" value="FF" /></div>
            <div class="panel"><label class="field-label">Binary</label><input id="bBin" class="input mono" value="11111111" /></div>
          </div>
        </div>
      `;
      const updGst = () => {
        const a = Number(el.querySelector('#gAmt').value) || 0, r = Number(el.querySelector('#gRate').value) || 0;
        const tax = (a * r) / 100;
        el.querySelector('#gRes').innerHTML = `GST: ₹${tax.toFixed(2)} (CGST ₹${(tax / 2).toFixed(2)} + SGST ₹${(tax / 2).toFixed(2)}) · Total: <strong>₹${(a + tax).toFixed(2)}</strong>`;
      };
      const updSip = () => {
        const p = Number(el.querySelector('#sMon').value) || 0, r = (Number(el.querySelector('#sRet').value) || 0) / 1200, n = (Number(el.querySelector('#sYrs').value) || 0) * 12;
        const fv = r > 0 ? p * (((Math.pow(1 + r, n) - 1) / r) * (1 + r)) : p * n;
        const inv = p * n;
        el.querySelector('#sRes').innerHTML = `Invested: ₹${Math.round(inv).toLocaleString('en-IN')} · Est. Value: <strong>₹${Math.round(fv).toLocaleString('en-IN')}</strong> (Gain: ₹${Math.round(fv - inv).toLocaleString('en-IN')})`;
      };
      const dec = el.querySelector('#bDec'), hex = el.querySelector('#bHex'), bin = el.querySelector('#bBin');
      dec.oninput = () => { const n = parseInt(dec.value, 10); if (!isNaN(n)) { hex.value = n.toString(16).toUpperCase(); bin.value = n.toString(2); } };
      hex.oninput = () => { const n = parseInt(hex.value, 16); if (!isNaN(n)) { dec.value = n; bin.value = n.toString(2); } };
      bin.oninput = () => { const n = parseInt(bin.value, 2); if (!isNaN(n)) { dec.value = n; hex.value = n.toString(16).toUpperCase(); } };

      el.querySelectorAll('.sc-t').forEach((b) => {
        b.onclick = () => {
          const t = b.dataset.t;
          el.querySelectorAll('.sc-t').forEach((x) => { x.className = x === b ? 'btn btn-primary sc-t' : 'btn btn-surface sc-t'; });
          el.querySelector('#scGst').classList.toggle('hidden', t !== 'gst');
          el.querySelector('#scSip').classList.toggle('hidden', t !== 'sip');
          el.querySelector('#scBase').classList.toggle('hidden', t !== 'base');
        };
      });
      ['#gAmt', '#gRate'].forEach((s) => { el.querySelector(s).oninput = updGst; });
      ['#sMon', '#sRet', '#sYrs'].forEach((s) => { el.querySelector(s).oninput = updSip; });
      updGst(); updSip();
    },
  },
]);
