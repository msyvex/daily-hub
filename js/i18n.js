/* DailyHub 国际化核心：语言检测 / 切换 / 持久化 / 静态文案注入 */
(function () {
  'use strict';

  var LANGS = [
    { code: 'zh-CN', label: '简体中文', short: '中' },
    { code: 'en', label: 'English', short: 'EN' },
    { code: 'zh-TW', label: '繁體中文', short: '繁' },
    { code: 'ja', label: '日本語', short: '日' },
    { code: 'ko', label: '한국어', short: '한' }
  ];
  var STORE_KEY = 'dailyhub-lang';
  var current = 'zh-CN';
  var packs = window.I18N_PACKS || {};

  function normalize(code) {
    if (!code) return 'zh-CN';
    var c = String(code).toLowerCase().replace('_', '-');
    if (c === 'zh-cn' || c === 'zh-hans' || c === 'zh') return 'zh-CN';
    if (c === 'zh-tw' || c === 'zh-hk' || c === 'zh-hant') return 'zh-TW';
    if (c.indexOf('en') === 0) return 'en';
    if (c.indexOf('ja') === 0) return 'ja';
    if (c.indexOf('ko') === 0) return 'ko';
    return 'zh-CN';
  }

  function detect() {
    var saved = null;
    try { saved = localStorage.getItem(STORE_KEY); } catch (e) {}
    if (saved && packs[saved]) return saved;
    var nav = navigator.language || (navigator.userLanguage || '');
    return normalize(nav);
  }

  function pack(lang) { return packs[lang] || packs['zh-CN'] || {}; }
  function ui(lang) { return pack(lang).ui || {}; }

  function t(key, vars) {
    var table = ui(current);
    var val = table[key];
    if (val == null) val = (packs['zh-CN'] && packs['zh-CN'].ui && packs['zh-CN'].ui[key]);
    if (val == null) return key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        val = String(val).split('{' + k + '}').join(vars[k]);
      });
    }
    return val;
  }

  function content(name) {
    var p = pack(current);
    var fallback = (packs['zh-CN'] || {}).content || {};
    return (p.content && p.content[name]) || fallback[name];
  }

  function locale() {
    return current === 'zh-CN' ? 'zh-CN' : current === 'zh-TW' ? 'zh-TW' : current === 'ja' ? 'ja-JP' : current === 'ko' ? 'ko-KR' : 'en-US';
  }

  /* 将静态 HTML 中文案替换为当前语言 */
  function applyStatic(root) {
    var scope = root || document;
    scope.querySelectorAll('[data-i18n]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n'));
      if (v) el.textContent = v;
    });
    scope.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n-ph'));
      if (v) el.setAttribute('placeholder', v);
    });
    scope.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n-title'));
      if (v) el.setAttribute('title', v);
    });
    scope.querySelectorAll('[data-i18n-opt]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n-opt'));
      if (v) el.textContent = v;
    });
    document.documentElement.setAttribute('lang', current);
  }

  function setLang(code) {
    code = normalize(code);
    if (!packs[code]) code = 'zh-CN';
    current = code;
    try { localStorage.setItem(STORE_KEY, code); } catch (e) {}
    // 保存滚动位置，重载后恢复
    try { sessionStorage.setItem('dailyhub-scroll', String(window.scrollY || 0)); } catch (e) {}
    var main = document.querySelector('.main');
    if (main) { try { sessionStorage.setItem('dailyhub-main-scroll', String(main.scrollTop)); } catch (e) {} }
    window.location.reload();
  }

  current = detect();

  window.I18n = {
    t: t,
    content: content,
    lang: function () { return current; },
    locale: locale,
    langs: LANGS,
    setLang: setLang,
    applyStatic: applyStatic,
    hasPack: function (code) { return !!packs[code]; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { applyStatic(); });
  } else {
    applyStatic();
  }
})();
