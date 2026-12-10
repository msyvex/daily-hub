/* 决策助手：抛硬币、掷骰子、随机选择，纯前端 */
(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  var coinEl = document.getElementById('coin');
  var diceEl = document.getElementById('dice');
  var choiceInput = document.getElementById('choice-input');
  var choiceResult = document.getElementById('choice-result');
  var DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

  function flipCoin() {
    coinEl.classList.add('spinning');
    var n = 8 + Math.floor(Math.random() * 6);
    var i = 0;
    var timer = setInterval(function () {
      coinEl.textContent = Math.random() < 0.5 ? T('decision.heads') : T('decision.tails');
      i++;
      if (i >= n) {
        clearInterval(timer);
        var result = Math.random() < 0.5 ? T('decision.heads') : T('decision.tails');
        coinEl.textContent = result;
        coinEl.className = 'coin ' + (result === T('decision.heads') ? 'heads' : 'tails');
      }
    }, 70);
  }
  function rollDice() {
    diceEl.classList.add('spinning');
    var n = 10 + Math.floor(Math.random() * 6);
    var i = 0;
    var timer = setInterval(function () {
      diceEl.textContent = DICE_FACES[Math.floor(Math.random() * 6)];
      i++;
      if (i >= n) {
        clearInterval(timer);
        var r = Math.floor(Math.random() * 6);
        diceEl.textContent = DICE_FACES[r];
        diceEl.className = 'dice';
        diceEl.dataset.value = r + 1;
      }
    }, 60);
  }
  function pickChoice() {
    var lines = choiceInput.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!lines.length) {
      choiceResult.innerHTML = '<span class="choice-empty">'+T('decision.pickEmpty')+'</span>';
      return;
    }
    choiceResult.innerHTML = '<span class="choice-picking">'+T('decision.picking')+'</span>';
    var n = 12, i = 0;
    var timer = setInterval(function () {
      choiceResult.textContent = lines[Math.floor(Math.random() * lines.length)];
      i++;
      if (i >= n) {
        clearInterval(timer);
        var picked = lines[Math.floor(Math.random() * lines.length)];
        choiceResult.innerHTML = T('decision.picked') + '<strong>' + escapeHtml(picked) + '</strong>';
      }
    }, 70);
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  document.getElementById('coin-flip').addEventListener('click', flipCoin);
  document.getElementById('dice-roll').addEventListener('click', rollDice);
  document.getElementById('choice-pick').addEventListener('click', pickChoice);
})();
