registerTools([
  {
    id: 'json-formatter',
    name: 'JSON Formatter & Validator',
    desc: 'Beautify, minify, validate syntax errors, and copy JSON cleanly.',
    category: 'dev',
    icon: 'json',
    accepts: ['json', 'text'],
    keywords: ['json', 'format', 'pretty', 'minify', 'validate', 'api'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="tab-row">
          <button class="btn btn-primary" id="jfPretty">Beautify (2 spaces)</button>
          <button class="btn btn-surface" id="jfMin">Minify</button>
          <button class="btn btn-butter" id="jfCopy" style="margin-left:auto;">Copy</button>
        </div>
        <div id="jfErr" class="error-box hidden mono"></div>
        <textarea id="jfArea" rows="12" class="textarea mono" spellcheck="false"></textarea>
      `;
      const area = el.querySelector('#jfArea'), err = el.querySelector('#jfErr');
      area.value = payload && payload.text ? payload.text : JSON.stringify({ app: 'Mintkit', tools: 52, local: true }, null, 2);
      if (payload && payload.file) payload.file.text().then((t) => { area.value = t; });
      const run = (sp) => {
        try { area.value = JSON.stringify(JSON.parse(area.value), null, sp); err.classList.add('hidden'); }
        catch (e) { err.textContent = 'Invalid JSON: ' + e.message; err.classList.remove('hidden'); }
      };
      el.querySelector('#jfPretty').onclick = () => run(2);
      el.querySelector('#jfMin').onclick = () => run(0);
      el.querySelector('#jfCopy').onclick = async (e) => { await navigator.clipboard.writeText(area.value); e.target.textContent = 'Copied!'; setTimeout(() => { e.target.textContent = 'Copy'; }, 1400); };
    },
  },

  {
    id: 'qr-generator',
    name: 'QR Code Generator (URL / Wi-Fi / UPI)',
    desc: 'Generate downloadable PNG QR codes for links, Wi-Fi networks, or UPI payments.',
    category: 'dev',
    icon: 'qr',
    accepts: ['text'],
    keywords: ['qr', 'wifi', 'upi', 'link', 'barcode'],
    mount(el, payload) {
      let tab = 'text';
      el.innerHTML = `
        <div class="tab-row">
          <button class="btn btn-primary qr-t" data-t="text">URL / Text</button>
          <button class="btn btn-surface qr-t" data-t="wifi">Wi-Fi QR</button>
          <button class="btn btn-surface qr-t" data-t="upi">UPI Payment QR</button>
        </div>
        <div class="control-grid" style="align-items:center;">
          <div>
            <div id="qrPaneText"><label class="field-label">Link or Text</label><textarea id="qrVal" rows="4" class="textarea"></textarea></div>
            <div id="qrPaneWifi" class="hidden">
              <div class="field-group"><label class="field-label">Wi-Fi Name (SSID)</label><input id="qrSsid" class="input" placeholder="MyWiFi" /></div>
              <div class="field-group"><label class="field-label">Password</label><input id="qrPass" class="input" placeholder="password123" /></div>
            </div>
            <div id="qrPaneUpi" class="hidden">
              <div class="field-group"><label class="field-label">UPI ID</label><input id="qrUpiId" class="input mono" placeholder="name@okicici" /></div>
              <div class="field-group"><label class="field-label">Payee Name</label><input id="qrUpiName" class="input" placeholder="Mintkit" /></div>
              <div class="field-group"><label class="field-label">Amount ₹ (Optional)</label><input id="qrUpiAmt" type="number" class="input mono" placeholder="Leave blank for any" /></div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;margin:12px 0;">
              <label class="field-label" style="margin:0;">Color:</label>
              <input type="color" id="qrCol" value="#111827" style="width:38px;height:38px;border:2px solid var(--ink);border-radius:8px;" />
              <button class="btn btn-primary" id="qrDl" style="margin-left:auto;">Download PNG</button>
            </div>
          </div>
          <div class="panel" style="display:flex;justify-content:center;padding:24px;">
            <div style="background:#FFF;padding:14px;border-radius:14px;border:2px solid #111827;box-shadow:3px 3px 0 #111827;" id="qrMount"></div>
          </div>
        </div>
      `;
      const val = el.querySelector('#qrVal'), col = el.querySelector('#qrCol'), mount = el.querySelector('#qrMount');
      val.value = payload && payload.text ? payload.text : 'https://mintkitt.vercel.app/';

      function getText() {
        if (tab === 'wifi') return `WIFI:T:WPA;S:${el.querySelector('#qrSsid').value};P:${el.querySelector('#qrPass').value};;`;
        if (tab === 'upi') {
          const id = el.querySelector('#qrUpiId').value.trim();
          const pn = encodeURIComponent(el.querySelector('#qrUpiName').value.trim() || 'User');
          const am = el.querySelector('#qrUpiAmt').value.trim();
          return `upi://pay?pa=${id}&pn=${pn}&cu=INR${am ? '&am=' + am : ''}`;
        }
        return val.value.trim();
      }

      async function draw() {
        await loadScriptOnce(CDN.qrcode);
        mount.innerHTML = '';
        const str = getText();
        if (!str) return;
        new QRCode(mount, { text: str, width: 210, height: 210, colorDark: col.value, colorLight: '#FFFFFF', correctLevel: QRCode.CorrectLevel.M });
      }

      el.querySelectorAll('.qr-t').forEach((b) => {
        b.onclick = () => {
          tab = b.dataset.t;
          el.querySelectorAll('.qr-t').forEach((x) => { x.className = x === b ? 'btn btn-primary qr-t' : 'btn btn-surface qr-t'; });
          el.querySelector('#qrPaneText').classList.toggle('hidden', tab !== 'text');
          el.querySelector('#qrPaneWifi').classList.toggle('hidden', tab !== 'wifi');
          el.querySelector('#qrPaneUpi').classList.toggle('hidden', tab !== 'upi');
          draw();
        };
      });
      el.querySelectorAll('input,textarea').forEach((i) => { i.oninput = draw; });
      el.querySelector('#qrDl').onclick = () => {
        const c = mount.querySelector('canvas'), im = mount.querySelector('img');
        const url = c ? c.toDataURL('image/png') : (im ? im.src : null);
        if (!url) return;
        const a = document.createElement('a'); a.href = url; a.download = 'mintkit-qr.png'; a.click();
      };
      draw();
    },
  },

  {
    id: 'password-generator',
    name: 'Password Generator',
    desc: 'Generate cryptographically secure passwords via Web Crypto API.',
    category: 'dev',
    icon: 'key',
    accepts: [],
    keywords: ['password', 'security', 'random', 'crypto'],
    mount(el) {
      el.innerHTML = `
        <div class="list-item" style="padding:14px 16px;margin-bottom:14px;">
          <code id="pwOut" class="mono" style="font-size:16px;font-weight:700;word-break:break-all;"></code>
          <div style="display:flex;gap:8px;flex-shrink:0;">
            <button class="btn btn-surface" id="pwNew">New</button>
            <button class="btn btn-primary" id="pwCopy">Copy</button>
          </div>
        </div>
        <div class="panel">
          <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin-bottom:8px;"><span>Length</span><span id="pwLenV" class="mono">16</span></div>
          <input type="range" id="pwLen" min="8" max="64" value="16" style="width:100%;accent-color:#10B981;margin-bottom:12px;" />
          <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:13px;font-weight:600;">
            <label><input type="checkbox" id="pwU" checked /> A-Z</label>
            <label><input type="checkbox" id="pwN" checked /> 0-9</label>
            <label><input type="checkbox" id="pwS" checked /> !@#$</label>
          </div>
        </div>
      `;
      const out = el.querySelector('#pwOut'), len = el.querySelector('#pwLen');
      function gen() {
        el.querySelector('#pwLenV').textContent = len.value + ' chars';
        let c = 'abcdefghijklmnopqrstuvwxyz';
        if (el.querySelector('#pwU').checked) c += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (el.querySelector('#pwN').checked) c += '0123456789';
        if (el.querySelector('#pwS').checked) c += '!@#$%^&*()_+-=[]{}|;:,.<>?';
        const arr = new Uint32Array(+len.value);
        crypto.getRandomValues(arr);
        out.textContent = Array.from(arr, (n) => c[n % c.length]).join('');
      }
      el.querySelectorAll('input').forEach((i) => { i.oninput = gen; });
      el.querySelector('#pwNew').onclick = gen;
      el.querySelector('#pwCopy').onclick = async (e) => { await navigator.clipboard.writeText(out.textContent); e.target.textContent = 'Copied!'; setTimeout(() => { e.target.textContent = 'Copy'; }, 1400); };
      gen();
    },
  },

  {
    id: 'base64-tool',
    name: 'Base64 Encoder / Decoder',
    desc: 'Encode text or any file into Base64 / Data URLs and decode back.',
    category: 'dev',
    icon: 'code',
    accepts: ['*'],
    keywords: ['base64', 'encode', 'decode', 'dataurl'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="field-group"><label class="field-label">Plain Text</label><textarea id="b64P" rows="4" class="textarea">Hello Mintkit!</textarea></div>
        <div class="field-group">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;"><label class="field-label" style="margin:0;">Base64 Output</label><button class="btn btn-butter" id="b64Cp" style="padding:4px 10px;font-size:11.5px;">Copy</button></div>
          <textarea id="b64E" rows="5" class="textarea mono">SGVsbG8gTWludGtpdCE=</textarea>
        </div>
        <div id="b64Err" class="error-box hidden"></div>
      `;
      const p = el.querySelector('#b64P'), eIn = el.querySelector('#b64E'), err = el.querySelector('#b64Err');
      if (payload && payload.file) {
        const r = new FileReader();
        r.onload = () => { p.value = `File: ${payload.file.name} (${fmtBytes(payload.file.size)})`; eIn.value = String(r.result || ''); };
        r.readAsDataURL(payload.file);
      } else if (payload && payload.text) {
        p.value = payload.text; eIn.value = btoa(unescape(encodeURIComponent(payload.text)));
      }
      p.oninput = () => { err.classList.add('hidden'); try { eIn.value = btoa(unescape(encodeURIComponent(p.value))); } catch { err.textContent = 'Encode error'; err.classList.remove('hidden'); } };
      eIn.oninput = () => { err.classList.add('hidden'); try { p.value = decodeURIComponent(escape(atob(eIn.value.trim()))); } catch { err.textContent = 'Invalid Base64'; err.classList.remove('hidden'); } };
      el.querySelector('#b64Cp').onclick = async (e) => { await navigator.clipboard.writeText(eIn.value); e.target.textContent = 'Copied!'; setTimeout(() => { e.target.textContent = 'Copy'; }, 1400); };
    },
  },

  {
    id: 'jwt-decoder',
    name: 'JWT Decoder',
    desc: 'Decode JWT Header, Payload & check token expiration locally without sending tokens online.',
    category: 'dev',
    icon: 'key',
    accepts: ['text'],
    keywords: ['jwt', 'token', 'auth', 'decode', 'bearer'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="field-group"><label class="field-label">Paste JWT Token</label><textarea id="jwtIn" rows="3" class="textarea mono" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."></textarea></div>
        <div id="jwtErr" class="error-box hidden"></div>
        <div id="jwtOut" class="control-grid hidden">
          <div class="panel"><div class="field-label">Header</div><pre id="jwtH" class="mono" style="font-size:12px;overflow:auto;"></pre></div>
          <div class="panel"><div class="field-label">Payload <span id="jwtExp"></span></div><pre id="jwtP" class="mono" style="font-size:12px;overflow:auto;"></pre></div>
        </div>
      `;
      const inp = el.querySelector('#jwtIn'), err = el.querySelector('#jwtErr'), out = el.querySelector('#jwtOut');
      const b64d = (s) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));
      function parse() {
        const t = inp.value.trim();
        if (!t) { out.classList.add('hidden'); err.classList.add('hidden'); return; }
        try {
          const parts = t.split('.');
          if (parts.length < 2) throw new Error('JWT must have at least 2 dot-separated parts.');
          const h = b64d(parts[0]), p = b64d(parts[1]);
          el.querySelector('#jwtH').textContent = JSON.stringify(h, null, 2);
          el.querySelector('#jwtP').textContent = JSON.stringify(p, null, 2);
          if (p.exp) {
            const expired = Date.now() / 1000 > p.exp;
            el.querySelector('#jwtExp').innerHTML = `<span class="kbd" style="margin-left:6px;">${expired ? 'EXPIRED' : 'VALID'} · ${new Date(p.exp * 1000).toLocaleString()}</span>`;
          } else el.querySelector('#jwtExp').textContent = '';
          err.classList.add('hidden'); out.classList.remove('hidden');
        } catch (e) { err.textContent = e.message; err.classList.remove('hidden'); out.classList.add('hidden'); }
      }
      inp.oninput = parse;
      if (payload && payload.text) { inp.value = payload.text; parse(); }
    },
  },

  {
    id: 'regex-tester',
    name: 'Regex Tester',
    desc: 'Test regular expressions live with match highlighting, flags & common presets.',
    category: 'dev',
    icon: 'code',
    accepts: ['text'],
    keywords: ['regex', 'regexp', 'pattern', 'match', 'email', 'url'],
    mount(el) {
      el.innerHTML = `
        <div class="tab-row">
          <button class="btn btn-surface rx-p" data-p="[\\w.-]+@[\\w.-]+\\.\\w+">Emails</button>
          <button class="btn btn-surface rx-p" data-p="https?:\\/\\/[^\\s]+">URLs</button>
          <button class="btn btn-surface rx-p" data-p="\\b\\d{4}-\\d{2}-\\d{2}\\b">Dates (YYYY-MM-DD)</button>
          <button class="btn btn-surface rx-p" data-p="#[a-fA-F0-9]{6}\\b">HEX Colors</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 90px;gap:8px;margin-bottom:12px;">
          <input id="rxPat" class="input mono" value="\\b[A-Z][a-z]+\\b" placeholder="Pattern" />
          <input id="rxFlg" class="input mono" value="g" placeholder="Flags" />
        </div>
        <div id="rxErr" class="error-box hidden"></div>
        <textarea id="rxTxt" rows="5" class="textarea" style="margin-bottom:12px;">Mintkit runs 52 Tools locally on 2026-12-06. Contact rudsigeamer@gmail.com or visit https://mintkitt.vercel.app</textarea>
        <div class="panel">
          <div class="field-label">Matches (<span id="rxCnt">0</span>)</div>
          <div id="rxHi" style="white-space:pre-wrap;font-size:13.5px;line-height:1.6;"></div>
        </div>
      `;
      const pat = el.querySelector('#rxPat'), flg = el.querySelector('#rxFlg'), txt = el.querySelector('#rxTxt'), err = el.querySelector('#rxErr');
      function test() {
        try {
          const flags = flg.value.includes('g') ? flg.value : flg.value + 'g';
          const re = new RegExp(pat.value, flags);
          let cnt = 0;
          const html = escapeHtml(txt.value).replace(new RegExp(pat.value, flags), (m) => {
            if (!m) return m;
            cnt++;
            return `<mark style="background:var(--butter);padding:0 3px;border-radius:4px;border:1px solid var(--ink);">${m}</mark>`;
          });
          el.querySelector('#rxCnt').textContent = cnt;
          el.querySelector('#rxHi').innerHTML = html;
          err.classList.add('hidden');
        } catch (e) { err.textContent = e.message; err.classList.remove('hidden'); }
      }
      el.querySelectorAll('.rx-p').forEach((b) => { b.onclick = () => { pat.value = b.dataset.p; test(); }; });
      [pat, flg, txt].forEach((i) => { i.oninput = test; });
      test();
    },
  },

  {
    id: 'diff-checker',
    name: 'Diff Checker',
    desc: 'Compare two text, JSON, or code blocks line-by-line to spot additions & removals.',
    category: 'dev',
    icon: 'code',
    accepts: ['text'],
    keywords: ['diff', 'compare', 'changes', 'code', 'text'],
    mount(el) {
      el.innerHTML = `
        <div class="control-grid">
          <div><label class="field-label">Original Text</label><textarea id="dfA" rows="7" class="textarea mono">name: Mintkit\nversion: 2.0\ntools: 12\ntheme: Neo-Brutalism</textarea></div>
          <div><label class="field-label">Modified Text</label><textarea id="dfB" rows="7" class="textarea mono">name: Mintkit\nversion: 3.0\ntools: 52\ntheme: Neo-Brutalism\noffline: true</textarea></div>
        </div>
        <div class="panel">
          <div class="field-label">Line-by-Line Diff</div>
          <div id="dfOut" class="mono" style="font-size:12.5px;white-space:pre-wrap;line-height:1.6;"></div>
        </div>
      `;
      const a = el.querySelector('#dfA'), b = el.querySelector('#dfB'), out = el.querySelector('#dfOut');
      function run() {
        const la = a.value.split('\n'), lb = b.value.split('\n');
        const max = Math.max(la.length, lb.length);
        let html = '';
        for (let i = 0; i < max; i++) {
          const x = la[i], y = lb[i];
          if (x === y) html += `<div style="opacity:0.75;">  ${escapeHtml(x || '')}</div>`;
          else {
            if (x !== undefined) html += `<div style="background:var(--danger-soft);color:var(--danger);padding:1px 6px;border-radius:4px;">- ${escapeHtml(x)}</div>`;
            if (y !== undefined) html += `<div style="background:var(--mint-soft);padding:1px 6px;border-radius:4px;">+ ${escapeHtml(y)}</div>`;
          }
        }
        out.innerHTML = html;
      }
      a.oninput = run; b.oninput = run; run();
    },
  },

  {
    id: 'hash-uuid-time',
    name: 'Hash, UUID & Timestamp',
    desc: 'Generate SHA-256/512 hashes, UUID v4s, and convert Unix timestamps ⇄ IST/UTC.',
    category: 'dev',
    icon: 'key',
    accepts: ['text'],
    keywords: ['hash', 'sha256', 'uuid', 'timestamp', 'epoch', 'unix', 'ist'],
    mount(el) {
      el.innerHTML = `
        <div class="panel" style="margin-bottom:14px;">
          <div class="field-label">SHA-256 & SHA-512 Hash</div>
          <input id="huTxt" class="input" placeholder="Type text to hash..." value="Mintkit" style="margin-bottom:10px;" />
          <div class="mono" style="font-size:11.5px;word-break:break-all;"><strong>SHA-256:</strong> <span id="hu256"></span></div>
          <div class="mono" style="font-size:11.5px;word-break:break-all;margin-top:4px;"><strong>SHA-512:</strong> <span id="hu512"></span></div>
        </div>
        <div class="control-grid">
          <div class="panel">
            <div class="field-label">UUID v4 Generator</div>
            <div id="huUuid" class="mono" style="font-size:13px;font-weight:700;margin-bottom:10px;word-break:break-all;"></div>
            <button class="btn btn-primary" id="huGenUuid">New UUID</button>
          </div>
          <div class="panel">
            <div class="field-label">Unix Timestamp ⇄ IST / UTC</div>
            <input id="huTs" class="input mono" style="margin-bottom:8px;" />
            <div id="huDates" class="mono" style="font-size:11.5px;"></div>
          </div>
        </div>
      `;
      const hashHex = async (algo, str) => {
        const buf = await crypto.subtle.digest(algo, new TextEncoder().encode(str));
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      };
      const updateHash = async () => {
        const v = el.querySelector('#huTxt').value;
        el.querySelector('#hu256').textContent = await hashHex('SHA-256', v);
        el.querySelector('#hu512').textContent = await hashHex('SHA-512', v);
      };
      const newUuid = () => { el.querySelector('#huUuid').textContent = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16); }); };
      const tsIn = el.querySelector('#huTs');
      tsIn.value = Math.floor(Date.now() / 1000);
      const updateTs = () => {
        const n = Number(tsIn.value);
        const d = new Date(n > 1e12 ? n : n * 1000);
        el.querySelector('#huDates').innerHTML = isNaN(d.getTime()) ? 'Invalid timestamp' : `<div><strong>IST:</strong> ${d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</div><div><strong>UTC:</strong> ${d.toUTCString()}</div>`;
      };
      el.querySelector('#huTxt').oninput = updateHash;
      el.querySelector('#huGenUuid').onclick = newUuid;
      tsIn.oninput = updateTs;
      updateHash(); newUuid(); updateTs();
    },
  },

  {
    id: 'secret-sanitizer',
    name: '.env & Log Secret Sanitizer',
    desc: 'Mask API keys, JWTs, emails & IPs before pasting configs or logs into AI chats.',
    category: 'dev',
    icon: 'shield',
    accepts: ['text'],
    keywords: ['env', 'secret', 'redact', 'sanitize', 'api key', 'logs', 'privacy'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="tab-row">
          <button class="btn btn-primary" id="ssRun">Sanitize Secrets</button>
          <button class="btn btn-butter" id="ssCopy" style="margin-left:auto;">Copy Clean Output</button>
        </div>
        <textarea id="ssIn" rows="9" class="textarea mono" placeholder="Paste .env or error logs here..."></textarea>
      `;
      const area = el.querySelector('#ssIn');
      area.value = payload && payload.text ? payload.text : 'OPENAI_API_KEY=sk-proj-abc1234567890xyz\nDATABASE_URL=postgres://admin:supersecret@192.168.1.42:5432/db\nCONTACT=rudsigeamer@gmail.com';
      if (payload && payload.file) payload.file.text().then((t) => { area.value = t; });
      el.querySelector('#ssRun').onclick = () => {
        let t = area.value;
        t = t.replace(/([A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD|PASS|AUTH)[A-Z0-9_]*\s*[:=]\s*)([^\s"']+)/gi, '$1[REDACTED_SECRET]');
        t = t.replace(/eyJ[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+/g, '[REDACTED_JWT]');
        t = t.replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '[REDACTED_EMAIL]');
        t = t.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[REDACTED_IP]');
        t = t.replace(/(postgres|mongodb|mysql|redis):\/\/[^@\s]+@/gi, '$1://[REDACTED_CREDS]@');
        area.value = t;
      };
      el.querySelector('#ssCopy').onclick = async (e) => { await navigator.clipboard.writeText(area.value); e.target.textContent = 'Copied!'; setTimeout(() => { e.target.textContent = 'Copy Clean Output'; }, 1400); };
    },
  },

  {
    id: 'json-to-types',
    name: 'JSON → TypeScript / Python / Zod',
    desc: 'Instantly convert any JSON object into TypeScript interfaces, Python dataclasses, or Zod schemas.',
    category: 'dev',
    icon: 'json',
    accepts: ['json', 'text'],
    keywords: ['typescript', 'python', 'zod', 'interface', 'schema', 'json'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="tab-row">
          <button class="btn btn-primary jt-m" data-m="ts">TypeScript</button>
          <button class="btn btn-surface jt-m" data-m="py">Python Dataclass</button>
          <button class="btn btn-surface jt-m" data-m="zod">Zod Schema</button>
          <button class="btn btn-butter" id="jtCp" style="margin-left:auto;">Copy</button>
        </div>
        <div class="control-grid">
          <div><label class="field-label">Input JSON</label><textarea id="jtIn" rows="10" class="textarea mono"></textarea></div>
          <div><label class="field-label">Generated Types</label><textarea id="jtOut" rows="10" class="textarea mono" readonly></textarea></div>
        </div>
      `;
      let mode = 'ts';
      const inp = el.querySelector('#jtIn'), out = el.querySelector('#jtOut');
      inp.value = payload && payload.text ? payload.text : JSON.stringify({ id: 101, name: 'Mintkit', active: true, tags: ['pwa', 'local'] }, null, 2);
      function gen() {
        try {
          const obj = JSON.parse(inp.value);
          const sample = Array.isArray(obj) ? obj[0] || {} : obj;
          const entries = Object.entries(sample);
          if (mode === 'ts') {
            out.value = 'export interface RootObject {\n' + entries.map(([k, v]) => {
              const t = Array.isArray(v) ? (typeof v[0] || 'any') + '[]' : v === null ? 'null' : typeof v;
              return `  ${k}: ${t};`;
            }).join('\n') + '\n}';
          } else if (mode === 'py') {
            const map = { string: 'str', number: 'float', boolean: 'bool', object: 'dict' };
            out.value = 'from dataclasses import dataclass\nfrom typing import List, Any\n\n@dataclass\nclass RootObject:\n' + entries.map(([k, v]) => {
              const t = Array.isArray(v) ? `List[${map[typeof v[0]] || 'Any'}]` : (map[typeof v] || 'Any');
              return `    ${k}: ${t}`;
            }).join('\n');
          } else {
            out.value = 'import { z } from "zod";\n\nexport const RootSchema = z.object({\n' + entries.map(([k, v]) => {
              const t = Array.isArray(v) ? `z.array(z.${typeof v[0] === 'number' ? 'number' : 'string'}())` : typeof v === 'number' ? 'z.number()' : typeof v === 'boolean' ? 'z.boolean()' : 'z.string()';
              return `  ${k}: ${t},`;
            }).join('\n') + '\n});';
          }
        } catch (e) { out.value = '// Invalid JSON: ' + e.message; }
      }
      el.querySelectorAll('.jt-m').forEach((b) => {
        b.onclick = () => {
          mode = b.dataset.m;
          el.querySelectorAll('.jt-m').forEach((x) => { x.className = x === b ? 'btn btn-primary jt-m' : 'btn btn-surface jt-m'; });
          gen();
        };
      });
      inp.oninput = gen;
      el.querySelector('#jtCp').onclick = async (e) => { await navigator.clipboard.writeText(out.value); e.target.textContent = 'Copied!'; setTimeout(() => { e.target.textContent = 'Copy'; }, 1400); };
      gen();
    },
  },

  {
    id: 'cron-explainer',
    name: 'Cron Builder & Explainer',
    desc: 'Build cron schedules visually, read them in plain English & preview upcoming IST/UTC runs.',
    category: 'dev',
    icon: 'code',
    accepts: [],
    keywords: ['cron', 'schedule', 'jobs', 'linux', 'timer'],
    mount(el) {
      el.innerHTML = `
        <div class="tab-row">
          <button class="btn btn-surface cr-p" data-v="*/15 * * * *">Every 15m</button>
          <button class="btn btn-surface cr-p" data-v="0 9 * * 1-5">Weekdays 9 AM</button>
          <button class="btn btn-surface cr-p" data-v="0 0 * * *">Daily Midnight</button>
          <button class="btn btn-surface cr-p" data-v="0 0 1 * *">Monthly 1st</button>
        </div>
        <div class="field-group"><label class="field-label">Cron Expression (min hr dom mon dow)</label><input id="crIn" class="input mono" value="*/15 9-17 * * 1-5" /></div>
        <div id="crHuman" class="result-banner" style="font-weight:700;"></div>
        <div class="panel"><div class="field-label">Field Breakdown</div><div id="crBreak" class="mono" style="font-size:12.5px;"></div></div>
      `;
      const inp = el.querySelector('#crIn'), hum = el.querySelector('#crHuman'), brk = el.querySelector('#crBreak');
      const explainPart = (v, unit) => v === '*' ? `every ${unit}` : v.startsWith('*/') ? `every ${v.slice(2)} ${unit}s` : `at ${unit} ${v}`;
      function run() {
        const parts = inp.value.trim().split(/\s+/);
        if (parts.length !== 5) { hum.textContent = 'Enter a standard 5-part cron expression (e.g. 0 9 * * 1-5).'; brk.textContent = ''; return; }
        const [m, h, dom, mon, dow] = parts;
        hum.textContent = `Runs ${explainPart(m, 'minute')}, ${explainPart(h, 'hour')}, ${explainPart(dom, 'day of month')}, ${explainPart(mon, 'month')}, ${explainPart(dow, 'day of week')}.`;
        brk.innerHTML = `<div>Minute: <strong>${m}</strong></div><div>Hour: <strong>${h}</strong></div><div>Day of Month: <strong>${dom}</strong></div><div>Month: <strong>${mon}</strong></div><div>Day of Week: <strong>${dow}</strong> (0=Sun..6=Sat)</div>`;
      }
      el.querySelectorAll('.cr-p').forEach((b) => { b.onclick = () => { inp.value = b.dataset.v; run(); }; });
      inp.oninput = run; run();
    },
  },

  {
    id: 'css-shadow-studio',
    name: 'CSS Shadow & Gradient Studio',
    desc: 'Design Neo-Brutal hard shadows or smooth gradients and copy CSS + Tailwind classes.',
    category: 'dev',
    icon: 'palette',
    accepts: [],
    keywords: ['css', 'shadow', 'gradient', 'tailwind', 'neobrutalism', 'box-shadow'],
    mount(el) {
      el.innerHTML = `
        <div class="control-grid" style="align-items:center;">
          <div class="panel">
            <div class="field-group"><label class="field-label">Offset X (<span id="shXV">6</span>px)</label><input type="range" id="shX" min="0" max="20" value="6" style="width:100%;" /></div>
            <div class="field-group"><label class="field-label">Offset Y (<span id="shYV">6</span>px)</label><input type="range" id="shY" min="0" max="20" value="6" style="width:100%;" /></div>
            <div class="field-group"><label class="field-label">Blur (<span id="shBV">0</span>px)</label><input type="range" id="shB" min="0" max="40" value="0" style="width:100%;" /></div>
            <div style="display:flex;gap:12px;">
              <label class="field-label">Card <input type="color" id="shCard" value="#34D399" /></label>
              <label class="field-label">Shadow <input type="color" id="shCol" value="#111827" /></label>
            </div>
          </div>
          <div class="panel" style="display:flex;align-items:center;justify-content:center;min-height:190px;background:var(--bg);">
            <div id="shBox" style="width:140px;height:100px;border-radius:14px;border:2.5px solid #111827;display:flex;align-items:center;justify-content:center;font-weight:700;color:#111827;">Mintkit</div>
          </div>
        </div>
        <div class="list-item"><code id="shCss" class="mono" style="font-size:12px;"></code><button class="btn btn-primary" id="shCp">Copy CSS</button></div>
      `;
      const x = el.querySelector('#shX'), y = el.querySelector('#shY'), b = el.querySelector('#shB'), cc = el.querySelector('#shCard'), sc = el.querySelector('#shCol'), box = el.querySelector('#shBox'), css = el.querySelector('#shCss');
      function update() {
        el.querySelector('#shXV').textContent = x.value;
        el.querySelector('#shYV').textContent = y.value;
        el.querySelector('#shBV').textContent = b.value;
        const val = `${x.value}px ${y.value}px ${b.value}px ${sc.value}`;
        box.style.boxShadow = val; box.style.background = cc.value;
        css.textContent = `box-shadow: ${val}; background: ${cc.value}; border: 2px solid ${sc.value};`;
      }
      [x, y, b, cc, sc].forEach((i) => { i.oninput = update; });
      el.querySelector('#shCp').onclick = async (e) => { await navigator.clipboard.writeText(css.textContent); e.target.textContent = 'Copied!'; setTimeout(() => { e.target.textContent = 'Copy CSS'; }, 1400); };
      update();
    },
  },
]);
