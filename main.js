const { app, BrowserWindow, ipcMain, shell, Menu, nativeTheme } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1300,
    height: 880,
    minWidth: 1040,
    minHeight: 700,
    title: 'DailyHub 每日空间',
    icon: path.join(__dirname, 'assets', 'app-icon.ico'),
    backgroundColor: '#0f172a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  Menu.setApplicationMenu(null);
  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  // 系统深浅主题实时变化 → 通知渲染进程（与 Android 行为一致）
  nativeTheme.on('updated', () => {
    if (mainWindow && mainWindow.webContents) {
      mainWindow.webContents.send('system-theme-changed', nativeTheme.shouldUseDarkColors ? 'dark' : 'light');
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

/* ---------- 新闻抓取：在主进程请求，规避渲染进程 CORS ---------- */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

async function getJSON(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, 'Accept': 'application/json, text/plain, */*' },
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function stripHtml(str) {
  return String(str || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
}

async function fetchZhihu() {
  const data = await getJSON('https://news-at.zhihu.com/api/4/news/latest');
  const date = data.date || '';
  return (data.stories || []).map((s, i) => ({
    id: `zhihu-${s.id}`,
    title: s.title || '',
    desc: stripHtml(s.hint || ''),
    url: s.url || `https://daily.zhihu.com/story/${s.id}`,
    image: (s.images && s.images[0]) || '',
    source: '知乎日报',
    tag: i === 0 ? '今日精选' : '热门',
    time: date ? `${date.slice(0,4)}-${date.slice(4,6)}-${date.slice(6,8)}` : '今日'
  }));
}

async function fetchBaidu() {
  const data = await getJSON('https://top.baidu.com/api/board?platform=wise&tab=realtime');
  const cards = (data.data && data.data.cards) || [];
  const list = [];
  for (const card of cards) {
    const content = card.content || [];
    for (const group of content) {
      const items = group.content || [];
      for (const it of items) {
        if (!it.word) continue;
        list.push({
          id: `baidu-${it.index || list.length}`,
          title: it.word,
          desc: stripHtml(it.desc || '') || '百度实时热点',
          url: it.url || `https://www.baidu.com/s?wd=${encodeURIComponent(it.word)}`,
          image: it.image || '',
          source: '百度热搜',
          tag: it.isTop ? '置顶' : `热搜 ${it.index || ''}`,
          time: '实时'
        });
      }
    }
  }
  return list.slice(0, 30);
}

async function fetchToutiao() {
  const data = await getJSON('https://www.toutiao.com/hot-event/hot-board/?origin=toutiao_pc');
  return (data.data || []).map((it, i) => ({
    id: `toutiao-${it.ClusterId || i}`,
    title: it.Title || '',
    desc: stripHtml(it.Label || '') || '今日头条热榜',
    url: it.Url || 'https://www.toutiao.com/',
    image: it.Image && it.Image.url ? it.Image.url : '',
    source: '今日头条',
    tag: `热榜 ${i + 1}`,
    time: '实时'
  })).slice(0, 30);
}

const SOURCES = {
  zhihu: fetchZhihu,
  baidu: fetchBaidu,
  toutiao: fetchToutiao
};

ipcMain.handle('fetch-news', async (event, source) => {
  const fn = SOURCES[source] || fetchZhihu;
  try {
    const items = await fn();
    return { ok: true, items };
  } catch (err) {
    return { ok: false, error: err.message || String(err), items: [] };
  }
});

ipcMain.handle('open-external', async (event, url) => {
  if (url && /^https?:\/\//i.test(url)) {
    await shell.openExternal(url);
    return true;
  }
  return false;
});

/* ---------- 应用内阅读窗口：在软件内直接加载新闻原文 ---------- */
let readerWindow = null;

ipcMain.handle('open-in-app-browser', async (event, url) => {
  if (!url || !/^https?:\/\//i.test(url)) return { ok: false, error: 'invalid url' };
  try {
    if (readerWindow && !readerWindow.isDestroyed()) {
      readerWindow.loadURL(url, { userAgent: UA });
      readerWindow.show();
      readerWindow.focus();
      return { ok: true };
    }
    readerWindow = new BrowserWindow({
      width: 1000,
      height: 760,
      minWidth: 640,
      minHeight: 480,
      title: 'DailyHub · 阅读',
      icon: path.join(__dirname, 'assets', 'app-icon.ico'),
      backgroundColor: nativeTheme.shouldUseDarkColors ? '#0f172a' : '#ffffff',
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true
      }
    });
    // 新闻页内新窗口链接仍在应用内打开，不跳出外部浏览器
    readerWindow.webContents.setWindowOpenHandler(({ url: target }) => {
      if (/^https?:\/\//i.test(target)) {
        readerWindow.loadURL(target, { userAgent: UA });
      }
      return { action: 'deny' };
    });
    // 拦截页面主动导航：只允许 http(s)，其余（如百度/头条唤起 App 的 deep link）一律阻止
    readerWindow.webContents.on('will-navigate', (event, target) => {
      if (!/^https?:\/\//i.test(target)) {
        event.preventDefault();
      }
    });
    readerWindow.on('closed', () => { readerWindow = null; });
    await readerWindow.loadURL(url, { userAgent: UA });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle('fetch-article', async (event, id) => {
  try {
    const data = await getJSON(`https://news-at.zhihu.com/api/4/news/${encodeURIComponent(id)}`);
    let body = data.body || '';
    // 只保留正文结构，去掉知乎内联脚本与共享按钮
    body = body.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<button[\s\S]*?<\/button>/gi, '');
    // 图片补齐协议
    body = body.replace(/src="\/\//g, 'src="https://');
    return { ok: true, body, title: data.title || '' };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});

/* ---------- 天气：open-meteo，无需 API Key ---------- */
const WMO = {
  0: '晴', 1: '多云', 2: '阴', 3: '阴', 45: '雾', 48: '雾凇',
  51: '毛毛雨', 53: '毛毛雨', 55: '毛毛雨', 56: '冻雨', 57: '冻雨',
  61: '小雨', 63: '中雨', 65: '大雨', 66: '冻雨', 67: '冻雨',
  71: '小雪', 73: '中雪', 75: '大雪', 77: '米雪', 80: '阵雨', 81: '阵雨', 82: '暴雨',
  85: '阵雪', 86: '阵雪', 95: '雷阵雨', 96: '雷阵雨', 99: '雷暴'
};
function weatherText(code) { return WMO[code] || '未知'; }

ipcMain.handle('search-city', async (event, query) => {
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=8&language=zh&format=json`;
    const data = await getJSON(url);
    const items = (data.results || []).map((r) => ({
      name: r.name,
      lat: r.latitude,
      lon: r.longitude,
      country: r.country || '',
      admin: r.admin1 || ''
    }));
    return { ok: true, items };
  } catch (err) {
    return { ok: false, error: err.message || String(err), items: [] };
  }
});

ipcMain.handle('fetch-weather', async (event, lat, lon, city) => {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=auto&forecast_days=6`;
    const data = await getJSON(url);
    const cur = data.current || {};
    const daily = data.daily || {};
    const forecast = (daily.time || []).map((t, i) => ({
      date: t,
      code: daily.weather_code ? daily.weather_code[i] : 0,
      text: weatherText(daily.weather_code ? daily.weather_code[i] : 0),
      max: daily.temperature_2m_max ? daily.temperature_2m_max[i] : null,
      min: daily.temperature_2m_min ? daily.temperature_2m_min[i] : null,
      pop: daily.precipitation_probability_max ? daily.precipitation_probability_max[i] : 0
    }));
    return {
      ok: true,
      city: city || '当前位置',
      temp: cur.temperature_2m,
      feels: cur.apparent_temperature,
      humidity: cur.relative_humidity_2m,
      wind: cur.wind_speed_10m,
      code: cur.weather_code,
      text: weatherText(cur.weather_code),
      time: cur.time,
      forecast
    };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle('get-app-version', () => app.getVersion());

/* ---------- 系统主题：桌面与 Android 统一接口 ---------- */
ipcMain.handle('get-system-theme', () => nativeTheme.shouldUseDarkColors ? 'dark' : 'light');
ipcMain.on('get-system-theme-sync', (event) => {
  event.returnValue = nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
});
