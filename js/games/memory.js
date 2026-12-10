window.MemoryGame = (function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  const ICONS = ['🍎', '🍊', '🍋', '🍉', '🍇', '🍓', '🍒', '🥝'];
  let deck = [], first = null, second = null, lock = false, matched = 0, moves = 0;
  let boardEl = null, statsEl = null, flipTimer = null;

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function updateStats() {
    if (statsEl) statsEl.innerHTML = `<div>${T('game.steps')} <b>${moves}</b></div><div>${T('game.matched')} <b>${matched} / 8</b></div>`;
  }

  function render() {
    boardEl.innerHTML = deck.map((card, i) => `
      <div class="memory-card ${card.flipped || card.matched ? 'flipped' : ''} ${card.matched ? 'matched' : ''}" data-i="${i}">${card.icon}</div>
    `).join('');
    boardEl.querySelectorAll('.memory-card').forEach((el) => {
      el.addEventListener('click', () => flip(+el.dataset.i));
    });
    updateStats();
  }

  function flip(i) {
    if (lock || matched >= 8) return;
    const card = deck[i];
    if (card.flipped || card.matched) return;
    card.flipped = true;
    if (!first) { first = card; render(); return; }
    second = card;
    moves++;
    lock = true;
    render();
    if (first.icon === second.icon) {
      first.matched = second.matched = true;
      matched++;
      first = second = null;
      lock = false;
      render();
      if (matched === 8) setTimeout(() => alert(T('game.memoryWin', { m: moves })), 100);
    } else {
      flipTimer = setTimeout(() => {
        first.flipped = false;
        second.flipped = false;
        first = second = null;
        lock = false;
        render();
      }, 800);
    }
  }

  function reset() {
    clearTimeout(flipTimer);
    deck = shuffle(ICONS.concat(ICONS)).map((icon) => ({ icon, flipped: false, matched: false }));
    first = second = null; lock = false; matched = 0; moves = 0;
    render();
  }

  return {
    mount(container, stats) {
      statsEl = stats;
      container.innerHTML = `
        <div class="memory-wrap">
          <div class="g2048-header">
            <button class="btn btn-ghost" id="memory-new">${T('common.newGame')}</button>
            <p class="game-hint">${T('game.memoryHint')} · 8</p>
          </div>
          <div class="memory-board" id="memory-board"></div>
        </div>`;
      boardEl = document.getElementById('memory-board');
      document.getElementById('memory-new').addEventListener('click', reset);
      reset();
    },
    destroy() { clearTimeout(flipTimer); }
  };
})();
