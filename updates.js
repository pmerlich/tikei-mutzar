'use strict';
/* New versions come from the public releases of one GitHub repository. Nothing installs without a click. */
const REPO = require('./package.json').updates;
const num = v => String(v).replace(/^v/, '').split('.').map(Number), cmp = (a, b) => { a = num(a); b = num(b); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0); return 0; };
module.exports = function ({ updater, current, settings, saveSettings, tell, fetch, base }) {
  const root = base || `https://github.com/${REPO.owner}/${REPO.repo}/releases`, api = base ? base + '/api' : `https://api.github.com/repos/${REPO.owner}/${REPO.repo}/releases?per_page=30`;
  let state = { state: 'idle', version: current }, back = false, busy = false;
  const put = s => { state = { version: current, ...s }; tell(state); };
  updater.autoDownload = false; updater.autoInstallOnAppQuit = false; updater.disableDifferentialDownload = true;
  const text = n => (Array.isArray(n) ? n.map(x => x.note).join('\n') : String(n || '')).replace(/<[^>]*>/g, '').trim().slice(0, 1500);
  updater.on('download-progress', p => put({ ...state, state: 'downloading', percent: Math.round(p.percent) }));
  updater.on('update-downloaded', i => { busy = false; put({ state: 'ready', next: i.version, notes: text(i.releaseNotes), back }); });
  updater.on('error', () => { });
  async function from(url, allowDowngrade) { updater.allowDowngrade = allowDowngrade; updater.setFeedURL({ provider: 'generic', url }); const r = await updater.checkForUpdates(); return r?.updateInfo; }
  async function check(manual) {
    if (busy || state.state === 'ready') return state; busy = true; back = false; put({ state: 'checking' });
    try {
      const i = await from(root + '/latest/download', false);
      if (!i || cmp(i.version, current) <= 0 || (!manual && settings().hold && cmp(i.version, settings().hold) <= 0)) { busy = false; put({ state: 'none' }); return state; }
      put({ state: 'downloading', next: i.version, percent: 0 }); await updater.downloadUpdate();
    } catch (e) { busy = false; put({ state: 'error', detail: String(e.message || e).slice(0, 300) }); }
    return state;
  }
  async function rollback() {
    if (busy) return state; busy = true; back = true; put({ state: 'checking' });
    try {
      const l = await (await fetch(api)).json(), v = l.filter(r => !r.draft && !r.prerelease && /^v?\d+\.\d+\.\d+$/.test(r.tag_name) && cmp(r.tag_name, current) < 0).sort((a, b) => cmp(b.tag_name, a.tag_name))[0];
      if (!v) { busy = false; put({ state: 'noback' }); return state; }
      const i = await from(`${root}/download/${v.tag_name}`, true); put({ state: 'downloading', next: i.version, percent: 0 }); await updater.downloadUpdate();
    } catch (e) { busy = false; put({ state: 'error', detail: String(e.message || e).slice(0, 300) }); }
    return state;
  }
  function install() { if (state.state !== 'ready') return false; saveSettings({ hold: back ? current : '' }); setImmediate(() => updater.quitAndInstall(false, true)); return true; }
  return { check, rollback, install, get: () => state, cmp };
};
