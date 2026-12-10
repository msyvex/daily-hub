#!/bin/bash
cd "$(dirname "$0")"
if [ ! -d node_modules ]; then
  echo "首次运行，正在安装依赖..."
  npm install --registry=https://registry.npmjs.org
fi
npm start
