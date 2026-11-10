# 接口约定：办事说明查询（实验 3）

> 本约定在实现开始前定稿并单独提交（commit：约定先行）。实现时不得改动本文件；
> 若实现中发现约定不合理，须先改约定、重新提交，再改代码。

## 背景与范围

第 2 次报告 8.3 节承诺的只读接口，本次落地。只覆盖主路径上的**一步**：
用户在搜索框输入一句办事问题（如「体育馆怎么预约」）回车，返回办事步骤与依据网址。
其余功能（站点搜索、收藏、主题）仍是纯前端本地逻辑，不新增接口。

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

**失败 2：缺参数**（HTTP 400）：

```json
{ "found": false, "code": "MISSING_PARAM", "message": "缺少参数 q，请输入要问的问题" }
```

## 接口 2：新增说明条目（维护用，仅本机）

- 调用方式：`POST /api/faq`，Content-Type: application/json，body 为上表字段（不含 updated）。
- 成功：HTTP 200，返回 `{"ok": true, "q": "..."}`，并写入 faq.json。
- 失败：HTTP 400，`{"ok": false, "code": "DUPLICATE" | "INVALID_FIELD", "message": "..."}`。
  - `DUPLICATE`：q 与库内已有条目重复；
  - `INVALID_FIELD`：任一字段违反上表规则（缺字段、steps 超 5 条、refs 非网址等）。

## 页面行为约定

- 查询命中：弹出说明面板，显示步骤列表与依据网址链接。
- 未收录：toast 显示「暂无此说明，已记录待补充」，不得由前端编造步骤。
- 服务未启动（如直接双击 index.html 打开）：toast 提示需先启动本机服务，不假装有答案。
