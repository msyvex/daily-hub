(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  const listEl = document.getElementById('world-clock-list');
  if (!listEl) return;
  const selectEl = document.getElementById('world-clock-add');
  const addBtn = document.getElementById('world-clock-add-btn');
  const localTimeEl = document.getElementById('local-clock-time');
  const localDateEl = document.getElementById('local-clock-date');
  const KEY = 'dailyhub-world-clocks';

  const CITIES = [
    { id: 'Asia/Shanghai', name: '北京' },
    { id: 'Asia/Tokyo', name: '东京' },
    { id: 'Asia/Seoul', name: '首尔' },
    { id: 'Asia/Singapore', name: '新加坡' },
    { id: 'Asia/Bangkok', name: '曼谷' },
    { id: 'Asia/Dubai', name: '迪拜' },
    { id: 'Europe/Moscow', name: '莫斯科' },
    { id: 'Europe/London', name: '伦敦' },
    { id: 'Europe/Paris', name: '巴黎' },
    { id: 'Europe/Berlin', name: '柏林' },
    { id: 'America/New_York', name: '纽约' },
    { id: 'America/Chicago', name: '芝加哥' },
    { id: 'America/Los_Angeles', name: '洛杉矶' },
    { id: 'Australia/Sydney', name: '悉尼' },
    { id: 'Pacific/Auckland', name: '奥克兰' },
    { id: 'Pacific/Honolulu', name: '檀香山' }
  ];

  let selected = ['Asia/Tokyo', 'Europe/London', 'America/New_York'];
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (Array.isArray(saved)) selected = saved;
  } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(selected)); } catch (e) {} };

  function tzOffsetMinutes(tz, date) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz, hour12: false,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      }).formatToParts(date);
      const o = {};
      parts.forEach((p) => { o[p.type] = p.value; });
      let h = parseInt(o.hour, 10);
      if (h === 24) h = 0;
      const asUTC = Date.UTC(+o.year, +o.month - 1, +o.day, h, +o.minute, +o.second);
      return Math.round((asUTC - date.getTime()) / 60000);
    } catch (e) { return 0; }
  }

  function diffLabel(tz, date) {
    const local = -date.getTimezoneOffset();
    const target = tzOffsetMinutes(tz, date);
    const diff = Math.round((target - local) / 15) * 15;
    if (diff === 0) return T('clock.same');
    const sign = diff > 0 ? '+' : '−';
    const abs = Math.abs(diff);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return T('clock.diff', { sign: sign, h: h ? h + T('clock.hour') : '', m: m ? m + T('clock.min') : '' });
  }

  function timeIn(tz, date) {
    try {
      return new Intl.DateTimeFormat(window.I18n ? window.I18n.locale() : 'zh-CN', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(date);
    } catch (e) { return '--:--:--'; }
  }
  function dateIn(tz, date) {
    try {
      return new Intl.DateTimeFormat(window.I18n ? window.I18n.locale() : 'zh-CN', { timeZone: tz, month: 'long', day: 'numeric', weekday: 'short' }).format(date);
    } catch (e) { return ''; }
  }

  function render() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    localTimeEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    try {
      var loc = window.I18n ? window.I18n.locale() : 'zh-CN';
      localDateEl.textContent = new Intl.DateTimeFormat(loc, { year:'numeric', month:'long', day:'numeric', weekday:'long' }).format(now);
    } catch (e) { localDateEl.textContent = String(now.toLocaleDateString()); }

    if (!selected.length) {
      listEl.innerHTML = '<div class="clock-empty">'+T('clock.empty')+'</div>';
      return;
    }
    listEl.innerHTML = selected.map((tz) => {
      var cityMap = (window.I18n ? window.I18n.t('clock.cities') : {});
      const name = cityMap[tz] || tz.split('/').pop().replace(/_/g, ' ');
      return `
        <div class="clock-card">
          <div class="clock-card-top">
            <strong>${name}</strong>
            <button class="todo-del clock-del" data-tz="${tz}">✕</button>
          </div>
          <div class="clock-card-time">${timeIn(tz, now)}</div>
          <div class="clock-card-date">${dateIn(tz, now)}</div>
          <div class="clock-card-diff">${diffLabel(tz, now)}</div>
        </div>`;
    }).join('');
  }

  function initOptions() {
    var cityMap = (window.I18n ? window.I18n.t('clock.cities') : {});
    selectEl.innerHTML = CITIES.map(function (c) { return '<option value="'+c.id+'">'+(cityMap[c.id]||c.name)+' · '+c.id.split('/')[1].replace(/_/g,' ')+'</option>'; }).join('');
  }

  addBtn.addEventListener('click', () => {
    const tz = selectEl.value;
    if (!tz || selected.includes(tz)) return;
    selected.push(tz);
    save();
    render();
  });
  listEl.addEventListener('click', (e) => {
    const del = e.target.closest('.clock-del');
    if (!del) return;
    selected = selected.filter((tz) => tz !== del.dataset.tz);
    save();
    render();
  });

  initOptions();
  render();
  setInterval(() => {
    if (document.getElementById('page-clock').classList.contains('active')) render();
  }, 1000);
})();
