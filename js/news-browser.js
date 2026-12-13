/**
 * 浏览器端新闻抓取（无 Electron / Android 原生桥接时使用）
 * 通过公共 CORS 代理请求真实新闻 API，让纯浏览器预览也能获取真实新闻。
 * 三端共用同一套数据映射逻辑，与桌面主进程 main.js 保持一致。
 */
(function () {
  'use strict';

  // CORS 代理候选：按顺序尝试，某个失败自动切换下一个
  // allorigins 对百度/头条稳定；知乎用 daily.zhihu.com 替代端点绕过代理端 DNS 问题
  const PROXIES = [
    (u) => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u),
    (u) => 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(u)
  ];

  const API = {
    zhihu: 'https://daily.zhihu.com/api/4/news/latest',
    baidu: 'https://top.baidu.com/api/board?platform=wise&tab=realtime',
    toutiao: 'https://www.toutiao.com/hot-event/hot-board/?origin=toutiao_pc'
  };

  function stripHtml(str) {
    return String(str || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
  }

  async function getJSON(url) {
    let lastErr;
    for (const make of PROXIES) {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 18000) : null;
      try {
        const res = await fetch(make(url), ctrl ? { signal: ctrl.signal } : {});
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const text = await res.text();
        // 代理有时返回 HTML 错误页，直接 JSON.parse 会失败并触发下一个代理
        return JSON.parse(text);
      } catch (e) {
        lastErr = e;
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    throw lastErr || new Error('all proxies failed');
  }

  function mapZhihu(data) {
    const date = data.date || '';
    return (data.stories || []).map((s, i) => ({
      id: 'zhihu-' + s.id,
      title: s.title || '',
      desc: stripHtml(s.hint || ''),
      url: s.url || ('https://daily.zhihu.com/story/' + s.id),
      image: (s.images && s.images[0]) || '',
      source: '知乎日报',
      tag: i === 0 ? '今日精选' : '热门',
      time: date ? (date.slice(0, 4) + '-' + date.slice(4, 6) + '-' + date.slice(6, 8)) : '今日'
    }));
  }

  function mapBaidu(data) {
    const cards = (data.data && data.data.cards) || [];
    const list = [];
    for (const card of cards) {
      for (const group of (card.content || [])) {
        for (const it of (group.content || [])) {
          if (!it.word) continue;
          list.push({
            id: 'baidu-' + (it.index || list.length),
            title: it.word,
            desc: stripHtml(it.desc || '') || '百度实时热点',
            url: it.url || ('https://www.baidu.com/s?wd=' + encodeURIComponent(it.word)),
            image: it.image || '',
            source: '百度热搜',
            tag: it.isTop ? '置顶' : ('热搜 ' + (it.index || '')),
            time: '实时'
          });
        }
      }
    }
    return list.slice(0, 30);
  }

  function mapToutiao(data) {
    return (data.data || []).map((it, i) => ({
      id: 'toutiao-' + (it.ClusterId || i),
      title: it.Title || '',
      desc: stripHtml(it.Label || '') || '今日头条热榜',
      url: it.Url || 'https://www.toutiao.com/',
      image: (it.Image && it.Image.url) || '',
      source: '今日头条',
      tag: '热榜 ' + (i + 1),
      time: '实时'
    })).slice(0, 30);
  }

  const MAPPERS = { zhihu: mapZhihu, baidu: mapBaidu, toutiao: mapToutiao };

  async function fetchNews(source) {
    const api = API[source] || API.zhihu;
    const mapper = MAPPERS[source] || mapZhihu;
    const data = await getJSON(api);
    const items = mapper(data);
    if (!items || !items.length) throw new Error('empty news');
    return { ok: true, items: items };
  }

  window.NewsBrowser = { fetchNews: fetchNews };
})();
