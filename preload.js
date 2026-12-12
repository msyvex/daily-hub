const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  fetchNews: (source) => ipcRenderer.invoke('fetch-news', source),
  fetchArticle: (id) => ipcRenderer.invoke('fetch-article', id),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  openInAppBrowser: (url) => ipcRenderer.invoke('open-in-app-browser', url),
  searchCity: (query) => ipcRenderer.invoke('search-city', query),
  fetchWeather: (lat, lon, city) => ipcRenderer.invoke('fetch-weather', lat, lon, city),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getSystemThemeSync: () => ipcRenderer.sendSync('get-system-theme-sync')
});

// 系统主题实时变化：直接触发渲染进程的统一回调
ipcRenderer.on('system-theme-changed', () => {
  if (window._dhSystemThemeChanged) window._dhSystemThemeChanged();
});
