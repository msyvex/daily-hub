(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  const KEY = 'dailyhub-calendar-events';
  const grid = document.getElementById('cal-grid');
  if (!grid) return;
  const monthLabel = document.getElementById('cal-month-label');
  const list = document.getElementById('cal-day-list');
  const listTitle = document.getElementById('cal-day-title');
  const eventInput = document.getElementById('cal-event-input');
  const timeInput = document.getElementById('cal-event-time');
  const addBtn = document.getElementById('cal-event-add');
  const todayBtn = document.getElementById('cal-today');
  const prevBtn = document.getElementById('cal-prev');
  const nextBtn = document.getElementById('cal-next');

  const pad = (n) => String(n).padStart(2, '0');
  const keyOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const weekNames = (window.I18n ? window.I18n.t('cal.week') : ['日','一','二','三','四','五','六']);

  let all = {};
  try { all = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { all = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {} };

  const now = new Date();
  let viewY = now.getFullYear();
  let viewM = now.getMonth();
  let selected = keyOf(now.getFullYear(), now.getMonth(), now.getDate());

  function render() {
    monthLabel.textContent = T('cal.monthFmt', { y: viewY, m: viewM + 1 });
    let html = weekNames.map((w) => `<div class="cal-weekday">${w}</div>`).join('');
    const firstDay = new Date(viewY, viewM, 1).getDay();
    const days = new Date(viewY, viewM + 1, 0).getDate();
    const prevDays = new Date(viewY, viewM, 0).getDate();
    for (let i = 0; i < firstDay; i++) {
      html += `<div class="cal-cell cal-other">${prevDays - firstDay + i + 1}</div>`;
    }
    for (let d = 1; d <= days; d++) {
      const k = keyOf(viewY, viewM, d);
      const evs = all[k] || [];
      const isToday = k === keyOf(now.getFullYear(), now.getMonth(), now.getDate());
      const isSel = k === selected;
      const dots = evs.length ? `<span class="cal-dots">${'•'.repeat(Math.min(evs.length, 3))}</span>` : '';
      html += `<button class="cal-cell cal-day${isToday ? ' is-today' : ''}${isSel ? ' is-selected' : ''}" data-key="${k}">${d}${dots}</button>`;
    }
    const total = firstDay + days;
    const tail = (7 - (total % 7)) % 7;
    for (let i = 1; i <= tail; i++) {
      html += `<div class="cal-cell cal-other">${i}</div>`;
    }
    grid.innerHTML = html;
    renderDay();
  }

  function renderDay() {
    const [y, m, d] = selected.split('-').map(Number);
    listTitle.textContent = T('cal.dayFmt', { y: y, m: m, d: d });
    const evs = all[selected] || [];
    if (!evs.length) {
      list.innerHTML = '<div class="cal-empty">'+T('cal.empty')+'</div>';
      return;
    }
    list.innerHTML = evs.map((ev, i) => `
      <div class="cal-event">
        ${ev.time ? `<span class="cal-event-time">${escapeHtml(ev.time)}</span>` : ''}
        <span class="cal-event-title">${escapeHtml(ev.title)}</span>
        <button class="todo-del cal-event-del" data-i="${i}" title="${T('common.delete')}">✕</button>
      </div>`).join('');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function addEvent() {
    const title = eventInput.value.trim();
    if (!title) { eventInput.focus(); return; }
    if (!all[selected]) all[selected] = [];
    all[selected].push({ title, time: timeInput.value || '' });
    all[selected].sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    save();
    eventInput.value = '';
    timeInput.value = '';
    render();
  }

  grid.addEventListener('click', (e) => {
    const cell = e.target.closest('.cal-day');
    if (!cell) return;
    selected = cell.dataset.key;
    render();
  });
  prevBtn.addEventListener('click', () => { viewM--; if (viewM < 0) { viewM = 11; viewY--; } render(); });
  nextBtn.addEventListener('click', () => { viewM++; if (viewM > 11) { viewM = 0; viewY++; } render(); });
  todayBtn.addEventListener('click', () => {
    const t = new Date();
    viewY = t.getFullYear(); viewM = t.getMonth();
    selected = keyOf(viewY, viewM, t.getDate());
    render();
  });
  addBtn.addEventListener('click', addEvent);
  eventInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addEvent(); });
  list.addEventListener('click', (e) => {
    const del = e.target.closest('.cal-event-del');
    if (!del) return;
    const i = Number(del.dataset.i);
    if (all[selected] && all[selected][i]) {
      all[selected].splice(i, 1);
      if (!all[selected].length) delete all[selected];
      save();
      render();
    }
  });

  render();
})();
