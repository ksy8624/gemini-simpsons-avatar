const uiLang = (
  (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage
    ? chrome.i18n.getUILanguage()
    : navigator.language) || 'en'
).toLowerCase();
const isKo = uiLang.startsWith('ko');

const I18N = isKo
  ? {
      title: 'AI 3D 수달 아바타',
      subtitle: '움직이는 표정 7종 + 옷 2벌',
      skinLabel: '옷 고르기',
      skins: { pilot: '조종사', engineer: 'AI 엔지니어' },
      exprLabel: '표정 & 움직임 테스트',
      sizeLabel: '아바타 크기',
      hideAvatar: '아바타 숨기기',
      showAvatar: '아바타 보기',
      expr: {
        idle: '대기',
        happy: '기쁨',
        thinking: '생각',
        talking: '말하기',
        surprised: '놀람',
        wink: '윙크',
        sleepy: '졸림',
      },
    }
  : {
      title: 'AI 3D Otter Avatar',
      subtitle: '7 animated expressions + 2 outfits',
      skinLabel: 'Outfit',
      skins: { pilot: 'Pilot', engineer: 'AI Engineer' },
      exprLabel: 'Expression & motion test',
      sizeLabel: 'Avatar size',
      hideAvatar: 'Hide avatar',
      showAvatar: 'Show avatar',
      expr: {
        idle: 'Idle',
        happy: 'Happy',
        thinking: 'Think',
        talking: 'Talk',
        surprised: 'Wow',
        wink: 'Wink',
        sleepy: 'Sleepy',
      },
    };

document.documentElement.lang = isKo ? 'ko' : 'en';
document.getElementById('title').textContent = I18N.title;
document.getElementById('subtitle').textContent = I18N.subtitle;
document.getElementById('expr-label').textContent = I18N.exprLabel;
document.getElementById('size-label').textContent = I18N.sizeLabel;
document.getElementById('skin-label').textContent = I18N.skinLabel;
document.querySelectorAll('.skin-btn[data-skin]').forEach((btn) => {
  btn.querySelector('span').textContent = I18N.skins[btn.dataset.skin] || btn.dataset.skin;
});

document.querySelectorAll('.expr-btn[data-expr]').forEach((btn) => {
  btn.textContent = I18N.expr[btn.dataset.expr] || btn.dataset.expr;
});

const scaleRange = document.getElementById('scale-range');
const scaleVal = document.getElementById('scale-val');
const visibleBtn = document.getElementById('visible-btn');

const DEFAULTS = { scale: 1.0, visible: true, skin: 'pilot' };

function render(cfg) {
  scaleRange.value = cfg.scale;
  scaleVal.textContent = `${Math.round(cfg.scale * 100)}%`;
  visibleBtn.textContent = cfg.visible ? I18N.hideAvatar : I18N.showAvatar;
  visibleBtn.classList.toggle('off', !cfg.visible);
  document.querySelectorAll('.skin-btn[data-skin]').forEach((btn) => {
    // Older versions stored other values (e.g. 'otter'); treat them as the default pilot.
    const skin = I18N.skins[cfg.skin] ? cfg.skin : 'pilot';
    btn.classList.toggle('active', btn.dataset.skin === skin);
  });
}

function update(patch) {
  chrome.storage.local.get(DEFAULTS, (current) => {
    const next = { ...current, ...patch };
    chrome.storage.local.set(next, () => render(next));
  });
}

chrome.storage.local.get(DEFAULTS, render);

scaleRange.addEventListener('input', () => {
  const s = Number(scaleRange.value);
  scaleVal.textContent = `${Math.round(s * 100)}%`;
  update({ scale: s });
});

visibleBtn.addEventListener('click', () => {
  chrome.storage.local.get(DEFAULTS, (current) => {
    update({ visible: !current.visible });
  });
});

document.querySelectorAll('.skin-btn[data-skin]').forEach((btn) => {
  btn.addEventListener('click', () => update({ skin: btn.dataset.skin }));
});

document.querySelectorAll('.expr-btn[data-expr]').forEach((btn) => {
  btn.addEventListener('click', () => {
    chrome.storage.local.set({
      previewExpr: { state: btn.dataset.expr, at: Date.now() },
    });
  });
});
