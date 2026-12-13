(function () {
  'use strict';
  const T = (k, v) => (window.I18n ? window.I18n.t(k, v) : k);

  const listEl = document.getElementById('news-list');
  const noticeEl = document.getElementById('news-notice');
  const tabs = document.querySelectorAll('#news-tabs .tab');
  const refreshBtn = document.getElementById('news-refresh');
  const modal = document.getElementById('news-modal');
  const modalBody = document.getElementById('news-modal-body');

  let currentSource = 'zhihu';

  // 浏览器直接打开（非 Electron）时的降级内容
  const FALLBACK_NEWS = [
    { id: 'demo-1', title: T('fb1.title'), desc: T('fb1.desc'), url: '', image: '', source: 'DailyHub', tag: T('fb.tag.tip'), time: T('fb.time') },
    { id: 'demo-2', title: T('fb2.title'), desc: T('fb2.desc'), url: '', image: '', source: 'DailyHub', tag: T('fb.tag.func'), time: T('fb.time') },
    { id: 'demo-3', title: T('fb3.title'), desc: T('fb3.desc'), url: '', image: '', source: 'DailyHub', tag: T('fb.tag.func'), time: T('fb.time') },
    { id: 'demo-4', title: T('fb4.title'), desc: T('fb4.desc'), url: '', image: '', source: 'DailyHub', tag: T('fb.tag.func'), time: T('fb.time') }
  ];

  function showNotice(msg) {
    if (!msg) {
      noticeEl.classList.remove('show');
      noticeEl.textContent = '';
      return;
    }
    noticeEl.textContent = msg;
    noticeEl.classList.add('show');
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function render(items) {
    if (!items || !items.length) {
      listEl.innerHTML = '<div class="empty-state"><div style="font-size:40px">📭</div><p>' + T('news.empty') + '</p></div>';
      return;
    }
    listEl.innerHTML = items.map((n) => `
      <article class="news-card" data-id="${escapeHtml(n.id)}" data-url="${escapeHtml(n.url || '')}">
        <div class="news-thumb">
          ${n.image ? `<img src="${escapeHtml(n.image)}" alt="" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><span class="no-img" style="display:none">📰</span>` : '<span class="no-img">📰</span>'}
        </div>
        <div class="news-body">
          <div class="news-tags">
            <span class="news-source">${escapeHtml(n.source)}</span>
            <span class="news-tag">${escapeHtml(n.tag || '')}</span>
          </div>
          <h3 class="news-title">${escapeHtml(n.title)}</h3>
          <p class="news-desc">${escapeHtml(n.desc)}</p>
          <div class="news-meta"><span>${escapeHtml(n.time)}</span><span class="news-open">${T('news.readDetail')}</span></div>
        </div>
      </article>
    `).join('');

    listEl.querySelectorAll('.news-card').forEach((card) => {
      card.addEventListener('click', () => openDetail(card.dataset.id));
    });
  }

  async function load(source) {
    currentSource = source;
    tabs.forEach((t) => t.classList.toggle('active', t.dataset.source === source));
    showNotice('');
    listEl.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>' + T('news.loading') + '</p></div>';

    // 优先使用桌面 / Android 原生桥接抓取
    const nativeFetch = window.electronAPI && window.electronAPI.fetchNews;
    // 纯浏览器（预览模式）走前端 CORS 代理抓取，让应用内也能获取真实新闻
    const browserFetch = window.NewsBrowser && window.NewsBrowser.fetchNews;
    const fetcher = nativeFetch || browserFetch;

    if (!fetcher) {
      render(FALLBACK_NEWS);
      showNotice(T('news.noticePreview'));
      return;
    }

    try {
      const res = nativeFetch
        ? await nativeFetch(source)
        : await browserFetch(source);
      if (res && res.ok && res.items && res.items.length) {
        render(res.items);
        // 非实时数据给出轻提示（缓存 / 快照仍是真实新闻，只是可能非当日）
        if (!nativeFetch && (res.cached || res.snapshot)) {
          showNotice(T(res.snapshot ? 'news.fromSnapshot' : 'news.fromCache'));
        } else {
          showNotice('');
        }
      } else {
        render(FALLBACK_NEWS);
        showNotice(T('news.failPrefix') + (res && res.error || T('news.networkErr')) + T('news.failSuffix'));
      }
    } catch (err) {
      render(FALLBACK_NEWS);
      showNotice(T('news.failPrefix') + (err && err.message || T('news.networkErr')) + T('news.failSuffix'));
    }
  }

  async function openDetail(id) {
    const card = listEl.querySelector(`.news-card[data-id="${CSS.escape(id)}"]`);
    const url = card ? (card.dataset.url || '') : '';

    // 优先：在软件内直接打开原文网页（知乎 / 百度 / 头条全部来源）
    if (url && /^https?:\/\//i.test(url) && window.electronAPI && window.electronAPI.openInAppBrowser) {
      try {
        await window.electronAPI.openInAppBrowser(url);
        return;
      } catch (e) {
        // 应用内打开失败时，回退到弹窗预览
      }
    }

    // 回退：纯浏览器预览 / 老版本原生壳，弹窗内展示
    const title = card ? card.querySelector('.news-title').textContent : T('news.detail');
    const source = card ? card.querySelector('.news-source').textContent : '';
    const time = card ? card.querySelector('.news-meta span').textContent : '';
    const image = card ? card.querySelector('.news-thumb img') : null;
    const imgHtml = image && image.src ? `<img src="${escapeHtml(image.src)}" alt="" style="width:100%;max-height:220px;object-fit:cover;border-radius:10px;margin-bottom:16px;">` : '';

    let bodyHtml = `<h2>${escapeHtml(title)}</h2><div class="modal-meta">${escapeHtml(source)} · ${escapeHtml(time)}</div>${imgHtml}`;

    // 知乎正文：桌面/APK 用原生 fetchArticle，浏览器预览用 NewsBrowser.fetchArticle
    const nativeArticle = window.electronAPI && window.electronAPI.fetchArticle;
    const browserArticle = window.NewsBrowser && window.NewsBrowser.fetchArticle;
    if (id.startsWith('zhihu-') && (nativeArticle || browserArticle)) {
      modalBody.innerHTML = bodyHtml + '<p style="color:var(--muted)">' + T('news.loadingBody') + '</p>';
      modal.classList.remove('hidden');
      try {
        const article = nativeArticle
          ? await nativeArticle(id.replace('zhihu-', ''))
          : await browserArticle(id.replace('zhihu-', ''));
        if (article && article.body) {
          bodyHtml += `<div class="article-body">${article.body}</div>`;
        } else {
          bodyHtml += '<p>' + T('news.noInApp') + '</p>';
        }
      } catch (e) {
        bodyHtml += '<p>' + T('news.bodyFail') + '</p>';
      }
    } else {
      bodyHtml += '<p>' + T('news.openBrowser') + '</p>';
    }

    modalBody.innerHTML = bodyHtml + (url ? `<a class="open-link" href="#" id="modal-open-link">${T('news.openLink')}</a>` : '');
    modal.classList.remove('hidden');

    const link = document.getElementById('modal-open-link');
    if (link) {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        if (window.electronAPI && window.electronAPI.openExternal) window.electronAPI.openExternal(url);
        else window.open(url, '_blank');
      });
    }
  }

  tabs.forEach((t) => t.addEventListener('click', () => load(t.dataset.source)));
  refreshBtn.addEventListener('click', () => load(currentSource));
  modal.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', () => modal.classList.add('hidden'));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') modal.classList.add('hidden');
  });

  load('zhihu');
})();
