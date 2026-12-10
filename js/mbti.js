(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  var MB = (window.I18n && window.I18n.content('mbti')) || null;

  const QUESTIONS_FALLBACK = [];
  const TYPES_FALLBACK = {};
  const QUESTIONS = MB && MB.questions ? MB.questions : QUESTIONS_FALLBACK;
  const TYPES = MB && MB.types ? MB.types : TYPES_FALLBACK;

  const DIM_LABELS = MB ? MB.dimLabels : { E:'外向 / 内向', S:'实感 / 直觉', T:'思考 / 情感', J:'判断 / 知觉' };
  const PAIRS = [['E', 'I'], ['S', 'N'], ['T', 'F'], ['J', 'P']];

  const intro = document.getElementById('mbti-intro');
  const quiz = document.getElementById('mbti-quiz');
  const result = document.getElementById('mbti-result');
  const qCount = document.getElementById('quiz-count');
  const qDim = document.getElementById('quiz-dim');
  const qFill = document.getElementById('quiz-progress-fill');
  const qTitle = document.getElementById('quiz-question');
  const qOptions = document.getElementById('quiz-options');
  const prevBtn = document.getElementById('quiz-prev');
  const nextBtn = document.getElementById('quiz-next');

  let answers = new Array(QUESTIONS.length).fill(null);
  let current = 0;

  function show(el) {
    [intro, quiz, result].forEach((x) => x.classList.add('hidden'));
    el.classList.remove('hidden');
  }

  function renderQuestion() {
    const item = QUESTIONS[current];
    qCount.textContent = T('mbti.questionCount', { c: current + 1, t: QUESTIONS.length });
    qDim.textContent = DIM_LABELS[item.dim];
    qFill.style.width = `${((current + 1) / QUESTIONS.length) * 100}%`;
    qTitle.textContent = item.q;
    qOptions.innerHTML = `
      <button class="quiz-option ${answers[current] === 'a' ? 'selected' : ''}" data-opt="a"><span class="opt-label">A</span>${item.a}</button>
      <button class="quiz-option ${answers[current] === 'b' ? 'selected' : ''}" data-opt="b"><span class="opt-label">B</span>${item.b}</button>
    `;
    qOptions.querySelectorAll('.quiz-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        answers[current] = btn.dataset.opt;
        qOptions.querySelectorAll('.quiz-option').forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });
    prevBtn.disabled = current === 0;
    nextBtn.textContent = current === QUESTIONS.length - 1 ? T('mbti.viewResult') : T('mbti.next');
  }

  function calcResult() {
    const score = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
    QUESTIONS.forEach((item, i) => {
      const chosen = answers[i];
      if (!chosen) return;
      if (chosen === 'a') score[item.dim] += 1;
      else score[PAIRS.find((p) => p[0] === item.dim)[1]] += 1;
    });
    const code = PAIRS.map(([a, b]) => (score[a] >= score[b] ? a : b)).join('');
    const info = TYPES[code] || TYPES.INFP;
    const barRows = PAIRS.map(([a, b]) => {
      const total = score[a] + score[b] || 1;
      const pct = Math.round((score[a] / total) * 100);
      return `<div class="bar-row"><span class="bar-label">${a}/${b}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div><span class="bar-value">${a} ${pct}%</span></div>`;
    }).join('');

    result.innerHTML = `
      <div class="result-hero">
        <div class="result-code">${code}</div>
        <div class="result-name">${info.name}</div>
        <div class="result-nickname">${info.nickname}</div>
        <p class="result-desc">${info.desc}</p>
      </div>
      <div class="result-bars"><h3>${T('mbti.resultBars')}</h3>${barRows}</div>
      <div class="result-actions">
        <button class="btn btn-primary" id="mbti-again">${T('mbti.again')}</button>
      </div>
    `;
    show(result);
    document.getElementById('mbti-again').addEventListener('click', () => {
      answers = new Array(QUESTIONS.length).fill(null);
      current = 0;
      renderQuestion();
      show(quiz);
    });
  }

  document.getElementById('mbti-start').addEventListener('click', () => {
    renderQuestion();
    show(quiz);
  });

  prevBtn.addEventListener('click', () => {
    if (current > 0) { current--; renderQuestion(); }
  });

  nextBtn.addEventListener('click', () => {
    const unanswered = answers[current] === null;
    if (unanswered) {
      nextBtn.textContent = T('mbti.selectFirst');
      setTimeout(() => { nextBtn.textContent = current === QUESTIONS.length - 1 ? T('mbti.viewResult') : T('mbti.next'); }, 1200);
      return;
    }
    if (current === QUESTIONS.length - 1) calcResult();
    else { current++; renderQuestion(); }
  });
})();
