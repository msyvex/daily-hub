window.Game2048 = (function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  let board = [], score = 0, keyHandler = null, boardEl = null, statsEl = null, won = false;
  let touchControls = null;

  function newBoard() {
    board = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    score = 0; won = false;
    addRandom(); addRandom();
    render();
  }

  function addRandom() {
    const empty = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!board[r][c]) empty.push([r, c]);
    if (!empty.length) return;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    board[r][c] = Math.random() < 0.9 ? 2 : 4;
  }

  function pos(dir, i, j) {
    if (dir === 'left') return [i, j];
    if (dir === 'right') return [i, 3 - j];
    if (dir === 'up') return [j, i];
    return [3 - j, i]; // down
  }

  function move(dir) {
    let changed = false;
    for (let i = 0; i < 4; i++) {
      const line = [];
      for (let j = 0; j < 4; j++) {
        const [r, c] = pos(dir, i, j);
        if (board[r][c]) line.push(board[r][c]);
      }
      const merged = [];
      for (let k = 0; k < line.length; k++) {
        if (k + 1 < line.length && line[k] === line[k + 1]) {
          merged.push(line[k] * 2);
          score += line[k] * 2;
          k++;
          changed = true;
        } else {
          merged.push(line[k]);
        }
      }
      while (merged.length < 4) merged.push(0);
      for (let j = 0; j < 4; j++) {
        const [r, c] = pos(dir, i, j);
        if (board[r][c] !== merged[j]) changed = true;
        board[r][c] = merged[j];
      }
    }
    if (changed) {
      addRandom();
      render();
      checkState();
    }
  }

  function canMove() {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      if (!board[r][c]) return true;
      if (r < 3 && board[r][c] === board[r + 1][c]) return true;
      if (c < 3 && board[r][c] === board[r][c + 1]) return true;
    }
    return false;
  }

  function checkState() {
    const max = Math.max(...board.flat());
    if (max >= 2048 && !won) {
      won = true;
      showOverlay(T('game.win2048'), T('game.challengeMore'));
    } else if (!canMove()) {
      showOverlay(T('game.over'), T('game.finalScore', { s: score }));
    }
  }

  function showOverlay(title, sub) {
    let ov = document.getElementById('g2048-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'g2048-overlay';
      ov.className = 'game-overlay';
      ov.style.position = 'absolute';
      ov.style.inset = '0';
      ov.style.borderRadius = '10px';
      boardEl.parentElement.appendChild(ov);
    }
    ov.innerHTML = `<div><h3>${title}</h3><p style="color:var(--muted);margin-bottom:16px">${sub}</p><button class="btn btn-primary" id="g2048-again">${T('game.continueRestart')}</button></div>`;
    ov.classList.remove('hidden');
    document.getElementById('g2048-again').onclick = () => { ov.classList.add('hidden'); newBoard(); };
  }

  function render() {
    boardEl.innerHTML = board.flat().map((v) => `<div class="g2048-cell" data-v="${v}">${v || ''}</div>`).join('');
    if (statsEl) statsEl.innerHTML = `<div>${T('game.score')} <b>${score}</b></div><div>${T('game.max')} <b>${Math.max(...board.flat())}</b></div>`;
  }

  function onKey(e) {
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
    if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
  }

  return {
    mount(container, stats) {
      statsEl = stats;
      container.innerHTML = `
        <div class="g2048-wrap">
          <div class="g2048-header">
            <button class="btn btn-ghost" id="g2048-new">${T('common.newGame')}</button>
            <p class="game-hint">${T('game.2048Hint')}</p>
          </div>
          <div class="snake-stage" style="position:relative"><div class="g2048-board" id="g2048-board"></div></div>
          <div class="touch-controls-host" id="g2048-touch-host"></div>
        </div>`;
      boardEl = document.getElementById('g2048-board');
      document.getElementById('g2048-new').addEventListener('click', newBoard);
      keyHandler = onKey;
      window.addEventListener('keydown', keyHandler);

      if (window.MobileControls) {
        touchControls = window.MobileControls.create(
          document.getElementById('g2048-touch-host'), boardEl, (dir) => move(dir)
        );
      }
      newBoard();
    },
    destroy() {
      if (keyHandler) window.removeEventListener('keydown', keyHandler);
      keyHandler = null;
      if (touchControls) { touchControls.destroy(); touchControls = null; }
    }
  };
})();
