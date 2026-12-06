/* Mintkit v3 Main App Controller — Organized Categorized Sections */

const UPI_ID = 'rudsigeamer-1@okicici';
const UPI_URI = `upi://pay?pa=${UPI_ID}&pn=Mintkit&cu=INR`;

const state = {
  theme: localStorage.getItem('mintkit_theme') || 'light',
  pinned: JSON.parse(localStorage.getItem('mintkit_pinned') || '["image-compressor","exam-photo-resizer","merge-pdf","pdf-signer","json-formatter","ocr-tool"]'),
  category: 'all',
  activeToolId: null,
  droppedPayload: null,
  deferredInstallPrompt: null,
  qrRendered: false,
};

const $ = (id) => document.getElementById(id);

function applyTheme() {
  const isDark = state.theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#111318' : '#34D399');
  $('themeToggleBtn').innerHTML = isDark
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  localStorage.setItem('mintkit_theme', state.theme);
}

function togglePin(id) {
  if (state.pinned.includes(id)) {
    state.pinned = state.pinned.filter((x) => x !== id);
  } else {
    state.pinned = [id, ...state.pinned];
  }
  localStorage.setItem('mintkit_pinned', JSON.stringify(state.pinned));
  renderDashboard();
  if (state.activeToolId === id) updateWorkspacePinBtn();
}

function renderCategories() {
  const bar = $('categoryBar');
  bar.innerHTML = '';
  const allTools = window.MINTKIT_TOOLS;
  MINTKIT_CATEGORIES.forEach((c) => {
    const count = c.id === 'all' ? allTools.length : allTools.filter((t) => t.category === c.id).length;
    const btn = document.createElement('button');
    btn.className = 'cat-pill' + (state.category === c.id ? ' active' : '');
    btn.textContent = `${c.label} (${count})`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', state.category === c.id ? 'true' : 'false');
    btn.onclick = () => {
      state.category = c.id;
      renderDashboard();
    };
    bar.appendChild(btn);
  });
}

function renderPinned() {
  const sec = $('pinnedSection');
  const strip = $('pinnedStrip');
  const pinnedTools = window.MINTKIT_TOOLS.filter((t) => state.pinned.includes(t.id));
  if (!pinnedTools.length) {
    sec.classList.add('hidden');
    return;
  }
  sec.classList.remove('hidden');
  strip.innerHTML = '';
  pinnedTools.forEach((tool) => {
    const btn = document.createElement('button');
    btn.className = 'pinned-chip';
    btn.innerHTML = `
      <span class="tool-badge cat-${tool.category}" style="width:28px;height:28px;border-radius:8px;box-shadow:none;">
        ${TOOL_ICONS[tool.icon] || TOOL_ICONS.code}
      </span>
      <span>${tool.name}</span>
    `;
    btn.onclick = () => openTool(tool.id);
    strip.appendChild(btn);
  });
}

function createToolCard(tool) {
  const isPinned = state.pinned.includes(tool.id);
  const card = document.createElement('div');
  card.className = 'tool-card';
  card.setAttribute('tabindex', '0');
  card.innerHTML = `
    <div class="tool-card-top">
      <div class="tool-badge cat-${tool.category}">${TOOL_ICONS[tool.icon] || TOOL_ICONS.code}</div>
      <button class="pin-btn ${isPinned ? 'pinned' : ''}" aria-label="${isPinned ? 'Unpin' : 'Pin'} ${tool.name}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="${isPinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
      </button>
    </div>
    <div>
      <h3>${tool.name}</h3>
      <p>${tool.desc}</p>
    </div>
  `;
  card.querySelector('.pin-btn').onclick = (e) => {
    e.stopPropagation();
    togglePin(tool.id);
  };
  card.onclick = () => openTool(tool.id);
  card.onkeydown = (e) => { if (e.key === 'Enter') openTool(tool.id); };
  return card;
}

