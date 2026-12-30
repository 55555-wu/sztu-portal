/**
 * SZTU 快捷导航 · 本机服务（实验 3；第 8 次结课安全加固）
 * ------------------------------------------------------------------
 * 零依赖，Node 自带模块实现两件事：
 *   1. 静态托管导航页（白名单：仅页面与 assets 下 css/js/img）
 *   2. 办事说明接口：GET /api/faq?q=  查询；POST /api/faq 新增（带字段校验）
 * 数据存放：assets/data/faq.json（随 git 仓库走，重启不丢）。
 * 启动：node server.js   （仅监听本机 127.0.0.1，不对外公开）
 * 安全约束见 docs/api.md「访问约束」：Host 白名单、静态白名单、写接口防护、
 * 16KB 请求体上限、统一安全响应头；任何异常都不返回堆栈。
 * ------------------------------------------------------------------
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const ROOT_REAL = fs.realpathSync(ROOT);
const FAQ_FILE = path.join(ROOT, 'assets', 'data', 'faq.json');
const FAQ_BAK = FAQ_FILE + '.bak';
const PENDING_FILE = path.join(ROOT, 'assets', 'data', 'faq-pending.json'); // 未收录问题清单
const PORT = 8080;
const HOST = '127.0.0.1'; // 只监听本机，不对外公开

const CATS = ['campus', 'study', 'exam', 'tool', 'job'];

/* —— 安全约束（与 docs/api.md 一致）—— */
const ALLOWED_HOSTS = new Set(['127.0.0.1:8080', 'localhost:8080']);
const ALLOWED_ORIGINS = new Set(['http://127.0.0.1:8080', 'http://localhost:8080']);
const MAX_BODY_BYTES = 16 * 1024;
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
};

/* 静态托管白名单：只开放导航页与 css/js/img，源码、文档、数据、日志一律 403 */
const STATIC_RULES = [
  { re: /^\/index\.html$/, type: 'text/html' },
  { re: /^\/assets\/css\/[A-Za-z0-9._-]+\.css$/, type: 'text/css' },
  { re: /^\/assets\/js\/[A-Za-z0-9._-]+\.js$/, type: 'text/javascript' },
  { re: /^\/assets\/img\/[A-Za-z0-9._-]+\.(svg|png|jpg|jpeg|ico|webp)$/, type: null }
];
const IMG_TYPES = {
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.webp': 'image/webp'
};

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

/* 问错对象类请求不记入待补充清单（约定见 docs/api.md 待补充清单记录规则） */
const REJECT_PENDING = ['写作业', '答案', '改成绩', '代做'];
function shouldRecordPending(q) {
  return !REJECT_PENDING.some(k => q.includes(k));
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

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, Object.assign({}, SECURITY_HEADERS, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  }));
  res.end(body);
}

function sendText(res, status, text) {
  res.writeHead(status, Object.assign({}, SECURITY_HEADERS, {
    'Content-Type': 'text/plain; charset=utf-8'
  }));
  res.end(text);
}

function serveStatic(req, res, rawPath) {
  const p = rawPath === '/' ? '/index.html' : rawPath;
  let decoded;
  try { decoded = decodeURIComponent(p); } catch (e) { return sendText(res, 400, 'Bad Request'); }
  if (decoded.includes('\0')) return sendText(res, 400, 'Bad Request');
  const rule = STATIC_RULES.find(r => r.re.test(decoded));
  if (!rule) return sendText(res, 403, 'Forbidden');
  const full = path.resolve(ROOT, '.' + decoded);
  let real;
  try { real = fs.realpathSync(full); } catch (e) { return sendText(res, 404, 'Not Found'); }
  const rel = path.relative(ROOT_REAL, real);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return sendText(res, 403, 'Forbidden');
  const type = rule.type || IMG_TYPES[path.extname(real).toLowerCase()] || 'application/octet-stream';
  fs.readFile(real, (err, buf) => {
    if (err) return sendText(res, 404, 'Not Found');
    res.writeHead(200, Object.assign({}, SECURITY_HEADERS, {
      'Content-Type': type + '; charset=utf-8',
      'Cache-Control': 'no-cache'
    }));
    res.end(req.method === 'HEAD' ? undefined : buf);
  });
}

