(function initGeminiOtterAvatar() {
  if (document.getElementById('gskin-root')) return;

  const uiLang = (
    (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage
      ? chrome.i18n.getUILanguage()
      : navigator.language) || 'en'
  ).toLowerCase();
  const isKo = uiLang.startsWith('ko');

  const I18N = isKo
    ? {
        showAvatar: '아바타 보기',
        hideTitle: '숨기기',
        skinTitle: '옷 바꾸기',
        labels: {
          idle: '대기',
          thinking: '생각 중',
          talking: '말하는 중',
          happy: '기쁨',
          surprised: '놀람',
          wink: '윙크',
          sleepy: '졸림',
        },
      }
    : {
        showAvatar: 'Show Avatar',
        hideTitle: 'Hide',
        skinTitle: 'Change outfit',
        labels: {
          idle: 'IDLE',
          thinking: 'THINKING',
          talking: 'TALKING',
          happy: 'HAPPY',
          surprised: 'SURPRISED',
          wink: 'WINK',
          sleepy: 'SLEEPY',
        },
      };

  const BASE_W = 240;
  const BASE_H = 290;

  // Which chat site we are on (also drives the backdrop tint and the site animal).
  const SITE = (() => {
    const h = (window.location.hostname || '').toLowerCase();
    if (h.includes('chatgpt.com') || h.includes('chat.openai.com')) return 'chatgpt';
    if (h.includes('claude.ai')) return 'claude';
    return 'gemini';
  })();

  // Characters ("skins"): each folder holds the same 7 expression images
  // (transparent .webp cutouts made by tools/cutout.py from the .jpg originals).
  // 'animal' is the site's own mascot: Claude = cat, ChatGPT = dog, Gemini = owl.
  const SITE_ANIMAL_DIRS = {
    claude: 'assets/animals/cat',
    chatgpt: 'assets/animals/dog',
    gemini: 'assets/animals/owl',
  };
  const DEFAULT_SKIN = 'animal';
  const SKIN_DIRS = {
    animal: SITE_ANIMAL_DIRS[SITE],
    pilot: 'assets/otter',
    engineer: 'assets/otter/engineer',
  };
  const normalizeSkin = (skin) => (SKIN_DIRS[skin] ? skin : DEFAULT_SKIN);
  const EXPRESSIONS = ['idle', 'happy', 'thinking', 'talking', 'surprised', 'wink', 'sleepy'];
  const SKIN_IMAGES = {};
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
    Object.entries(SKIN_DIRS).forEach(([skin, dir]) => {
      SKIN_IMAGES[skin] = {};
      EXPRESSIONS.forEach((name) => {
        const url = chrome.runtime.getURL(`${dir}/${name}.webp`);
        SKIN_IMAGES[skin][name] = url;
        const preload = new Image();
        preload.src = url;
      });
    });
  }

  let config = { scale: 1.0, visible: true, skin: DEFAULT_SKIN };
  let avatarState = 'idle';
  let progressValue = 0;
  let progressStartAt = 0;
  let responseStartLength = 0;
  let progressHideTimer = null;
  let manualExprUntil = 0;
  let lastActivityAt = Date.now();

  // Build floating DOM overlay
  const root = document.createElement('div');
  root.id = 'gskin-root';
  root.innerHTML = `
    <div id="gskin-toolbar">
      <span id="gskin-state-pill">${I18N.labels.idle}</span>
      <button id="gskin-skin-btn" class="gskin-mini-btn" type="button" title="${I18N.skinTitle}">👕</button>
      <button id="gskin-hide-btn" class="gskin-mini-btn" type="button" title="${I18N.hideTitle}">×</button>
    </div>
    <div id="gskin-progress" class="gskin-hidden">
      <div id="gskin-progress-fill"></div>
    </div>
    <div id="gskin-otter-wrap" class="state-idle">
      <img id="gskin-otter-img" alt="3D AI Avatar" />
    </div>
  `;
  document.body.appendChild(root);

  const reopenBtn = document.createElement('button');
  reopenBtn.id = 'gskin-reopen-btn';
  reopenBtn.type = 'button';
  reopenBtn.className = 'gskin-hidden';
  reopenBtn.textContent = I18N.showAvatar;
  document.body.appendChild(reopenBtn);

  const otterWrap = document.getElementById('gskin-otter-wrap');
  const otterImg = document.getElementById('gskin-otter-img');
  const statePill = document.getElementById('gskin-state-pill');
  const progressEl = document.getElementById('gskin-progress');
  const progressFillEl = document.getElementById('gskin-progress-fill');
  const hideBtn = document.getElementById('gskin-hide-btn');
  const skinBtn = document.getElementById('gskin-skin-btn');

  function updateOtterVisual(state) {
    const images = SKIN_IMAGES[config.skin] || SKIN_IMAGES[DEFAULT_SKIN] || {};
    const key = images[state] ? state : 'idle';
    if (images[key] && otterImg.src !== images[key]) {
      otterImg.src = images[key];
    }
    otterWrap.className = `state-${key}`;
  }

  function applyConfig() {
    root.classList.toggle('gskin-hidden', !config.visible);
    reopenBtn.classList.toggle('gskin-hidden', config.visible);
    updateOtterVisual(avatarState);
    root.style.width = `${Math.round(BASE_W * config.scale)}px`;
    root.style.height = `${Math.round(BASE_H * config.scale)}px`;
  }

  function setProgress(pct, isDone = false) {
    const clamped = Math.max(0, Math.min(100, pct));
    if (!isDone && clamped < progressValue) return;
    progressValue = clamped;
    progressEl.classList.remove('gskin-hidden');
    progressEl.classList.toggle('gskin-done', isDone);
    progressFillEl.style.width = `${progressValue}%`;
  }

  function hideProgressSoon(delayMs = 900) {
    if (progressHideTimer) clearTimeout(progressHideTimer);
    progressHideTimer = setTimeout(() => {
      progressEl.classList.add('gskin-hidden');
      progressEl.classList.remove('gskin-done');
      progressValue = 0;
      progressFillEl.style.width = '0%';
      progressHideTimer = null;
    }, delayMs);
  }

  function setState(nextState) {
    const prevState = avatarState;
    avatarState = nextState || 'idle';
    statePill.textContent = I18N.labels[avatarState] || avatarState.toUpperCase();
    updateOtterVisual(avatarState);

    if (avatarState === 'thinking') {
      if (progressHideTimer) {
        clearTimeout(progressHideTimer);
        progressHideTimer = null;
      }
      if (prevState !== 'thinking' && prevState !== 'talking') {
        progressStartAt = Date.now();
        progressValue = 0;
        setProgress(6);
      } else {
        const elapsedSec = (Date.now() - progressStartAt) / 1000;
        setProgress(Math.min(28, 6 + elapsedSec * 4.5));
      }
    } else if (avatarState === 'talking') {
      if (progressHideTimer) {
        clearTimeout(progressHideTimer);
        progressHideTimer = null;
      }
      if (prevState !== 'talking') {
        if (!progressStartAt) progressStartAt = Date.now();
        setProgress(Math.max(progressValue, 30));
      }
    } else if (avatarState === 'happy' && (prevState === 'thinking' || prevState === 'talking')) {
      setProgress(100, true);
      hideProgressSoon(950);
    } else if (avatarState === 'idle' && !progressHideTimer) {
      progressEl.classList.add('gskin-hidden');
      progressEl.classList.remove('gskin-done');
      progressValue = 0;
      progressFillEl.style.width = '0%';
    }
  }

  // Load saved settings & react to popup changes
  // Always start visible on a new/reloaded Gemini page so closing with × is temporary.
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get({ scale: 1.0, skin: DEFAULT_SKIN }, (saved) => {
      config = { ...config, ...saved, skin: normalizeSkin(saved.skin), visible: true };
      chrome.storage.local.set({ visible: true });
      applyConfig();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.scale) config.scale = Number(changes.scale.newValue) || 1.0;
      if (changes.visible) config.visible = Boolean(changes.visible.newValue);
      if (changes.skin) config.skin = normalizeSkin(changes.skin.newValue);
      if (changes.previewExpr && changes.previewExpr.newValue) {
        lastActivityAt = Date.now();
        manualExprUntil = Date.now() + 4000;
        setState(changes.previewExpr.newValue.state);
      }
      applyConfig();
    });
  } else {
    applyConfig();
  }

  hideBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    config.visible = false;
    applyConfig();
  });

  // Cycle outfits right from the overlay (same setting as the popup picker).
  skinBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const skins = Object.keys(SKIN_DIRS);
    const current = normalizeSkin(config.skin);
    config.skin = skins[(skins.indexOf(current) + 1) % skins.length];
    lastActivityAt = Date.now();
    applyConfig();
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ skin: config.skin });
    }
  });

  reopenBtn.addEventListener('click', () => {
    config.visible = true;
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ visible: true });
    }
    applyConfig();
  });

  // Dragging
  let dragging = false;
  let dragOffsetX = 0;
  let dragOffsetY = 0;

  root.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    dragging = true;
    const rect = root.getBoundingClientRect();
    dragOffsetX = e.clientX - rect.left;
    dragOffsetY = e.clientY - rect.top;
    root.style.right = 'auto';
    root.style.bottom = 'auto';
    root.style.left = `${rect.left}px`;
    root.style.top = `${rect.top}px`;
    root.setPointerCapture(e.pointerId);
  });

  root.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const x = Math.max(0, Math.min(window.innerWidth - root.offsetWidth, e.clientX - dragOffsetX));
    const y = Math.max(0, Math.min(window.innerHeight - root.offsetHeight, e.clientY - dragOffsetY));
    root.style.left = `${x}px`;
    root.style.top = `${y}px`;
  });

  root.addEventListener('pointerup', () => {
    dragging = false;
  });

  root.addEventListener('dblclick', () => {
    lastActivityAt = Date.now();
    manualExprUntil = Date.now() + 2600;
    setState('wink');
  });

  window.addEventListener('pointermove', (e) => {
    const rect = root.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.48;
    const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
    const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
    otterImg.style.transform = `translate(${nx * 5}px, ${ny * 4}px) scale(1.04)`;
  });

  // ------------------------------
  // Site-Aware AI State Observer (Gemini / ChatGPT / Claude)
  // ------------------------------
  const host = (window.location.hostname || '').toLowerCase();
  const SITE_ADAPTERS = {
    gemini: {
      stopSelectors: [
        'button[aria-label*="Stop"]',
        'button[aria-label*="stop"]',
        'button[aria-label*="중지"]',
        'button.stop-button',
        'mat-icon[fonticon="stop"]',
      ],
      responseSelectors: [
        'model-response',
        'message-content',
        '.model-response-text',
        '.response-container-content',
      ],
      sendSelectors: ['button[aria-label*="Send"]', 'button[aria-label*="보내기"]'],
    },
    chatgpt: {
      stopSelectors: [
        'button[data-testid="stop-button"]',
        'button[aria-label*="Stop"]',
        'button[aria-label*="중지"]',
      ],
      responseSelectors: [
        '[data-message-author-role="assistant"]',
        '.agent-turn .markdown',
      ],
      sendSelectors: [
        'button[data-testid="send-button"]',
        'button[aria-label*="Send"]',
        'button[aria-label*="보내기"]',
      ],
    },
    claude: {
      stopSelectors: [
        '[data-is-streaming="true"]',
        'button[aria-label*="Stop"]',
        'button[aria-label*="중지"]',
      ],
      responseSelectors: [
        '[data-is-streaming]',
        '.font-claude-response',
        '.font-claude-message',
        '[data-testid*="assistant"]',
      ],
      sendSelectors: [
        'button[aria-label*="Send"]',
        'button[aria-label*="보내기"]',
        'button[data-testid="send-button"]',
      ],
    },
  };

  root.dataset.site = SITE;

  const activeAdapter = host.includes('chatgpt.com') || host.includes('chat.openai.com')
    ? SITE_ADAPTERS.chatgpt
    : host.includes('claude.ai')
    ? SITE_ADAPTERS.claude
    : SITE_ADAPTERS.gemini;

  let lastResponseLength = 0;
  let lastGrowthAt = 0;
  let submittedAt = 0;
  let happyUntil = 0;
  // Text already on the page (loaded history, chat switches) is a baseline, not a streamed reply.
  let baselineReady = false;
  let lastUrl = window.location.href;

  function isVisibleElement(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function hasStopButton() {
    return activeAdapter.stopSelectors.some((sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      // data-is-streaming="true" can match container elements; check visibility cleanly
      return isVisibleElement(el);
    });
  }

  function getLatestResponseText() {
    for (const sel of activeAdapter.responseSelectors) {
      const nodes = document.querySelectorAll(sel);
      if (nodes.length > 0) {
        return (nodes[nodes.length - 1].textContent || '').trim();
      }
    }
    return '';
  }

  setInterval(() => {
    const now = Date.now();
    const generating = hasStopButton();
    const latestText = getLatestResponseText();
    const currentLength = latestText.length;

    const currentUrl = window.location.href;
    if (!baselineReady || currentUrl !== lastUrl) {
      baselineReady = true;
      lastUrl = currentUrl;
      lastResponseLength = currentLength;
      responseStartLength = currentLength;
      lastGrowthAt = 0;
      return;
    }

    // Growth only counts as a reply while the AI is working or right after a prompt.
    const expectingReply =
      generating ||
      now - submittedAt < 120000 ||
      avatarState === 'thinking' ||
      avatarState === 'talking';

    if (currentLength > lastResponseLength && !expectingReply) {
      lastResponseLength = currentLength;
      responseStartLength = currentLength;
    }

    if (currentLength > lastResponseLength) {
      lastActivityAt = now;
      manualExprUntil = 0;
      if (avatarState !== 'talking') {
        responseStartLength = Math.max(0, lastResponseLength);
      }
      lastGrowthAt = now;
      lastResponseLength = currentLength;
      setState('talking');
      const streamedChars = Math.max(0, currentLength - responseStartLength);
      const streamedRatio = 1 - Math.exp(-streamedChars / 420);
      setProgress(30 + streamedRatio * 65);
      return;
    }

    if (currentLength < lastResponseLength) {
      lastResponseLength = currentLength;
      responseStartLength = currentLength;
    }

    if (now - lastGrowthAt < 950 && lastResponseLength > 0) {
      lastActivityAt = now;
      setState('talking');
      setProgress(Math.min(95, progressValue + 0.6));
      return;
    }

    if (generating || now - submittedAt < 4500) {
      lastActivityAt = now;
      manualExprUntil = 0;
      setState('thinking');
      return;
    }

    if (now < manualExprUntil) return;

    if (avatarState === 'talking' || avatarState === 'thinking') {
      lastActivityAt = now;
      happyUntil = now + 2200;
      progressStartAt = 0;
      setState('happy');
      return;
    }

    if (now < happyUntil) return;

    if (now - lastActivityAt > 45000) {
      if (avatarState !== 'sleepy') setState('sleepy');
      return;
    }

    if (avatarState !== 'idle') setState('idle');
  }, 350);

  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        const target = e.target;
        if (target && (target.isContentEditable || target.tagName === 'TEXTAREA')) {
          submittedAt = Date.now();
          setState('thinking');
        }
      }
    },
    true
  );

  window.addEventListener(
    'click',
    (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;
      const matched = activeAdapter.sendSelectors.some((sel) => {
        try {
          return btn.matches(sel);
        } catch {
          return false;
        }
      });
      const label = (btn.getAttribute('aria-label') || '').toLowerCase();
      if (matched || label.includes('send') || label.includes('보내기') || label.includes('submit')) {
        submittedAt = Date.now();
        setState('thinking');
      }
    },
    true
  );
})();
