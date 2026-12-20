const { app, BrowserWindow, ipcMain, shell, Menu } = require('electron');
const path = require('node:path');
const { createStorage } = require('./storage');

let storage;

function createWindow() {
  const win = new BrowserWindow({
    width: 1320,
    height: 880,
    minWidth: 720,
    minHeight: 500,
    title: 'Telar de misterios',
    backgroundColor: '#2b1f4b',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  // Los enlaces externos se abren en el navegador, no dentro de la app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile(path.join(__dirname, '..', 'index.html'));
}

function handle(name, fn) {
  ipcMain.handle(`telar:${name}`, async (_e, ...args) => fn(...args));
}

app.whenReady().then(() => {
  storage = createStorage(app.getPath('documents'));
  handle('mkdir', p => storage.mkdir(p));
  handle('exists', p => storage.exists(p));
  handle('readdir', p => storage.readdir(p));
  handle('readFile', p => storage.readFile(p));
  handle('writeFile', (p, data) => storage.writeFile(p, data));
  handle('showItemInFolder', async p => {
    const full = storage.resolve(p);
    if (full === storage.root || p.endsWith('/')) await shell.openPath(storage.root);
    else shell.showItemInFolder(full);
  });

  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Archivo', submenu: [
      { label: 'Abrir carpeta de historias', click: () => shell.openPath(storage.root) },
      { type: 'separator' },
      { role: 'quit', label: 'Salir' },
    ] },
    { label: 'Editar', submenu: [
      { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' },
      { role: 'paste', label: 'Pegar' }, { role: 'selectAll', label: 'Seleccionar todo' },
    ] },
    { label: 'Ver', submenu: [
      { role: 'reload', label: 'Recargar' }, { role: 'toggleDevTools', label: 'Herramientas de desarrollo' },
      { type: 'separator' },
      { role: 'resetZoom', label: 'Tamaño real' }, { role: 'zoomIn', label: 'Acercar' },
      { role: 'zoomOut', label: 'Alejar' }, { type: 'separator' },
      { role: 'togglefullscreen', label: 'Pantalla completa' },
    ] },
  ]));

  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
