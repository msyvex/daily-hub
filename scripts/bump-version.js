#!/usr/bin/env node
/**
 * DailyHub 版本号递增脚本
 *
 * 以 version.json 为唯一版本源，递增后同步到：
 *   - version.json           （版本源本身）
 *   - package.json           （version）
 *   - package-lock.json      （根 version 与 packages[""].version）
 *   - js/version.js          （浏览器 / APK 显示用）
 *   - index.html             （<span id="app-version"> 兜底显示）
 *   - AndroidManifest.xml    （versionCode / versionName，若找到 Android 项目）
 *
 * 用法：
 *   node scripts/bump-version.js            # 默认 patch：1.0.0 -> 1.0.1
 *   node scripts/bump-version.js patch      # 同上
 *   node scripts/bump-version.js minor      # 1.0.0 -> 1.1.0
 *   node scripts/bump-version.js major      # 1.0.0 -> 2.0.0
 *   node scripts/bump-version.js 2.3.4      # 直接指定版本号
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const VERSION_FILE = path.join(ROOT, 'version.json');

// Android 项目可能存在的候选路径（artifact 临时目录 / 仓库内）
const MANIFEST_CANDIDATES = [
  '/root/.codebuddy/artifact/2f8a7d30-9c21-4f0b-1d90-337a61936000/android/app/src/main/AndroidManifest.xml',
  path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'),
];

function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJSON(file, obj) {
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n');
}

function replaceOnce(file, regex, replacement, label) {
  if (!fs.existsSync(file)) {
    console.log('  - 跳过 ' + label + '（文件不存在：' + file + '）');
    return false;
  }
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(regex, replacement);
  if (before === after) {
    console.log('  ! 未匹配到待替换内容：' + label);
    return false;
  }
  fs.writeFileSync(file, after);
  console.log('  ✓ 已更新 ' + label);
  return true;
}

function computeVersion(current, arg) {
  const parts = current.split('.').map(Number);
  while (parts.length < 3) parts.push(0);
  let [major, minor, patch] = parts;

  if (!arg || arg === 'patch') {
    patch += 1;
  } else if (arg === 'minor') {
    minor += 1;
    patch = 0;
  } else if (arg === 'major') {
    major += 1;
    minor = 0;
    patch = 0;
  } else if (/^\d+\.\d+\.\d+$/.test(arg)) {
    [major, minor, patch] = arg.split('.').map(Number);
  } else {
    throw new Error('无效参数：' + arg + '（应为 major|minor|patch 或 x.y.z）');
  }
  return major + '.' + minor + '.' + patch;
}

// Android versionCode：由版本号推导，保证单调递增且与版本对应
function computeVersionCode(version) {
  const [major, minor, patch] = version.split('.').map(Number);
  return major * 10000 + minor * 100 + patch;
}

function main() {
  const arg = process.argv[2];
  const current = readJSON(VERSION_FILE);
  const nextVersion = computeVersion(current.version, arg);
  const nextCode = computeVersionCode(nextVersion);

  console.log('版本递增：' + current.version + ' (' + current.versionCode + ') -> ' + nextVersion + ' (' + nextCode + ')');

  // 1. version.json（先写，作为新版本源）
  writeJSON(VERSION_FILE, { version: nextVersion, versionCode: nextCode });
  console.log('  ✓ 已更新 version.json');

  // 2. package.json
  replaceOnce(path.join(ROOT, 'package.json'), /("version"\s*:\s*")[^"]+(")/, '$1' + nextVersion + '$2', 'package.json');

  // 3. package-lock.json（根 version 与 packages[""].version）
  const lockFile = path.join(ROOT, 'package-lock.json');
  if (fs.existsSync(lockFile)) {
    const lock = readJSON(lockFile);
    lock.version = nextVersion;
    if (lock.packages && lock.packages['']) lock.packages[''].version = nextVersion;
    writeJSON(lockFile, lock);
    console.log('  ✓ 已更新 package-lock.json');
  }

  // 4. js/version.js
  replaceOnce(path.join(ROOT, 'js/version.js'), /(window\.DAILYHUB_VERSION\s*=\s*')[^']+(')/, '$1' + nextVersion + '$2', 'js/version.js');

  // 5. index.html 兜底显示
  replaceOnce(path.join(ROOT, 'index.html'), /(id="app-version"[^>]*>)v[^<]*(<\/span>)/, '$1v' + nextVersion + '$2', 'index.html');

  // 6. AndroidManifest.xml
  const manifest = MANIFEST_CANDIDATES.find((p) => fs.existsSync(p));
  if (manifest) {
    replaceOnce(manifest, /android:versionCode="\d+"/, 'android:versionCode="' + nextCode + '"', 'AndroidManifest.xml versionCode');
    replaceOnce(manifest, /android:versionName="[^"]*"/, 'android:versionName="' + nextVersion + '"', 'AndroidManifest.xml versionName');
  } else {
    console.log('  - 跳过 AndroidManifest.xml（未找到 Android 项目）');
  }

  console.log('\n完成：' + nextVersion + ' (versionCode ' + nextCode + ')');
  console.log('下一步：打包三端产物，然后运行 node scripts/release.js 发布该版本');
}

main();
