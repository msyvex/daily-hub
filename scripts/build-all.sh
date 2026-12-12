#!/usr/bin/env bash
# DailyHub 三端一键打包脚本
# 读取 version.json 的版本号，打包 Windows 便携版 exe / Windows 免安装 zip / Linux AppImage / Android APK
# 产物统一放入 dist/，文件名带版本号，供 scripts/release.js 发布
set -e

cd "$(dirname "$0")/.."
ROOT="$(pwd)"
VERSION="$(node -e "process.stdout.write(require('./version.json').version)")"
echo "========== 打包 DailyHub v${VERSION} =========="

export CSC_IDENTITY_AUTO_DISCOVERY=false
export ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/

echo "--> 清理旧产物"
rm -f dist/DailyHub-*-Windows.exe dist/DailyHub-*.AppImage dist/DailyHub-*-Windows-Portable.zip

echo "--> 打包 Windows 便携版 (单文件 exe)"
npx electron-builder -w portable -c.win.signAndEditExecutable=false

echo "--> 打包 Windows 免安装目录并压缩"
npx electron-builder -w --dir -c.win.signAndEditExecutable=false
cd dist && zip -q -r "DailyHub-${VERSION}-Windows-Portable.zip" win-unpacked && cd "$ROOT"

echo "--> 打包 Linux AppImage"
npx electron-builder -l

echo "--> 同步前端资源到 Android assets 并打包 APK"
A=/root/.codebuddy/artifact/2f8a7d30-9c21-4f0b-1d90-337a61936000/android
if [ -d "$A/app/src/main/assets" ]; then
  rm -rf "$A/app/src/main/assets/css" "$A/app/src/main/assets/js" "$A/app/src/main/assets/index.html"
  cp -r css js index.html "$A/app/src/main/assets/"
  # 重新插入 Android 专用桥接脚本（前端仓库中不含此文件）
  cp "$A/../assetsbackup/android-bridge.js" "$A/app/src/main/assets/js/" 2>/dev/null || \
    echo "  ! 未找到 assetsbackup/android-bridge.js，请手动确认桥接脚本存在"
fi
python3 /root/.codebuddy/artifact/2f8a7d30-9c21-4f0b-1d90-337a61936000/build_apk.py

echo "========== v${VERSION} 打包完成 =========="
ls -lh dist/DailyHub-* dist/android/DailyHub-v${VERSION}.apk 2>/dev/null

echo ""
echo "下一步：GH_TOKEN=xxxx npm run release  （为 v${VERSION} 单独发布 Release）"
