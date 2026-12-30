'use strict';
/* Runs the user's own Codex and Claude Code, signed in to their own plans. No API keys. */
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const WIN = process.platform === 'win32', EXE = WIN ? '.exe' : '';

class EngineError extends Error { constructor(code, detail) { super(code); this.code = code; this.detail = String(detail || '').slice(0, 600); } }

/* ---------- finding the programs ---------- */
function walk(dir, name, depth, out = []) {
  let list; try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of list) {
    const p = path.join(dir, e.name);
    if (e.name.toLowerCase() === name && !e.isDirectory()) out.push(p);
    else if (e.isDirectory() && depth > 0) walk(p, name, depth - 1, out);
  }
  return out;
}
function candidates(who, env = process.env) {
  const home = os.homedir(), roam = env.APPDATA || path.join(home, 'AppData', 'Roaming'), loc = env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
  const file = who + EXE, out = [], add = p => { if (p && fs.existsSync(p)) out.push(p); };
  const dirs = (env.PATH || env.Path || '').split(path.delimiter).filter(Boolean);
  const npm = [...new Set([path.join(roam, 'npm'), ...dirs])].map(d => path.join(d, 'node_modules'));
  if (who === 'codex') {
    for (const n of npm) { walk(path.join(n, '@openai', 'codex'), file, 7, out); walk(path.join(n, '@openai', 'codex-win32-x64'), file, 5, out); }
    walk(path.join(loc, 'OpenAI'), file, 5, out); walk(path.join(loc, 'Programs', 'OpenAI'), file, 5, out);
  } else {
    for (const n of npm) { add(path.join(n, '@anthropic-ai', 'claude-code', 'bin', 'claude.exe')); walk(path.join(n, '@anthropic-ai', 'claude-code'), file, 4, out); }
    add(path.join(home, '.local', 'bin', file)); walk(path.join(roam, 'Claude', 'claude-code'), file, 2, out);
  }
  let ext = []; try { ext = fs.readdirSync(path.join(home, '.vscode', 'extensions')); } catch { }
  for (const x of ext) if (x.startsWith(who === 'codex' ? 'openai.chatgpt-' : 'anthropic.claude-code-')) walk(path.join(home, '.vscode', 'extensions', x), file, 4, out);
  for (const d of dirs) add(path.join(d, file));
  return [...new Set(out.map(p => path.normalize(p)))];
}

/* The plan pays, never an API key that happens to be set on the computer. */
function childEnv() {
  const e = { ...process.env };
  for (const k of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_BASE_URL', 'OPENAI_API_KEY', 'OPENAI_BASE_URL', 'CODEX_API_KEY', 'ELECTRON_RUN_AS_NODE', 'CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT']) delete e[k];
  e.CLAUDE_CODE_MAX_OUTPUT_TOKENS = '64000';
  return e;
}
function kill(child) {
  if (child.exitCode !== null || !child.pid) return;
  if (WIN) spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }).on('error', () => child.kill());
  else child.kill('SIGTERM');
}
function run(exe, args, { input = '', cwd, signal, timeout = 60000 } = {}) {
  return new Promise((ok, no) => {
    if (signal?.aborted) return no(new EngineError('cancelled'));
    const c = spawn(exe, args, { cwd, env: childEnv(), windowsHide: true, shell: false });
    let out = '', err = '', why = '';
    c.stdout.setEncoding('utf8').on('data', d => out += d); c.stderr.setEncoding('utf8').on('data', d => err += d);
    const stop = w => { why = why || w; kill(c); }, t = setTimeout(() => stop('timeout'), timeout), ab = () => stop('cancelled');
    signal?.addEventListener('abort', ab, { once: true });
    const end = () => { clearTimeout(t); signal?.removeEventListener('abort', ab); };
    c.on('error', e => { end(); no(new EngineError('missing', e.message)); });
    c.on('close', code => { end(); why ? no(new EngineError(why)) : ok({ code, out, err }); });
    c.stdin.on('error', () => { }); c.stdin.end(input);
  });
}
const num = v => (v.match(/\d+/g) || []).slice(0, 3).map(Number), newer = (a, b) => { for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return false; };

const found = {};
async function locate(who, chosen, fresh) {
  if (found[who] && !fresh && found[who].chosen === (chosen || '')) return found[who];
  let best = null;
  const list = chosen ? [chosen] : candidates(who);
  const got = await Promise.all(list.map(async p => { try { const r = await run(p, ['--version'], { timeout: 20000 }); return r.code === 0 ? { path: p, version: num(r.out).join('.'), n: num(r.out) } : null; } catch { return null; } }));
  for (const g of got) if (g && (!best || newer(g.n, best.n))) best = g;
  found[who] = best && { ...best, chosen: chosen || '' };
  return found[who];
}
/* state: missing | out | key | ok */
async function status(who, chosen) {
  const f = await locate(who, chosen, true); if (!f) return { state: 'missing' };
  const base = { path: f.path, version: f.version };
  try {
    if (who === 'codex') {
      const r = await run(f.path, ['login', 'status'], { timeout: 20000 }), t = r.out + r.err;
      if (r.code !== 0 || /not logged in/i.test(t)) return { ...base, state: 'out' };
      return { ...base, state: /api key/i.test(t) ? 'key' : 'ok' };
    }
    const r = await run(f.path, ['auth', 'status'], { timeout: 20000 }); let j = {}; try { j = JSON.parse(r.out); } catch { }
    if (!j.loggedIn) return { ...base, state: 'out' };
    return { ...base, state: /api|console/i.test(j.authMethod || '') ? 'key' : 'ok', plan: j.subscriptionType || '' };
  } catch (e) { return { ...base, state: 'out', detail: e.code }; }
}

