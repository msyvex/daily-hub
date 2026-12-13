# DailyHub 每日空间

一个本地客户端：每天看真实新闻、玩四款经典小游戏、做 MBTI 人格测试、支持浅色/深色主题与**五种语言**。提供 Windows、Linux、Android 三个平台的安装包，数据在本地处理，无需注册账号。

## 功能

| 模块 | 内容 |
| --- | --- |
| 今日新闻 | 聚合知乎日报、百度热搜、今日头条三个真实数据源，可切换来源、手动刷新；桌面端 / 手机端由原生层抓取，纯浏览器预览通过 CORS 代理联网抓取，三端均获取真实新闻（断网时用内置快照，绝不跳外部浏览器）；点击新闻在桌面 / 手机端于应用内打开原文网页，纯浏览器预览下知乎新闻则在应用内弹窗展示干净全文（内置正文快照 + 代理实时双保障），无需跳浏览器 |
| 天气查询 | 中文城市搜索 + 定位，显示实时温度、体感、湿度、风速与未来 6 天预报，数据来自 Open-Meteo（无需 API Key），自动记住上次城市 |
| 待办清单 | 添加 / 勾选完成 / 删除任务，全部 / 进行中 / 已完成筛选，清除已完成，本地持久化 |
| 番茄钟 | 25 分钟专注 + 5 分钟短休息 + 15 分钟长休息循环，开始 / 暂停 / 重置，完成提示音，今日完成数与专注分钟统计 |
| 习惯打卡 | 自定义习惯，近 7 日打卡热力表，连续打卡天数统计，每日一键打卡，本地持久化 |
| 记账本 | 收入/支出记录与分类，月度收支结余汇总，支出分类条形图，按月切换与明细删除 |
| 每日一言 | 内置 30 条语录，按日期固定"今日一言"，支持换一句、收藏、复制 |
| 倒计时 | 添加重要日期，实时倒数天数，支持每年重复（生日/节日）与置顶排序 |
| 决策助手 | 抛硬币、掷骰子、随机选择（多行选项），带动画效果 |
| 日历 | 月历视图，今天高亮，按日期添加/删除日程（含时间），有日程的日期显示圆点标记，本地持久化 |
| 笔记 | 左右两栏笔记管理，标题+标签+正文，实时搜索，输入即自动保存，可新建/删除，本地持久化 |
| 计算器 | 四则运算 + 平方/开方/倒数/正负/百分比科学计算，支持键盘输入，保留最近 30 条计算记录 |
| 密码生成器 | 自定义长度（8–32）与字符类型，自动排除易混淆字符，强度评分，一键复制，保留最近生成记录 |
| 世界时钟 | 16 个常用城市，按秒实时更新，显示当地日期与相对本地的时差，可自由增删城市，本地持久化 |
| 小游戏 | 贪吃蛇、2048、扫雷（9×9 / 10 雷）、记忆翻牌（8 对），含计分、重开与胜负判定 |
| MBTI 测试 | 28 道情境题，覆盖 E/I、S/N、T/F、J/P 四个维度，输出 16 型人格与四维倾向解析 |
| 主题模式 | 三态主题：跟随系统 / 浅色 / 深色，**默认跟随设备系统深浅主题**，系统主题变化时实时自动切换；点击底部栏按钮循环切换三态，桌面与手机行为完全一致，偏好本地保存 |
| 多语言 | 简体中文 / English / 繁體中文 / 日本語 / 한국어 五种语言，全界面与全部内容（含 MBTI 28 题、16 型解析、30 条语录、天气描述、城市名等）完整翻译；右下角 🌐 按钮切换，语言偏好本地保存，默认跟随系统语言 |
| 底部导航栏 | 导航置于屏幕底部，横向排列 16 个标签（新闻 / 天气 / 待办 / 番茄钟 / 习惯 / 记账 / 一言 / 倒计时 / 决策 / 日历 / 笔记 / 计算器 / 密码生成 / 世界时钟 / 游戏 / MBTI），可横向滑动，点击右侧按钮可切换紧凑模式，状态本地保存 |
| 移动端控制 | 贪吃蛇、2048 支持滑动手势、虚拟摇杆、方向键三种手机操作方式 |
| 应用图标 | 专属设计的 DailyHub 图标（D + 报纸 + 手柄 + 大脑），桌面与移动端统一 |

## 现成安装包

