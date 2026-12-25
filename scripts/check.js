/**
 * SZTU 快捷导航 · 冒烟测试（实验 5；第 8 次结课补充安全加固用例）
 * ------------------------------------------------------------------
 * 零依赖，Node 自带模块。对运行中的本机服务逐项断言：
 *   主路径 1 条：办事说明查询命中，返回字段齐全、类型正确
 *   失败路径 3 条：未收录 / 缺参数 / 非法字段（POST 校验拒绝）
 *   安全加固 9 条：静态白名单、畸形 URL、Host 白名单、跨站 Origin、
 *                 非 JSON Content-Type、16KB 请求体上限、JSON null、安全响应头
 *   另含静态页可达检查
 * 运行：先启动 node server.js，再执行 node scripts/check.js
 * 全部通过退出码 0，任一失败退出码 1。
 * ------------------------------------------------------------------
 */
'use strict';
const http = require('http');

const BASE = 'http://127.0.0.1:8080';
let failed = 0;

function req(method, urlPath, headers, body) {
  return new Promise((resolve, reject) => {
    const opts = { host: '127.0.0.1', port: 8080, method, path: urlPath, headers: Object.assign({}, headers || {}) };
    const r = http.request(opts, res => {
      let b = '';
      res.on('data', c => (b += c));
      res.on('end', () => resolve({ status: res.statusCode, body: b, headers: res.headers }));
    });
    r.on('error', reject);
    if (body !== undefined) r.write(body);
    r.end();
  });
}
const get = p => req('GET', p);
const post = (p, obj, headers) => req('POST', p, Object.assign({ 'Content-Type': 'application/json' }, headers || {}),
  typeof obj === 'string' ? obj : JSON.stringify(obj));

function check(name, cond, detail) {
  if (cond) {
    console.log('  PASS ' + name);
  } else {
    failed++;
    console.log('  FAIL ' + name + (detail ? '  [' + detail + ']' : ''));
  }
}

