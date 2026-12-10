/* 待办清单：本地持久化 */
(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  var KEY = 'dailyhub-todos';
  var listEl = document.getElementById('todo-list');
  var inputEl = document.getElementById('todo-input');
  var addBtn = document.getElementById('todo-add');
  var summaryEl = document.getElementById('todo-summary');
  var filterBtns = document.querySelectorAll('.todo-filter');
  var filter = 'all';
  var todos = [];

  function load() {
    try { todos = JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { todos = []; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(todos)); } catch (e) {}
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtTime(ts) {
    var d = new Date(ts);
    return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
  }

  function render() {
    var done = todos.filter(function (t) { return t.done; }).length;
    summaryEl.textContent = todos.length
      ? T('todo.summary', { done: done, total: todos.length, tail: done === todos.length ? T('todo.summaryAll') : T('todo.summaryGo') })
      : T('todo.summaryEmpty');

    var shown = todos.filter(function (t) {
      if (filter === 'active') return !t.done;
      if (filter === 'done') return t.done;
      return true;
    });

    if (!shown.length) {
      listEl.innerHTML = '<div class="empty-state"><div class="empty-icon">📝</div><p>' +
        (todos.length ? T('todo.noMatch') : T('todo.noTask')) + '</p></div>';
      return;
    }

    listEl.innerHTML = shown.map(function (t) {
      return '<li class="todo-item' + (t.done ? ' done' : '') + '" data-id="' + t.id + '">' +
        '<button class="todo-check" data-act="toggle" aria-label="'+T('todo.toggleAria')+'">' + (t.done ? '✓' : '') + '</button>' +
        '<div class="todo-body"><span class="todo-text">' + esc(t.text) + '</span>' +
        '<span class="todo-time">' + fmtTime(t.created) + '</span></div>' +
        '<button class="todo-del" data-act="delete" aria-label="'+T('todo.deleteAria')+'">✕</button>' +
        '</li>';
    }).join('');
  }

  function add() {
    var text = inputEl.value.trim();
    if (!text) return;
    todos.unshift({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 6), text: text, done: false, created: Date.now() });
    inputEl.value = '';
    save();
    render();
  }

  addBtn.addEventListener('click', add);
  inputEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });

  listEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var li = btn.closest('.todo-item');
    var id = li && li.dataset.id;
    if (btn.dataset.act === 'toggle') {
      todos.forEach(function (t) { if (t.id === id) t.done = !t.done; });
    } else if (btn.dataset.act === 'delete') {
      todos = todos.filter(function (t) { return t.id !== id; });
    }
    save();
    render();
  });

  filterBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.filter === 'clear') {
        todos = todos.filter(function (t) { return !t.done; });
        save();
        render();
        return;
      }
      filter = b.dataset.filter;
      filterBtns.forEach(function (x) { x.classList.toggle('active', x === b); });
      render();
    });
  });

  load();
  render();
})();
