'use strict';
const { app, BrowserWindow, ipcMain, protocol, net, dialog, shell, Menu } = require('electron');
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const engines = require('./engines');
if (process.env.TIKEI_DATA) app.setPath('userData', process.env.TIKEI_DATA);
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
let win, updates, lastFile = null;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm' };
const LINKS = { chatgpt: 'https://chatgpt.com/', codex: 'https://developers.openai.com/codex/cli', claude: 'https://code.claude.com/docs/en/setup' };

/* settings live outside the program folder, so an update never touches them */
const sfile = () => path.join(app.getPath('userData'), 'settings.json');
let S = null;
const settings = () => { if (!S) try { S = JSON.parse(fs.readFileSync(sfile(), 'utf8')); } catch { S = {}; } return S; };
const saveSettings = p => { S = { ...settings(), ...p }; const t = sfile() + '.tmp'; fs.writeFileSync(t, JSON.stringify(S, null, 1)); fs.renameSync(t, sfile()); return S; };
const packDir = () => { const d = path.join(app.getPath('documents'), 'תיקי מוצר'); fs.mkdirSync(d, { recursive: true }); return d; };

const own = (ch, f) => ipcMain.handle(ch, (e, ...a) => { if (e.senderFrame !== win?.webContents.mainFrame || !e.senderFrame.url.startsWith('app://ui/')) throw new Error('refused'); return f(...a); });
/* sketches run in one fixed folder, so their conversations can be opened again in Codex or Claude Code */
const chats = () => { const d = path.join(app.getPath('userData'), 'chats'); fs.mkdirSync(d, { recursive: true }); return d; };
const jobs = new Map(), WHO = { gpt: 'codex', claude: 'claude' }, pathOf = w => settings().paths?.[w] || '';
own('ask', async (id, who, q) => {
  if (!WHO[who]) throw new Error('refused'); const c = new AbortController(); jobs.set(id, c);
  try { return { ok: true, ...await engines.ask(WHO[who], pathOf(who), { prompt: String(q.prompt), images: q.images || [], system: String(q.system || ''), picture: !!q.picture, home: q.keep ? chats() : undefined, onStep: s => win?.webContents.send('step', { id, ...s }), effort: ['low', 'medium', 'high'].includes(q.effort) ? q.effort : undefined, timeout: 12 * 60000, signal: c.signal }) }; }
  catch (e) { return { ok: false, code: e.code || 'failed', detail: e.detail || '', sid: e.sid }; } finally { jobs.delete(id); }
});
own('cancel', id => { jobs.get(id)?.abort(); });
own('status', async () => { const [gpt, claude] = await Promise.all(['gpt', 'claude'].map(w => engines.status(WHO[w], pathOf(w)))); return { gpt, claude }; });
own('login', async who => {
  const f = WHO[who] && await engines.locate(WHO[who], pathOf(who)); if (!f) return false; const a = who === 'gpt' ? ['login'] : ['auth', 'login'];
  if (process.platform === 'win32') spawn('cmd.exe', ['/d', '/s', '/c', `"start "login" "${f.path}" ${a.join(' ')}"`], { windowsVerbatimArguments: true, detached: true, stdio: 'ignore' }).unref(); else spawn(f.path, a, { detached: true, stdio: 'ignore' }).unref();
  return true;
});
/* the same conversation, in the original program */
own('chat', async (who, sid) => {
  const f = WHO[who] && /^[\w-]{8,64}$/.test(sid) && await engines.locate(WHO[who], pathOf(who)); if (!f) return false; const a = who === 'gpt' ? ['resume', sid] : ['--resume', sid], cwd = chats();
  if (process.platform === 'win32') spawn('cmd.exe', ['/d', '/s', '/c', `"start "chat" /D "${cwd}" "${f.path}" ${a.join(' ')}"`], { windowsVerbatimArguments: true, detached: true, stdio: 'ignore' }).unref(); else spawn(f.path, a, { cwd, detached: true, stdio: 'ignore' }).unref();
  return true;
});
own('locate', async who => { if (!WHO[who]) return null; const r = await dialog.showOpenDialog(win, { title: 'בחירת הקובץ ' + WHO[who] + '.exe', properties: ['openFile'], filters: [{ name: WHO[who], extensions: ['exe'] }] }); if (r.canceled) return null; saveSettings({ paths: { ...settings().paths, [who]: r.filePaths[0] } }); return r.filePaths[0]; });
own('settings', () => ({ prompt: settings().prompt || '', extra: settings().extra || '', tr: settings().tr || 'claude', trp: settings().trp || '', learned: settings().learned || [], version: app.getVersion(), update: updates?.get() }));
own('set-settings', p => { const o = {}; for (const k of ['prompt', 'extra', 'trp']) if (typeof p[k] === 'string') o[k] = p[k].slice(0, 60000); if (['gpt', 'claude'].includes(p.tr)) o.tr = p.tr; if (Array.isArray(p.learned)) o.learned = p.learned.filter(x => typeof x?.he === 'string' && typeof x?.en === 'string').slice(0, 400).map(x => ({ he: x.he.slice(0, 600), en: x.en.slice(0, 600) })); saveSettings(o); });
own('save', async (kind, name, data) => {
  const pdf = kind === 'pdf', ext = pdf ? 'pdf' : 'json', base = String(name).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 100) || 'pack';
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(packDir(), `${base}.${ext}`), filters: [{ name: pdf ? 'קובץ לאילוסטרייטור' : 'תיק מוצר', extensions: [ext] }] });
  if (r.canceled || !r.filePath) return null; fs.writeFileSync(r.filePath, typeof data === 'string' ? data : Buffer.from(data)); lastFile = r.filePath; return { name: path.basename(r.filePath), ai: pdf && !!illustrator() };
});
own('open-pack', async () => { const r = await dialog.showOpenDialog(win, { defaultPath: packDir(), properties: ['openFile'], filters: [{ name: 'תיק מוצר', extensions: ['json'] }] }); return r.canceled ? null : fs.readFileSync(r.filePaths[0], 'utf8'); });
function illustrator() {
  const out = []; for (const b of [process.env.ProgramFiles, process.env['ProgramFiles(x86)']]) { if (!b) continue; const a = path.join(b, 'Adobe'); let l = []; try { l = fs.readdirSync(a); } catch { } for (const d of l) if (/^Adobe Illustrator/.test(d)) { const p = path.join(a, d, 'Support Files', 'Contents', 'Windows', 'Illustrator.exe'); if (fs.existsSync(p)) out.push(p); } }
  return out.sort().pop() || null;
}
own('show', how => { if (!lastFile || !fs.existsSync(lastFile)) return false; const ai = how === 'ai' && illustrator(); if (ai) spawn(ai, [lastFile], { detached: true, stdio: 'ignore' }).unref(); else shell.showItemInFolder(lastFile); return true; });
own('link', k => { if (LINKS[k]) shell.openExternal(LINKS[k]); });
own('update', async w => { if (!updates) return { state: 'dev', version: app.getVersion() }; return w === 'check' ? updates.check(true) : w === 'back' ? updates.rollback() : w === 'install' ? updates.install() : updates.get(); });

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  const root = path.join(__dirname, 'ui');
  protocol.handle('app', async q => {
    const u = new URL(q.url), f = path.normalize(path.join(root, decodeURIComponent(u.pathname))); if (u.host !== 'ui' || !f.startsWith(root + path.sep)) return new Response('', { status: 404 });
    try { return new Response(await fs.promises.readFile(f), { headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } }); } catch { return new Response('', { status: 404 }); }
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'editMenu', label: 'עריכה' }, { label: 'תצוגה', submenu: [{ role: 'zoomIn', label: 'הגדלה' }, { role: 'zoomOut', label: 'הקטנה' }, { role: 'resetZoom', label: 'גודל רגיל' }, { role: 'togglefullscreen', label: 'מסך מלא' }] }]));
  win = new BrowserWindow({ width: 1440, height: 920, minWidth: 980, minHeight: 640, show: false, autoHideMenuBar: true, title: 'תיקי מוצר', backgroundColor: '#eef1f4', webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.session.setPermissionRequestHandler((_w, p, cb) => cb(p === 'clipboard-sanitized-write'));
  win.loadURL('app://ui/index.html'); win.on('closed', () => { for (const c of jobs.values()) c.abort(); win = null; });
  if (app.isPackaged) {
    const { autoUpdater } = require('electron-updater');
    updates = require('./updates')({ updater: autoUpdater, current: app.getVersion(), settings, saveSettings, fetch: u => net.fetch(u), tell: s => win?.webContents.send('update', s) });
    win.webContents.once('did-finish-load', () => setTimeout(() => updates.check(false), 4000)); setInterval(() => updates.check(false), 6 * 3600e3);
  }
});
app.on('window-all-closed', () => app.quit());
