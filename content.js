(function initGeminiSimpsonsSkin() {
  if (document.getElementById('gskin-root')) return;

  const INK = '#151515';
  const YELLOW_SKIN = '#FFD90F';
  const YELLOW_SHADOW = '#E5B800';
  const BASE_W = 240;
  const BASE_H = 315;

  const STATE_LABELS = {
    idle: 'IDLE',
    thinking: 'THINKING',
    talking: 'TALKING',
    happy: 'HAPPY',
    surprised: 'SURPRISED',
  };

  let config = { gender: 'male', scale: 1.0, visible: true };
  let avatarState = 'idle';
  let progressValue = 0;
  let progressStartAt = 0;
  let responseStartLength = 0;
  let progressHideTimer = null;
  let pointerNorm = { x: 0, y: 0 };
  let tapPulse = 0;
  let blinkTimer = 0;
  let isBlinking = false;
  let nextBlinkAt = 2.6;

  // Build floating DOM overlay
  const root = document.createElement('div');
  root.id = 'gskin-root';
  root.innerHTML = `
    <div id="gskin-toolbar">
      <span id="gskin-state-pill">IDLE</span>
      <button id="gskin-gender-btn" class="gskin-mini-btn" type="button" title="남자/여자 전환">남/여</button>
      <button id="gskin-hide-btn" class="gskin-mini-btn" type="button" title="숨기기">×</button>
    </div>
    <div id="gskin-progress" class="gskin-hidden">
      <div id="gskin-progress-fill"></div>
    </div>
    <canvas id="gskin-canvas"></canvas>
  `;
  document.body.appendChild(root);

  const reopenBtn = document.createElement('button');
  reopenBtn.id = 'gskin-reopen-btn';
  reopenBtn.type = 'button';
  reopenBtn.className = 'gskin-hidden';
  reopenBtn.textContent = '아바타 보기';
  document.body.appendChild(reopenBtn);

  const canvas = document.getElementById('gskin-canvas');
  const ctx = canvas.getContext('2d');
  const statePill = document.getElementById('gskin-state-pill');
  const progressEl = document.getElementById('gskin-progress');
  const progressFillEl = document.getElementById('gskin-progress-fill');
  const genderBtn = document.getElementById('gskin-gender-btn');
  const hideBtn = document.getElementById('gskin-hide-btn');

  function applyConfig() {
    root.classList.toggle('gskin-hidden', !config.visible);
    reopenBtn.classList.toggle('gskin-hidden', config.visible);
    const w = Math.round(BASE_W * config.scale);
    const h = Math.round(BASE_H * config.scale);
    root.style.width = `${w}px`;
    root.style.height = `${h}px`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setProgress(pct, isDone = false) {
    const clamped = Math.max(0, Math.min(100, pct));
    // Never move backwards while a single response is in progress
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
    statePill.textContent = STATE_LABELS[avatarState] || avatarState.toUpperCase();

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
        const target = Math.min(28, 6 + elapsedSec * 4.5);
        setProgress(target);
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
  // Note: always start visible on a new/reloaded Gemini page so closing with × is temporary.
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get({ gender: 'male', scale: 1.0 }, (saved) => {
      config = { ...config, ...saved, visible: true };
      chrome.storage.local.set({ visible: true });
      applyConfig();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.gender) config.gender = changes.gender.newValue;
      if (changes.scale) config.scale = Number(changes.scale.newValue) || 1.0;
      if (changes.visible) config.visible = Boolean(changes.visible.newValue);
      applyConfig();
    });
  } else {
    applyConfig();
  }

  genderBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const nextGender = config.gender === 'female' ? 'male' : 'female';
    config.gender = nextGender;
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ gender: nextGender });
    }
    tapPulse = 0.85;
  });

  hideBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    // Hide only for the current page view (reopening/reloading Gemini shows the avatar again).
    config.visible = false;
    applyConfig();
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
    tapPulse = 1.0;
    setState('happy');
    setTimeout(() => {
      if (avatarState === 'happy') setState('idle');
    }, 1800);
  });

  window.addEventListener('pointermove', (e) => {
    const rect = root.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.48;
    pointerNorm.x = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
    pointerNorm.y = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
  });

  // ------------------------------
  // Simpsons-Style Drawing
  // ------------------------------
  function drawSparkle(x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      ctx.lineTo(
        Math.cos(angle + Math.PI / 4) * (r * 0.3),
        Math.sin(angle + Math.PI / 4) * (r * 0.3)
      );
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFemaleHairBack(t) {
    const sway = Math.sin(t * 1.4) * 2.5;
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-58, -8);
    ctx.bezierCurveTo(-84, -22, -82, -62, -62, -74);
    ctx.bezierCurveTo(-76, -104, -58, -138, -32, -142);
    ctx.bezierCurveTo(-24, -172 + sway * 0.4, 24, -172 - sway * 0.4, 32, -142);
    ctx.bezierCurveTo(58, -138, 76, -104, 62, -74);
    ctx.bezierCurveTo(80, -62, 78, -22, 54, -8);
    ctx.quadraticCurveTo(0, 26, -58, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.ellipse(-26, -102, 18, 28, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(2, -132, 24, 18, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSimpsonBody(isFemale) {
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = INK;
    if (isFemale) {
      ctx.fillStyle = YELLOW_SKIN;
      ctx.beginPath();
      ctx.moveTo(-64, 146);
      ctx.quadraticCurveTo(-62, 74, -34, 62);
      ctx.lineTo(34, 62);
      ctx.quadraticCurveTo(62, 74, 64, 146);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.moveTo(-50, 146);
      ctx.quadraticCurveTo(-48, 86, -32, 76);
      ctx.lineTo(32, 76);
      ctx.quadraticCurveTo(48, 86, 50, 146);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#f05a28';
      ctx.beginPath();
      ctx.moveTo(-72, 146);
      ctx.quadraticCurveTo(-72, 70, -28, 60);
      ctx.lineTo(28, 60);
      ctx.quadraticCurveTo(72, 70, 72, 146);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#d9481a';
      ctx.beginPath();
      ctx.ellipse(0, 66, 26, 12, 0, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawRedNecklace() {
    const beads = [
      { x: -24, y: 66 },
      { x: -16, y: 73 },
      { x: -6, y: 77 },
      { x: 6, y: 77 },
      { x: 16, y: 73 },
      { x: 24, y: 66 },
    ];
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    beads.forEach((b) => {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  function drawFemaleHead() {
    ctx.fillStyle = YELLOW_SKIN;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-48, -20);
    ctx.quadraticCurveTo(-50, -78, 0, -78);
    ctx.quadraticCurveTo(50, -78, 52, -20);
    ctx.quadraticCurveTo(54, 48, 2, 52);
    ctx.quadraticCurveTo(-48, 50, -48, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1d4ed8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-50, -30);
    ctx.quadraticCurveTo(-54, -76, -12, -82);
    ctx.quadraticCurveTo(32, -84, 52, -52);
    ctx.quadraticCurveTo(30, -64, 10, -56);
    ctx.quadraticCurveTo(-16, -66, -34, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawMaleHead(t) {
    const bounceHair = Math.sin(t * 2.5) * 1.2;
    ctx.fillStyle = YELLOW_SKIN;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-48, -16);
    ctx.lineTo(-48, -76);
    ctx.lineTo(-52, -98 + bounceHair);
    ctx.lineTo(-34, -84);
    ctx.lineTo(-28, -108 - bounceHair);
    ctx.lineTo(-14, -86);
    ctx.lineTo(-2, -112 + bounceHair);
    ctx.lineTo(12, -86);
    ctx.lineTo(24, -108 - bounceHair);
    ctx.lineTo(32, -84);
    ctx.lineTo(48, -98 + bounceHair);
    ctx.lineTo(46, -62);
    ctx.quadraticCurveTo(54, 46, 4, 52);
    ctx.quadraticCurveTo(-48, 50, -48, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawEyes(lx, ly, isFemale) {
    const leftX = -10;
    const rightX = 24;
    const eyeY = -30;
    const r = avatarState === 'surprised' ? 21 : 19;

    if (isFemale && !isBlinking && avatarState !== 'happy') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(leftX - 8 + i * 7, eyeY - r + 2);
        ctx.lineTo(leftX - 11 + i * 8, eyeY - r - 8);
        ctx.moveTo(rightX - 4 + i * 7, eyeY - r + 2);
        ctx.lineTo(rightX - 3 + i * 8, eyeY - r - 8);
        ctx.stroke();
      }
    }

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(leftX, eyeY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rightX, eyeY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (avatarState === 'happy') {
      ctx.fillStyle = YELLOW_SKIN;
      ctx.beginPath();
      ctx.arc(leftX, eyeY + 8, r + 1, 0, Math.PI * 2);
      ctx.arc(rightX, eyeY + 8, r + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.arc(leftX, eyeY + 2, 11, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rightX, eyeY + 2, 11, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      return;
    }

    if (isBlinking) {
      ctx.fillStyle = YELLOW_SKIN;
      ctx.beginPath();
      ctx.arc(leftX, eyeY, r - 1, 0, Math.PI * 2);
      ctx.arc(rightX, eyeY, r - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.moveTo(leftX - r + 2, eyeY + 2);
      ctx.lineTo(leftX + r - 2, eyeY + 2);
      ctx.moveTo(rightX - r + 2, eyeY + 2);
      ctx.lineTo(rightX + r - 2, eyeY + 2);
      ctx.stroke();
      return;
    }

    const px = Math.max(-7, Math.min(7, lx));
    const py = Math.max(-7, Math.min(7, ly));
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(leftX + px, eyeY + py, 4.2, 0, Math.PI * 2);
    ctx.arc(rightX + px, eyeY + py, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMouth(t, isFemale) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    if (avatarState === 'talking') {
      const open = 6 + Math.abs(Math.sin(t * 14.5)) * 10;
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(12, 24, 15, open, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.ellipse(12, 24 + open * 0.45, 9, open * 0.42, 0, 0, Math.PI);
      ctx.fill();
      return;
    }
    if (avatarState === 'happy') {
      ctx.fillStyle = isFemale ? '#fb7185' : '#ffffff';
      ctx.beginPath();
      ctx.arc(12, 16, 18, 0.15, Math.PI - 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }
    if (avatarState === 'thinking') {
      ctx.beginPath();
      ctx.moveTo(-2, 24);
      ctx.quadraticCurveTo(10, 19, 26, 25);
      ctx.stroke();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-10, 16);
    ctx.quadraticCurveTo(14, 34, 36, 18);
    ctx.stroke();
  }

  function renderFrame(nowMs) {
    if (config.visible) {
      const t = nowMs / 1000;
      const w = BASE_W * config.scale;
      const h = BASE_H * config.scale;
      ctx.clearRect(0, 0, w, h);

      blinkTimer += 1 / 60;
      if (!isBlinking && blinkTimer > nextBlinkAt) {
        isBlinking = true;
        blinkTimer = 0;
      } else if (isBlinking && blinkTimer > 0.14) {
        isBlinking = false;
        blinkTimer = 0;
        nextBlinkAt = 2.4 + Math.random() * 2.8;
      }

      tapPulse = Math.max(0, tapPulse - 0.04);

      const cx = w * 0.5;
      const cy = h * 0.65;
      const scale = Math.min(w / 320, h / 420);
      const breath = Math.sin(t * 2.3) * 3;
      const tilt = avatarState === 'thinking' ? -0.05 : Math.sin(t * 1.3) * 0.018;
      const bob = avatarState === 'talking' ? Math.abs(Math.sin(t * 10)) * -4.5 : breath;
      const bounce = tapPulse * -14;
      const isFemale = config.gender === 'female';

      ctx.save();
      ctx.translate(cx, cy + bob + bounce);
      ctx.rotate(tilt);
      ctx.scale(scale, scale);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      if (isFemale) drawFemaleHairBack(t);
      drawSimpsonBody(isFemale);

      // Neck
      ctx.fillStyle = YELLOW_SKIN;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-22, 26);
      ctx.lineTo(-22, 74);
      ctx.quadraticCurveTo(0, 84, 22, 74);
      ctx.lineTo(22, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = YELLOW_SHADOW;
      ctx.beginPath();
      ctx.ellipse(0, 44, 20, 10, 0, 0, Math.PI);
      ctx.fill();

      if (isFemale) drawRedNecklace();
      if (isFemale) drawFemaleHead();
      else drawMaleHead(t);

      // Ear
      ctx.fillStyle = YELLOW_SKIN;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(-52, -16, 13, 16, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eyes
      const lookX = pointerNorm.x * 5 + (avatarState === 'thinking' ? 4 : 0);
      const lookY = pointerNorm.y * 4 + (avatarState === 'thinking' ? -4 : 0);
      drawEyes(lookX, lookY, isFemale);

      // Nose
      ctx.fillStyle = YELLOW_SKIN;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(12, -12, 16, 11, 0.08, -Math.PI * 0.65, Math.PI * 0.92);
      ctx.fill();
      ctx.stroke();

      // Brows
      ctx.strokeStyle = isFemale ? '#1d4ed8' : INK;
      ctx.lineWidth = 4.2;
      const lift = avatarState === 'thinking' ? -4 : 0;
      ctx.beginPath();
      ctx.moveTo(-26, -54 + lift);
      ctx.quadraticCurveTo(-12, -62 + lift, 2, -54 + lift);
      ctx.moveTo(10, -54 + lift);
      ctx.quadraticCurveTo(24, -63 + lift, 38, -54 + lift);
      ctx.stroke();

      drawMouth(t, isFemale);

      if (avatarState === 'happy') {
        const bobSpark = Math.sin(t * 6) * 4;
        drawSparkle(-74, -84 + bobSpark, 11, '#facc15');
        drawSparkle(74, -76 - bobSpark, 13, '#38bdf8');
      }

      ctx.restore();
    }
    requestAnimationFrame(renderFrame);
  }

  requestAnimationFrame(renderFrame);

  // ------------------------------
  // Gemini Web UI State Observer
  // ------------------------------
  let lastResponseLength = 0;
  let lastGrowthAt = 0;
  let submittedAt = 0;
  let happyUntil = 0;

  function hasStopButton() {
    const selectors = [
      'button[aria-label*="Stop"]',
      'button[aria-label*="stop"]',
      'button[aria-label*="중지"]',
      'button.stop-button',
      'mat-icon[fonticon="stop"]',
    ];
    return selectors.some((sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
  }

  function getLatestResponseText() {
    const nodes = document.querySelectorAll(
      'model-response, message-content, .model-response-text, .response-container-content'
    );
    if (!nodes.length) return '';
    return (nodes[nodes.length - 1].textContent || '').trim();
  }

  function trimCaption(text) {
    if (!text) return '';
    const compact = text.replace(/\s+/g, ' ').trim();
    return compact.length <= 36 ? compact : compact.slice(-36);
  }

  setInterval(() => {
    const now = Date.now();
    const generating = hasStopButton();
    const latestText = getLatestResponseText();
    const currentLength = latestText.length;

    if (currentLength > lastResponseLength) {
      if (avatarState !== 'talking') {
        responseStartLength = Math.max(0, lastResponseLength);
      }
      lastGrowthAt = now;
      lastResponseLength = currentLength;
      setState('talking');
      // Monotonic progress driven by real streamed text growth (smoothly approaches 95%)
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
      setState('talking');
      setProgress(Math.min(95, progressValue + 0.6));
      return;
    }

    if (generating || now - submittedAt < 4500) {
      setState('thinking');
      return;
    }

    if (avatarState === 'talking' || avatarState === 'thinking') {
      happyUntil = now + 2200;
      progressStartAt = 0;
      setState('happy');
      return;
    }

    if (now < happyUntil) return;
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
      const label = (btn.getAttribute('aria-label') || '').toLowerCase();
      if (label.includes('send') || label.includes('보내기') || label.includes('submit')) {
        submittedAt = Date.now();
        setState('thinking');
      }
    },
    true
  );
})();
