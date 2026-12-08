'use strict';
const {
  app,
  BrowserWindow,
  Menu,
  dialog,
  ipcMain,
  protocol,
  net,
  session,
  shell,
  safeStorage
} = require('electron');
const path = require('node:path');
const {
  pathToFileURL
} = require('node:url');
const fs = require('node:fs/promises');
const {
  FORMATS,
  payload,
  extension,
  readProject
} = require('./files.cjs');
const ENTRY = 'cadapp://local/index.html';
const ASSETS = new Set(['index.html', 'locale-data.js', 'locale.js', 'app.js', 'geometry.js', 'drawing.js', 'parts.js',
  'electrical.js', 'dxf-import.js', 'missions.js', 'model3d.js', 'edu-progress.js', 'sync-core.js', 'sync-ui.js', 'update-ui.js',
  'exam-practice.js', 'exam-ui.js', 'style.css', 'help.css', 'help-data.js', 'help-core.js', 'help-ui.js',
  'ui-shell.js', 'help-plate.svg', 'help-disc.svg', 'help-section.svg', 'help-tube.svg', 'help-circuit.svg',
  'help-coordinates.svg', 'icon.svg', 'manifest.webmanifest', 'sw.js', 'icon-192.png', 'icon-512.png'
]);
const ROOT = path.join(__dirname, '..', 'web');
let win = null,
  syncService = null,
  updateService = null;
protocol.registerSchemesAsPrivileged([{
  scheme: 'cadapp',
  privileges: {
    standard: true,
    secure: true,
    supportFetchAPI: true
  }
}]);
app.setName('CAD Mechanik EDU');
const primary = app.requestSingleInstanceLock();
if (!primary) {
  app.quit();
} else app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

function authorized(event) {
  if (!win || event.sender !== win.webContents || !event.senderFrame || event.senderFrame !== win.webContents
    .mainFrame || event.senderFrame.url !== ENTRY) throw Error('Niedozwolony nadawca.');
}

function send(action) {
  if (win && !win.isDestroyed()) win.webContents.send('cad:menu', action);
}

