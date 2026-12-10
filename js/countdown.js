/* 倒计时/纪念日：倒数天数、置顶、每年重复，本地持久化 */
(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  var KEY = 'dailyhub-countdowns';
  var items = [];
  var nameEl = document.getElementById('cd-name');
  var dateEl = document.getElementById('cd-date');
  var repeatEl = document.getElementById('cd-repeat');
  var addBtn = document.getElementById('cd-add');
  var listEl = document.getElementById('countdown-list');

  function load() { try { items = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { items = []; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function parseDate(str) {
    var p = String(str).split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function daysInfo(it) {
    var now = new Date();
    now.setHours(0, 0, 0, 0);
    var target = parseDate(it.date);
    if (it.repeat) {
      target = new Date(now.getFullYear(), target.getMonth(), target.getDate());
      if (target < now) target = new Date(now.getFullYear() + 1, target.getMonth(), target.getDate());
    }
    var diff = Math.round((target - now) / 86400000);
    return { days: diff, target: target };
  }
  function fmtDate(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function render() {
    if (!items.length) {
      listEl.innerHTML = '<div class="empty-state"><div class="empty-icon">⏳</div><p>'+T('cd.empty')+'</p></div>';
      return;
    }
    var sorted = items.slice().sort(function (a, b) {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      var da = daysInfo(a).days, db = daysInfo(b).days;
      var aa = da < 0 ? Math.abs(da) + 10000 : da;
      var bb = db < 0 ? Math.abs(db) + 10000 : db;
      return aa - bb;
    });
    listEl.innerHTML = sorted.map(function (it) {
      var info = daysInfo(it);
      var d = info.days;
      var num, unit, desc;
      if (d > 0) { num = d; unit = T('cd.days'); desc = T('cd.left'); }
      else if (d === 0) { num = T('cd.today'); unit = ''; desc = ''; }
      else { num = Math.abs(d); unit = T('cd.days'); desc = T('cd.past'); }
      return '<div class="cd-item' + (it.pinned ? ' pinned' : '') + '" data-id="' + it.id + '">' +
        '<button class="cd-pin" data-act="pin" title="'+T('cd.pinAria')+'">' + (it.pinned ? '📌' : '📍') + '</button>' +
        '<div class="cd-info"><strong>' + esc(it.name) + '</strong>' +
        '<span>' + fmtDate(info.target) + (it.repeat ? T('cd.everyYear') : '') + '</span></div>' +
        '<div class="cd-num"><span class="cd-desc">' + desc + '</span><b>' + num + '</b><span class="cd-unit">' + unit + '</span></div>' +
        '<button class="todo-del" data-act="delete" aria-label="'+T('cd.deleteAria')+'">✕</button>' +
        '</div>';
    }).join('');
  }

  function add() {
    var name = nameEl.value.trim();
    var date = dateEl.value;
    if (!name || !date) return;
    items.push({
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      name: name,
      date: date,
      repeat: repeatEl.checked,
      pinned: false
    });
    nameEl.value = '';
    save();
    render();
  }

  addBtn.addEventListener('click', add);
  nameEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
  listEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var id = btn.closest('.cd-item').dataset.id;
    if (btn.dataset.act === 'pin') {
      items.forEach(function (it) { if (it.id === id) it.pinned = !it.pinned; });
    } else if (btn.dataset.act === 'delete') {
      items = items.filter(function (it) { return it.id !== id; });
    }
    save();
    render();
  });

  load();
  render();
})();
