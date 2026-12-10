(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  const KEY = 'dailyhub-notes';
  const listEl = document.getElementById('note-list');
  if (!listEl) return;
  const searchEl = document.getElementById('note-search');
  const newBtn = document.getElementById('note-new');
  const titleEl = document.getElementById('note-title');
  const tagEl = document.getElementById('note-tag');
  const bodyEl = document.getElementById('note-body');
  const delBtn = document.getElementById('note-del');
  const metaEl = document.getElementById('note-meta');
  const emptyEl = document.getElementById('note-empty');
  const editorEl = document.getElementById('note-editor');

  let notes = [];
  try { notes = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { notes = []; }
  let activeId = null;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) {} };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const fmt = (ts) => {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function renderList() {
    const q = (searchEl.value || '').trim().toLowerCase();
    const shown = notes.filter((n) => !q || (n.title + ' ' + n.tag + ' ' + n.body).toLowerCase().includes(q));
    shown.sort((a, b) => b.updated - a.updated);
    if (!shown.length) {
      listEl.innerHTML = `<div class="note-empty-tip">${q ? T('notes.noMatch') : T('notes.noNote')}</div>`;
      return;
    }
    listEl.innerHTML = shown.map((n) => `
      <button class="note-item${n.id === activeId ? ' active' : ''}" data-id="${n.id}">
        <div class="note-item-top">
          <strong>${escapeHtml(n.title || T('notes.untitled'))}</strong>
          ${n.tag ? `<span class="note-item-tag">${escapeHtml(n.tag)}</span>` : ''}
        </div>
        <p>${escapeHtml((n.body || '').slice(0, 48)) || T('notes.noTitle')}</p>
        <span class="note-item-time">${fmt(n.updated)}</span>
      </button>`).join('');
  }

  function renderEditor() {
    const n = notes.find((x) => x.id === activeId);
    if (!n) {
      editorEl.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }
    emptyEl.classList.add('hidden');
    editorEl.classList.remove('hidden');
    titleEl.value = n.title || '';
    tagEl.value = n.tag || '';
    bodyEl.value = n.body || '';
    metaEl.textContent = T('notes.created', { t: fmt(n.created) }) + ' · ' + T('notes.updated', { t: fmt(n.updated) });
  }

  function select(id) {
    activeId = id;
    renderList();
    renderEditor();
  }

  function create() {
    const n = { id: uid(), title: '', tag: '', body: '', created: Date.now(), updated: Date.now() };
    notes.push(n);
    save();
    select(n.id);
    titleEl.focus();
  }

  function touch() {
    const n = notes.find((x) => x.id === activeId);
    if (!n) return;
    n.title = titleEl.value;
    n.tag = tagEl.value;
    n.body = bodyEl.value;
    n.updated = Date.now();
    save();
    renderList();
    metaEl.textContent = T('notes.created', { t: fmt(n.created) }) + ' · ' + T('notes.updated', { t: fmt(n.updated) });
  }

  newBtn.addEventListener('click', create);
  searchEl.addEventListener('input', renderList);
  [titleEl, tagEl, bodyEl].forEach((el) => el.addEventListener('input', touch));
  delBtn.addEventListener('click', () => {
    if (!activeId) return;
    if (!window.confirm(T('common.confirmDelete'))) return;
    notes = notes.filter((x) => x.id !== activeId);
    activeId = null;
    save();
    renderList();
    renderEditor();
  });
  listEl.addEventListener('click', (e) => {
    const item = e.target.closest('.note-item');
    if (item) select(item.dataset.id);
  });

  if (notes.length) activeId = notes.sort((a, b) => b.updated - a.updated)[0].id;
  renderList();
  renderEditor();
})();
