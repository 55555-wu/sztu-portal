# CONTEXT.md —— 项目上下文（新对话先读这个）

更新日期：2026-12-25

## 目标

把深圳技术大学（SZTU）校内平台与常用网站做成一站式导航页「SZTU 快捷导航」：
打开一个页面就能找到并直达教务、学工、图书馆、体育馆预约等校内系统；
在此基础上支持「问一句办事说明」——输入如「体育馆怎么预约」，返回办事步骤与依据网址。
主路径只有一步：搜索框输入问题回车 → 返回步骤与依据（或如实提示未收录）。

## 现状（截至 2026-12-25，第 8 次结课完成）

- 交付：静态导航页（index.html + assets/）+ 零依赖 Node 本机服务 server.js（仅监听 127.0.0.1:8080）。
- 站点清单 51 条、5 个分类（assets/js/data.js）；说明库 9 条（assets/data/faq.json）；
  未收录问题待补充清单 6 条（assets/data/faq-pending.json）。
- 办事说明接口已真实落地并按约定实现：GET /api/faq?q=（查询）、POST /api/faq（维护新增，服务端字段校验）。
- 实验 5 新增：
  - 冒烟测试 scripts/check.js（16 项：原主路径/失败路径 7 项 + 安全加固 9 项），
  - 契约测试 scripts/contract-test.js（15 项，唯一依据 docs/api.md，红绿均已验证），
  - 工具 faq-tool（scripts/faq-tool.js，边界见 docs/tools.md，白名单仅 ask/pending 两个动作，
    越权请求如读 .env 一律拒绝并写本地日志 logs/tool-log.jsonl；logs/ 已 gitignore 不入库）。
- 历史：实验 3 落地接口；实验 4 修复渲染层 HTML 注入（escapeHtml，f179b26）并完成 15 问对照；
  第 8 次结课完成三项安全加固（见下）并扩充测试。
- 第 8 次结课安全加固（从 20 个潜在问题中选出的 3 项）：
  1. 静态托管白名单 + 安全响应头：只开放页面与 assets 下 css/js/img；/server.js、/.git、/docs 等一律 403；
     所有响应带 CSP、nosniff、Referrer-Policy、X-Frame-Options；畸形 URL 返回 400 不崩溃。
  2. 写接口本机防护：Host 白名单（防 DNS 重绑定）、Origin 同源校验（防跨站写入）、
     Content-Type 必须 application/json、请求体 ≤16KB、仅接受 JSON 对象与约定字段、内部异常不泄堆栈。
  3. 前端外链与隐私加固：移除第三方 favicon 请求（本地首字图标，断网可用且不泄露访问站点）、
     外链协议白名单 + noopener noreferrer、卡片字段统一转义、localStorage 数据校验容错、Esc 关闭说明面板。
- 冒烟与契约测试当前全部通过；`node scripts/check.js`、`node scripts/contract-test.js` 一键回归。
- 已知遗留：① 双击 index.html（file://）打开时办事说明不可用（浏览器安全限制），页面已如实提示需先启动本机服务；
  ② 遗留问题 D4 未动：跳转前无「该站点需校园网」提醒，校外易误判系统坏了；
  ③ 待补充清单会一并记下「问错对象」的问题（如索要作业答案），人工补充前需先甄别；
  ④ 未做请求频率限制与定时自动备份（本机单人使用，风险低，记为已知问题）。

## 约定

- 接口约定唯一来源：docs/api.md（约定先行，实现不得擅自改动该文件；改约定须先改文件重新提交）。
- 工具边界唯一来源：docs/tools.md（白名单 ask/pending；拒绝读写任意文件、拒绝项目外路径与远程服务）。
- 数据落文件随 git 仓库走（faq.json 重启不丢）；POST 写入前自动留 .bak 备份；.gitignore 已含 .env、logs/、*.bak。
- 服务端校验字段（q ≤30 字唯一、category 枚举、steps 1~5 条、refs 1~2 条网址、updated 服务端写日期）；
  Host/Origin/Content-Type/请求体上限在服务端统一拦截，违反返回约定错误码。
- 页面渲染所有来自说明库与数据文件的文本必须经 escapeHtml 转义；外链只允许 http(s) 且带 noopener noreferrer。
- 提交信息用中文说明改动内容、为什么改；单人项目，成员吴家伟（202600103030）。

## 不做（明确排除）

- 不做用户登录、账号体系与鉴权（服务只监听本机）。
- 不做收藏多端同步（收藏仅存本机浏览器 localStorage）。
- 不实时对接学校正式系统（说明库为人工整理的示例数据，定期人工核对 updated）。
- 不接入任何来源不明的远程服务；页面不加载第三方图标、字体、脚本。
- 不提供删除与批量修改接口（避免误删数据）。
