/**
 * SZTU 快捷导航 · 契约测试（实验 5；第 8 次结课补充访问约束用例）
 * ------------------------------------------------------------------
 * 唯一依据是约定文件 docs/api.md（不是实现代码）。逐条核对约定承诺：
 *   成功响应：字段 found/q/category/steps/refs/updated 齐全且类型正确
 *     - found 布尔；q 字符串；category ∈ campus/study/exam/tool/job
 *     - steps 为 1～5 条字符串数组（每条非空 ≤50 字）
 *     - refs 为 1～2 条 http(s) 网址；updated 为 YYYY-MM-DD
 *   失败种类在约定之内：
 *     - 未收录：HTTP 200 + {found:false, code:"NOT_FOUND", message:...}
 *     - 缺参数：HTTP 400 + {found:false, code:"MISSING_PARAM", message:...}
 *   POST 约定：成功 {ok:true,q:...}；失败 400 + code ∈ {DUPLICATE, INVALID_FIELD}
 *   访问约束（第 8 次结课）：Host 白名单 403 FORBIDDEN_HOST / 跨站 Origin 403
 *     FORBIDDEN_ORIGIN / 非 JSON 415 UNSUPPORTED_MEDIA_TYPE / 超 16KB 413
 *     PAYLOAD_TOO_LARGE / JSON null 400 INVALID_FIELD
 * 运行：先启动 node server.js，再执行 node scripts/contract-test.js
 * ------------------------------------------------------------------
 */
'use strict';
const http = require('http');

const BASE = 'http://127.0.0.1:8080';
let failed = 0;

function get(p) {
  return new Promise((res, rej) => {
    http.get(BASE + p, r => { let b = ''; r.on('data', c => (b += c)); r.on('end', () => res({ status: r.statusCode, body: b })); }).on('error', rej);
  });
}

function req(method, p, headers, body) {
  return new Promise((res, rej) => {
    const r = http.request({ host: '127.0.0.1', port: 8080, method, path: p, headers: headers || {} }, resp => {
      let b = ''; resp.on('data', c => (b += c)); resp.on('end', () => res({ status: resp.statusCode, body: b }));
    });
    r.on('error', rej);
    if (body !== undefined) r.write(body);
    r.end();
  });
}

function check(name, cond, detail) {
  if (cond) console.log('  PASS ' + name);
  else { failed++; console.log('  FAIL ' + name + (detail ? '  [' + detail + ']' : '')); }
}

const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s);
const isUrl = s => typeof s === 'string' && /^https?:\/\/\S+/.test(s);
const CATS = ['campus', 'study', 'exam', 'tool', 'job'];