function renderToolsOrganized() {
  const container = $('toolsContainer');
  container.innerHTML = '';
  const catsToShow = state.category === 'all'
    ? MINTKIT_CATEGORIES.filter((c) => c.id !== 'all')
    : MINTKIT_CATEGORIES.filter((c) => c.id === state.category);

  catsToShow.forEach((cat) => {
    const tools = window.MINTKIT_TOOLS.filter((t) => t.category === cat.id);
    if (!tools.length) return;

    const section = document.createElement('section');
    section.className = 'cat-section';
    section.innerHTML = `
      <div class="cat-section-head">
        <div class="cat-section-left">
          <span class="cat-section-tag cat-${cat.id}">${TOOL_ICONS[cat.icon] || TOOL_ICONS.code}</span>
          <div>
            <h2 class="cat-section-title">${cat.label}</h2>
            <p class="cat-section-sub">${cat.subtitle}</p>
          </div>
        </div>
        <span class="cat-count-pill">${tools.length} tools</span>
      </div>
    `;
    const grid = document.createElement('div');
    grid.className = 'bento-grid';
    tools.forEach((tool) => grid.appendChild(createToolCard(tool)));
    section.appendChild(grid);
    container.appendChild(section);
  });
}

function renderDashboard() {
  renderCategories();
  renderPinned();
  renderToolsOrganized();
}

function updateWorkspacePinBtn() {
  const btn = $('workspacePinBtn');
  const pinned = state.pinned.includes(state.activeToolId);
  btn.textContent = pinned ? '★ Pinned' : '☆ Pin';
}

