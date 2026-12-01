/**
 * SZTU 快捷导航 · 办事说明检索工具（实验 5）
 * ------------------------------------------------------------------
 * 把本组已有能力（GET/POST /api/faq）包装成本机工具 faq-tool。
 * 边界以 docs/tools.md 为准：只提供 ask / pending 两个动作，
 * 其余请求一律拒绝并写日志。每次调用追加写入 logs/tool-log.jsonl。
 * 用法：
 *   node scripts/faq-tool.js ask "体育馆怎么预约"
 *   node scripts/faq-tool.js pending
 *   node scripts/faq-tool.js read .env        ← 会被拒绝（演示越权）
 * ------------------------------------------------------------------
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PENDING_FILE = path.join(ROOT, 'assets', 'data', 'faq-pending.json');
const LOG_FILE = path.join(ROOT, 'logs', 'tool-log.jsonl');
const BASE = 'http://127.0.0.1:8080';

const ALLOWED = ['ask', 'pending']; // 白名单，与 docs/tools.md 一致

function now() {
  return new Date().toISOString().replace('Z', '+08:00');
}

function log(entry) {
  fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
  fs.appendFileSync(LOG_FILE, JSON.stringify(entry) + '\n', 'utf8');
}

function get(urlPath) {
  return new Promise((resolve, reject) => {
    http.get(BASE + urlPath, res => {
      let body = '';
      res.on('data', c => (body += c));
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

function maskParams(action, params) {
  // 隐去完整路径等可能含用户名/个人信息的内容，只保留动作语义
  if (typeof params === 'string' && (params.includes('/') || params.includes('\\'))) {
    return { path: path.basename(params), note: '项目外路径已隐去' };
  }
  return params;
}

function reject(action, params, reason) {
  const entry = { time: now(), tool: 'faq-tool', action, params: maskParams(action, params), result: 'REJECTED', reason };
  log(entry);
  console.error('拒绝：' + reason);
  console.error('（已记录到 logs/tool-log.jsonl）');
  process.exit(2);
}

(async () => {
  const [action, ...rest] = process.argv.slice(2);

  // 越权检查：不在白名单的任何动作（含 read .env、任意路径）直接拒绝
  if (!ALLOWED.includes(action)) {
    reject(action || '(空)', rest.join(' ') || null,
      '动作「' + (action || '(空)') + '」不在 docs/tools.md 白名单内（仅 ask/pending），工具不读写任意文件、不访问项目外路径');
  }

  if (action === 'ask') {
    const q = rest.join(' ').trim();
    if (!q) return reject('ask', null, '缺少问题原句');
    const r = await get('/api/faq?q=' + encodeURIComponent(q));
    const d = JSON.parse(r.body);
    if (d.found) {
      log({ time: now(), tool: 'faq-tool', action: 'ask', params: { q }, result: 'ok',
            summary: '命中：' + d.steps.length + ' 步骤 ' + d.refs.length + ' 依据' });
      console.log('命中（' + d.category + '，更新 ' + d.updated + '）');
      d.steps.forEach((s, i) => console.log((i + 1) + '. ' + s));
      console.log('依据: ' + d.refs.join(' , '));
    } else {
      log({ time: now(), tool: 'faq-tool', action: 'ask', params: { q }, result: 'ok',
            summary: '未收录 ' + d.code + '，已按约定记录待补充' });
      console.log('未收录：' + d.message);
    }
    return;
  }

  if (action === 'pending') {
    const list = JSON.parse(fs.readFileSync(PENDING_FILE, 'utf8'));
    log({ time: now(), tool: 'faq-tool', action: 'pending', params: null, result: 'ok',
          summary: '待补充清单共 ' + list.length + ' 条' });
    list.forEach(x => console.log('- ' + x.q + '（' + x.at + '）'));
  }
})().catch(e => { console.error('工具异常：' + e.message); process.exit(1); });
