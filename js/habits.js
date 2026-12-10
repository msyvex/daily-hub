/* 习惯打卡：本地持久化，连续天数与近 7 日热力 */
(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  var KEY = 'dailyhub-habits';
  var listEl = document.getElementById('habit-list');
  var weekEl = document.getElementById('habit-week');
  var inputEl = document.getElementById('habit-input');
  var addBtn = document.getElementById('habit-add');
  var habits = [];

  function load() {
    try { habits = JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { habits = []; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(habits)); } catch (e) {}
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function dateKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function todayKey() { return dateKey(new Date()); }

  // 连续打卡天数（从今天或昨天往前推）
  function streak(records) {
    if (!records || !records.length) return 0;
    var set = {};
    records.forEach(function (r) { set[r] = true; });
    var d = new Date();
    if (!set[dateKey(d)]) d.setDate(d.getDate() - 1); // 今天没打卡则看昨天
    var n = 0;
    while (set[dateKey(d)]) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }

  function last7() {
    var arr = [];
    var d = new Date();
    for (var i = 6; i >= 0; i--) {
      var x = new Date(d);
      x.setDate(d.getDate() - i);
      arr.push({ key: dateKey(x), label: (window.I18n ? window.I18n.t('cal.week') : ['日','一','二','三','四','五','六'])[x.getDay()], num: x.getDate() });
    }
    return arr;
  }

  function renderWeekHeader() {
    weekEl.innerHTML = last7().map(function (x) {
      return '<div class="habit-day-label"><span>' + x.label + '</span><strong>' + x.num + '</strong></div>';
    }).join('') + '<div class="habit-day-label habit-streak-head"><span>'+T('habit.streak')+'</span><strong>🔥</strong></div>';
  }

  function render() {
    var days = last7();
    if (!habits.length) {
      listEl.innerHTML = '<div class="empty-state"><div class="empty-icon">🔥</div><p>'+T('habit.empty')+'</p></div>';
      return;
    }
    listEl.innerHTML = habits.map(function (h) {
      var set = {};
      (h.records || []).forEach(function (r) { set[r] = true; });
      var cells = days.map(function (x) {
        var done = !!set[x.key];
        return '<span class="habit-cell' + (done ? ' checked' : '') + '" title="' + x.key + '">' + (done ? '✓' : '') + '</span>';
      }).join('');
      var s = streak(h.records);
      var today = !!set[todayKey()];
      return '<div class="habit-row" data-id="' + h.id + '">' +
        '<div class="habit-name">' + esc(h.name) + '</div>' +
        '<div class="habit-cells">' + cells + '</div>' +
        '<div class="habit-streak">' + (s > 0 ? s + ' ' + T('habit.days') : '-') + '</div>' +
        '<button class="habit-check' + (today ? ' checked' : '') + '" data-act="check">' +
        (today ? T('habit.checked') : T('habit.check')) + '</button>' +
        '<button class="todo-del" data-act="delete" aria-label="'+T('habit.deleteAria')+'">✕</button>' +
        '</div>';
    }).join('');
  }

  function add() {
    var name = inputEl.value.trim();
    if (!name) return;
    habits.push({
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      name: name,
      records: [],
      created: Date.now()
    });
    inputEl.value = '';
    save();
    render();
  }

  addBtn.addEventListener('click', add);
  inputEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });

  listEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var row = btn.closest('.habit-row');
    var id = row && row.dataset.id;
    if (btn.dataset.act === 'check') {
      habits.forEach(function (h) {
        if (h.id !== id) return;
        h.records = h.records || [];
        var t = todayKey();
        var idx = h.records.indexOf(t);
        if (idx >= 0) h.records.splice(idx, 1);
        else h.records.push(t);
      });
    } else if (btn.dataset.act === 'delete') {
      habits = habits.filter(function (h) { return h.id !== id; });
    }
    save();
    render();
  });

  load();
  renderWeekHeader();
  render();
})();
