'use strict';
const { contextBridge, ipcRenderer: r } = require('electron');
const on = (ch, f) => { r.on(ch, (_e, v) => f(v)); };
contextBridge.exposeInMainWorld('host', {
  ask: (id, who, req) => r.invoke('ask', id, who, req), cancel: id => r.invoke('cancel', id), status: () => r.invoke('status'), chat: (who, sid) => r.invoke('chat', who, sid), onStep: f => on('step', f), login: who => r.invoke('login', who), locate: who => r.invoke('locate', who),
  settings: () => r.invoke('settings'), setSettings: s => r.invoke('set-settings', s), save: (kind, name, data) => r.invoke('save', kind, name, data), openPack: () => r.invoke('open-pack'),
  show: how => r.invoke('show', how), link: k => r.invoke('link', k), update: what => r.invoke('update', what), onUpdate: f => on('update', f)
});
