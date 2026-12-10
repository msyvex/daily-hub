/* 记账本：收支记录、分类统计、月度汇总，本地持久化 */
(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  var KEY = 'dailyhub-finance';
  var CATS = {
    expense: (window.I18n ? window.I18n.t('finance.cat.expense') : ['餐饮','交通','购物','居住','娱乐','医疗','教育','其他']),
    income: (window.I18n ? window.I18n.t('finance.cat.income') : ['工资','奖金','兼职','理财','红包','其他'])
  };
  var type = 'expense';
  var records = [];
  var curMonth = '';

  var typeBtns = document.querySelectorAll('.fin-type-btn');
  var amountEl = document.getElementById('fin-amount');
  var catEl = document.getElementById('fin-category');
  var noteEl = document.getElementById('fin-note');
  var dateEl = document.getElementById('fin-date');
  var addBtn = document.getElementById('fin-add');
  var monthEl = document.getElementById('finance-month');
  var summaryEl = document.getElementById('finance-summary');
  var chartEl = document.getElementById('finance-chart');
  var listEl = document.getElementById('finance-list');

  function load() {
    try { records = JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { records = []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(records)); } catch (e) {} }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) { return '¥' + Number(n).toFixed(2); }
  function monthKey(dateStr) { return String(dateStr).slice(0, 7); }

  function renderCats() {
    catEl.innerHTML = CATS[type].map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');
  }
  function renderMonths() {
    var months = {};
    records.forEach(function (r) { months[monthKey(r.date)] = true; });
    var keys = Object.keys(months).sort().reverse();
    var now = new Date();
    var cur = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    if (keys.indexOf(cur) < 0) keys.unshift(cur);
    if (curMonth && keys.indexOf(curMonth) < 0) keys.push(curMonth);
    if (!curMonth) curMonth = cur;
    monthEl.innerHTML = keys.map(function (k) {
      return '<option value="' + k + '"' + (k === curMonth ? ' selected' : '') + '>' + T('finance.monthFmt', { y: k.slice(0,4), m: k.slice(5,7) }) + '</option>';
    }).join('');
  }

  function render() {
    var list = records.filter(function (r) { return monthKey(r.date) === curMonth; })
      .sort(function (a, b) { return (b.date + b.id).localeCompare(a.date + a.id); });

    var income = 0, expense = 0;
    var catTotals = {};
    list.forEach(function (r) {
      if (r.type === 'income') income += r.amount;
      else {
        expense += r.amount;
        catTotals[r.category] = (catTotals[r.category] || 0) + r.amount;
      }
    });
    var balance = income - expense;

    summaryEl.innerHTML =
      '<div class="fin-sum-card income"><span>'+T('finance.monthIncome')+'</span><strong>' + money(income) + '</strong></div>' +
      '<div class="fin-sum-card expense"><span>'+T('finance.monthExpense')+'</span><strong>' + money(expense) + '</strong></div>' +
      '<div class="fin-sum-card balance"><span>'+T('finance.balance')+'</span><strong>' + money(balance) + '</strong></div>';

    // 分类条形图
    var catArr = Object.keys(catTotals).map(function (k) { return { name: k, value: catTotals[k] }; })
      .sort(function (a, b) { return b.value - a.value; });
    if (!catArr.length) {
      chartEl.innerHTML = '<div class="fin-chart-empty">'+T('finance.noExpense')+'</div>';
    } else {
      var max = catArr[0].value;
      chartEl.innerHTML = '<div class="fin-chart-title">'+T('finance.expenseCats')+'</div>' + catArr.map(function (c) {
        var pct = Math.max(4, (c.value / max) * 100);
        return '<div class="fin-bar-row"><span class="fin-bar-name">' + esc(c.name) + '</span>' +
          '<div class="fin-bar-track"><div class="fin-bar-fill" style="width:' + pct + '%"></div></div>' +
          '<span class="fin-bar-val">' + money(c.value) + '</span></div>';
      }).join('');
    }

    if (!list.length) {
      listEl.innerHTML = '<div class="empty-state"><div class="empty-icon">💰</div><p>'+T('finance.noRecord')+'</p></div>';
      return;
    }
    listEl.innerHTML = list.map(function (r) {
      var sign = r.type === 'income' ? '+' : '-';
      var cls = r.type === 'income' ? 'income' : 'expense';
      return '<li class="fin-item" data-id="' + r.id + '">' +
        '<span class="fin-cat-badge ' + cls + '">' + esc(r.category) + '</span>' +
        '<div class="fin-info"><strong>' + (r.note ? esc(r.note) : esc(r.category)) + '</strong>' +
        '<span>' + esc(r.date) + '</span></div>' +
        '<span class="fin-amount ' + cls + '">' + sign + money(r.amount) + '</span>' +
        '<button class="todo-del" data-act="delete" aria-label="'+T('finance.deleteAria')+'">✕</button>' +
        '</li>';
    }).join('');
  }

  function add() {
    var amount = parseFloat(amountEl.value);
    if (!isFinite(amount) || amount <= 0) return;
    var date = dateEl.value || new Date().toISOString().slice(0, 10);
    records.push({
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      type: type,
      amount: amount,
      category: catEl.value,
      note: noteEl.value.trim(),
      date: date
    });
    amountEl.value = '';
    noteEl.value = '';
    curMonth = monthKey(date);
    save();
    renderMonths();
    render();
  }

  typeBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      type = b.dataset.type;
      typeBtns.forEach(function (x) { x.classList.toggle('active', x === b); });
      renderCats();
    });
  });
  addBtn.addEventListener('click', add);
  amountEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
  noteEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
  monthEl.addEventListener('change', function () { curMonth = monthEl.value; render(); });
  listEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act="delete"]');
    if (!btn) return;
    var id = btn.closest('.fin-item').dataset.id;
    records = records.filter(function (r) { return r.id !== id; });
    save();
    render();
  });

  load();
  dateEl.value = new Date().toISOString().slice(0, 10);
  renderCats();
  renderMonths();
  render();
})();
