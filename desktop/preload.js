// Expone a la página la misma forma de API que usa en modo escritorio (desk.fs, desk.shell, ...),
// pero respaldada por la app de Electron.
const { contextBridge, ipcRenderer } = require('electron');

const call = (name, ...args) => ipcRenderer.invoke(`telar:${name}`, ...args);

contextBridge.exposeInMainWorld('telarDesktop', {
  fs: {
    mkdir: p => call('mkdir', p),
    exists: p => call('exists', p),
    readdir: p => call('readdir', p),
    readFile: p => call('readFile', p),
    writeFile: (p, data) => call('writeFile', p, data),
  },
  shell: { showItemInFolder: p => call('showItemInFolder', p) },
  permissions: { state: async () => 'granted' },
  app: { dock: { setIcon: async () => {} } },
});
