const maleBtn = document.getElementById('male-btn');
const femaleBtn = document.getElementById('female-btn');
const scaleRange = document.getElementById('scale-range');
const scaleVal = document.getElementById('scale-val');
const visibleBtn = document.getElementById('visible-btn');

const DEFAULTS = { gender: 'male', scale: 1.0, visible: true };

function render(cfg) {
  maleBtn.classList.toggle('active', cfg.gender !== 'female');
  femaleBtn.classList.toggle('active', cfg.gender === 'female');
  scaleRange.value = cfg.scale;
  scaleVal.textContent = `${Math.round(cfg.scale * 100)}%`;
  visibleBtn.textContent = cfg.visible ? '아바타 숨기기' : '아바타 보기';
  visibleBtn.classList.toggle('off', !cfg.visible);
}

function update(patch) {
  chrome.storage.local.get(DEFAULTS, (current) => {
    const next = { ...current, ...patch };
    chrome.storage.local.set(next, () => render(next));
  });
}

chrome.storage.local.get(DEFAULTS, render);

maleBtn.addEventListener('click', () => update({ gender: 'male' }));
femaleBtn.addEventListener('click', () => update({ gender: 'female' }));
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
