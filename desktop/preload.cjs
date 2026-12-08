'use strict';
const {
  contextBridge,
  ipcRenderer
} = require('electron');
const actions = new Set(['new', 'load', 'save', 'svg', 'dxf', 'undo', 'redo', 'fit', 'help', 'sheetUI', 'partsUI',
  'electricalUI', 'dxfImportUI', 'modelUI', 'updateUI', 'eduUI', 'examUI', 'syncUI', 'panel:tools', 'panel:right',
  'panel:console', 'pasteInPlace', 'selectAllObjects'
]);
contextBridge.exposeInMainWorld('cadDesktop', Object.freeze({
  update: (action, ...args) => ipcRenderer.invoke('cad:update', action, ...args),
  sync: (action, ...args) => ipcRenderer.invoke('cad:sync', action, ...args),
  openTeams: () => ipcRenderer.invoke('cad:teams'),
  openCloud: () => ipcRenderer.invoke('cad:cloud'),
  openExams: () => ipcRenderer.invoke('cad:exams'),
  openEducation: () => ipcRenderer.invoke('cad:education'),
  openProject: () => ipcRenderer.invoke('cad:open'),
  saveFile: (kind, data) => ipcRenderer.invoke('cad:save', kind, data),
  onMenu: callback => {
    if (typeof callback !== 'function') return;
    ipcRenderer.on('cad:menu', (_event, action) => {
      if (actions.has(action)) callback(action);
    });
  }
}));