function createMenu() {
  const inPage = (label, accelerator, action) => ({
    label,
    accelerator,
    registerAccelerator: false,
    click: () => send(action)
  });
  const template = [{
      label: 'Plik',
      submenu: [{
        label: 'Nowy rysunek',
        accelerator: 'CmdOrCtrl+N',
        click: () => send('new')
      }, {
        label: 'Otwórz projekt…',
        accelerator: 'CmdOrCtrl+O',
        click: () => send('load')
      }, {
        label: 'Zapisz projekt…',
        accelerator: 'CmdOrCtrl+S',
        click: () => send('save')
      }, {
        type: 'separator'
      }, {
        label: 'Import DXF…',
        click: () => send('dxfImportUI')
      }, {
        label: 'Eksport SVG…',
        click: () => send('svg')
      }, {
        label: 'Eksport DXF…',
        click: () => send('dxf')
      }, {
        type: 'separator'
      }, {
        label: 'Arkusz / druk…',
        accelerator: 'CmdOrCtrl+P',
        click: () => send('sheetUI')
      }, {
        type: 'separator'
      }, {
        label: 'Zakończ',
        role: 'quit'
      }]
    },
    {
      label: 'Edycja',
      submenu: [inPage('Cofnij', 'CmdOrCtrl+Z', 'undo'), inPage('Ponów', 'CmdOrCtrl+Y', 'redo'), {
        type: 'separator'
      }, {
        role: 'cut',
        label: 'Wytnij'
      }, {
        role: 'copy',
        label: 'Kopiuj'
      }, {
        role: 'paste',
        label: 'Wklej'
      }, inPage('Wklej w tym samym miejscu', 'CmdOrCtrl+Shift+V', 'pasteInPlace'), {
        type: 'separator'
      }, inPage('Zaznacz wszystkie obiekty', 'CmdOrCtrl+A', 'selectAllObjects'), {
        role: 'selectAll',
        label: 'Zaznacz cały tekst w polu'
      }]
    },
    {
      label: 'Widok',
      submenu: [inPage('Dopasuj rysunek', 'F', 'fit'), {
        type: 'separator'
      }, {
        label: 'Panel narzędzi',
        click: () => send('panel:tools')
      }, {
        label: 'Panel właściwości',
        click: () => send('panel:right')
      }, {
        label: 'Konsola poleceń',
        click: () => send('panel:console')
      }, {
        type: 'separator'
      }, {
        role: 'zoomIn',
        label: 'Powiększ interfejs'
      }, {
        role: 'zoomOut',
        label: 'Pomniejsz interfejs'
      }, {
        role: 'resetZoom',
        label: 'Rzeczywisty rozmiar interfejsu'
      }, {
        type: 'separator'
      }, {
        role: 'togglefullscreen',
        label: 'Pełny ekran'
      }]
    },
    {
      label: 'Pracownie',
      submenu: [{
        label: 'Modelowanie 3D…',
        click: () => send('modelUI')
      }, {
        label: 'Elektrotechnika 12 V…',
        click: () => send('electricalUI')
      }, {
        label: 'Biblioteka części…',
        click: () => send('partsUI')
      }]
    },
    {
      label: 'Szkoła',
      submenu: [{
        label: 'Centrum edukacyjne…',
        click: () => send('eduUI')
      }, {
        label: 'Egzaminy…',
        click: () => send('examUI')
      }, {
        label: 'CAD Cloud Sync…',
        click: () => send('syncUI')
      }]
    },
    {
      label: 'Pomoc',
      submenu: [{
        label: 'Centrum pomocy',
        accelerator: 'F1',
        click: () => send('help')
      }, {
        label: 'Centrum aktualizacji…',
        click: () => send('updateUI')
      }, {
        type: 'separator'
      }, {
        label: 'O programie',
        click: () => dialog.showMessageBox(win, {
          type: 'info',
          title: 'CAD Mechanik EDU',
          message: 'CAD Mechanik EDU ' + app.getVersion(),
          detail: 'Edukacyjny edytor CAD 2D/3D • komputerowka.pl\nWersja desktopowa, praca lokalna bez internetu.\n\n© 2026 Arnold Basiński\nLicencja: GNU AGPL-3.0-or-later (wolne oprogramowanie).\nProgram nie wysyła danych bez Twojego polecenia.',
          buttons: ['OK', 'Kod źródłowy'],
          defaultId: 0,
          cancelId: 0
        }).then(r => {
          if (r.response === 1) shell.openExternal('https://github.com/bas67/cad-mechanik-edu');
        })
      }]
    }
  ];
  if (process.platform === 'darwin') template.unshift({
    role: 'appMenu'
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
const WINDOW_STATE = 'window-state.json';
async function readWindowState() {
  try {
    const st = JSON.parse(await fs.readFile(path.join(app.getPath('userData'), WINDOW_STATE), 'utf8'));
    const ok = ['x', 'y', 'width', 'height'].every(k => Number.isFinite(st[k]));
    if (!ok) return null;
    const {
      screen
    } = require('electron');
    const area = screen.getDisplayMatching({
      x: st.x,
      y: st.y,
      width: st.width,
      height: st.height
    }).workArea;
    const visible = st.x < area.x + area.width - 80 && st.x + st.width > area.x + 80 && st.y >= area.y - 20 && st.y <
      area.y + area.height - 80;
    if (!visible) return {
      width: Math.max(850, Math.min(st.width, area.width)),
      height: Math.max(600, Math.min(st.height, area.height)),
      maximized: !!st.maximized
    };
    return {
      x: st.x,
      y: st.y,
      width: Math.max(850, st.width),
      height: Math.max(600, st.height),
      maximized: !!st.maximized
    };
  } catch {
    return null;
  }
}
let saveStateTimer = null;

function rememberWindowState() {
  if (!win || win.isDestroyed()) return;
  clearTimeout(saveStateTimer);
  saveStateTimer = setTimeout(() => {
    if (!win || win.isDestroyed() || win.isMinimized()) return;
    const b = win.getNormalBounds();
    fs.writeFile(path.join(app.getPath('userData'), WINDOW_STATE), JSON.stringify({
      ...b,
      maximized: win.isMaximized()
    })).catch(() => {});
  }, 400);
}
async function createWindow() {
  const st = await readWindowState();
  win = new BrowserWindow({
    width: st?.width || 1440,
    height: st?.height || 900,
    ...(Number.isFinite(st?.x) ? {
      x: st.x,
      y: st.y
    } : {}),
    show: false,
    title: 'CAD Mechanik EDU ' + app.getVersion(),
    minWidth: 850,
    minHeight: 600,
    backgroundColor: '#101a28',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      webviewTag: false
    }
  });
  win.webContents.setWindowOpenHandler(({
    url
  }) => {
    if (url.startsWith('https://github.com/bas67/cad-mechanik-edu')) shell.openExternal(url);
    return {
      action: 'deny'
    };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (url !== ENTRY) e.preventDefault();
  });
  win.webContents.on('will-redirect', e => e.preventDefault());
  win.webContents.on('will-attach-webview', e => e.preventDefault());
  win.once('ready-to-show', () => {
    if (st?.maximized) win.maximize();
    win.show();
  });
  for (const ev of ['resize', 'move', 'maximize', 'unmaximize']) win.on(ev, rememberWindowState);
  win.on('close', () => {
    clearTimeout(saveStateTimer);
    try {
      const b = win.getNormalBounds();
      require('node:fs').writeFileSync(path.join(app.getPath('userData'), WINDOW_STATE), JSON.stringify({
        ...b,
        maximized: win.isMaximized()
      }));
    } catch {}
  });
  win.on('page-title-updated', e => e.preventDefault());
  win.on('closed', () => {
    win = null;
  });
  win.loadURL(ENTRY).catch(e => {
    dialog.showErrorBox('Nie można uruchomić CAD', e.message);
    app.quit();
  });
}
if (primary) app.whenReady().then(async () => {
  syncService = require('./sync.cjs').service(path.join(app.getPath('userData'), 'cloud-sync'), safeStorage);
  try {
    await syncService.restore();
  } catch (e) {
    console.error('CAD Sync restore:', e.message);
  }
  let publicKey = null;
  try {
    publicKey = await fs.readFile(path.join(__dirname, 'update-public.pem'), 'utf8');
  } catch (e) {
    if (e.code !== 'ENOENT') console.error('CAD update key:', e.message);
  }
  updateService = require('./update-service.cjs').service({
    dir: path.join(app.getPath('userData'), 'verified-updates'),
    version: app.getVersion(),
    target: process.platform + '-' + process.arch,
    publicKey
  });
  protocol.handle('cadapp', request => {
    const u = new URL(request.url);
    const name = u.pathname.slice(1);
    if (request.method !== 'GET' || u.host !== 'local' || u.search || !ASSETS.has(name)) return new Response(
      'Not found', {
        status: 404
      });
    return net.fetch(pathToFileURL(path.join(ROOT, name)).href);
  });
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  ipcMain.handle('cad:sync', async (event, action, ...args) => {
    authorized(event);
    switch (action) {
      case 'identity':
        return syncService.identity();
      case 'secure':
        return syncService.secure();
      case 'connect':
        return syncService.connect(args[0], args[1] === true);
      case 'disconnect':
        return syncService.disconnect();
      case 'read':
        return syncService.read();
      case 'save':
        return syncService.save(args[0]);
      case 'api':
        return syncService.call(...args);
      default:
        throw Error('Nieznana operacja synchronizacji.');
    }
  });
  ipcMain.handle('cad:update', async (event, action, ...args) => {
    authorized(event);
    switch (action) {
      case 'info':
        return {
          ...updateService.info(), packaged: app.isPackaged
        };
      case 'check':
        return updateService.check(args[0]);
      case 'download':
        return updateService.download();
      case 'list':
        return updateService.list();
      case 'remove':
        return updateService.remove(args[0]);
      case 'reveal': {
        const item = await updateService.checked(args[0]);
        const older = require('./update-core.cjs').compare(item.p.version, app.getVersion()) < 0;
        const ask = await dialog.showMessageBox(win, {
          type: 'warning',
          title: 'Zweryfikowany pakiet',
          message: older ? 'Powrót do starszej wersji wymaga ostrożności.' :
            'Otworzyć katalog zweryfikowanego pakietu?',
          detail: 'Zapisz projekty i wykonaj kopię. Zamknij CAD przed ręczną instalacją. Starsze wersje mogą nie odczytać nowych formatów. Program nie uruchomi instalatora.',
          buttons: ['Anuluj', 'Pokaż plik'],
          defaultId: 0,
          cancelId: 0
        });
        if (ask.response !== 1) return false;
        const fresh = await updateService.checked(args[0]);
        shell.showItemInFolder(fresh.file);
        return true;
      }
      case 'backup': {
        const data = await require('./update-backup.cjs').backup(path.join(app.getPath('userData'),
          'cloud-sync'), args[0], args[1]);
        const result = await dialog.showSaveDialog(win, {
          title: 'Zapisz kopię lokalną CAD',
          defaultPath: 'CAD-backup-' + new Date().toISOString().slice(0, 10) + '.json',
          filters: [{
            name: 'Kopia CAD JSON',
            extensions: ['json']
          }]
        });
        if (result.canceled || !result.filePath) return null;
        await fs.writeFile(result.filePath, JSON.stringify(data), {
          mode: 0o600
        });
        return path.basename(result.filePath);
      }
      default:
        throw Error('Nieznana operacja aktualizacji.');
    }
  });
  ipcMain.handle('cad:teams', async event => {
    authorized(event);
    await shell.openExternal('https://cad.komputerowka.pl/teams.php');
  });
  ipcMain.handle('cad:cloud', async event => {
    authorized(event);
    await shell.openExternal('https://cad.komputerowka.pl/cloud.php');
  });
  ipcMain.handle('cad:exams', async event => {
    authorized(event);
    await shell.openExternal('https://cad.komputerowka.pl/exams.php');
  });
  ipcMain.handle('cad:education', async event => {
    authorized(event);
    await shell.openExternal('https://cad.komputerowka.pl/edu.php');
  });
  ipcMain.handle('cad:open', async event => {
    authorized(event);
    const result = await dialog.showOpenDialog(win, {
      title: 'Otwórz projekt CAD',
      properties: ['openFile'],
      filters: [{
        name: FORMATS.project.name,
        extensions: ['json']
      }]
    });
    if (result.canceled || !result.filePaths[0]) return null;
    const file = result.filePaths[0];
    return {
      name: path.basename(file),
      data: await readProject(file)
    };
  });
  ipcMain.handle('cad:save', async (event, kind, data) => {
    authorized(event);
    const f = payload(kind, data);
    const result = await dialog.showSaveDialog(win, {
      title: 'Zapisz ' + f.name,
      defaultPath: f.defaultName,
      filters: [{
        name: f.name,
        extensions: [f.ext]
      }]
    });
    if (result.canceled || !result.filePath) return null;
    const file = extension(result.filePath, f.ext);
    if (file !== result.filePath) {
      try {
        await fs.access(file);
        const confirm = await dialog.showMessageBox(win, {
          type: 'warning',
          message: 'Plik już istnieje. Zastąpić go?',
          detail: path.basename(file),
          buttons: ['Nie', 'Zastąp'],
          defaultId: 0,
          cancelId: 0
        });
        if (confirm.response !== 1) return null;
      } catch (e) {
        if (e.code !== 'ENOENT') throw e;
      }
    }
    await fs.writeFile(file, data, 'utf8');
    return {
      name: path.basename(file)
    };
  });
  createMenu();
  createWindow();
  app.on('activate', () => {
    if (!win) createWindow();
  });
}).catch(e => {
  dialog.showErrorBox('CAD Mechanik EDU', e.message);
  app.quit();
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
