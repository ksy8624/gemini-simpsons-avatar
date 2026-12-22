const uiLang = (
  (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage
    ? chrome.i18n.getUILanguage()
    : navigator.language) || 'en'
).toLowerCase();
const isKo = uiLang.startsWith('ko');

const I18N = isKo
  ? {
      title: 'AI 3D 아바타',
      subtitle: '사이트별 동물 + 수달 옷 2벌 · 표정 7종',
      skinLabel: '캐릭터 고르기',
      skins: { animal: '사이트 동물', pilot: '수달 조종사', engineer: '수달 엔지니어' },
      animalHint: 'Claude 고양이 · ChatGPT 강아지 · Gemini 부엉이',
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
      title: 'AI 3D Avatar',
      subtitle: 'Site animals + 2 otter outfits · 7 expressions',
      skinLabel: 'Character',
      skins: { animal: 'Site animal', pilot: 'Otter pilot', engineer: 'Otter engineer' },
      animalHint: 'Claude cat · ChatGPT dog · Gemini owl',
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
document.querySelector('.skin-btn[data-skin="animal"]').title = I18N.animalHint;
document.querySelectorAll('.skin-btn[data-skin]').forEach((btn) => {
  btn.querySelector('span').textContent = I18N.skins[btn.dataset.skin] || btn.dataset.skin;
});

document.querySelectorAll('.expr-btn[data-expr]').forEach((btn) => {
  btn.textContent = I18N.expr[btn.dataset.expr] || btn.dataset.expr;
});

const scaleRange = document.getElementById('scale-range');
const scaleVal = document.getElementById('scale-val');
const visibleBtn = document.getElementById('visible-btn');

const DEFAULTS = { scale: 1.0, visible: true, skin: 'animal' };

function render(cfg) {
  scaleRange.value = cfg.scale;
  scaleVal.textContent = `${Math.round(cfg.scale * 100)}%`;
  visibleBtn.textContent = cfg.visible ? I18N.hideAvatar : I18N.showAvatar;
  visibleBtn.classList.toggle('off', !cfg.visible);
  document.querySelectorAll('.skin-btn[data-skin]').forEach((btn) => {
    // Older versions stored other values (e.g. 'otter'); treat them as the default site animal.
    const skin = I18N.skins[cfg.skin] ? cfg.skin : 'animal';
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
