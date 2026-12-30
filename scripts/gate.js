/**
 * 质量门禁（实验 6）：一条命令跑完全部检查
 * ------------------------------------------------------------------
 * 串联：① git diff --check（格式/空白）② 全部 js 语法检查
 *       ③ 密钥与敏感文件扫描（不打印命中内容，只打印位置）
 *       ④ 数据文件 JSON 合法性 ⑤ 冒烟测试 16 项 ⑥ 契约测试 15 项
 * 任一项失败即以非 0 退出并打印原因；不修改本脚本、不删检查项即可通过。
 * 运行：node scripts/gate.js（无需预先启动服务，脚本会自行启动并关闭）
 * ------------------------------------------------------------------
 */
'use strict';
const cp = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const NODE = process.execPath;
let failures = 0;

function step(label, ok, detail) {
  console.log((ok ? '  PASS ' : '  FAIL ') + label + (ok ? '' : '  ← ' + detail));
  if (!ok) failures++;
}
function tail(text, re) {
  return String(text || '').split('\n').filter(x => re.test(x)).slice(-6).join('\n');
}
function runNode(label, rel, re) {
  const r = cp.spawnSync(NODE, [path.join(ROOT, rel)], { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
  const out = (r.stdout || '') + (r.stderr || '');
  step(label, r.status === 0, 'exit=' + r.status + (out.trim() ? '\n' + tail(out, re || /FAIL|失败|不符合|Error/) : ''));
}
function isUp() {
  return new Promise(resolve => {
    const req = http.get('http://127.0.0.1:8080/', r => { r.resume(); resolve(r.statusCode === 200); });
    req.on('error', () => resolve(false));
    req.setTimeout(500, () => { req.destroy(); resolve(false); });
  });
}

async function main() {
  console.log('== SZTU 快捷导航 · 质量门禁 ==');

  // ① 格式：空白错误
  const d = cp.spawnSync('git', ['diff', '--check'], { cwd: ROOT, encoding: 'utf8' });
  step('① 格式：git diff --check 无空白错误', d.status === 0, String(d.stdout || d.stderr || '').trim().slice(0, 200));

  // ② 语法：全部 js
  const js = ['server.js', 'assets/js/app.js', 'assets/js/data.js',
    'scripts/check.js', 'scripts/contract-test.js', 'scripts/faq-tool.js', 'scripts/gate.js'];
  let bad = [];
  for (const f of js) {
    const r = cp.spawnSync(NODE, ['--check', path.join(ROOT, f)], { cwd: ROOT, encoding: 'utf8' });
    if (r.status !== 0) bad.push(f);
  }
  step('② 语法：' + js.length + ' 个 js 文件全部通过 node --check', bad.length === 0, bad.join(', '));

  // ③ 密钥与敏感文件扫描（模式串拆分拼接，避免扫描到脚本自身）
  const pats = [
    new RegExp(['API', '_', 'KEY', '\\s*='].join('')),
    new RegExp(['PASS', 'WORD', '\\s*='].join('')),
    new RegExp(['gh', 'p_', '[A-Za-z0-9]{20,}'].join('')),
    new RegExp(['C:', '/Users/Wu', '55555'].join('')),
    new RegExp(['BEGIN ', 'PRIVATE', ' KEY'].join(''))
  ];
  const tracked = cp.execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  const forbidden = tracked.filter(f => /(^|\/)\.env$|\.log$|\.bak$|^logs\//.test(f));
  step('③a 敏感文件未入库（.env / *.log / *.bak / logs/）', forbidden.length === 0, forbidden.join(', '));
  const leaks = [];
  for (const f of tracked) {
    // AGENTS.md 是规则文件，必然以文字描述扫描模式，属元描述而非真密钥，排除误报
    if (f === 'AGENTS.md') continue;
    if (!/\.(js|json|md|html|css|svg|txt)$/.test(f)) continue;
    const txt = fs.readFileSync(path.join(ROOT, f), 'utf8');
    txt.split('\n').forEach((ln, i) => { if (pats.some(p => p.test(ln))) leaks.push(f + ':' + (i + 1)); });
  }
  step('③b 仓库文件无明文密钥/口令/本地用户名路径', leaks.length === 0, leaks.join(', '));

  // ④ 数据文件 JSON 合法性
  let jsonBad = [];
  for (const f of ['assets/data/faq.json', 'assets/data/faq-pending.json']) {
    try { JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); }
    catch (e) { jsonBad.push(f); }
  }
  step('④ 数据：faq.json / faq-pending.json 可被 JSON 解析', jsonBad.length === 0, jsonBad.join(', '));

  // ⑤⑥ 需要本机服务：已有则用，否则自启并在退出时关闭
  let owned = false, child = null;
  if (await isUp()) {
    console.log('  NOTE 检测到 8080 已有服务进程；若刚改过 server.js，请重启服务后重测，避免用旧进程结果作证据');
  }
  if (!(await isUp())) {
    child = cp.spawn(NODE, [path.join(ROOT, 'server.js')], { cwd: ROOT, stdio: 'ignore' });
    owned = true;
    for (let i = 0; i < 25 && !(await isUp()); i++) await new Promise(r => setTimeout(r, 200));
    if (!(await isUp())) step('⑤⑥ 本机服务可访问 127.0.0.1:8080', false, '服务未就绪');
    process.on('exit', () => { if (owned && child) { try { child.kill(); } catch (e) { /* 已退出 */ } } });
  }
  if (await isUp()) {
    runNode('⑤ 冒烟测试 check.js（16 项全 PASS）', 'scripts/check.js', /FAIL|失败|全部通过/);
    runNode('⑥ 契约测试 contract-test.js（15 项全 PASS）', 'scripts/contract-test.js', /FAIL|不符合|契约全部符合/);
  }

  console.log(failures === 0 ? '== 门禁全部通过 ==' : '== ' + failures + ' 项门禁未通过，禁止提交 ==');
  process.exitCode = failures === 0 ? 0 : 1;
}
main();
