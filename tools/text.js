registerTools([
  {
    id: 'text-cleaner',
    name: 'Text Cleaner & Word Counter',
    desc: 'Live word, char, line & reading-time stats plus Trim, Dedupe, Sort A–Z & Case tools.',
    category: 'text',
    icon: 'text',
    accepts: ['text'],
    keywords: ['word', 'counter', 'clean', 'dedupe', 'sort', 'case', 'text'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="stats-grid">
          <div class="stat-box"><div class="stat-val" id="tcW">0</div><div class="stat-lbl">Words</div></div>
          <div class="stat-box"><div class="stat-val" id="tcC">0</div><div class="stat-lbl">Chars</div></div>
          <div class="stat-box"><div class="stat-val" id="tcL">0</div><div class="stat-lbl">Lines</div></div>
          <div class="stat-box"><div class="stat-val" id="tcR">0 min</div><div class="stat-lbl">Read Time</div></div>
        </div>
        <div class="tab-row">
          <button class="btn btn-surface" data-op="trim">Trim</button>
          <button class="btn btn-surface" data-op="empty">No Empty Lines</button>
          <button class="btn btn-surface" data-op="dedupe">Dedupe</button>
          <button class="btn btn-surface" data-op="sort">Sort A–Z</button>
          <button class="btn btn-surface" data-op="upper">UPPER</button>
          <button class="btn btn-surface" data-op="lower">lower</button>
          <button class="btn btn-primary" id="tcCp" style="margin-left:auto;">Copy</button>
        </div>
        <textarea id="tcArea" rows="10" class="textarea" placeholder="Paste or type text here..."></textarea>
      `;
      const area = el.querySelector('#tcArea');
      if (payload && payload.text) area.value = payload.text;
      if (payload && payload.file) payload.file.text().then((t) => { area.value = t; upd(); });
      const upd = () => {
        const t = area.value;
        const w = t.trim() ? t.trim().split(/\s+/).length : 0;
        el.querySelector('#tcW').textContent = w;
        el.querySelector('#tcC').textContent = t.length;
        el.querySelector('#tcL').textContent = t ? t.split(/\r?\n/).length : 0;
        el.querySelector('#tcR').textContent = w ? `~${Math.max(1, Math.ceil(w / 200))} min` : '0 min';
      };
      const ops = {
        trim: (t) => t.split('\n').map((l) => l.trim()).join('\n').trim(),
        empty: (t) => t.split(/\r?\n/).filter((l) => l.trim() !== '').join('\n'),
        dedupe: (t) => [...new Set(t.split(/\r?\n/))].join('\n'),
        sort: (t) => t.split(/\r?\n/).sort((a, b) => a.localeCompare(b)).join('\n'),
        upper: (t) => t.toUpperCase(),
        lower: (t) => t.toLowerCase(),
      };
      el.querySelectorAll('[data-op]').forEach((b) => { b.onclick = () => { area.value = ops[b.dataset.op](area.value); upd(); }; });
      area.oninput = upd;
      el.querySelector('#tcCp').onclick = async (e) => { await navigator.clipboard.writeText(area.value); e.target.textContent = 'Copied!'; setTimeout(() => { e.target.textContent = 'Copy'; }, 1400); };
      upd();
    },
  },

  {
    id: 'color-studio',
    name: 'Color & WCAG Contrast Studio',
    desc: 'Convert HEX/RGB and check live WCAG AA & AAA readability contrast ratios.',
    category: 'text',
    icon: 'palette',
    accepts: [],
    keywords: ['color', 'hex', 'rgb', 'wcag', 'contrast', 'accessibility'],
    mount(el) {
      el.innerHTML = `
        <div class="control-grid">
          <div class="panel" style="display:flex;justify-content:space-between;align-items:center;">
            <div><div class="field-label" style="margin:0;">Text Color</div><div id="csFHex" class="mono" style="font-weight:700;">#111827</div></div>
            <input type="color" id="csFg" value="#111827" style="width:42px;height:42px;border:2px solid var(--ink);border-radius:8px;" />
          </div>
          <div class="panel" style="display:flex;justify-content:space-between;align-items:center;">
            <div><div class="field-label" style="margin:0;">Background</div><div id="csBHex" class="mono" style="font-weight:700;">#D1FAE5</div></div>
            <input type="color" id="csBg" value="#D1FAE5" style="width:42px;height:42px;border:2px solid var(--ink);border-radius:8px;" />
          </div>
        </div>
        <div id="csPrev" style="padding:22px;border-radius:14px;border:2px solid var(--ink);box-shadow:var(--shadow-sm);margin-bottom:14px;">
          <div style="font-family:var(--font-display);font-size:20px;font-weight:700;">Mintkit Contrast Preview</div>
          <div style="font-size:13.5px;margin-top:4px;">Crisp typography designed for zero eye strain.</div>
        </div>
        <div id="csOut" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;"></div>
      `;
      const fg = el.querySelector('#csFg'), bg = el.querySelector('#csBg'), prev = el.querySelector('#csPrev'), out = el.querySelector('#csOut');
      const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
      const lum = ([r, g, b]) => { const a = [r, g, b].map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
      const upd = () => {
        el.querySelector('#csFHex').textContent = fg.value.toUpperCase();
        el.querySelector('#csBHex').textContent = bg.value.toUpperCase();
        prev.style.color = fg.value; prev.style.backgroundColor = bg.value;
        const l1 = lum(rgb(fg.value)), l2 = lum(rgb(bg.value));
        const r = ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
        out.innerHTML = `<span class="panel mono" style="padding:7px 12px;font-weight:700;">Ratio ${r}:1</span><span class="btn" style="cursor:default;background:${r >= 4.5 ? 'var(--mint)' : 'var(--danger-soft)'};color:#111827;">AA ${r >= 4.5 ? 'PASS' : 'FAIL'}</span><span class="btn" style="cursor:default;background:${r >= 7 ? 'var(--mint)' : 'var(--butter)'};color:#111827;">AAA ${r >= 7 ? 'PASS' : 'FAIL'}</span>`;
      };
      fg.oninput = upd; bg.oninput = upd; upd();
    },
  },

  {
    id: 'markdown-editor',
    name: 'Markdown Editor & Preview',
    desc: 'Write Markdown with live formatted preview and 1-click HTML export or Print PDF.',
    category: 'text',
    icon: 'text',
    accepts: ['text'],
    keywords: ['markdown', 'md', 'preview', 'html', 'notes', 'readme'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="tab-row">
          <button class="btn btn-primary" id="mdHtml">Download .HTML</button>
          <button class="btn btn-surface" id="mdPrint">Print / Save PDF</button>
        </div>
        <div class="control-grid">
          <div><label class="field-label">Markdown</label><textarea id="mdIn" rows="12" class="textarea mono"># Mintkit Notes\n\nWrite **bold**, *italic*, or \x60inline code\x60.\n\n- Fast & 100% local\n- Zero cloud uploads\n- Export to HTML or PDF</textarea></div>
          <div><label class="field-label">Live Preview</label><div id="mdPrev" class="panel" style="min-height:260px;overflow:auto;line-height:1.65;"></div></div>
        </div>
      `;
      const inp = el.querySelector('#mdIn'), prev = el.querySelector('#mdPrev');
      if (payload && payload.text) inp.value = payload.text;
      if (payload && payload.file) payload.file.text().then((t) => { inp.value = t; render(); });
      function mdToHtml(md) {
        return escapeHtml(md)
          .replace(/^### (.+)$/gm, '<h3 style="margin:10px 0 4px;">$1</h3>')
          .replace(/^## (.+)$/gm, '<h2 style="margin:12px 0 6px;">$1</h2>')
          .replace(/^# (.+)$/gm, '<h1 style="margin:0 0 8px;font-size:22px;">$1</h1>')
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/\*(.+?)\*/g, '<em>$1</em>')
          .replace(/\x60([^\x60]+)\x60/g, '<code style="background:var(--butter);padding:1px 5px;border-radius:4px;">$1</code>')
          .replace(/^- (.+)$/gm, '<li>$1</li>')
          .replace(/\n/g, '<br/>');
      }
      const render = () => { prev.innerHTML = mdToHtml(inp.value); };
      inp.oninput = render;
      el.querySelector('#mdHtml').onclick = () => downloadBlob(new Blob([`<!doctype html><html><body style="font-family:sans-serif;max-width:740px;margin:40px auto;line-height:1.6;">${prev.innerHTML}</body></html>`], { type: 'text/html' }), 'mintkit-doc.html');
      el.querySelector('#mdPrint').onclick = () => {
        const w = window.open('', '_blank');
        w.document.write(`<html><body style="font-family:sans-serif;max-width:740px;margin:40px auto;line-height:1.6;">${prev.innerHTML}</body></html>`);
        w.document.close(); w.print();
      };
      render();
    },
  },

  {
    id: 'url-extractor',
    name: 'URL Encoder & Link/Email Extractor',
    desc: 'Encode/decode URLs or pull every URL, email address & #hashtag out of messy text.',
    category: 'text',
    icon: 'code',
    accepts: ['text'],
    keywords: ['url', 'encode', 'decode', 'extract', 'emails', 'links', 'hashtags'],
    mount(el, payload) {
      el.innerHTML = `
        <textarea id="ueIn" rows="5" class="textarea" placeholder="Paste messy text or URLs here..."></textarea>
        <div class="tab-row" style="margin-top:10px;">
          <button class="btn btn-primary" id="ueLinks">Extract URLs</button>
          <button class="btn btn-butter" id="ueEmails">Extract Emails</button>
          <button class="btn btn-surface" id="ueTags">Extract #Tags</button>
          <button class="btn btn-surface" id="ueEnc">URL Encode</button>
          <button class="btn btn-surface" id="ueDec">URL Decode</button>
        </div>
        <textarea id="ueOut" rows="5" class="textarea mono" readonly placeholder="Extracted output appears here..."></textarea>
      `;
      const inp = el.querySelector('#ueIn'), out = el.querySelector('#ueOut');
      inp.value = payload && payload.text ? payload.text : 'Check https://mintkitt.vercel.app or email rudsigeamer@gmail.com #pwa #localfirst';
      el.querySelector('#ueLinks').onclick = () => { out.value = [...new Set(inp.value.match(/https?:\/\/[^\s]+/g) || [])].join('\n') || 'No URLs found.'; };
      el.querySelector('#ueEmails').onclick = () => { out.value = [...new Set(inp.value.match(/[\w.-]+@[\w.-]+\.\w+/g) || [])].join('\n') || 'No emails found.'; };
      el.querySelector('#ueTags').onclick = () => { out.value = [...new Set(inp.value.match(/#[a-zA-Z0-9_]+/g) || [])].join('\n') || 'No hashtags found.'; };
      el.querySelector('#ueEnc').onclick = () => { out.value = encodeURIComponent(inp.value); };
      el.querySelector('#ueDec').onclick = () => { try { out.value = decodeURIComponent(inp.value); } catch { out.value = 'Invalid encoded URL.'; } };
    },
  },

  {
    id: 'svg-studio',
    name: 'SVG Recolorer & PNG Exporter',
    desc: 'Paste or drop raw <svg> code, recolor it live, and export crisp 1x / 2x / 4x PNGs.',
    category: 'text',
    icon: 'palette',
    accepts: ['svg', 'text'],
    keywords: ['svg', 'icon', 'recolor', 'png', 'vector', 'export'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="control-grid">
          <div>
            <label class="field-label">Raw SVG Code</label>
            <textarea id="svIn" rows="8" class="textarea mono"></textarea>
          </div>
          <div class="panel" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;">
            <div id="svPrev" style="width:128px;height:128px;display:flex;align-items:center;justify-content:center;"></div>
            <div style="display:flex;gap:8px;align-items:center;">
              <label class="field-label" style="margin:0;">Tint:</label>
              <input type="color" id="svCol" value="#10B981" style="width:36px;height:36px;border:2px solid var(--ink);border-radius:8px;" />
              <button class="btn btn-surface" id="svTint">Apply Color</button>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-primary sv-dl" data-s="128">PNG 128px</button>
              <button class="btn btn-butter sv-dl" data-s="512">PNG 512px</button>
            </div>
          </div>
        </div>
      `;
      const inp = el.querySelector('#svIn'), prev = el.querySelector('#svPrev');
      inp.value = payload && payload.text ? payload.text : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect x="4" y="4" width="56" height="56" rx="14" fill="#34D399" stroke="#111827" stroke-width="4"/><path d="M18 44V20l14 14 14-14v24" fill="none" stroke="#111827" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      if (payload && payload.file) payload.file.text().then((t) => { inp.value = t; render(); });
      const render = () => { prev.innerHTML = inp.value; const svg = prev.querySelector('svg'); if (svg) { svg.style.width = '100%'; svg.style.height = '100%'; } };
      inp.oninput = render;
      el.querySelector('#svTint').onclick = () => {
        const c = el.querySelector('#svCol').value;
        inp.value = inp.value.replace(/fill="(?!none)[^"]+"/g, `fill="${c}"`);
        render();
      };
      el.querySelectorAll('.sv-dl').forEach((b) => {
        b.onclick = () => {
          const sz = Number(b.dataset.s);
          const blob = new Blob([inp.value], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = () => {
            const can = document.createElement('canvas'); can.width = sz; can.height = sz;
            can.getContext('2d').drawImage(img, 0, 0, sz, sz);
            can.toBlob((out) => downloadBlob(out, `mintkit-svg-${sz}px.png`), 'image/png');
            URL.revokeObjectURL(url);
          };
          img.src = url;
        };
      });
      render();
    },
  },

  {
    id: 'social-formatter',
    name: 'Social Post & Caption Formatter',
    desc: 'Live character limits for X, Instagram & LinkedIn + IG-safe invisible line breaks.',
    category: 'text',
    icon: 'text',
    accepts: ['text'],
    keywords: ['instagram', 'linkedin', 'twitter', 'caption', 'character limit', 'line break'],
    mount(el, payload) {
      el.innerHTML = `
        <div class="stats-grid">
          <div class="stat-box"><div class="stat-val" id="sfX">0/280</div><div class="stat-lbl">X / Twitter</div></div>
          <div class="stat-box"><div class="stat-val" id="sfIg">0/2200</div><div class="stat-lbl">Instagram</div></div>
          <div class="stat-box"><div class="stat-val" id="sfLi">0/3000</div><div class="stat-lbl">LinkedIn</div></div>
          <div class="stat-box"><div class="stat-val" id="sfYt">0/100</div><div class="stat-lbl">YT Title</div></div>
        </div>
        <textarea id="sfIn" rows="8" class="textarea" placeholder="Write your caption or post..."></textarea>
        <div style="display:flex;gap:8px;margin-top:12px;">
          <button class="btn btn-primary" id="sfCopyIg">Copy with IG-Safe Blank Lines</button>
        </div>
      `;
      const inp = el.querySelector('#sfIn');
      if (payload && payload.text) inp.value = payload.text;
      const upd = () => {
        const n = inp.value.length;
        el.querySelector('#sfX').textContent = `${n}/280`;
        el.querySelector('#sfIg').textContent = `${n}/2200`;
        el.querySelector('#sfLi').textContent = `${n}/3000`;
        el.querySelector('#sfYt').textContent = `${n}/100`;
      };
      inp.oninput = upd;
      el.querySelector('#sfCopyIg').onclick = async (e) => {
        const fixed = inp.value.replace(/\n\n/g, '\n\u2800\n');
        await navigator.clipboard.writeText(fixed);
        e.target.textContent = 'Copied for Instagram!';
        setTimeout(() => { e.target.textContent = 'Copy with IG-Safe Blank Lines'; }, 1600);
      };
      upd();
    },
  },

  {
    id: 'offline-scratchpad',
    name: 'Multi-Tab Offline Scratchpad',
    desc: 'Autosaving local notepad tabs stored privately in your browser with .txt/.md export.',
    category: 'text',
    icon: 'pen',
    accepts: ['text'],
    keywords: ['notepad', 'scratchpad', 'notes', 'offline', 'tabs', 'autosave'],
    mount(el) {
      let tabs = JSON.parse(localStorage.getItem('mintkit_pad_tabs') || '[{"id":1,"title":"Note 1","body":"Type anything—saved automatically offline!"}]');
      let activeId = tabs[0].id;
      el.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">
          <div id="spTabs" style="display:flex;flex-wrap:wrap;gap:6px;"></div>
          <button class="btn btn-butter" id="spAdd" style="padding:6px 11px;">+ Tab</button>
          <button class="btn btn-primary" id="spDl" style="margin-left:auto;padding:6px 11px;">Download .TXT</button>
        </div>
        <textarea id="spArea" rows="12" class="textarea mono"></textarea>
      `;
      const tabsEl = el.querySelector('#spTabs'), area = el.querySelector('#spArea');
      const save = () => localStorage.setItem('mintkit_pad_tabs', JSON.stringify(tabs));
      function render() {
        tabsEl.innerHTML = '';
        tabs.forEach((t) => {
          const b = document.createElement('button');
          b.className = t.id === activeId ? 'btn btn-primary' : 'btn btn-surface';
          b.style.padding = '6px 11px';
          b.textContent = t.title;
          b.onclick = () => { activeId = t.id; render(); };
          tabsEl.appendChild(b);
        });
        const cur = tabs.find((t) => t.id === activeId) || tabs[0];
        area.value = cur.body;
      }
      area.oninput = () => {
        const cur = tabs.find((t) => t.id === activeId);
        if (cur) { cur.body = area.value; save(); }
      };
      el.querySelector('#spAdd').onclick = () => {
        const id = Date.now();
        tabs.push({ id, title: `Note ${tabs.length + 1}`, body: '' });
        activeId = id; save(); render();
      };
      el.querySelector('#spDl').onclick = () => {
        const cur = tabs.find((t) => t.id === activeId);
        downloadBlob(new Blob([cur.body], { type: 'text/plain' }), `${cur.title.toLowerCase().replace(/\s+/g, '-')}.txt`);
      };
      render();
    },
  },

  {
    id: 'whatsapp-formatter',
    name: 'WhatsApp Chat Export Formatter',
    desc: 'Turn ugly exported WhatsApp .txt logs into clean readable chat bubbles & message stats.',
    category: 'text',
    icon: 'text',
    accepts: ['text'],
    keywords: ['whatsapp', 'chat', 'export', 'txt', 'reader', 'stats'],
    mount(el, payload) {
      el.innerHTML = `
        <label class="file-picker"><input type="file" accept=".txt,text/plain" class="hidden" id="waFile" /><strong>Drop or pick an exported WhatsApp .txt file</strong><span style="font-size:12px;color:var(--text-muted);">Parsed 100% locally—never leaves your device</span></label>
        <div id="waStats" class="result-banner hidden"></div>
        <div id="waChat" class="panel hidden" style="max-height:360px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;"></div>
      `;
      function parse(txt) {
        const lines = txt.split(/\r?\n/);
        const msgs = [];
        const counts = {};
        const re = /^(\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}(?:\s?[apAP][mM])?)\s*-\s*([^:]+):\s*(.*)$/;
        lines.forEach((l) => {
          const m = l.match(re);
          if (m) {
            msgs.push({ time: m[1], sender: m[2].trim(), text: m[3] });
            counts[m[2].trim()] = (counts[m[2].trim()] || 0) + 1;
          } else if (msgs.length && l.trim()) {
            msgs[msgs.length - 1].text += '\n' + l;
          }
        });
        const stats = el.querySelector('#waStats'), chat = el.querySelector('#waChat');
        stats.innerHTML = `<strong>${msgs.length} messages</strong> · ` + Object.entries(counts).map(([k, v]) => `${escapeHtml(k)}: <strong>${v}</strong>`).join(' · ');
        stats.classList.remove('hidden');
        const firstSender = msgs[0] ? msgs[0].sender : '';
        chat.innerHTML = msgs.slice(0, 300).map((m) => `
          <div style="align-self:${m.sender === firstSender ? 'flex-end' : 'flex-start'};max-width:80%;padding:8px 12px;border-radius:12px;border:1.5px solid var(--ink);background:${m.sender === firstSender ? 'var(--mint-soft)' : 'var(--surface)'};">
            <div style="font-size:11px;font-weight:700;color:var(--text-muted);">${escapeHtml(m.sender)} · ${escapeHtml(m.time)}</div>
            <div style="font-size:13px;white-space:pre-wrap;">${escapeHtml(m.text)}</div>
          </div>
        `).join('');
        chat.classList.remove('hidden');
      }
      el.querySelector('#waFile').onchange = (e) => e.target.files[0] && e.target.files[0].text().then(parse);
      if (payload && payload.file) payload.file.text().then(parse);
    },
  },
]);