从 GitHub Releases 下载（[全部版本](https://github.com/msyvex/daily-hub/releases)）。每个版本都是**独立发布**的 Release，需要旧版本可在发布页历史记录中下载。

**最新版本 v1.6.0**（[该版本发布页](https://github.com/msyvex/daily-hub/releases/tag/v1.6.0)）：

| 平台 | 下载 | 说明 |
| --- | --- | --- |
| Windows | [DailyHub-1.6.0-Windows.exe](https://github.com/msyvex/daily-hub/releases/download/v1.6.0/DailyHub-1.6.0-Windows.exe) | 单文件便携版，双击即可运行，免安装无需管理员权限（另提供 [zip 免安装版](https://github.com/msyvex/daily-hub/releases/download/v1.6.0/DailyHub-1.6.0-Windows-Portable.zip)） |
| Linux | [DailyHub-1.6.0.AppImage](https://github.com/msyvex/daily-hub/releases/download/v1.6.0/DailyHub-1.6.0.AppImage) | 赋予执行权限后直接运行 |
| Android | [DailyHub-v1.6.0.apk](https://github.com/msyvex/daily-hub/releases/download/v1.6.0/DailyHub-v1.6.0.apk) | Android 5.0+ 安装即可，已签名（v1/v2/v3） |

历史版本：[v1.5.0](https://github.com/msyvex/daily-hub/releases/tag/v1.5.0) · [v1.4.0](https://github.com/msyvex/daily-hub/releases/tag/v1.4.0) · [v1.3.0](https://github.com/msyvex/daily-hub/releases/tag/v1.3.0) · [v1.2.0](https://github.com/msyvex/daily-hub/releases/tag/v1.2.0) · [v1.1.0](https://github.com/msyvex/daily-hub/releases/tag/v1.1.0) · [v1.0.0](https://github.com/msyvex/daily-hub/releases/tag/v1.0.0)。本地源码目录 `dist/` 下也保留了一份当前版本的构建产物。

## 源码运行

需要先安装 Node.js（建议 18 及以上）。

```bash
cd daily-hub
npm install
npm start
```

- Windows 用户也可以双击 `run.bat`
- macOS / Linux 用户可以运行 `./run.sh`

## 自行打包

```bash
npm run dist                                    # 当前平台
npx electron-builder -w --dir                   # Windows 免安装版
ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ npx electron-builder -l
```

国内网络若下载 Electron 二进制失败，加上 `ELECTRON_MIRROR` 镜像变量（如上）。

三端一键打包（产物文件名自动带版本号）：

```bash
bash scripts/build-all.sh
```

Android APK 采用原生 WebView 壳 + JS 桥接实现：新闻请求由 Java 层发起以规避跨域限制，前端通过 `js/android-bridge.js` 适配层调用，与桌面端逻辑一致。签名密钥位于 `dist/android/dailyhub.jks`，重新签名需使用相同密钥。

## 版本管理与发布

版本号以 `version.json` 为**唯一来源**，所有版本显示与安装包文件名均由它派生。每次更新按以下三步发布，GitHub 上会为每个版本生成**独立的 Release**，历史版本永久保留、互不覆盖：

```bash
# 1. 递增版本号（默认 patch；也可 minor / major / 指定 x.y.z）
npm run bump            # 1.1.0 -> 1.1.1
npm run bump:minor      # 1.1.0 -> 1.2.0
npm run bump:major      # 1.0.0 -> 2.0.0

# 2. 重新打包三端产物（文件名自动带新版本号）
bash scripts/build-all.sh

# 3. 为该版本单独发布一个 GitHub Release（可重复执行，自动补传缺失资产）
GH_TOKEN=xxxx npm run release
```

`npm run bump` 会自动把新版本同步到 `version.json`、`package.json`、`package-lock.json`、`js/version.js`、`index.html`（浏览器/APK 内显示）与 `AndroidManifest.xml`（`versionName` / `versionCode`）。`npm run release` 读取当前版本，创建 tag 为 `vX.Y.Z` 的独立 Release 并上传对应安装包；若该版本 Release 已存在则复用，不会覆盖旧版本。发布历史见 [Releases 列表](https://github.com/msyvex/daily-hub/releases)。

## 浏览器预览（无需安装）

直接用浏览器打开 `index.html` 也能使用全部功能：新闻模块会**自动联网获取知乎日报 / 百度热搜 / 今日头条的真实新闻**，无需安装客户端。为保证稳定，采用三级策略：① 多个公共 CORS 代理竞速请求实时数据；② 成功后缓存到本机，网络波动时用最近一次结果；③ 全部失败时使用内置的真实新闻快照。因此即使代理服务波动或完全断网，也会显示**真实新闻**而非假示例，并给出对应提示。桌面客户端与手机 App 使用原生层抓取，不依赖代理，最快最稳。

## 说明

- 新闻获取三端一致：桌面端走 Electron 主进程、Android 走原生层请求公开接口以规避跨域；纯浏览器环境由 `js/news-browser.js` 通过多个公共 CORS 代理（cors.eu.org / allorigins / codetabs / workers.dev）竞速请求同样的数据源，共用一套数据映射逻辑，并配有 localStorage 缓存与 `js/news-snapshot.js` 内置真实快照三级兜底。仅在三级全部不可用时才降级为示例内容。
- 应用不收集、不上传任何个人数据；主题偏好、待办、笔记、日程、账目、时钟城市等均存于浏览器/应用本地，MBTI 答题结果只保存在页面内存中。
- 密码生成器使用浏览器加密随机数在本地生成，密码不会上传或联网传输；为方便使用会保留最近生成记录于本地。
- 新闻版权归各原始平台所有，应用仅做聚合展示与跳转。
- Linux 用户若发现表情符号显示为方框，安装 `fonts-noto-color-emoji` 后重启应用即可。
- 多语言的实现位于 `js/i18n.js`（核心）与 `js/i18n-packs/`（五种语言包，每种含 313 条 UI 文案、28 道 MBTI 题、16 型人格解析、30 条语录与天气/城市数据）。语言切换会重载当前页面以保证所有模块渲染一致，语言与滚动位置都会被保留。

## 应用图标

图标源文件位于 `assets/app-icon.png`（透明圆角 PNG），桌面端使用 `assets/app-icon.ico`，Android 端按密度生成构建目录的 `res/mipmap-*`。如需更换图标，替换 PNG 后重新生成各密度图标与 ICO 即可。
