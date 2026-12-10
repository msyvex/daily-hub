(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  const displayEl = document.getElementById('calc-display');
  if (!displayEl) return;
  const exprEl = document.getElementById('calc-expr');
  const historyEl = document.getElementById('calc-history');
  const clearHistoryBtn = document.getElementById('calc-clear-history');
  const KEY = 'dailyhub-calc-history';

  let current = '0';
  let acc = null;
  let op = null;
  let waiting = false;
  let exprText = '';
  let history = [];
  try { history = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { history = []; }
  const saveHistory = () => { try { localStorage.setItem(KEY, JSON.stringify(history)); } catch (e) {} };

  const sym = { '+': '+', '-': '−', '*': '×', '/': '÷' };
  function fmt(n) {
    if (!isFinite(n)) return T('calc.error');
    const r = Math.round(n * 1e10) / 1e10;
    return String(r);
  }
  function render() {
    displayEl.textContent = current.length > 14 ? parseFloat(current).toPrecision(12) : current;
    exprEl.textContent = exprText;
  }
  function compute(a, b, operator) {
    switch (operator) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return b === 0 ? NaN : a / b;
      default: return b;
    }
  }
  function pushHistory(text, value) {
    history.unshift({ text, value, time: Date.now() });
    if (history.length > 30) history = history.slice(0, 30);
    saveHistory();
    renderHistory();
  }
  function renderHistory() {
    if (!history.length) {
      historyEl.innerHTML = '<div class="calc-history-empty">'+T('calc.noHistory')+'</div>';
      return;
    }
    historyEl.innerHTML = history.map((h, i) => `
      <button class="calc-history-item" data-i="${i}">
        <span>${h.text}</span><strong>${h.value}</strong>
      </button>`).join('');
  }

  function inputDigit(d) {
    if (current === T('calc.error')) { current = d; waiting = false; }
    else if (waiting) { current = d; waiting = false; }
    else if (current === '0') { current = d; }
    else if (current.length < 16) { current += d; }
    render();
  }
  function inputDot() {
    if (current === T('calc.error') || waiting) { current = '0.'; waiting = false; }
    else if (!current.includes('.')) { current += '.'; }
    render();
  }
  function setOperator(next) {
    if (current === T('calc.error')) return;
    if (op !== null && !waiting) {
      const result = compute(acc, parseFloat(current), op);
      current = fmt(result);
      if (current === T('calc.error')) { acc = null; op = null; exprText = ''; waiting = true; render(); return; }
      acc = parseFloat(current);
      exprText = `${fmt(acc)} ${sym[next]}`;
    } else {
      acc = parseFloat(current);
      exprText = `${fmt(acc)} ${sym[next]}`;
    }
    op = next;
    waiting = true;
    render();
  }
  function equals() {
    if (op === null || waiting) return;
    const b = parseFloat(current);
    const text = `${fmt(acc)} ${sym[op]} ${fmt(b)} =`;
    const result = compute(acc, b, op);
    current = fmt(result);
    exprText = text;
    if (current !== T('calc.error')) pushHistory(text, current);
    acc = null; op = null; waiting = true;
    render();
  }
  function allClear() {
    current = '0'; acc = null; op = null; waiting = false; exprText = ''; render();
  }
  function backspace() {
    if (waiting || current === T('calc.error')) return;
    current = current.length > 1 ? current.slice(0, -1) : '0';
    render();
  }
  function unary(kind) {
    if (current === T('calc.error')) return;
    const x = parseFloat(current);
    let v;
    if (kind === 'neg') v = -x;
    else if (kind === 'sq') v = x * x;
    else if (kind === 'sqrt') v = x < 0 ? NaN : Math.sqrt(x);
    else if (kind === 'inv') v = x === 0 ? NaN : 1 / x;
    else if (kind === 'pct') v = x / 100;
    current = fmt(v);
    render();
  }

  const calcRoot = document.getElementById('page-calculator');
  if (calcRoot) {
    calcRoot.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-k]');
      if (!btn) return;
      const k = btn.dataset.k;
      if (/^\d$/.test(k)) inputDigit(k);
      else if (k === '.') inputDot();
      else if (['+', '-', '*', '/'].includes(k)) setOperator(k);
      else if (k === '=') equals();
      else if (k === 'ac') allClear();
      else if (k === 'back') backspace();
      else if (['neg', 'sq', 'sqrt', 'inv', 'pct'].includes(k)) unary(k);
    });
  }

  historyEl.addEventListener('click', (e) => {
    const item = e.target.closest('.calc-history-item');
    if (!item) return;
    const h = history[Number(item.dataset.i)];
    if (h) { current = h.value; exprText = ''; acc = null; op = null; waiting = true; render(); }
  });
  clearHistoryBtn.addEventListener('click', () => { history = []; saveHistory(); renderHistory(); });

  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('page-calculator').classList.contains('active')) return;
    if (/^\d$/.test(e.key)) inputDigit(e.key);
    else if (e.key === '.') inputDot();
    else if (['+', '-', '*', '/'].includes(e.key)) setOperator(e.key);
    else if (e.key === 'Enter' || e.key === '=') equals();
    else if (e.key === 'Backspace') backspace();
    else if (e.key === 'Escape') allClear();
    else if (e.key === '%') unary('pct');
  });

  render();
  renderHistory();
})();