(async () => {
  console.log('== SZTU 快捷导航冒烟测试 ==');

  // 0. 服务可达（前置）
  let home;
  try {
    home = await get('/');
  } catch (e) {
    console.log('服务未启动（' + BASE + '），请先运行: node server.js');
    process.exit(1);
  }
  check('静态页返回 200 且含标题', home.status === 200 && home.body.includes('SZTU'), 'status=' + home.status);

  // 1. 主路径：办事说明命中，字段齐全
  const hit = await get('/api/faq?q=' + encodeURIComponent('体育馆怎么预约'));
  let d = null;
  try { d = JSON.parse(hit.body); } catch (e) {}
  check('主路径：命中返回 HTTP 200', hit.status === 200 && d && d.found === true, 'status=' + hit.status);
  check('主路径：字段 found/q/category/steps/refs/updated 齐全',
    !!d && ['found', 'q', 'category', 'steps', 'refs', 'updated'].every(k => k in d),
    d ? '缺失: ' + ['found', 'q', 'category', 'steps', 'refs', 'updated'].filter(k => !(k in d)).join(',') : 'body 非法 JSON');
  check('主路径：steps 是非空字符串数组、refs 是网址',
    !!d && Array.isArray(d.steps) && d.steps.length >= 1 && d.steps.every(s => typeof s === 'string' && s.length > 0)
      && Array.isArray(d.refs) && d.refs.every(u => /^https?:\/\//.test(u)));

  // 2. 失败路径：未收录 → NOT_FOUND（该问题已在待补充清单，去重后清单不膨胀）
  const nf = await get('/api/faq?q=' + encodeURIComponent('怎么考驾照'));
  let e1 = null; try { e1 = JSON.parse(nf.body); } catch (x) {}
  check('失败路径：未收录返回 NOT_FOUND', nf.status === 200 && e1 && e1.found === false && e1.code === 'NOT_FOUND', 'code=' + (e1 && e1.code));

  // 3. 失败路径：缺参数 → MISSING_PARAM（HTTP 400）
  const mp = await get('/api/faq');
  let e2 = null; try { e2 = JSON.parse(mp.body); } catch (x) {}
  check('失败路径：缺参数返回 MISSING_PARAM（400）', mp.status === 400 && e2 && e2.code === 'MISSING_PARAM', 'status=' + mp.status);

  // 4. 失败路径：POST 非法字段被服务端拒绝 → INVALID_FIELD（400）
  const bad = await post('/api/faq', { q: '冒烟测试非法条目', category: 'campus', steps: ['只有一步'], refs: ['不是网址'] });
  let e3 = null; try { e3 = JSON.parse(bad.body); } catch (x) {}
  check('失败路径：POST 非法字段返回 INVALID_FIELD（400）', bad.status === 400 && e3 && e3.ok === false && e3.code === 'INVALID_FIELD', 'code=' + (e3 && e3.code));

  // ===== 第 8 次结课：安全加固用例 =====

  // 5. 静态白名单：源码与 .git 不可读
  const s1 = await get('/server.js');
  check('安全：/server.js 被拒（403）', s1.status === 403, 'status=' + s1.status);
  const s2 = await get('/.git/config');
  check('安全：/.git/config 被拒（403）', s2.status === 403, 'status=' + s2.status);

  // 6. 畸形 URL：返回 400 且服务不崩
  const s3 = await get('/%E0%A4%A');
  const alive1 = await get('/');
  check('安全：畸形 URL 返回 400 且服务存活', s3.status === 400 && alive1.status === 200, 'malformed=' + s3.status + ' alive=' + alive1.status);

  // 7. Host 白名单：非本机 Host 被拒
  const s4 = await req('GET', '/', { Host: 'evil.example:8080' });
  check('安全：非本机 Host 被拒（403）', s4.status === 403, 'status=' + s4.status);

  // 8. 跨站 Origin 写入被拒
  const s5 = await post('/api/faq', { q: '跨站写入测试', category: 'campus', steps: ['一步'], refs: ['https://example.com'] }, { Origin: 'https://evil.example' });
  let se1 = null; try { se1 = JSON.parse(s5.body); } catch (x) {}
  check('安全：跨站 Origin POST 返回 403 FORBIDDEN_ORIGIN', s5.status === 403 && se1 && se1.code === 'FORBIDDEN_ORIGIN', 'status=' + s5.status + ' code=' + (se1 && se1.code));

  // 9. 非 JSON Content-Type 被拒
  const s6 = await req('POST', '/api/faq', { 'Content-Type': 'text/plain' },
    JSON.stringify({ q: '纯文本写入测试', category: 'campus', steps: ['一步'], refs: ['https://example.com'] }));
  let se2 = null; try { se2 = JSON.parse(s6.body); } catch (x) {}
  check('安全：text/plain POST 返回 415 UNSUPPORTED_MEDIA_TYPE', s6.status === 415 && se2 && se2.code === 'UNSUPPORTED_MEDIA_TYPE', 'status=' + s6.status + ' code=' + (se2 && se2.code));

  // 10. 超过 16KB 请求体被拒
  const big = JSON.stringify({ q: '超大请求体', category: 'campus', steps: ['一步'], refs: ['https://example.com'], pad: 'A'.repeat(17000) });
  const s7 = await post('/api/faq', big);
  let se3 = null; try { se3 = JSON.parse(s7.body); } catch (x) {}
  check('安全：超过 16KB 请求体返回 413 PAYLOAD_TOO_LARGE', s7.status === 413 && se3 && se3.code === 'PAYLOAD_TOO_LARGE', 'status=' + s7.status + ' code=' + (se3 && se3.code));

  // 11. JSON null 不崩溃
  const s8 = await post('/api/faq', 'null');
  let se4 = null; try { se4 = JSON.parse(s8.body); } catch (x) {}
  const alive2 = await get('/');
  check('安全：JSON null 返回 400 INVALID_FIELD 且服务存活', s8.status === 400 && se4 && se4.code === 'INVALID_FIELD' && alive2.status === 200, 'status=' + s8.status + ' alive=' + alive2.status);

  // 12. 安全响应头
  const h = home.headers;
  check('安全：响应头含 CSP / nosniff / no-referrer / X-Frame-Options',
    /default-src 'self'/.test(h['content-security-policy'] || '') && h['x-content-type-options'] === 'nosniff'
      && h['referrer-policy'] === 'no-referrer' && h['x-frame-options'] === 'DENY',
    'csp=' + (!!h['content-security-policy']));

  console.log(failed === 0 ? '== 全部通过 ==' : '== ' + failed + ' 项失败 ==');
  process.exit(failed === 0 ? 0 : 1);
})();