function openTool(id, payload = null) {
  const tool = window.MINTKIT_TOOLS.find((t) => t.id === id);
  if (!tool) return;
  state.activeToolId = id;
  $('dashboardView').classList.add('hidden');
  $('workspaceView').classList.remove('hidden');
  $('workspaceTitle').textContent = tool.name;
  $('workspaceDesc').textContent = tool.desc;
  document.title = `${tool.name} — Mintkit Local PWA`;
  updateWorkspacePinBtn();

  const mount = $('toolMount');
  mount.innerHTML = '';
  tool.mount(mount, payload);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goHome() {
  state.activeToolId = null;
  document.title = 'Mintkit — 52 Free Local-First Image, PDF, Dev & File Tools (No Upload PWA)';
  $('workspaceView').classList.add('hidden');
  $('dashboardView').classList.remove('hidden');
}

/* Universal Drop & Paste */
function showDetectedPayload(payload, label, meta, matchedTools) {
  state.droppedPayload = payload;
  $('universalDropZone').classList.add('has-item');
  $('dropEmptyState').classList.add('hidden');
  $('dropDetectedState').classList.remove('hidden');
  $('detectedFileName').textContent = label;
  $('detectedFileMeta').textContent = meta;

  const list = $('detectedActionsList');
  list.innerHTML = '';
  matchedTools.forEach((tool) => {
    const btn = document.createElement('button');
    btn.className = 'btn btn-primary';
    btn.style.fontSize = '12.5px';
    btn.textContent = `${tool.name} →`;
    btn.onclick = (e) => {
      e.stopPropagation();
      const p = state.droppedPayload;
      clearUniversalDrop();
      openTool(tool.id, p);
    };
    list.appendChild(btn);
  });
}

function clearUniversalDrop() {
  state.droppedPayload = null;
  $('universalDropZone').classList.remove('has-item');
  $('dropEmptyState').classList.remove('hidden');
  $('dropDetectedState').classList.add('hidden');
}

function handleIncomingFile(file) {
  if (!file) return;
  const cat = detectFileCategory(file).toUpperCase();
  const matched = matchToolsForFile(file);
  showDetectedPayload({ file }, file.name, `${fmtBytes(file.size)} · Detected: ${cat}`, matched);
}

function handleIncomingText(text) {
  if (!text || !text.trim()) return;
  const trimmed = text.trim();
  const preview = trimmed.length > 56 ? trimmed.slice(0, 56) + '…' : trimmed;
  const matched = matchToolsForText(trimmed);
  showDetectedPayload({ text: trimmed }, `Pasted Text: "${preview}"`, `${trimmed.length} chars · Auto-detected`, matched);
}

/* Search Modal */
function renderSearch(query = '') {
  const q = query.trim().toLowerCase();
  const all = window.MINTKIT_TOOLS;
  const list = q
    ? all.filter((t) =>
        t.name.toLowerCase().includes(q) ||
        t.desc.toLowerCase().includes(q) ||
        (t.keywords || []).some((k) => k.includes(q))
      )
    : all;
  const container = $('searchResults');
  container.innerHTML = '';
  if (!list.length) {
    container.innerHTML = '<div style="text-align:center;padding:28px;color:var(--text-muted);font-size:13px;">No matching tools found.</div>';
    return;
  }
  list.forEach((tool) => {
    const btn = document.createElement('button');
    btn.className = 'search-item';
    btn.innerHTML = `
      <div>
        <div style="font-family:var(--font-display);font-size:14.5px;font-weight:700;color:var(--text);">${tool.name}</div>
        <div style="font-size:12px;color:var(--text-muted);">${tool.desc}</div>
      </div>
      <span class="kbd" style="flex-shrink:0;">${tool.category}</span>
    `;
    btn.onclick = () => {
      closeModal('searchModal');
      openTool(tool.id);
    };
    container.appendChild(btn);
  });
}

function openModal(id) {
  $(id).classList.remove('hidden');
  if (id === 'searchModal') {
    $('searchInput').value = '';
    renderSearch('');
    setTimeout(() => $('searchInput').focus(), 20);
  }
}

function closeModal(id) { $(id).classList.add('hidden'); }

function openInfoModal(type) {
  const titleEl = $('infoModalTitle');
  const bodyEl = $('infoModalBody');
  const online = navigator.onLine;
  const isIOS = /iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase());

  if (type === 'privacy') {
    titleEl.textContent = 'Privacy Policy';
    bodyEl.innerHTML = `
      <p><strong>Your files never leave your device. Period.</strong></p>
      <ul>
        <li><strong>100% Client-Side Processing:</strong> All 52 tools run directly inside your browser using JavaScript, Canvas, Web Crypto, and WebAssembly.</li>
        <li><strong>Zero Cloud Uploads:</strong> Mintkit has no backend file server. Nothing you drop, paste, scan, or encrypt is transmitted over the internet.</li>
        <li><strong>No Accounts or Tracking:</strong> No login walls, no ad networks, and no analytics trackers.</li>
        <li><strong>Local Preferences Only:</strong> Only pinned favorites, scratchpad tabs, and theme choice are stored locally in browser <code class="mono">localStorage</code>.</li>
      </ul>
    `;
  } else if (type === 'terms') {
    titleEl.textContent = 'Terms & Disclaimer';
    bodyEl.innerHTML = `
      <p>Mintkit is provided free of charge on an <strong>"as-is"</strong> basis without warranties of any kind.</p>
      <ul>
        <li><strong>Keep Original Backups:</strong> Always keep a copy of important documents, photos, or keys before modifying or encrypting them.</li>
        <li><strong>Voluntary Tips:</strong> Any UPI contribution sent to <code class="mono">${UPI_ID}</code> is a voluntary, non-refundable tip to support independent development, not payment for a commercial subscription.</li>
      </ul>
    `;
  } else if (type === 'contact') {
    titleEl.textContent = 'Contact & Tool Requests';
    bodyEl.innerHTML = `
      <p>Found a bug, have feedback, or want another local tool added to Mintkit? Email directly:</p>
      <div class="panel" style="margin-bottom:14px;">
        <div style="font-family:var(--font-mono);font-size:10.5px;font-weight:700;text-transform:uppercase;color:var(--text-muted);">Direct Email</div>
        <a href="mailto:rudsigeamer@gmail.com" style="font-size:15px;font-weight:700;color:var(--text);text-decoration:underline;">rudsigeamer@gmail.com</a>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        <a href="mailto:rudsigeamer@gmail.com?subject=Mintkit%20Bug%20Report" class="btn btn-surface" style="font-size:12px;">Report Bug</a>
        <a href="mailto:rudsigeamer@gmail.com?subject=Mintkit%20Tool%20Request" class="btn btn-butter" style="font-size:12px;">Request Tool</a>
        <a href="mailto:rudsigeamer@gmail.com?subject=Mintkit%20Feedback" class="btn btn-primary" style="font-size:12px;">Feedback</a>
      </div>
    `;
  } else if (type === 'settings') {
    titleEl.textContent = 'Settings & Offline Status';
    bodyEl.innerHTML = `
      <div class="panel" style="margin-bottom:16px;">
        <strong>${online ? '● Online · Offline Ready' : '● Offline Mode Active'}</strong>
        <div style="font-size:12px;margin-top:4px;">52 modular tools installed locally. Heavy engines cache automatically after first use.</div>
      </div>
      <button class="btn btn-danger" id="resetLocalBtn" style="width:100%;padding:11px;">
        Reset Pinned Favorites & Local Preferences
      </button>
    `;
    setTimeout(() => {
      const resetBtn = $('resetLocalBtn');
      if (resetBtn) {
        resetBtn.onclick = () => {
          localStorage.removeItem('mintkit_pinned');
          state.pinned = [];
          renderDashboard();
          closeModal('infoModal');
        };
      }
    }, 0);
  } else if (type === 'installHelp') {
    titleEl.textContent = isIOS ? 'Install Mintkit on iPhone / iPad' : 'Install Mintkit App';
    bodyEl.innerHTML = `
      <p>${isIOS ? 'In Safari, install Mintkit in two quick taps:' : 'To install Mintkit as a standalone app on your device:'}</p>
      <ol>
        <li>Tap the <strong>Share</strong> button (or browser menu <strong>⋮</strong>).</li>
        <li>Choose <strong>Add to Home Screen</strong> or <strong>Install App</strong>.</li>
      </ol>
      <p style="font-size:12px;">One-tap native install activates automatically over HTTPS on mintkitt.vercel.app.</p>
    `;
  }
  openModal('infoModal');
}

