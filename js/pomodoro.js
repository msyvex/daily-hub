/* 番茄钟：专注/短休息/长休息循环，本地统计 */
(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  var KEY = 'dailyhub-pomodoro-stats';
  var DURATIONS = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
  var LABELS = { focus: T('pomo.focusLabel'), short: T('pomo.shortLabel'), long: T('pomo.longLabel') };
  var mode = 'focus';
  var remain = DURATIONS.focus;
  var running = false;
  var timer = null;
  var completedFocus = 0; // 本轮专注计数，决定长休息

  var timeEl = document.getElementById('pomo-time');
  var labelEl = document.getElementById('pomo-label');
  var startBtn = document.getElementById('pomo-start');
  var resetBtn = document.getElementById('pomo-reset');
  var tipEl = document.getElementById('pomo-tip');
  var countEl = document.getElementById('pomo-count');
  var minutesEl = document.getElementById('pomo-minutes');
  var circleEl = document.getElementById('pomo-circle');
  var modeBtns = document.querySelectorAll('.pomo-mode');

  var stats = { date: '', count: 0, minutes: 0 };
  function loadStats() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      var today = new Date().toDateString();
      if (s && s.date === today) stats = s;
      else stats = { date: today, count: 0, minutes: 0 };
    } catch (e) { stats = { date: new Date().toDateString(), count: 0, minutes: 0 }; }
  }
  function saveStats() {
    try { localStorage.setItem(KEY, JSON.stringify(stats)); } catch (e) {}
  }
  function renderStats() {
    countEl.textContent = stats.count;
    minutesEl.textContent = stats.minutes;
  }

  function fmt(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function render() {
    timeEl.textContent = fmt(remain);
    labelEl.textContent = LABELS[mode];
    document.title = running ? fmt(remain) + ' · ' + LABELS[mode] + ' - DailyHub' : T('pomo.docTitle');
    var total = DURATIONS[mode];
    var pct = ((total - remain) / total) * 360;
    circleEl.style.setProperty('--pomo-deg', pct + 'deg');
  }

  function setMode(m) {
    mode = m;
    remain = DURATIONS[m];
    running = false;
    clearInterval(timer);
    timer = null;
    startBtn.textContent = T('pomo.start');
    modeBtns.forEach(function (b) { b.classList.toggle('active', b.dataset.mode === m); });
    render();
  }

  function beep() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      [0, 0.25, 0.5].forEach(function (delay) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
        g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + delay + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.2);
        o.start(ctx.currentTime + delay);
        o.stop(ctx.currentTime + delay + 0.22);
      });
    } catch (e) {}
  }

  function onComplete() {
    clearInterval(timer);
    running = false;
    beep();
    if (mode === 'focus') {
      stats.count += 1;
      stats.minutes += 25;
      saveStats();
      renderStats();
      completedFocus += 1;
      tipEl.textContent = T('pomo.complete') + (completedFocus % 4 === 0 ? T('pomo.longRest') : T('pomo.shortRest'));
      setMode(completedFocus % 4 === 0 ? 'long' : 'short');
    } else {
      tipEl.textContent = T('pomo.restDone');
      setMode('focus');
    }
    startBtn.textContent = T('pomo.start');
  }

  function toggle() {
    if (running) {
      running = false;
      clearInterval(timer);
      timer = null;
      startBtn.textContent = T('pomo.continue');
      render();
    } else {
      running = true;
      startBtn.textContent = T('pomo.pause');
      var endAt = Date.now() + remain * 1000;
      timer = setInterval(function () {
        remain = Math.max(0, Math.round((endAt - Date.now()) / 1000));
        render();
        if (remain <= 0) onComplete();
      }, 250);
    }
  }

  startBtn.addEventListener('click', toggle);
  resetBtn.addEventListener('click', function () { setMode(mode); tipEl.textContent = T('pomo.tip'); });
  modeBtns.forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.mode); });
  });

  loadStats();
  renderStats();
  render();
})();