function handle(req, res) {
  let u;
  try { u = new URL(req.url, 'http://' + HOST + ':' + PORT); } catch (e) { return sendText(res, 400, 'Bad Request'); }

  // Host 白名单：防 DNS 重绑定（外部域名解析到 127.0.0.1 后借浏览器读本机服务）
  const host = String(req.headers.host || '').toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    if (u.pathname === '/api/faq')
      return sendJson(res, 403, { found: false, ok: false, code: 'FORBIDDEN_HOST', message: '仅允许通过本机地址访问' });
    return sendText(res, 403, 'Forbidden');
  }

  if (u.pathname === '/api/faq') {
    // 接口 1：查询办事说明（主路径）
    if (req.method === 'GET') {
      const q = u.searchParams.get('q');
      if (!q || !q.trim()) return sendJson(res, 400, { found: false, code: 'MISSING_PARAM', message: '缺少参数 q，请输入要问的问题' });
      let items;
      try { items = readFaq(); }
      catch (e) { return sendJson(res, 500, { found: false, code: 'INTERNAL_ERROR', message: '服务内部错误' }); }
      const hit = items.find(x => x.q === q.trim());
      if (!hit) {
        // 未收录：按约定记录到待补充清单（只记问题原句与时间，不记任何个人信息）
        try {
          const pend = JSON.parse(fs.readFileSync(PENDING_FILE, 'utf8'));
          if (Array.isArray(pend) && shouldRecordPending(q.trim()) && !pend.some(x => x.q === q.trim())) {
            pend.push({ q: q.trim(), at: today() });
            fs.writeFileSync(PENDING_FILE, JSON.stringify(pend, null, 2), 'utf8');
          }
        } catch (e) { /* 记录失败不影响主应答 */ }
        return sendJson(res, 200, { found: false, code: 'NOT_FOUND', message: '暂无此说明，已记录待补充' });
      }
      return sendJson(res, 200, { found: true, q: hit.q, category: hit.category, steps: hit.steps, refs: hit.refs, updated: hit.updated });
    }

    // 接口 2：新增说明条目（维护用，仅本机）
    if (req.method === 'POST') {
      const ctype = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (ctype !== 'application/json')
        return sendJson(res, 415, { ok: false, code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type 必须为 application/json' });

      const origin = req.headers.origin;
      if (origin !== undefined && !ALLOWED_ORIGINS.has(String(origin).toLowerCase()))
        return sendJson(res, 403, { ok: false, code: 'FORBIDDEN_ORIGIN', message: '拒绝跨站写入' });

      let chunks = [], size = 0, tooLarge = false;
      req.on('data', c => {
        if (tooLarge) return;
        size += c.length;
        if (size > MAX_BODY_BYTES) {
          tooLarge = true;
          chunks = [];
          sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE', message: '请求体超过 16KB 上限' });
          return;
        }
        chunks.push(c);
      });
      req.on('end', () => {
        if (tooLarge) return;
        try {
          let item;
          try { item = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
          catch (e) { return sendJson(res, 400, { ok: false, code: 'INVALID_FIELD', message: '请求体不是合法 JSON' }); }
          if (!item || typeof item !== 'object' || Array.isArray(item))
            return sendJson(res, 400, { ok: false, code: 'INVALID_FIELD', message: '请求体必须是 JSON 对象' });
          // 只接收约定字段，忽略多余字段
          const candidate = {
            q: typeof item.q === 'string' ? item.q.trim() : '',
            category: item.category, steps: item.steps, refs: item.refs
          };
          const items = readFaq();
          const err = validate(candidate, items);
          if (err) return sendJson(res, 400, { ok: false, code: err.code, message: err.message });
          const record = { q: candidate.q, category: candidate.category, steps: candidate.steps, refs: candidate.refs, updated: today() };
          items.push(record);
          writeFaq(items);
          return sendJson(res, 200, { ok: true, q: record.q });
        } catch (e) {
          return sendJson(res, 500, { ok: false, code: 'INTERNAL_ERROR', message: '服务内部错误' });
        }
      });
      return;
    }
    return sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED', message: '不支持的请求方法' });
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return sendText(res, 405, 'Method Not Allowed');
  return serveStatic(req, res, u.pathname);
}

const server = http.createServer((req, res) => {
  try { handle(req, res); }
  catch (e) { sendJson(res, 500, { ok: false, found: false, code: 'INTERNAL_ERROR', message: '服务内部错误' }); }
});

server.listen(PORT, HOST, () => {
  console.log('SZTU 快捷导航已启动: http://' + HOST + ':' + PORT + ' （Ctrl+C 停止）');
});
