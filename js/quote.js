/* 每日一言：内置语录库（多语言），随机切换、收藏、复制 */
(function () {
  'use strict';
  var KEY = 'dailyhub-quote-favs';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  function quotes() {
    return (window.I18n && window.I18n.content('quotes')) || [];
  }

  var textEl = document.getElementById('quote-text');
  var authorEl = document.getElementById('quote-author');
  var favListEl = document.getElementById('quote-fav-list');
  var favCountEl = document.getElementById('quote-fav-count');
  var favBtn = document.getElementById('quote-fav');
  var favs = [];
  var current = null;

  function load() {
    try { favs = JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { favs = []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(favs)); } catch (e) {} }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function key(q) { return q.author + '||' + q.text; }
  function isFav(q) { return favs.some(function (f) { return key(f) === key(q); }); }

  function renderQuote(q, animate) {
    current = q;
    if (!q) return;
    if (animate) textEl.style.opacity = '0';
    setTimeout(function () {
      textEl.textContent = q.text;
      authorEl.textContent = T('quote.authorPrefix') + q.author;
      textEl.style.opacity = '1';
    }, animate ? 150 : 0);
    favBtn.textContent = isFav(q) ? T('common.faved') : T('common.unfav');
  }
  function next() {
    var list = quotes();
    if (!list.length) return;
    var q;
    do { q = list[Math.floor(Math.random() * list.length)]; }
    while (current && key(q) === key(current) && list.length > 1);
    renderQuote(q, true);
  }
  function renderFavs() {
    favCountEl.textContent = favs.length;
    if (!favs.length) {
      favListEl.innerHTML = '<div class="quote-fav-empty">' + esc(T('quote.noFav')) + '</div>';
      return;
    }
    favListEl.innerHTML = favs.map(function (f, i) {
      return '<div class="quote-fav-item" data-i="' + i + '">' +
        '<p>' + esc(f.text) + '</p><span>' + esc(T('quote.authorPrefix') + f.author) + '</span>' +
        '<button class="todo-del" data-act="unfav">✕</button></div>';
    }).join('');
  }

  document.getElementById('quote-next').addEventListener('click', next);
  favBtn.addEventListener('click', function () {
    if (!current) return;
    if (isFav(current)) favs = favs.filter(function (f) { return key(f) !== key(current); });
    else favs.unshift({ text: current.text, author: current.author });
    save();
    renderQuote(current, false);
    renderFavs();
  });
  document.getElementById('quote-copy').addEventListener('click', function () {
    if (!current) return;
    var str = current.text + ' ' + T('quote.authorPrefix').trim() + current.author;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).catch(function () {});
    }
    var btn = document.getElementById('quote-copy');
    btn.textContent = T('common.copied');
    setTimeout(function () { btn.textContent = T('common.copy'); }, 1500);
  });
  favListEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act="unfav"]');
    if (!btn) return;
    favs.splice(+btn.closest('.quote-fav-item').dataset.i, 1);
    save();
    renderFavs();
    if (current) renderQuote(current, false);
  });

  load();
  renderFavs();
  // 按日期确定"今日一言"（同一天固定）
  var d = new Date();
  var seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  var list = quotes();
  if (list.length) renderQuote(list[seed % list.length], false);
})();
