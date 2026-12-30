# SZTU 快捷导航（深圳技术大学网址导航）

一个**零依赖的纯静态网页**，把教务系统、学工系统、图书馆、体育馆预约、实验室安全考试、学生邮箱等校内平台，以及大学生常用网站按分类汇总到一个页面，点击即达。

## 功能

- **分类整理**：校园系统 / 学习资源 / 考试升学 / 效率工具 / 竞赛就业 五大类
- **一键直达**：点击卡片在新标签页打开目标网站
- **搜索过滤**：支持中文名、简介、域名、拼音关键词（快捷键 `/` 聚焦，`Esc` 清空）
- **我的收藏**：点卡片右上角 ☆ 收藏，数据存在浏览器 localStorage
- **最近访问**：自动记录最近 8 个访问过的站点
- **深浅色主题**：右上角 🌙/☀️ 一键切换，偏好自动保存
- **校内标记**：橙色「校内」标签提示需校园网 / VPN；灰色「待核对」标签表示地址需自行确认
- **响应式布局**：桌面 / 平板 / 手机自适应

## 目录结构

```
sztu-portal/
├─ index.html                 # 页面结构
├─ assets/
│  ├─ css/style.css           # 样式（主题变量、卡片、响应式）
│  ├─ js/data.js              # ★ 网址数据源，增删网址只改这里
│  ├─ js/app.js               # 渲染、搜索、收藏、主题等逻辑
│  └─ img/sztu-logo.svg       # SZTU 标志（自制矢量图标，含校名）
├─ .gitignore
└─ README.md
```

## 使用方式

方式一：直接双击 `index.html` 用浏览器打开即可（无需服务器、无需联网安装依赖）。此时导航、搜索、收藏等功能全部可用，但「办事说明」查询需接口支持，会提示先启动服务。

方式二（推荐，含办事说明查询接口）：在项目根目录启动本机服务（需 Node.js，零第三方依赖）

```bash
node server.js
# 浏览器访问 http://127.0.0.1:8080
# 在搜索框输入问题（如「体育馆怎么预约」）回车，返回办事步骤与依据网址
```

接口约定见 `docs/api.md`；说明库存放在 `assets/data/faq.json`。

## 收录的校内平台

| 平台 | 地址 |
| --- | --- |
| 教务系统 | https://jwxt.sztu.edu.cn |
| 学工系统 | https://stu.sztu.edu.cn |
| 体育馆预约 | https://gym.sztu.edu.cn/?type=login |
| 图书馆 | https://lib.sztu.edu.cn |
| 图书馆打印 | http://10.11.220.6/client/new/cprintMobile/login.html |
| 教材网 | https://jc.sztu.edu.cn（**待核对**，若与实际不符请直接改 `data.js`） |
| 实验室安全考试系统 | http://10.1.20.14/index.php |
| 社团管理 | http://10.11.104.34/ |
| 学生邮箱 | https://mail.stumail.sztu.edu.cn |
| 学校官网 | https://www.sztu.edu.cn |

> 教务系统登录后的主页直链：`https://jwxt.sztu.edu.cn/jsxsd/framework/xsMain.jsp`，需要的话可把 `data.js` 中教务系统的 `url` 替换为该地址。
>
> 标注「待核对」的条目（如教材网）是根据常见命名补充的，请以学校实际通知为准。

## 自定义

打开 `assets/js/data.js`：

```js
// 新增一个分类
categories: [{ id: 'my', name: '我的常用', short: '常用', desc: '...' }, ...]

// 新增一个站点
sites: [{ name: '某某系统', url: 'https://...', cat: 'my', desc: '一句话简介',
          tags: ['mou', 'pinyin'], campus: false }]
```

保存后刷新页面即生效。

## 说明

- 全部为静态资源，无任何后端与追踪脚本；收藏 / 最近访问 / 主题偏好仅保存在本机浏览器。
- 卡片图标由页面本地生成（首字 + 分类色），不请求任何第三方图标接口；断网可用，也不会把访问过的站点泄露给第三方。
- 页面所用 SZTU 标志为项目自制的矢量示意标志，非学校官方素材；若需替换为官方 Logo，直接覆盖 `assets/img/sztu-logo.svg` 即可。

## 提交前质量门禁（实验 6）

规则见 `AGENTS.md`（对人和助手同时生效）。一条命令跑完全部六组检查：

```bash
node scripts/gate.js
```

串联：格式 `git diff --check` → 全部 js 语法 → 密钥与敏感文件扫描 → 数据 JSON 合法性 → 冒烟 16 项 → 契约 15 项；
任一失败以非 0 退出并打印原因，不修改门禁脚本、不删检查项即可通过。

把门禁挂到提交前钩子（一次性安装，之后每次 commit 自动跑）：

```bash
# 在项目根目录执行
git config core.hooksPath .githooks
```

钩子脚本在 `.githooks/pre-commit`，门禁失败会打印原因并阻止提交；临时绕过可用 `git commit --no-verify`（本组不用于常规提交）。

## 安全与测试（第 8 次结课加固）

- 静态托管白名单：只开放 `/`、`/index.html` 与 `assets/` 下 css/js/img；`server.js`、`.git`、`docs/`、日志与数据文件一律 403。
- 写接口只接受本机 Host 与同源 Origin、`Content-Type: application/json`、请求体 ≤16KB、JSON 对象且仅取约定字段；内部错误不返回堆栈。
- 所有响应带 `Content-Security-Policy`、`X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`、`X-Frame-Options: DENY`。
- 回归测试（需先 `node server.js`）：`node scripts/check.js`（16 项冒烟）与 `node scripts/contract-test.js`（15 项契约），全部通过退出码 0。
- 仓库脱敏：`.gitignore` 已排除 `.env`、`*.log`、`*.bak`、`logs/`、`.venv/`、`__pycache__/`、`*.sqlite`；审计日志只在本地生成，不随仓库分发。

## 交付准备附注（分支演练）

本机演示前须先 cd 到项目根目录再运行 node server.js，窗口保持打开。