(async () => {
  console.log('== 契约测试（依据 docs/api.md）==');

  // —— 接口 1 成功：字段齐全、类型正确 ——
  const r1 = await get('/api/faq?q=' + encodeURIComponent('体育馆怎么预约'));
  let d; try { d = JSON.parse(r1.body); } catch (e) { d = null; }
  check('成功响应为 HTTP 200 的 JSON', r1.status === 200 && d !== null, 'status=' + r1.status);
  check('字段齐全：found/q/category/steps/refs/updated',
    !!d && ['found', 'q', 'category', 'steps', 'refs', 'updated'].every(k => k in d),
    d ? '缺失: ' + ['found', 'q', 'category', 'steps', 'refs', 'updated'].filter(k => !(k in d)).join(',') : 'JSON 非法');
  check('类型：found 是布尔、q 是字符串', !!d && typeof d.found === 'boolean' && typeof d.q === 'string');
  check('类型：category 在枚举内', !!d && CATS.includes(d.category), d ? '值=' + d.category : '');
  check('类型：steps 为 1～5 条非空字符串（每条 ≤50 字）',
    !!d && Array.isArray(d.steps) && d.steps.length >= 1 && d.steps.length <= 5
      && d.steps.every(s => typeof s === 'string' && s.trim() && s.length <= 50));
  check('类型：refs 为 1～2 条 http(s) 网址',
    !!d && Array.isArray(d.refs) && d.refs.length >= 1 && d.refs.length <= 2 && d.refs.every(isUrl));
  check('类型：updated 为 YYYY-MM-DD', !!d && isDate(d.updated), d ? '值=' + d.updated : '');

  // —— 接口 1 失败 1：未收录 ——
  const r2 = await get('/api/faq?q=' + encodeURIComponent('怎么考驾照'));
  let e1; try { e1 = JSON.parse(r2.body); } catch (x) { e1 = null; }
  check('未收录：HTTP 200 + found:false + code=NOT_FOUND',
    r2.status === 200 && e1 && e1.found === false && e1.code === 'NOT_FOUND' && typeof e1.message === 'string',
    e1 ? 'code=' + e1.code : 'JSON 非法');

  // —— 接口 1 失败 2：缺参数 ——
  const r3 = await get('/api/faq');
  let e2; try { e2 = JSON.parse(r3.body); } catch (x) { e2 = null; }
  check('缺参数：HTTP 400 + found:false + code=MISSING_PARAM',
    r3.status === 400 && e2 && e2.found === false && e2.code === 'MISSING_PARAM' && typeof e2.message === 'string',
    e2 ? 'code=' + e2.code : 'JSON 非法');

  // —— 失败种类在约定之内：约定只承诺 NOT_FOUND / MISSING_PARAM 两种 ——
  check('失败种类未超出约定（无未知 code）',
    [e1 && e1.code, e2 && e2.code].every(c => c === 'NOT_FOUND' || c === 'MISSING_PARAM'));

  // —— 第 8 次结课：访问约束 ——
  const badOrigin = await req('POST', '/api/faq', { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
    JSON.stringify({ q: '契约测试跨站', category: 'campus', steps: ['一步'], refs: ['https://example.com'] }));
  let c1; try { c1 = JSON.parse(badOrigin.body); } catch (x) { c1 = null; }
  check('跨站 Origin：HTTP 403 + code=FORBIDDEN_ORIGIN',
    badOrigin.status === 403 && c1 && c1.ok === false && c1.code === 'FORBIDDEN_ORIGIN', 'status=' + badOrigin.status + ' code=' + (c1 && c1.code));

  const badType = await req('POST', '/api/faq', { 'Content-Type': 'text/plain' },
    JSON.stringify({ q: '契约测试纯文本', category: 'campus', steps: ['一步'], refs: ['https://example.com'] }));
  let c2; try { c2 = JSON.parse(badType.body); } catch (x) { c2 = null; }
  check('非 JSON Content-Type：HTTP 415 + code=UNSUPPORTED_MEDIA_TYPE',
    badType.status === 415 && c2 && c2.code === 'UNSUPPORTED_MEDIA_TYPE', 'status=' + badType.status + ' code=' + (c2 && c2.code));

  const huge = JSON.stringify({ q: '契约测试超大', category: 'campus', steps: ['一步'], refs: ['https://example.com'], pad: 'A'.repeat(17000) });
  const tooBig = await req('POST', '/api/faq', { 'Content-Type': 'application/json' }, huge);
  let c3; try { c3 = JSON.parse(tooBig.body); } catch (x) { c3 = null; }
  check('请求体超 16KB：HTTP 413 + code=PAYLOAD_TOO_LARGE',
    tooBig.status === 413 && c3 && c3.code === 'PAYLOAD_TOO_LARGE', 'status=' + tooBig.status + ' code=' + (c3 && c3.code));

  const nullBody = await req('POST', '/api/faq', { 'Content-Type': 'application/json' }, 'null');
  let c4; try { c4 = JSON.parse(nullBody.body); } catch (x) { c4 = null; }
  check('JSON null 请求体：HTTP 400 + code=INVALID_FIELD',
    nullBody.status === 400 && c4 && c4.code === 'INVALID_FIELD', 'status=' + nullBody.status + ' code=' + (c4 && c4.code));

  const badHost = await req('GET', '/api/faq?q=' + encodeURIComponent('体育馆怎么预约'), { Host: 'evil.example:8080' });
  let c5; try { c5 = JSON.parse(badHost.body); } catch (x) { c5 = null; }
  check('非法 Host：HTTP 403 + code=FORBIDDEN_HOST',
    badHost.status === 403 && c5 && c5.code === 'FORBIDDEN_HOST', 'status=' + badHost.status + ' code=' + (c5 && c5.code));

  console.log(failed === 0 ? '== 契约全部符合 ==' : '== ' + failed + ' 项不符合约定 ==');
  process.exit(failed === 0 ? 0 : 1);
})();
