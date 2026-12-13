/**
 * 浏览器端新闻抓取（无 Electron / Android 原生桥接时使用）
 *
 * 三级策略保证"应用内总能获取真实新闻"：
 *   1. 多 CORS 代理竞速请求真实 API（谁先成功用谁，单个代理挂掉不影响）
 *   2. 成功后缓存到 localStorage，网络波动时用最近一次缓存
 *   3. 都失败时用内置真实新闻快照 js/news-snapshot.js（发布时抓取的真实数据）
 * 仅当以上全部不可用时，才返回失败让 news.js 显示示例。
 */
(function () {
  'use strict';

  const CACHE_KEY = 'dailyhub-news-cache-v1';
  const CACHE_TTL = 6 * 60 * 60 * 1000; // 缓存有效期 6 小时

  // 多个公共 CORS 代理并行竞速，任一返回真实数据即可
  const PROXIES = [
    (u) => 'https://cors.eu.org/' + u,
    (u) => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u),
    (u) => 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(u),
    (u) => 'https://test.cors.workers.dev/?' + u
  ];

  // 知乎用 daily.zhihu.com 替代端点，绕过部分代理对 news-at 的 DNS 问题
  const API = {
    zhihu: 'https://daily.zhihu.com/api/4/news/latest',
    baidu: 'https://top.baidu.com/api/board?platform=wise&tab=realtime',
    toutiao: 'https://www.toutiao.com/hot-event/hot-board/?origin=toutiao_pc'
  };

  function stripHtml(str) {
    return String(str || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
  }

  function isValid(source, data) {
    if (!data) return false;
    if (source === 'zhihu') return Array.isArray(data.stories);
    if (source === 'baidu') return !!(data.data && Array.isArray(data.data.cards));
    if (source === 'toutiao') return Array.isArray(data.data);
    return false;
  }

  // 单个代理拉取，带超时
  function fetchVia(makeUrl, apiUrl, timeout) {
    return new Promise((resolve, reject) => {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = setTimeout(() => {
        if (ctrl) ctrl.abort();
        reject(new Error('timeout'));
      }, timeout);
      fetch(makeUrl(apiUrl), ctrl ? { signal: ctrl.signal } : {})
        .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then((text) => {
          let data;
          try { data = JSON.parse(text); } catch (e) { throw new Error('bad json'); }
          clearTimeout(timer);
          resolve(data);
        })
        .catch((e) => { clearTimeout(timer); reject(e); });
    });
  }

  // 并行竞速：所有代理同时请求，任一返回"结构正确的真实数据"立即成功，全部失败才兜底
  async function raceProxies(apiUrl, validate) {
    let resolveFirst, rejectAll;
    const firstOk = new Promise((res, rej) => { resolveFirst = res; rejectAll = rej; });
    let settled = 0;
    PROXIES.forEach((make) => {
      fetchVia(make, apiUrl, 10000).then(
        (data) => { if (validate(data)) resolveFirst(data); },
        () => {}
      ).then(() => {
        if (++settled === PROXIES.length) rejectAll(new Error('all proxies failed'));
      });
    });
    return firstOk;
  }

  async function fetchRealtime(source) {
    const apiUrl = API[source] || API.zhihu;
    return raceProxies(apiUrl, (data) => isValid(source, data));
  }

  const MAPPERS = {
    zhihu: (data) => {
      const date = data.date || '';
      return (data.stories || []).map((s, i) => ({
        id: 'zhihu-' + s.id, title: s.title || '', desc: stripHtml(s.hint || ''),
        url: s.url || ('https://daily.zhihu.com/story/' + s.id),
        image: (s.images && s.images[0]) || '', source: '知乎日报',
        tag: i === 0 ? '今日精选' : '热门',
        time: date ? (date.slice(0, 4) + '-' + date.slice(4, 6) + '-' + date.slice(6, 8)) : '今日'
      }));
    },
    baidu: (data) => {
      const cards = (data.data && data.data.cards) || [];
      const list = [];
      for (const card of cards) for (const group of (card.content || [])) for (const it of (group.content || [])) {
        if (!it.word) continue;
        list.push({
          id: 'baidu-' + (it.index || list.length), title: it.word,
          desc: stripHtml(it.desc || '') || '百度实时热点',
          url: it.url || ('https://www.baidu.com/s?wd=' + encodeURIComponent(it.word)),
          image: it.image || '', source: '百度热搜',
          tag: it.isTop ? '置顶' : ('热搜 ' + (it.index || '')), time: '实时'
        });
      }
      return list.slice(0, 30);
    },
    toutiao: (data) => (data.data || []).map((it, i) => ({
      id: 'toutiao-' + (it.ClusterId || i), title: it.Title || '',
      desc: stripHtml(it.Label || '') || '今日头条热榜',
      url: it.Url || 'https://www.toutiao.com/',
      image: (it.Image && it.Image.url) || '', source: '今日头条',
      tag: '热榜 ' + (i + 1), time: '实时'
    })).slice(0, 30)
  };

  // 缓存读写
  function readCache(source) {
    try {
      const all = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
      const entry = all[source];
      if (entry && entry.items && entry.items.length && (Date.now() - entry.ts < CACHE_TTL)) {
        return entry.items;
      }
    } catch (e) {}
    return null;
  }
  function writeCache(source, items) {
    try {
      const all = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
      all[source] = { ts: Date.now(), items: items };
      localStorage.setItem(CACHE_KEY, JSON.stringify(all));
    } catch (e) {}
  }

  // 内置快照兜底
  function readSnapshot(source) {
    try {
      const snap = window.NewsSnapshot;
      if (snap && snap.sources && snap.sources[source] && snap.sources[source].length) {
        return snap.sources[source];
      }
    } catch (e) {}
    return null;
  }

  async function fetchNews(source) {
    const mapper = MAPPERS[source] || MAPPERS.zhihu;
    // 1. 实时抓取
    try {
      const data = await fetchRealtime(source);
      const items = mapper(data);
      if (items && items.length) {
        writeCache(source, items);
        return { ok: true, items: items, realtime: true };
      }
    } catch (e) {}
    // 2. 缓存
    const cached = readCache(source);
    if (cached) return { ok: true, items: cached, cached: true };
    // 3. 内置快照
    const snap = readSnapshot(source);
    if (snap) return { ok: true, items: snap, snapshot: true };
    // 4. 彻底失败
    throw new Error('no news available');
  }

  // 抓取知乎文章正文：内置快照 → 代理实时 → 失败
  function cleanBody(body) {
    return String(body || '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<button[\s\S]*?<\/button>/gi, '')
      .replace(/src="\/\//g, 'src="https://');
  }
  async function fetchArticle(id) {
    // 1. 内置快照正文（发布时抓取，最可靠）
    try {
      const snap = window.NewsSnapshot;
      if (snap && snap.articles && snap.articles[id] && snap.articles[id].body) {
        return { ok: true, body: snap.articles[id].body, title: snap.articles[id].title || '' };
      }
    } catch (e) {}
    // 2. 代理实时抓取正文（并行竞速）
    const apiUrl = 'https://daily.zhihu.com/api/4/news/' + encodeURIComponent(id);
    try {
      const data = await raceProxies(apiUrl, (d) => !!(d && d.body));
      return { ok: true, body: cleanBody(data.body), title: data.title || '' };
    } catch (e) {
      return { ok: false, error: 'no body' };
    }
  }

  window.NewsBrowser = { fetchNews: fetchNews, fetchArticle: fetchArticle };
})();