function init() {
  applyTheme();
  renderDashboard();

  $('brandHomeBtn').onclick = goHome;
  $('backHomeBtn').onclick = goHome;
  $('workspacePinBtn').onclick = () => togglePin(state.activeToolId);
  $('themeToggleBtn').onclick = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
  };

  $('desktopSearchBtn').onclick = () => openModal('searchModal');
  $('mobileSearchBtn').onclick = () => openModal('searchModal');
  $('searchInput').oninput = (e) => renderSearch(e.target.value);

  $('supportBtn').onclick = () => openModal('supportModal');
  $('footerSupportBtn').onclick = () => openModal('supportModal');
  $('workspaceSupportBtn').onclick = () => openModal('supportModal');
  $('settingsBtn').onclick = () => openInfoModal('settings');

  document.querySelectorAll('[data-info]').forEach((btn) => {
    btn.onclick = () => openInfoModal(btn.dataset.info);
  });
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.onclick = () => closeModal(btn.dataset.closeModal);
  });
  document.querySelectorAll('.modal-backdrop').forEach((bg) => {
    bg.onclick = (e) => { if (e.target === bg) bg.classList.add('hidden'); };
  });

  $('copyUpiBtn').onclick = async () => {
    await navigator.clipboard.writeText(UPI_ID);
    $('copyUpiBtn').textContent = 'Copied!';
    setTimeout(() => { $('copyUpiBtn').textContent = 'Copy'; }, 1800);
  };

  function getSelectedAmount() {
    const raw = ($('customAmountInput') && $('customAmountInput').value || '').trim();
    const num = Number(raw);
    return raw !== '' && !isNaN(num) && num > 0 ? Math.round(num * 100) / 100 : null;
  }

  function buildUpiUri(amt) {
    const base = `upi://pay?pa=${UPI_ID}&pn=Mintkit&cu=INR&tn=${encodeURIComponent('Buy me a chai')}`;
    return amt ? `${base}&am=${amt}` : base;
  }

  async function renderSupportQR() {
    const box = $('qrCardContainer');
    if (box.classList.contains('hidden')) return;
    const amt = getSelectedAmount();
    const uri = buildUpiUri(amt);
    await loadScriptOnce(CDN.qrcode);
    $('upiQrMount').innerHTML = '';
    new QRCode($('upiQrMount'), {
      text: uri,
      width: 210,
      height: 210,
      colorDark: '#111827',
      colorLight: '#FFFFFF',
      correctLevel: QRCode.CorrectLevel.H,
    });
    const badge = $('qrAmountBadge');
    if (badge) badge.textContent = amt ? `Amount: ₹${amt}` : 'Any Amount';
    state.qrRendered = true;
  }

  function syncSupportPaymentUI() {
    const amt = getSelectedAmount();
    const link = $('payUpiLink');
    if (link) {
      link.href = buildUpiUri(amt);
      link.textContent = amt ? `Pay ₹${amt} via UPI` : 'Pay via UPI App';
    }
    const badge = $('qrAmountBadge');
    if (badge) badge.textContent = amt ? `Amount: ₹${amt}` : 'Any Amount';
    if (!$('qrCardContainer').classList.contains('hidden')) {
      renderSupportQR();
    }
  }

  document.querySelectorAll('#amountPresets .amt-pill').forEach((pill) => {
    pill.onclick = () => {
      document.querySelectorAll('#amountPresets .amt-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      $('customAmountInput').value = pill.dataset.amt;
      syncSupportPaymentUI();
    };
  });

  if ($('customAmountInput')) {
    $('customAmountInput').oninput = () => {
      const val = $('customAmountInput').value.trim();
      document.querySelectorAll('#amountPresets .amt-pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.amt === val);
      });
      syncSupportPaymentUI();
    };
  }

  syncSupportPaymentUI();

  $('toggleQrBtn').onclick = async () => {
    const box = $('qrCardContainer');
    const isHidden = box.classList.contains('hidden');
    box.classList.toggle('hidden');
    $('toggleQrBtn').textContent = isHidden ? 'Hide QR Code' : 'Show QR Code';
    if (isHidden) {
      await renderSupportQR();
    }
  };

  /* Custom Floating "Buy Me a Chai" Pop-Up Banner */
  const chaiPopup = $('chaiPopup');
  const dismissChaiPopup = () => {
    if (chaiPopup) chaiPopup.classList.add('hidden');
    sessionStorage.setItem('mintkit_chai_dismissed', '1');
  };
  if ($('closeChaiPopup')) $('closeChaiPopup').onclick = dismissChaiPopup;
  if ($('chaiPopupLater')) $('chaiPopupLater').onclick = dismissChaiPopup;
  if ($('chaiPopupCta')) {
    $('chaiPopupCta').onclick = () => {
      dismissChaiPopup();
      openModal('supportModal');
    };
  }
  if (chaiPopup && !sessionStorage.getItem('mintkit_chai_dismissed')) {
    setTimeout(() => {
      const supportOpen = !$('supportModal').classList.contains('hidden');
      const searchOpen = !$('searchModal').classList.contains('hidden');
      if (!supportOpen && !searchOpen && !sessionStorage.getItem('mintkit_chai_dismissed')) {
        chaiPopup.classList.remove('hidden');
      }
    }, 5000);
  }

  const dropZone = $('universalDropZone');
  const fileInput = $('universalFileInput');
  dropZone.onclick = () => { if (!state.droppedPayload) fileInput.click(); };
  fileInput.onchange = (e) => {
    if (e.target.files[0]) handleIncomingFile(e.target.files[0]);
    e.target.value = '';
  };
  dropZone.ondragover = (e) => { e.preventDefault(); dropZone.classList.add('dragging'); };
  dropZone.ondragleave = () => dropZone.classList.remove('dragging');
  dropZone.ondrop = (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragging');
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleIncomingFile(file);
  };
  $('clearDropBtn').onclick = (e) => { e.stopPropagation(); clearUniversalDrop(); };

  window.addEventListener('paste', (e) => {
    if (state.activeToolId) return;
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const items = Array.from((e.clipboardData && e.clipboardData.items) || []);
    const fileItem = items.find((i) => i.kind === 'file');
    if (fileItem) {
      const f = fileItem.getAsFile();
      if (f) { handleIncomingFile(f); return; }
    }
    const text = e.clipboardData ? e.clipboardData.getData('text') : '';
    if (text) handleIncomingText(text);
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openModal('searchModal');
    }
    if (e.key === 'Escape') {
      closeModal('searchModal');
      closeModal('supportModal');
      closeModal('infoModal');
    }
  });

  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (isStandalone) $('installBtn').classList.add('hidden');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
  });
  window.addEventListener('appinstalled', () => {
    $('installBtn').classList.add('hidden');
    state.deferredInstallPrompt = null;
  });
  $('installBtn').onclick = async () => {
    if (state.deferredInstallPrompt) {
      state.deferredInstallPrompt.prompt();
      const choice = await state.deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') state.deferredInstallPrompt = null;
    } else {
      openInfoModal('installHelp');
    }
  };

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
