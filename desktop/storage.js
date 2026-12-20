// Acceso al disco para la app de escritorio.
// La página habla de rutas como "~/Documents/Mis historias/x.json"; aquí se
// traducen a la carpeta real de Documentos del sistema y nunca se sale de ella.
const fs = require('node:fs/promises');
const path = require('node:path');

const PREFIX = '~/Documents/Mis historias';

function createStorage(documentsDir) {
  const root = path.resolve(documentsDir, 'Mis historias');

  function resolve(p) {
    if (typeof p !== 'string' || (p !== PREFIX && !p.startsWith(PREFIX + '/'))) throw new Error(`Ruta no permitida: ${p}`);
    const full = path.resolve(root, '.' + p.slice(PREFIX.length));
    if (full !== root && !full.startsWith(root + path.sep)) throw new Error(`Ruta no permitida: ${p}`);
    return full;
  }

  return {
    root,
    resolve,
    async mkdir(p) { await fs.mkdir(resolve(p), { recursive: true }); },
    async exists(p) {
      try { await fs.access(resolve(p)); return true; } catch { return false; }
    },
    async readdir(p) {
      const ents = await fs.readdir(resolve(p), { withFileTypes: true });
      return ents.map(e => ({ name: e.name, isFile: e.isFile(), isDirectory: e.isDirectory() }));
    },
    async readFile(p) { return fs.readFile(resolve(p), 'utf8'); },
    async writeFile(p, data) {
      if (typeof data !== 'string') throw new Error('Solo se guarda texto.');
      const full = resolve(p);
      await fs.mkdir(path.dirname(full), { recursive: true });
      // Escribe a un temporal y renombra, para no dejar un archivo a medias si algo falla.
      const tmp = `${full}.${process.pid}.tmp`;
      await fs.writeFile(tmp, data, 'utf8');
      await fs.rename(tmp, full);
    },
  };
}

module.exports = { createStorage, PREFIX };
