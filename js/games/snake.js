window.SnakeGame = (function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  const GRID = 20, CELL = 20;
  let timer = null, ctx = null, canvas = null, overlay = null, statsEl = null;
  let snake = [], food = null, dir = { x: 1, y: 0 }, nextDir = { x: 1, y: 0 };
  let score = 0, running = false, paused = false, alive = true, keyHandler = null;
  let touchControls = null;

  function randomFood() {
    let pos;
    do {
      pos = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
    } while (snake.some((s) => s.x === pos.x && s.y === pos.y));
    return pos;
  }

  function updateStats() {
    if (statsEl) statsEl.innerHTML = `<div>${T('game.score')} <b>${score}</b></div><div>${T('game.length')} <b>${snake.length}</b></div>`;
  }

  function draw() {
    ctx.fillStyle = '#0c1629';
    ctx.fillRect(0, 0, GRID * CELL, GRID * CELL);
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID; i++) {
      ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, GRID * CELL); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(GRID * CELL, i * CELL); ctx.stroke();
    }
    if (food) {
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL / 2 - 2, 0, Math.PI * 2);
      ctx.fill();
    }
    snake.forEach((seg, i) => {
      ctx.fillStyle = i === 0 ? '#38bdf8' : `hsl(${(190 + i * 4) % 360}, 75%, ${45 + (i % 3) * 5}%)`;
      const pad = i === 0 ? 1 : 2;
      ctx.fillRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2);
    });
    if (paused) {
      ctx.fillStyle = 'rgba(11,17,32,0.7)';
      ctx.fillRect(0, 0, GRID * CELL, GRID * CELL);
      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(T('game.paused'), GRID * CELL / 2, GRID * CELL / 2);
    }
  }

  function speed() { return Math.max(70, 150 - Math.floor(score / 10) * 8); }

  function tick() {
    if (!alive || paused) return;
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    const hitWall = head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID;
    const hitSelf = snake.some((s) => s.x === head.x && s.y === head.y);
    if (hitWall || hitSelf) { endGame(); return; }
    snake.unshift(head);
    if (food && head.x === food.x && head.y === food.y) {
      score += 10;
      food = randomFood();
      updateStats();
      clearInterval(timer);
      timer = setInterval(tick, speed());
    } else {
      snake.pop();
    }
    draw();
  }

  function endGame() {
    alive = false;
    clearInterval(timer);
    timer = null;
    overlay.innerHTML = `<div><h3>${T('game.over')}</h3><p style="color:var(--muted);margin-bottom:16px">${T('game.scoreThis')}${score}</p><button class="btn btn-primary" id="snake-restart">${T('game.playAgain')}</button></div>`;
    overlay.classList.remove('hidden');
    document.getElementById('snake-restart').addEventListener('click', start);
  }

  function onKey(e) {
    const map = {
      ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
      w: { x: 0, y: -1 }, s: { x: 0, y: 1 }, a: { x: -1, y: 0 }, d: { x: 1, y: 0 },
      W: { x: 0, y: -1 }, S: { x: 0, y: 1 }, A: { x: -1, y: 0 }, D: { x: 1, y: 0 }
    };
    if (map[e.key]) {
      e.preventDefault();
      const nd = map[e.key];
      if (nd.x !== -dir.x || nd.y !== -dir.y) nextDir = nd;
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (alive) { paused = !paused; draw(); }
    }
  }

  function start() {
    clearInterval(timer);
    snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
    dir = { x: 1, y: 0 }; nextDir = { x: 1, y: 0 };
    score = 0; alive = true; paused = false;
    food = randomFood();
    overlay.classList.add('hidden');
    updateStats();
    draw();
    timer = setInterval(tick, speed());
  }

  return {
    mount(container, stats) {
      statsEl = stats;
      container.innerHTML = `
        <div class="snake-wrap">
          <div class="snake-stage" style="position:relative">
            <canvas id="snake-canvas" width="400" height="400"></canvas>
            <div class="game-overlay hidden" id="snake-overlay"></div>
          </div>
          <p class="game-hint">${T('game.snakeHint')}</p>
          <div class="touch-controls-host" id="snake-touch-host"></div>
          <button class="btn btn-ghost" id="snake-restart-top">${T('common.restart')}</button>
        </div>`;
      canvas = document.getElementById('snake-canvas');
      ctx = canvas.getContext('2d');
      overlay = document.getElementById('snake-overlay');
      document.getElementById('snake-restart-top').addEventListener('click', start);
      keyHandler = onKey;
      window.addEventListener('keydown', keyHandler);

      // 移动端控制：方向键 / 摇杆 / 滑动
      if (window.MobileControls) {
        touchControls = window.MobileControls.create(
          document.getElementById('snake-touch-host'), canvas, (dir) => {
            const map = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
            const d = map[dir];
            if (!d) return;
            // 禁止 180° 掉头
            if (d[0] !== -dir.x && d[1] !== -dir.y) {
              nextDir = { x: d[0], y: d[1] };
            }
            if (paused && alive) { paused = false; draw(); }
          }
        );
      }
      start();
    },
    destroy() {
      clearInterval(timer);
      if (keyHandler) window.removeEventListener('keydown', keyHandler);
      keyHandler = null;
      if (touchControls) { touchControls.destroy(); touchControls = null; }
      running = false;
    }
  };
})();
