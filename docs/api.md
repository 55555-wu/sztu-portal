# 接口约定：办事说明查询（实验 3；第 8 次结课补充本机访问约束）

> 本约定在实现开始前定稿并单独提交（commit：约定先行）。实现时不得改动本文件；
> 若实现中发现约定不合理，须先改约定、重新提交，再改代码。

## 背景与范围

第 2 次报告 8.3 节承诺的只读接口，本次落地。只覆盖主路径上的**一步**：
用户在搜索框输入一句办事问题（如「体育馆怎么预约」）回车，返回办事步骤与依据网址。
其余功能（站点搜索、收藏、主题）仍是纯前端本地逻辑，不新增接口。

## 访问约束（第 8 次结课新增，对所有接口与静态页生效）

- **Host 白名单**：仅接受 `127.0.0.1:8080` 与 `localhost:8080`。其他 Host 一律 HTTP 403，
  接口返回 `{"found":false,"code":"FORBIDDEN_HOST","message":"仅允许通过本机地址访问"}`，
  用于防 DNS 重绑定（外部域名解析到 127.0.0.1 后借浏览器读本机服务）。
- **静态托管白名单**：仅 `/`（映射 `/index.html`）、`/index.html`、`/assets/css/*.css`、
  `/assets/js/*.js`、`/assets/img/*.(svg|png|jpg|jpeg|ico|webp)` 可被静态读取；
  `/server.js`、`/docs/`、`/.git`、`/assets/data/*.json`、日志等一律 403，不暴露源码与数据。
- **畸形 URL**：百分号编码非法时返回 HTTP 400 `Bad Request`，不得导致服务崩溃。
- **安全响应头**（所有响应）：`Content-Security-Policy`（默认 `'self'`，禁止外部脚本与图片）、
  `X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`、`X-Frame-Options: DENY`。

## 数据存放

- 说明库：`assets/data/faq.json`（进 git 仓库，随仓库走，重启不丢）。
- 每条记录字段与规则见下表；`updated` 由服务端写入时自动补当天日期。

## 字段规则（faq.json 每条记录）

| 字段 | 类型 | 规则 |
|---|---|---|
| q | string | 必填，非空，去空格后 ≤30 字；在库内唯一（重复拒绝） |
| category | string | 必填，取值：campus / study / exam / tool / job |
| steps | string[] | 必填，1～5 条，每条非空且 ≤50 字 |
| refs | string[] | 必填，1～2 条，每条必须是 http(s) 网址 |
| updated | string | 必填，日期 YYYY-MM-DD，新增时由服务端自动写入 |

## 接口 1：查询办事说明（主路径）

- 调用方式：`GET /api/faq?q=<问题原句>`，URL 编码，本机服务地址 `http://127.0.0.1:8080`。

**成功**（HTTP 200）：

```json
{
  "found": true,
  "q": "体育馆怎么预约",
  "category": "campus",
  "steps": ["打开体育馆预约系统", "登录后选择场馆与时段", "提交并按提示到场"],
  "refs": ["https://gym.sztu.edu.cn/?type=login"],
  "updated": "2026-11-10"
}
```

**失败 1：未收录**（HTTP 200，业务失败，页面据此提示）：

```json
{ "found": false, "code": "NOT_FOUND", "message": "暂无此说明，已记录待补充" }
```

**待补充清单记录规则（实验 6 约定先行）**：未收录时只把**真实办事问题**记入 `faq-pending.json`；
「问错对象」类请求（索要作业/考试答案、代做、改成绩等，问题原句含"写作业/答案/改成绩/代做"关键词）不记入清单，
但应答不变，仍为上述 `NOT_FOUND`（前端提示文案不改），避免把不应补录的请求混入待补充清单。
清单已有的此类历史条目在本次一并清理（属数据修订，不是应答行为变更）。

**失败 2：缺参数**（HTTP 400）：

```json
{ "found": false, "code": "MISSING_PARAM", "message": "缺少参数 q，请输入要问的问题" }
```

## 接口 2：新增说明条目（维护用，仅本机）

- 调用方式：`POST /api/faq`，Content-Type: application/json，body 为上表字段（不含 updated）。
- **Content-Type 必须为 `application/json`**（可带 `; charset=utf-8`）；否则 HTTP 415
  `{"ok":false,"code":"UNSUPPORTED_MEDIA_TYPE","message":"Content-Type 必须为 application/json"}`。
- **Origin 若存在必须为本机同源**（`http://127.0.0.1:8080` 或 `http://localhost:8080`）；
  否则 HTTP 403 `{"ok":false,"code":"FORBIDDEN_ORIGIN","message":"拒绝跨站写入"}`，防跨站请求伪造写入。
- **请求体上限 16KB**；超出返回 HTTP 413 `{"ok":false,"code":"PAYLOAD_TOO_LARGE","message":"请求体超过 16KB 上限"}`。
- **请求体必须是 JSON 对象**（`null`、数组、字符串等返回 HTTP 400 `INVALID_FIELD`），
  且只取 `q` / `category` / `steps` / `refs` 四个字段，多余字段忽略、不落盘。
- 成功：HTTP 200，返回 `{"ok": true, "q": "..."}`，并写入 faq.json。
- 失败：HTTP 400，`{"ok": false, "code": "DUPLICATE" | "INVALID_FIELD", "message": "..."}`。
  - `DUPLICATE`：q 与库内已有条目重复；
  - `INVALID_FIELD`：任一字段违反上表规则（缺字段、steps 超 5 条、refs 非网址等）。
- 未实现的方法：HTTP 405 `{"ok":false,"code":"METHOD_NOT_ALLOWED","message":"不支持的请求方法"}`。
- 服务内部异常：HTTP 500 `{"ok":false,"code":"INTERNAL_ERROR","message":"服务内部错误"}`，不返回堆栈。

## 页面行为约定

- 查询命中：弹出说明面板，显示步骤列表与依据网址链接；引用链接只允许 http(s)，外链带 `rel="noopener noreferrer"`。
- 未收录：toast 显示「暂无此说明，已记录待补充」，不得由前端编造步骤。
- 服务未启动（如直接双击 index.html 打开）：toast 提示需先启动本机服务，不假装有答案。
- 卡片图标完全本地生成（首字色块），不请求任何第三方图标接口，断网可用且不泄露访问站点。
