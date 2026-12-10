(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  const outputEl = document.getElementById('pw-output');
  if (!outputEl) return;
  const lenEl = document.getElementById('pw-length');
  const lenValEl = document.getElementById('pw-length-val');
  const opts = document.querySelectorAll('.pw-opt');
  const genBtn = document.getElementById('pw-generate');
  const copyBtn = document.getElementById('pw-copy');
  const strengthBar = document.getElementById('pw-strength-bar');
  const strengthText = document.getElementById('pw-strength-text');
  const historyEl = document.getElementById('pw-history');
  const KEY = 'dailyhub-pw-history';

  let history = [];
  try { history = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { history = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(history)); } catch (e) {} };

  const SETS = {
    upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
    lower: 'abcdefghjkmnpqrstuvwxyz',
    digit: '23456789',
    symbol: '!@#$%^&*()-_=+[]{}<>?~'
  };

  function selectedSets() {
    const out = [];
    opts.forEach((o) => { if (o.checked) out.push(SETS[o.value]); });
    return out;
  }

  function randomInt(max) {
    if (window.crypto && window.crypto.getRandomValues) {
      const a = new Uint32Array(1);
      window.crypto.getRandomValues(a);
      return a[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  function generate() {
    const sets = selectedSets();
    if (!sets.length) { outputEl.textContent = T('pw.selectType'); outputEl.classList.add('pw-error'); return; }
    const len = Math.min(64, Math.max(4, parseInt(lenEl.value, 10) || 12));
    const pool = sets.join('');
    const chars = [];
    // 保证每类至少一个
    sets.forEach((s) => chars.push(s[randomInt(s.length)]));
    while (chars.length < len) chars.push(pool[randomInt(pool.length)]);
    // 洗牌
    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    const pw = chars.join('');
    outputEl.textContent = pw;
    outputEl.classList.remove('pw-error');
    updateStrength(pw, sets.length);
    history.unshift(pw);
    if (history.length > 12) history = history.slice(0, 12);
    save();
    renderHistory();
  }

  function updateStrength(pw, kinds) {
    let score = 0;
    const len = pw.length;
    if (len >= 8) score++;
    if (len >= 12) score++;
    if (len >= 16) score++;
    score += Math.min(3, kinds - 1);
    score = Math.max(0, Math.min(5, score));
    var labels = (window.I18n ? window.I18n.t('pw.strength') : ['很弱','弱','一般','中等','强','极强']);
    var widths = [12,28,46,64,82,100];
    var colors = ['var(--danger)','var(--danger)','var(--warning)','var(--warning)','var(--success)','var(--success)'];
    strengthBar.style.width = widths[score] + '%';
    strengthBar.style.background = colors[score];
    strengthText.textContent = labels[score];
    strengthText.style.color = colors[score];
  }

  function renderHistory() {
    if (!history.length) { historyEl.innerHTML = '<div class="pw-history-empty">'+T('pw.noHistory')+'</div>'; return; }
    historyEl.innerHTML = history.map((pw, i) => `
      <div class="pw-history-item" data-i="${i}">
        <code>${pw}</code>
        <button class="pw-history-copy" title="${T('common.copy')}">📋</button>
      </div>`).join('');
  }

  function copyText(text, btn, doneLabel) {
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    };
    const done = () => {
      const old = btn.textContent;
      btn.textContent = doneLabel;
      setTimeout(() => { btn.textContent = old; }, 1200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => { fallback(); done(); });
    } else { fallback(); done(); }
  }

  lenEl.addEventListener('input', () => { lenValEl.textContent = lenEl.value; });
  opts.forEach((o) => o.addEventListener('change', () => {
    if (!selectedSets().length) { o.checked = true; }
  }));
  genBtn.addEventListener('click', generate);
  copyBtn.addEventListener('click', () => {
    const text = outputEl.textContent.trim();
    if (!text || text === '----' || text === T('pw.selectType')) return;
    copyText(text, copyBtn, T('common.copied'));
  });
  historyEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.pw-history-copy');
    if (!btn) return;
    const i = Number(btn.closest('.pw-history-item').dataset.i);
    if (history[i]) copyText(history[i], btn, '✓');
  });

  lenValEl.textContent = lenEl.value;
  renderHistory();
  generate();
})();
