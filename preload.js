const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  fetchNews: (source) => ipcRenderer.invoke('fetch-news', source),
  fetchArticle: (id) => ipcRenderer.invoke('fetch-article', id),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  searchCity: (query) => ipcRenderer.invoke('search-city', query),
  fetchWeather: (lat, lon, city) => ipcRenderer.invoke('fetch-weather', lat, lon, city),
  getAppVersion: () => ipcRenderer.invoke('get-app-version')
});
