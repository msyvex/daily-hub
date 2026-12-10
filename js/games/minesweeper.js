window.MinesGame = (function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  const ROWS = 9, COLS = 9, MINES = 10;
  let mines = [], revealed = [], flagged = [], over = false, firstClick = true;
  let boardEl = null, statsEl = null, timer = null, seconds = 0;

  function key(r, c) { return r + ',' + c; }

  function genMines(safeR, safeC) {
    mines = new Set();
    while (mines.size < MINES) {
      const r = Math.floor(Math.random() * ROWS), c = Math.floor(Math.random() * COLS);
      if ((r === safeR && c === safeC) || mines.has(key(r, c))) continue;
      // 首点周围也尽量安全
      if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
      mines.add(key(r, c));
    }
  }

  function neighbors(r, c) {
    const out = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) out.push([nr, nc]);
    }
    return out;
  }

  function countMines(r, c) { return neighbors(r, c).filter(([nr, nc]) => mines.has(key(nr, nc))).length; }

  function updateStats() {
    if (statsEl) statsEl.innerHTML = `<div>${T('game.minesLeft')} <b>${MINES - flagged.size}</b></div><div>${T('game.time')} <b>${seconds}s</b></div>`;
  }

  function render() {
    let html = '';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const k = key(r, c);
      const isRevealed = revealed.has(k), isFlagged = flagged.has(k);
      let cls = 'mines-cell', text = '';
      if (isRevealed) {
        cls += ' revealed';
        if (mines.has(k)) { cls += ' mine'; text = '💥'; }
        else { const n = countMines(r, c); if (n) { cls += ' n' + n; text = n; } }
      } else if (isFlagged) {
        cls += ' flag'; text = '🚩';
      } else if (over && mines.has(k)) {
        cls += ' revealed'; text = '💣';
      }
      html += `<div class="${cls}" data-r="${r}" data-c="${c}">${text}</div>`;
    }
    boardEl.innerHTML = html;
    boardEl.querySelectorAll('.mines-cell').forEach((cell) => {
      cell.addEventListener('click', () => handleClick(+cell.dataset.r, +cell.dataset.c));
      cell.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        handleFlag(+cell.dataset.r, +cell.dataset.c);
      });
    });
    updateStats();
  }

  function handleClick(r, c) {
    if (over) return;
    const k = key(r, c);
    if (revealed.has(k) || flagged.has(k)) return;
    if (firstClick) {
      genMines(r, c);
      firstClick = false;
      timer = setInterval(() => { seconds++; updateStats(); }, 1000);
    }
    if (mines.has(k)) { lose(); return; }
    revealArea(r, c);
    if (revealed.size === ROWS * COLS - MINES) win();
    render();
  }

  function revealArea(sr, sc) {
    const queue = [[sr, sc]];
    const seen = new Set();
    while (queue.length) {
      const [r, c] = queue.shift();
      const k = key(r, c);
      if (seen.has(k) || revealed.has(k) || mines.has(k)) continue;
      seen.add(k);
      revealed.add(k);
      if (countMines(r, c) === 0) neighbors(r, c).forEach(([nr, nc]) => queue.push([nr, nc]));
    }
  }

  function handleFlag(r, c) {
    if (over) return;
    const k = key(r, c);
    if (revealed.has(k)) return;
    if (flagged.has(k)) flagged.delete(k); else flagged.add(k);
    render();
  }

  function lose() {
    over = true;
    clearInterval(timer);
    render();
    setTimeout(() => alert(T('game.mineLose')), 50);
  }

  function win() {
    over = true;
    clearInterval(timer);
    render();
    setTimeout(() => alert(T('game.mineWin', { s: seconds })), 50);
  }

  function reset() {
    mines = new Set(); revealed = new Set(); flagged = new Set();
    over = false; firstClick = true; seconds = 0;
    clearInterval(timer);
    render();
  }

  return {
    mount(container, stats) {
      statsEl = stats;
      container.innerHTML = `
        <div class="mines-wrap">
          <div class="g2048-header">
            <button class="btn btn-ghost" id="mines-new">${T('common.newGame')}</button>
            <p class="game-hint">${T('game.minesHint')}</p>
          </div>
          <div class="mines-board" id="mines-board" style="grid-template-columns:repeat(${COLS},30px)"></div>
        </div>`;
      boardEl = document.getElementById('mines-board');
      document.getElementById('mines-new').addEventListener('click', reset);
      reset();
    },
    destroy() { clearInterval(timer); }
  };
})();