/* ---------- one request ---------- */
function classify(text) {
  if (/usage limit|rate.?limit|limit reached|hit your .*limit|quota|out of credits/i.test(text)) return 'limit';
  if (/not logged in|please run \/login|log ?in again|unauthorized|\b401\b|oauth|token.*expired|invalid api key/i.test(text)) return 'out';
  if (/enotfound|econn|network|certificate|dns|error sending request|stream disconnected|connection|timed? ?out/i.test(text)) return 'net';
  if (/unexpected argument|unknown option|requires a newer version|upgrade to the latest/i.test(text)) return 'old';
  return 'failed';
}
/* An older version may not know a flag. Only flags whose absence is harmless are dropped. */
async function tolerant(exe, args, optional, opts) {
  let a = args;
  for (let i = 0; ; i++) {
    const r = await run(exe, a, opts), m = (r.err + r.out).match(/(?:unexpected argument|unknown option) ['"]?(--[a-z-]+)/i);
    if (r.code !== 0 && m && m[1] in optional && a.includes(m[1]) && i < 6) { const k = a.indexOf(m[1]); a = [...a.slice(0, k), ...a.slice(k + 1 + optional[m[1]])]; continue; }
    return r;
  }
}
const lines = t => t.split(/\r?\n/).flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } });
const PIC = /\.(png|webp|jpe?g)$/i, mime = f => /png$/i.test(f) ? 'image/png' : /webp$/i.test(f) ? 'image/webp' : 'image/jpeg';
function fromDataURL(u) { const m = /^data:(image\/(png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(u || ''); if (!m) throw new EngineError('image'); return { type: m[1], ext: m[2] === 'jpeg' ? 'jpg' : m[2], b64: m[3] }; }
const codexHome = () => process.env.CODEX_HOME || path.join(os.homedir(), '.codex');
function newest(dir, since, depth) {
  let best = null; const go = (d, n) => { let l; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of l) { const p = path.join(d, e.name); if (e.isDirectory()) { if (n > 0) go(p, n - 1); } else if (PIC.test(e.name)) { const s = fs.statSync(p); if (s.mtimeMs >= since - 2000 && s.size > 0 && (!best || s.mtimeMs > best.t)) best = { p, t: s.mtimeMs }; } } };
  go(dir, depth); return best?.p || null;
}
async function codex(exe, { prompt, images = [], picture, effort, signal, timeout }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tikei-')), since = Date.now();
  try {
    const args = ['exec'];
    images.forEach((u, i) => { const f = fromDataURL(u), p = path.join(dir, `source-${i + 1}.${f.ext}`); fs.writeFileSync(p, Buffer.from(f.b64, 'base64')); args.push('-i', p); });
    args.push('--json', '--skip-git-repo-check', '--ignore-user-config', '--ignore-rules', '--color', 'never', '-s', 'read-only', '-C', dir);
    if (effort) args.push('--effort', effort);
    args.push('-');
    const r = await tolerant(exe, args, { '--ignore-user-config': 0, '--ignore-rules': 0, '--effort': 1, '--color': 1 }, { input: prompt, cwd: dir, signal, timeout });
    const ev = lines(r.out), text = ev.filter(e => e.type === 'item.completed' && e.item?.type === 'agent_message').map(e => e.item.text).pop() || '';
    const bad = ev.filter(e => e.type === 'turn.failed' || e.type === 'error').map(e => e.error?.message || e.message || '').join(' ');
    let file = null;
    if (picture) {
      const root = path.join(codexHome(), 'generated_images'), id = ev.find(e => e.type === 'thread.started')?.thread_id;
      if (id && /^[\w-]+$/.test(id)) file = newest(path.join(root, id), since, 1);
      file = file || newest(path.join(dir, 'output'), since, 4);
      if (!file) for (const e of ev) JSON.stringify(e, (k, v) => { if (typeof v === 'string' && PIC.test(v) && path.resolve(v).startsWith(root + path.sep) && fs.existsSync(v)) file = v; return v; });
      if (file) return { image: `data:${mime(file)};base64,${fs.readFileSync(file).toString('base64')}`, text };
    }
    if (r.code !== 0 || bad) throw new EngineError(classify(bad + ' ' + r.err), bad || r.err);
    if (picture) throw new EngineError('nopic', text);
    return { text };
  } finally { fs.rm(dir, { recursive: true, force: true }, () => { }); }
}
async function claude(exe, { prompt, images = [], system, effort = 'medium', signal, timeout }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tikei-'));
  try {
    const content = images.map(u => { const f = fromDataURL(u); return { type: 'image', source: { type: 'base64', media_type: f.type, data: f.b64 } }; });
    content.push({ type: 'text', text: prompt });
    const args = ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence', '--model', 'opus', '--effort', effort, '--system-prompt', system];
    const r = await tolerant(exe, args, { '--effort': 1, '--disable-slash-commands': 0, '--no-session-persistence': 0 }, { input: JSON.stringify({ type: 'user', message: { role: 'user', content } }) + '\n', cwd: dir, signal, timeout });
    const res = lines(r.out).filter(e => e.type === 'result').pop();
    if (!res || res.is_error || r.code !== 0) { const t = `${res?.result || ''} ${(res?.errors || []).join(' ')} ${r.err}`; throw new EngineError(classify(t), t); }
    return { text: res.result || '' };
  } finally { fs.rm(dir, { recursive: true, force: true }, () => { }); }
}
async function ask(who, chosen, req) { const f = await locate(who, chosen); if (!f) throw new EngineError('missing'); return who === 'codex' ? codex(f.path, req) : claude(f.path, req); }
module.exports = { candidates, locate, status, ask, classify, EngineError };
