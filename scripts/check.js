/**
 * SZTU 快捷导航 · 冒烟测试（实验 5）
 * ------------------------------------------------------------------
 * 零依赖，Node 自带模块。对运行中的本机服务逐项断言：
 *   主路径 1 条：办事说明查询命中，返回字段齐全、类型正确
 *   失败路径 3 条：未收录 / 缺参数 / 非法字段（POST 校验拒绝）
 *   另含静态页可达检查
 * 运行：先启动 node server.js，再执行 node scripts/check.js
 * 全部通过退出码 0，任一失败退出码 1。
 * ------------------------------------------------------------------
 */
'use strict';
const http = require('http');

const BASE = 'http://127.0.0.1:8080';
let failed = 0;

function get(urlPath) {
  return new Promise((resolve, reject) => {
    http.get(BASE + urlPath, res => {
      let body = '';
      res.on('data', c => (body += c));
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

function post(urlPath, obj) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(obj);
    const req = http.request(BASE + urlPath, { method: 'POST', headers: { 'Content-Type': 'application/json' } }, res => {
      let body = '';
      res.on('data', c => (body += c));
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject);
    req.end(data);
  });
}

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

  console.log(failed === 0 ? '== 全部通过 ==' : '== ' + failed + ' 项失败 ==');
  process.exit(failed === 0 ? 0 : 1);
})();
