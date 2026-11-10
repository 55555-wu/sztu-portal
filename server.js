/**
 * SZTU 快捷导航 · 本机服务（实验 3）
 * ------------------------------------------------------------------
 * 零依赖，Node 自带模块实现两件事：
 *   1. 静态托管导航页（原来双击 index.html 的内容）
 *   2. 办事说明接口：GET /api/faq?q=  查询；POST /api/faq 新增（带字段校验）
 * 数据存放：assets/data/faq.json（随 git 仓库走，重启不丢）。
 * 启动：node server.js   （仅监听本机 127.0.0.1，不对外公开）
 * ------------------------------------------------------------------
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const FAQ_FILE = path.join(ROOT, 'assets', 'data', 'faq.json');
const FAQ_BAK = FAQ_FILE + '.bak';
const PENDING_FILE = path.join(ROOT, 'assets', 'data', 'faq-pending.json'); // 未收录问题清单
const PORT = 8080;
const HOST = '127.0.0.1'; // 只监听本机，不对外公开

const CATS = ['campus', 'study', 'exam', 'tool', 'job'];

function readFaq() {
  const raw = fs.readFileSync(FAQ_FILE, 'utf8');
  const data = JSON.parse(raw);
  return Array.isArray(data.items) ? data.items : [];
}

function today() {
  const d = new Date();
  const p = n => (n < 10 ? '0' + n : '' + n);
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

/* 字段校验：违反约定返回错误说明，通过返回 null */
function validate(item, items) {
  const q = typeof item.q === 'string' ? item.q.trim() : '';
  if (!q) return { code: 'INVALID_FIELD', message: '缺少必填字段 q（问题原句）' };
  if (q.length > 30) return { code: 'INVALID_FIELD', message: '字段 q 超过 30 字' };
  if (items.some(x => x.q === q)) return { code: 'DUPLICATE', message: '该问题已收录：' + q };
  if (!CATS.includes(item.category))
    return { code: 'INVALID_FIELD', message: '字段 category 必须是 ' + CATS.join('/') + ' 之一' };
  const steps = item.steps;
  if (!Array.isArray(steps) || steps.length < 1 || steps.length > 5)
    return { code: 'INVALID_FIELD', message: '字段 steps 必须是 1～5 条的数组' };
  if (steps.some(s => typeof s !== 'string' || !s.trim() || s.length > 50))
    return { code: 'INVALID_FIELD', message: 'steps 每条须为非空且不超过 50 字的文本' };
  const refs = item.refs;
  if (!Array.isArray(refs) || refs.length < 1 || refs.length > 2)
    return { code: 'INVALID_FIELD', message: '字段 refs 必须是 1～2 条网址' };
  if (refs.some(u => typeof u !== 'string' || !/^https?:\/\/\S+/.test(u)))
    return { code: 'INVALID_FIELD', message: 'refs 每条必须是 http(s) 网址' };
  return null;
}

function writeFaq(items) {
  fs.copyFileSync(FAQ_FILE, FAQ_BAK); // 写入前留一份备份
  fs.writeFileSync(FAQ_FILE, JSON.stringify({ items }, null, 2), 'utf8');
}

function json(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}

function serveStatic(res, urlPath) {
  let file = urlPath === '/' ? '/index.html' : urlPath;
  const full = path.normalize(path.join(ROOT, file));
  if (!full.startsWith(ROOT)) { res.writeHead(403); return res.end('Forbidden'); }
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
  fs.readFile(full, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404 Not Found'); }
    res.writeHead(200, { 'Content-Type': (types[path.extname(full)] || 'application/octet-stream') + '; charset=utf-8' });
    res.end(buf);
  });
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://' + HOST);

  // 接口 1：查询办事说明（主路径）
  if (req.method === 'GET' && u.pathname === '/api/faq') {
    const q = u.searchParams.get('q');
    if (!q || !q.trim()) return json(res, 400, { found: false, code: 'MISSING_PARAM', message: '缺少参数 q，请输入要问的问题' });
    const hit = readFaq().find(x => x.q === q.trim());
    if (!hit) {
      // 未收录：按约定记录到待补充清单（只记问题原句与时间，不记任何个人信息）
      try {
        const pend = JSON.parse(fs.readFileSync(PENDING_FILE, 'utf8'));
        if (!pend.some(x => x.q === q.trim())) {
          pend.push({ q: q.trim(), at: today() });
          fs.writeFileSync(PENDING_FILE, JSON.stringify(pend, null, 2), 'utf8');
        }
      } catch (e) { /* 记录失败不影响主应答 */ }
      return json(res, 200, { found: false, code: 'NOT_FOUND', message: '暂无此说明，已记录待补充' });
    }
    return json(res, 200, { found: true, q: hit.q, category: hit.category, steps: hit.steps, refs: hit.refs, updated: hit.updated });
  }

  // 接口 2：新增说明条目（维护用，仅本机）
  if (req.method === 'POST' && u.pathname === '/api/faq') {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => {
      let item;
      try { item = JSON.parse(body); } catch (e) { return json(res, 400, { ok: false, code: 'INVALID_FIELD', message: '请求体不是合法 JSON' }); }
      const items = readFaq();
      const err = validate(item, items);
      if (err) return json(res, 400, { ok: false, code: err.code, message: err.message });
      item.updated = today();
      items.push(item);
      writeFaq(items);
      return json(res, 200, { ok: true, q: item.q });
    });
    return;
  }

  serveStatic(res, decodeURIComponent(u.pathname));
});

server.listen(PORT, HOST, () => {
  console.log('SZTU 快捷导航已启动: http://' + HOST + ':' + PORT + ' （Ctrl+C 停止）');
});
