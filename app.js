/* Mintkit Main App Controller */

const UPI_ID = 'rudsigeamer-1@okicici';
const UPI_URI = `upi://pay?pa=${UPI_ID}&pn=Mintkit&cu=INR`;

const state = {
  theme: localStorage.getItem('mintkit_theme') || 'light',
  pinned: JSON.parse(localStorage.getItem('mintkit_pinned') || '["image-compressor","merge-pdf","json-formatter","qr-generator"]'),
  category: 'all',
  activeToolId: null,
  droppedPayload: null,
  deferredInstallPrompt: null,
  qrRendered: false,
};

const $ = (id) => document.getElementById(id);

/* Theme */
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

/* Pins */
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

/* Dashboard Render */
function renderCategories() {
  const bar = $('categoryBar');
  bar.innerHTML = '';
  CATEGORIES.forEach((c) => {
    const btn = document.createElement('button');
    btn.className = 'cat-pill' + (state.category === c.id ? ' active' : '');
    btn.textContent = c.label;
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
  const pinnedTools = TOOLS.filter((t) => state.pinned.includes(t.id));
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
        ${TOOL_ICONS[tool.icon]}
      </span>
      <span>${tool.name}</span>
    `;
    btn.onclick = () => openTool(tool.id);
    strip.appendChild(btn);
  });
}

function renderGrid() {
  const grid = $('toolGrid');
  grid.innerHTML = '';
  const list = state.category === 'all' ? TOOLS : TOOLS.filter((t) => t.category === state.category);
  list.forEach((tool) => {
    const isPinned = state.pinned.includes(tool.id);
    const card = document.createElement('div');
    card.className = 'tool-card';
    card.setAttribute('tabindex', '0');
    card.innerHTML = `
      <div class="tool-card-top">
        <div class="tool-badge cat-${tool.category}">${TOOL_ICONS[tool.icon]}</div>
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
    grid.appendChild(card);
  });
}

function renderDashboard() {
  renderCategories();
  renderPinned();
  renderGrid();
}

/* Tool Navigation */
function updateWorkspacePinBtn() {
  const btn = $('workspacePinBtn');
  const pinned = state.pinned.includes(state.activeToolId);
  btn.textContent = pinned ? '★ Pinned' : '☆ Pin';
}

function openTool(id, payload = null) {
  const tool = TOOLS.find((t) => t.id === id);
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
  document.title = 'Mintkit — Free Local-First PDF, Image, JSON & File Tools (No Upload PWA)';
  $('workspaceView').classList.add('hidden');
  $('dashboardView').classList.remove('hidden');
}

/* Universal Drop & Paste Handler */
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
  showDetectedPayload(
    { file },
    file.name,
    `${fmtBytes(file.size)} · Detected: ${cat}`,
    matched
  );
}

function handleIncomingText(text) {
  if (!text || !text.trim()) return;
  const trimmed = text.trim();
  const preview = trimmed.length > 56 ? trimmed.slice(0, 56) + '…' : trimmed;
  const matched = matchToolsForText(trimmed);
  showDetectedPayload(
    { text: trimmed },
    `Pasted Text: "${preview}"`,
    `${trimmed.length} chars · Auto-detected`,
    matched
  );
}

/* Search Modal */
function renderSearch(query = '') {
  const q = query.trim().toLowerCase();
  const list = q
    ? TOOLS.filter((t) => t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q) || t.keywords.some((k) => k.includes(q)))
    : TOOLS;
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
      <span style="font-weight:700;">→</span>
    `;
    btn.onclick = () => {
      closeModal('searchModal');
      openTool(tool.id);
    };
    container.appendChild(btn);
  });
}

/* Modals */
function openModal(id) {
  $(id).classList.remove('hidden');
  if (id === 'searchModal') {
    $('searchInput').value = '';
    renderSearch('');
    setTimeout(() => $('searchInput').focus(), 20);
  }
}

function closeModal(id) {
  $(id).classList.add('hidden');
}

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
        <li><strong>100% Client-Side Processing:</strong> Every image, PDF, ZIP, JSON, and text operation runs directly inside your browser.</li>
        <li><strong>Zero Cloud Uploads:</strong> Mintkit has no backend file server. Nothing you drop, paste, or create is sent over the internet.</li>
        <li><strong>No Accounts or Tracking:</strong> No login walls, no ads, and no third-party analytics tracking your activity.</li>
        <li><strong>Local Preferences Only:</strong> Only your pinned favorite tools and theme choice are saved in browser <code class="mono">localStorage</code>.</li>
      </ul>
    `;
  } else if (type === 'terms') {
    titleEl.textContent = 'Terms & Disclaimer';
    bodyEl.innerHTML = `
      <p>Mintkit is provided free of charge on an <strong>"as-is"</strong> basis without warranties of any kind.</p>
      <ul>
        <li><strong>Keep Original Backups:</strong> Always keep a copy of important documents or photos before modifying or compressing them.</li>
        <li><strong>Voluntary Tips:</strong> Any UPI contribution sent to <code class="mono">${UPI_ID}</code> is a voluntary, non-refundable tip to support independent development, not payment for a commercial subscription.</li>
      </ul>
    `;
  } else if (type === 'contact') {
    titleEl.textContent = 'Contact & Tool Requests';
    bodyEl.innerHTML = `
      <p>Found a bug, have feedback, or want a new local tool added to Mintkit? Email directly:</p>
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
        <div style="font-size:12px;margin-top:4px;">Core tools work locally even without internet once cached.</div>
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
      <p style="font-size:12px;">Tip: One-tap native install activates automatically when hosted over HTTPS (Vercel, Netlify, or GitHub Pages).</p>
    `;
  }
  openModal('infoModal');
}

/* Event Wiring */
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
    bg.onclick = (e) => {
      if (e.target === bg) bg.classList.add('hidden');
    };
  });

  /* Support Modal: Copy UPI & Show Branded Mintkit QR */
  $('copyUpiBtn').onclick = async () => {
    await navigator.clipboard.writeText(UPI_ID);
    $('copyUpiBtn').textContent = 'Copied!';
    setTimeout(() => { $('copyUpiBtn').textContent = 'Copy'; }, 1800);
  };

  $('toggleQrBtn').onclick = async () => {
    const box = $('qrCardContainer');
    const isHidden = box.classList.contains('hidden');
    box.classList.toggle('hidden');
    $('toggleQrBtn').textContent = isHidden ? 'Hide QR Code' : 'Show QR Code';

    if (isHidden && !state.qrRendered) {
      await loadScriptOnce(CDN.qrcode);
      $('upiQrMount').innerHTML = '';
      new QRCode($('upiQrMount'), {
        text: UPI_URI,
        width: 210,
        height: 210,
        colorDark: '#111827',
        colorLight: '#FFFFFF',
        correctLevel: QRCode.CorrectLevel.H,
      });
      state.qrRendered = true;
    }
  };

  /* Universal Drop Zone */
  const dropZone = $('universalDropZone');
  const fileInput = $('universalFileInput');

  dropZone.onclick = () => {
    if (!state.droppedPayload) fileInput.click();
  };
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
  $('clearDropBtn').onclick = (e) => {
    e.stopPropagation();
    clearUniversalDrop();
  };

  /* Global Paste (Files OR Text) */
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

  /* Keyboard Shortcuts */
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

  /* PWA Install Button */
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

  /* Register Service Worker when served via HTTP/HTTPS */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
