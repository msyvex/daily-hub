/* 天气查询：桌面走 IPC，Android 走桥接，浏览器直连 */
(function () {
  'use strict';
  var T = function (k, v) { return window.I18n ? window.I18n.t(k, v) : k; };
  var inputEl = document.getElementById('city-input');
  var searchBtn = document.getElementById('city-search');
  var locateBtn = document.getElementById('weather-locate');
  var resultsEl = document.getElementById('city-results');
  var contentEl = document.getElementById('weather-content');

  var ICONS = {
    0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️', 45: '🌫️', 48: '🌫️',
    51: '🌦️', 53: '🌦️', 55: '🌦️', 56: '🌧️', 57: '🌧️',
    61: '🌧️', 63: '🌧️', 65: '🌧️', 66: '🌧️', 67: '🌧️',
    71: '❄️', 73: '❄️', 75: '❄️', 77: '❄️', 80: '🌦️', 81: '🌦️', 82: '⛈️',
    85: '🌨️', 86: '🌨️', 95: '⛈️', 96: '⛈️', 99: '⛈️'
  };
  function icon(code) { return ICONS[code] || '🌡️'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function api() { return window.electronAPI || {}; }
  function wmoText(code) {
    var codes = (window.I18n && window.I18n.content('weatherCodes')) || {};
    return codes[code] || T('weather.unknown');
  }
  function weekLabel(dateStr, i) {
    if (i === 0) return T('common.today');
    var weeks = (window.I18n && window.I18n.content('weekdays')) || ['周日','周一','周二','周三','周四','周五','周六'];
    return weeks[new Date(dateStr + 'T00:00:00').getDay()];
  }

  function searchCity(q) {
    var a = api();
    var lang = window.I18n ? window.I18n.lang() : 'zh';
    var langParam = lang.indexOf('zh') === 0 ? 'zh' : lang.split('-')[0];
    if (a.searchCity) return a.searchCity(q);
    return fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=8&language=' + langParam + '&format=json')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        return { ok: true, items: (d.results || []).map(function (r) {
          return { name: r.name, lat: r.latitude, lon: r.longitude, country: r.country || '', admin: r.admin1 || '' };
        }) };
      });
  }
  function getWeather(lat, lon, city) {
    var a = api();
    if (a.fetchWeather) return a.fetchWeather(lat, lon, city);
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=auto&forecast_days=6';
    return fetch(url).then(function (r) { return r.json(); }).then(function (d) {
      var cur = d.current || {}, daily = d.daily || {};
      var code = cur.weather_code;
      return {
        ok: true, city: city,
        temp: cur.temperature_2m, feels: cur.apparent_temperature,
        humidity: cur.relative_humidity_2m, wind: cur.wind_speed_10m,
        code: code, text: wmoText(code), time: cur.time,
        forecast: (daily.time || []).map(function (t, i) {
          var c = daily.weather_code ? daily.weather_code[i] : 0;
          return { date: t, code: c, text: wmoText(c),
            max: daily.temperature_2m_max ? daily.temperature_2m_max[i] : null,
            min: daily.temperature_2m_min ? daily.temperature_2m_min[i] : null,
            pop: daily.precipitation_probability_max ? daily.precipitation_probability_max[i] : 0 };
        })
      };
    });
  }

  function doSearch() {
    var q = inputEl.value.trim();
    if (!q) return;
    resultsEl.classList.remove('hidden');
    resultsEl.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>' + T('weather.searching') + '</p></div>';
    searchCity(q).then(function (res) {
      if (!res.ok || !res.items.length) {
        resultsEl.innerHTML = '<div class="empty-state"><p>' + esc(T('weather.notFound', { q: q })) + '</p></div>';
        return;
      }
      resultsEl.innerHTML = '<div class="city-result-title">' + esc(T('weather.found', { n: res.items.length })) + '</div>' +
        '<div class="city-result-grid">' + res.items.map(function (r, i) {
          return '<button class="city-result" data-i="' + i + '">' +
            '<strong>' + esc(r.name) + '</strong>' +
            '<span>' + esc(r.admin) + (r.country ? ' · ' + esc(r.country) : '') + '</span></button>';
        }).join('') + '</div>';
      resultsEl.querySelectorAll('.city-result').forEach(function (b) {
        b.addEventListener('click', function () {
          var r = res.items[+b.dataset.i];
          resultsEl.classList.add('hidden');
          loadWeather(r.lat, r.lon, r.name);
        });
      });
    }).catch(function (e) {
      resultsEl.innerHTML = '<div class="empty-state"><p>' + esc(T('weather.searchFail', { e: e.message || e })) + '</p></div>';
    });
  }

  function loadWeather(lat, lon, city) {
    contentEl.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>' + T('weather.getting') + '</p></div>';
    getWeather(lat, lon, city).then(function (w) {
      if (!w.ok) {
        contentEl.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><p>' + esc(T('weather.getFail', { e: w.error || T('weather.unknownErr') })) + '</p></div>';
        return;
      }
      // 用当前语言包覆盖天气描述（IPC/桥接返回的可能是中文）
      var codes = (window.I18n && window.I18n.content('weatherCodes')) || {};
      if (codes[w.code]) w.text = codes[w.code];
      (w.forecast || []).forEach(function (f) { if (codes[f.code]) f.text = codes[f.code]; });

      var days = (w.forecast || []).slice(0, 6).map(function (f, i) {
        return '<div class="forecast-day">' +
          '<span class="fc-label">' + weekLabel(f.date, i) + '</span>' +
          '<span class="fc-icon">' + icon(f.code) + '</span>' +
          '<span class="fc-text">' + esc(f.text) + '</span>' +
          '<span class="fc-temp"><b>' + Math.round(f.max) + '°</b> / ' + Math.round(f.min) + '°</span>' +
          (f.pop ? '<span class="fc-pop">💧' + f.pop + '%</span>' : '<span class="fc-pop"></span>') +
          '</div>';
      }).join('');
      contentEl.innerHTML =
        '<div class="weather-card">' +
        '<div class="weather-now">' +
        '<div class="weather-city">' + esc(w.city) + '</div>' +
        '<div class="weather-main"><span class="weather-icon">' + icon(w.code) + '</span>' +
        '<span class="weather-temp">' + Math.round(w.temp) + '<small>°C</small></span></div>' +
        '<div class="weather-desc">' + esc(w.text) + ' · ' + T('weather.feels') + ' ' + Math.round(w.feels) + '°</div>' +
        '<div class="weather-meta"><span>💧 ' + T('weather.humidity') + ' ' + w.humidity + '%</span><span>💨 ' + T('weather.wind') + ' ' + w.wind + ' km/h</span></div>' +
        '</div>' +
        '<div class="weather-forecast"><div class="forecast-title">' + T('weather.forecast') + '</div><div class="forecast-list">' + days + '</div></div>' +
        '</div>';
      try { localStorage.setItem('dailyhub-weather-city', JSON.stringify({ lat: lat, lon: lon, city: city })); } catch (e) {}
    }).catch(function (e) {
      contentEl.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><p>' + esc(T('weather.getFail', { e: e.message || e })) + '</p></div>';
    });
  }

  searchBtn.addEventListener('click', doSearch);
  inputEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') doSearch(); });

  locateBtn.addEventListener('click', function () {
    if (!navigator.geolocation) {
      loadWeather(39.9042, 116.4074, T('weather.beijing'));
      return;
    }
    contentEl.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>' + T('weather.locating') + '</p></div>';
    navigator.geolocation.getCurrentPosition(function (pos) {
      loadWeather(pos.coords.latitude, pos.coords.longitude, T('weather.currentLoc'));
    }, function () {
      loadWeather(39.9042, 116.4074, T('weather.beijing'));
    }, { timeout: 8000 });
  });

  // 恢复上次城市
  try {
    var last = JSON.parse(localStorage.getItem('dailyhub-weather-city'));
    if (last && last.lat != null) loadWeather(last.lat, last.lon, last.city);
  } catch (e) {}
})();
