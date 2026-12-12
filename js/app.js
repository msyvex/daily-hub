(function () {
  const navItems = document.querySelectorAll('.nav-item');
  const pages = document.querySelectorAll('.page');

  navItems.forEach((item) => {
    item.addEventListener('click', () => {
      navItems.forEach((n) => n.classList.remove('active'));
      pages.forEach((p) => p.classList.remove('active'));
      item.classList.add('active');
      const target = document.getElementById('page-' + item.dataset.page);
      if (target) target.classList.add('active');
    });
  });

  // 侧边栏日期（跟随语言与地区）
  function updateDate() {
    const now = new Date();
    const loc = window.I18n ? window.I18n.locale() : 'zh-CN';
    try {
      document.getElementById('side-date').textContent = new Intl.DateTimeFormat(loc, { month: 'numeric', day: 'numeric' }).format(now);
      document.getElementById('side-weekday').textContent = new Intl.DateTimeFormat(loc, { weekday: 'long' }).format(now);
    } catch (e) {
      const weeks = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
      document.getElementById('side-date').textContent = `${now.getMonth() + 1}月${now.getDate()}日`;
      document.getElementById('side-weekday').textContent = weeks[now.getDay()];
    }
  }
  updateDate();

  // 支持通过 #模块名 直接打开对应模块
  const allPages = ['news', 'weather', 'todo', 'pomodoro', 'habits', 'finance', 'quote', 'countdown', 'decision', 'calendar', 'notes', 'calculator', 'password', 'clock', 'games', 'mbti'];
  const initial = location.hash.replace('#', '');
  if (allPages.includes(initial)) {
    navItems.forEach((n) => n.classList.toggle('active', n.dataset.page === initial));
    pages.forEach((p) => p.classList.remove('active'));
    const target = document.getElementById('page-' + initial);
    if (target) target.classList.add('active');
  }

  // 主题：三态（跟随系统 / 浅色 / 深色），默认跟随系统，双端一致
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');
  const themeLabel = document.getElementById('theme-label');
  const THEME_KEY = 'dailyhub-theme';

  // 读取系统当前主题：优先原生桥接返回值，否则用媒体查询
  function detectSystemTheme() {
    // 原生桥接（Electron / Android）同步返回
    if (window.electronAPI && window.electronAPI.getSystemThemeSync) {
      try {
        const t = window.electronAPI.getSystemThemeSync();
        if (t === 'light' || t === 'dark') return t;
      } catch (e) {}
    }
    if (window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    return 'dark';
  }

  function applyTheme(mode) {
    const actual = mode === 'system' ? detectSystemTheme() : mode;
    document.documentElement.setAttribute('data-theme', actual);
    document.documentElement.setAttribute('data-theme-mode', mode);
    const icon = mode === 'system' ? '🖥️' : (actual === 'light' ? '🌙' : '☀️');
    const labelKey = mode === 'system' ? 'common.theme.system'
      : (actual === 'light' ? 'common.theme.dark' : 'common.theme.light');
    const fallback = mode === 'system' ? '跟随系统' : (actual === 'light' ? '深色模式' : '浅色模式');
    themeIcon.textContent = icon;
    themeLabel.textContent = window.I18n ? window.I18n.t(labelKey) : fallback;
    if (themeToggle) themeToggle.title = window.I18n ? window.I18n.t('common.theme.title') : '切换主题';
  }

  let themeMode = 'system';
  try {
    const savedMode = localStorage.getItem(THEME_KEY);
    if (savedMode === 'system' || savedMode === 'light' || savedMode === 'dark') themeMode = savedMode;
    else if (savedMode === 'auto' || !savedMode) themeMode = 'system';
  } catch (e) {}
  applyTheme(themeMode);

  themeToggle.addEventListener('click', () => {
    const order = ['system', 'light', 'dark'];
    themeMode = order[(order.indexOf(themeMode) + 1) % order.length];
    try { localStorage.setItem(THEME_KEY, themeMode); } catch (e) {}
    applyTheme(themeMode);
  });

  // 系统主题实时变化：仅在"跟随系统"模式下响应，两端一致
  function onSystemThemeChange() {
    if (themeMode === 'system') applyTheme('system');
  }
  if (window.matchMedia) {
    try {
      const mq = window.matchMedia('(prefers-color-scheme: light)');
      if (mq.addEventListener) mq.addEventListener('change', onSystemThemeChange);
      else if (mq.addListener) mq.addListener(onSystemThemeChange);
    } catch (e) {}
  }
  // 原生桥接回调（Electron 通过 IPC、Android 通过 onConfigurationChanged）
  window._dhSystemThemeChanged = onSystemThemeChange;

  // 侧边栏收缩
  const appShell = document.querySelector('.app-shell');
  const collapseBtn = document.getElementById('sidebar-collapse');
  function applyCollapsed(collapsed) {
    appShell.classList.toggle('sidebar-collapsed', collapsed);
    collapseBtn.textContent = collapsed ? '»' : '«';
    collapseBtn.title = window.I18n ? window.I18n.t(collapsed ? 'common.expand' : 'common.collapse') : (collapsed ? '展开侧边栏' : '收缩侧边栏');
    try { localStorage.setItem('dailyhub-sidebar-collapsed', collapsed ? '1' : '0'); } catch (e) {}
  }
  let collapsed = false;
  try { collapsed = localStorage.getItem('dailyhub-sidebar-collapsed') === '1'; } catch (e) {}
  applyCollapsed(collapsed);
  collapseBtn.addEventListener('click', () => {
    applyCollapsed(!appShell.classList.contains('sidebar-collapsed'));
  });

  // 版本号：桌面端走 IPC 读取 package.json，浏览器/APK 用统一的 version.js
  const versionEl = document.getElementById('app-version');
  if (window.DAILYHUB_VERSION) versionEl.textContent = 'v' + window.DAILYHUB_VERSION;
  if (window.electronAPI && window.electronAPI.getAppVersion) {
    window.electronAPI.getAppVersion().then((v) => {
      versionEl.textContent = 'v' + v;
    }).catch(() => {});
  }

  // 语言切换器
  if (window.I18n) {
    const I18n = window.I18n;
    const currentLabel = document.getElementById('lang-current-label');
    const langBtn = document.getElementById('lang-current');
    const langMenu = document.getElementById('lang-menu');
    if (langBtn && langMenu) {
      function renderCurrent() {
        const meta = I18n.langs.find((l) => l.code === I18n.lang());
        if (currentLabel && meta) currentLabel.textContent = meta.label;
      }
      renderCurrent();
      langMenu.innerHTML = I18n.langs.map((l) =>
        `<button class="lang-option${l.code === I18n.lang() ? ' active' : ''}" data-code="${l.code}">${l.label}</button>`
      ).join('');
      langBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        langMenu.classList.toggle('hidden');
      });
      document.addEventListener('click', (e) => {
        if (!langMenu.contains(e.target) && e.target !== langBtn) langMenu.classList.add('hidden');
      });
      langMenu.addEventListener('click', (e) => {
        const opt = e.target.closest('.lang-option');
        if (!opt) return;
        if (opt.dataset.code !== I18n.lang()) I18n.setLang(opt.dataset.code);
        else langMenu.classList.add('hidden');
      });
    }
  }

  // 语言切换后恢复滚动位置
  try {
    const mainScroll = sessionStorage.getItem('dailyhub-main-scroll');
    if (mainScroll != null) {
      const main = document.querySelector('.main');
      if (main) main.scrollTop = Number(mainScroll) || 0;
      sessionStorage.removeItem('dailyhub-main-scroll');
    }
  } catch (e) {}
})();
