(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };

  const GAMES = {
    snake: { obj: window.SnakeGame, title: T('game.snake') },
    '2048': { obj: window.Game2048, title: '2048' },
    minesweeper: { obj: window.MinesGame, title: T('game.mines') },
    memory: { obj: window.MemoryGame, title: T('game.memory') }
  };

  const hub = document.getElementById('game-hub');
  const stage = document.getElementById('game-stage');
  const content = document.getElementById('game-content');
  const stats = document.getElementById('game-stats');
  const title = document.getElementById('game-title');
  let current = null;

  document.querySelectorAll('.game-card').forEach((card) => {
    card.addEventListener('click', () => {
      const key = card.dataset.game;
      const game = GAMES[key];
      if (!game || !game.obj) return;
      if (current && current.destroy) current.destroy();
      current = game.obj;
      hub.classList.add('hidden');
      stage.classList.remove('hidden');
      title.textContent = game.title;
      stats.innerHTML = '';
      content.innerHTML = '';
      current.mount(content, stats);
    });
  });

  function exitToHub() {
    if (!current) return;
    current.destroy && current.destroy();
    current = null;
    stage.classList.add('hidden');
    hub.classList.remove('hidden');
    content.innerHTML = '';
    stats.innerHTML = '';
  }

  document.getElementById('game-back').addEventListener('click', exitToHub);

  // 离开游戏页时清理键盘监听与定时器
  document.querySelectorAll('.nav-item').forEach((item) => {
    if (item.dataset.page === 'games') return;
    item.addEventListener('click', exitToHub);
  });
})();
