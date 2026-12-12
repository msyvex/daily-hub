#!/usr/bin/env node
/**
 * DailyHub GitHub 版本发布脚本
 *
 * 读取 version.json 的版本号，为该版本单独创建一个 GitHub Release（tag = vX.Y.Z），
 * 上传该版本对应的三端安装包。每个版本都是独立 Release，不会覆盖或删除旧版本。
 *
 * 特性：
 *   - 若该 tag 的 Release 已存在：跳过创建，仅补充上传缺失的资产（幂等，可安全重跑）
 *   - 资产按版本命名，例如 v1.1.0 对应 DailyHub-1.1.0-Windows.exe 等
 *   - 从 dist/ 下自动发现产物，文件名含当前版本号
 *
 * 用法：
 *   GH_TOKEN=xxx node scripts/release.js
 *   GH_TOKEN=xxx node scripts/release.js --notes "本次更新说明"
 */

'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.resolve(__dirname, '..');
const REPO = 'msyvex/daily-hub';
const VERSION_FILE = path.join(ROOT, 'version.json');
const DIST = path.join(ROOT, 'dist');

function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function parseArgs(argv) {
  const opts = { notes: '' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--notes' && argv[i + 1]) {
      opts.notes = argv[++i];
    }
  }
  return opts;
}

// 在 dist/ 下按候选文件名查找产物，返回找到的绝对路径
function findAsset(candidates) {
  for (const name of candidates) {
    const p = path.join(DIST, name);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function collectAssets(version) {
  const shortVersion = version;
  const map = [
    ['Windows 便携版', [ 'DailyHub-' + version + '-Windows.exe', 'DailyHub-' + version + '-win.exe' ]],
    ['Windows 免安装 zip', [ 'DailyHub-' + version + '-Windows-Portable.zip', 'DailyHub-Windows-Portable.zip' ]],
    ['Linux AppImage', [ 'DailyHub-' + version + '.AppImage', 'DailyHub 每日空间-' + version + '.AppImage' ]],
    ['Android APK', [ 'android/DailyHub-v' + version + '.apk', 'DailyHub-v' + version + '.apk' ]],
  ];
  const assets = [];
  for (const [label, names] of map) {
    const found = findAsset(names);
    if (found) {
      assets.push({ label, name: path.basename(found), file: found });
    } else {
      console.log('  - 未找到资产：' + label + '（' + names.join(' / ') + '）');
    }
  }
  return assets;
}

// 通用 GitHub API 请求
function api(method, endpoint, body, token) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = https.request({
      hostname: 'api.github.com',
      path: endpoint,
      method,
      headers: Object.assign(
        {
          'Authorization': 'token ' + token,
          'User-Agent': 'dailyhub-release-script',
          'Accept': 'application/vnd.github+json',
        },
        payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}
      ),
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let parsed = null;
        try { parsed = data ? JSON.parse(data) : null; } catch (e) { parsed = data; }
        if (res.statusCode >= 400) {
          reject(new Error(method + ' ' + endpoint + ' -> HTTP ' + res.statusCode + '：' +
            (parsed && parsed.message ? parsed.message : data.slice(0, 300))));
        } else {
          resolve({ status: res.statusCode, data: parsed });
        }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// 用 upload_url 上传资产（GitHub 要求直接向 upload_url 发送二进制）
function uploadAsset(uploadUrl, assetPath, name, token) {
  return new Promise((resolve, reject) => {
    const fileSize = fs.statSync(assetPath).size;
    const url = new URL(uploadUrl.split('{')[0] + '?name=' + encodeURIComponent(name));
    const req = https.request({
      hostname: url.hostname,
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Authorization': 'token ' + token,
        'User-Agent': 'dailyhub-release-script',
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/octet-stream',
        'Content-Length': fileSize,
      },
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        if (res.statusCode >= 400) {
          reject(new Error('上传 ' + name + ' -> HTTP ' + res.statusCode + '：' + data.slice(0, 300)));
        } else {
          resolve({ status: res.statusCode, size: fileSize });
        }
      });
    });
    req.on('error', reject);
    fs.createReadStream(assetPath).pipe(req);
  });
}

async function main() {
  const token = process.env.GH_TOKEN;
  if (!token) {
    console.error('错误：请先设置 GH_TOKEN 环境变量');
    console.error('用法：GH_TOKEN=xxxx node scripts/release.js');
    process.exit(1);
  }

  const opts = parseArgs(process.argv.slice(2));
  const { version } = readJSON(VERSION_FILE);
  const tag = 'v' + version;

  console.log('发布版本：' + tag);
  const assets = collectAssets(version);
  if (assets.length === 0) {
    console.error('错误：dist/ 下未找到任何带版本号 ' + version + ' 的产物，请先打包');
    process.exit(1);
  }
  assets.forEach((a) => console.log('  · ' + a.label + '：' + a.name + ' (' + (fs.statSync(a.file).size / 1048576).toFixed(1) + ' MB)'));

  // 检查该 tag 的 Release 是否已存在
  let release = null;
  try {
    const res = await api('GET', '/repos/' + REPO + '/releases/tags/' + tag, null, token);
    release = res.data;
    console.log('\nRelease ' + tag + ' 已存在，将复用并补充缺失资产：' + release.html_url);
  } catch (e) {
    if (!/HTTP 404/.test(e.message)) throw e;
    // 404 表示不存在，创建新的 Release
    const body = {
      tag_name: tag,
      name: 'DailyHub ' + tag,
      body: opts.notes ||
        '## DailyHub ' + tag + '\n\n本地每日客户端：新闻 / 天气 / 待办 / 番茄钟 / 习惯 / 记账 / 一言 / 倒计时 / 决策 / 日历 / 笔记 / 计算器 / 密码 / 世界时钟 / 小游戏 / MBTI，5 种语言，主题默认跟随系统。\n\n' +
        '### 下载\n\n- Windows 单文件：`DailyHub-' + version + '-Windows.exe`\n' +
        '- Windows 免安装：`DailyHub-' + version + '-Windows-Portable.zip`\n' +
        '- Linux：`DailyHub-' + version + '.AppImage`\n' +
        '- Android：`DailyHub-v' + version + '.apk`\n',
      draft: false,
      prerelease: false,
    };
    const res = await api('POST', '/repos/' + REPO + '/releases', body, token);
    release = res.data;
    console.log('\n已创建 Release ' + tag + '：' + release.html_url);
  }

  // 上传尚未存在的资产（按文件名去重，保证幂等）
  const existingNames = new Set((release.assets || []).map((a) => a.name));
  for (const asset of assets) {
    if (existingNames.has(asset.name)) {
      console.log('  = 已存在，跳过：' + asset.name);
      continue;
    }
    process.stdout.write('  ↑ 上传 ' + asset.name + ' ... ');
    await uploadAsset(release.upload_url, asset.file, asset.name, token);
    console.log('完成');
  }

  console.log('\n发布完成：' + release.html_url);
  console.log('历史版本：https://github.com/' + REPO + '/releases');
}

main().catch((e) => {
  console.error('\n发布失败：' + e.message);
  process.exit(1);
});
