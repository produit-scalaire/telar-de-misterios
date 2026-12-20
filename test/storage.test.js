const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createStorage } = require('../desktop/storage');

const DIR = '~/Documents/Mis historias';

function tmpStorage() {
  const docs = fs.mkdtempSync(path.join(os.tmpdir(), 'telar-'));
  return { docs, st: createStorage(docs) };
}

test('guarda, lista y vuelve a leer una historia', async () => {
  const { docs, st } = tmpStorage();
  await st.mkdir(DIR, { recursive: true });
  assert.strictEqual(await st.exists(`${DIR}/a.json`), false);
  await st.writeFile(`${DIR}/a.json`, '{"titulo":"A"}', 'utf8');
  assert.strictEqual(await st.exists(`${DIR}/a.json`), true);
  assert.strictEqual(await st.readFile(`${DIR}/a.json`, 'utf8'), '{"titulo":"A"}');
  assert.deepStrictEqual(await st.readdir(DIR), [{ name: 'a.json', isFile: true, isDirectory: false }]);
  assert.ok(fs.existsSync(path.join(docs, 'Mis historias', 'a.json')));
});

test('no deja salir de la carpeta de historias', async () => {
  const { st } = tmpStorage();
  await assert.rejects(st.readFile(`${DIR}/../secreto.txt`), /no permitida/);
  await assert.rejects(st.writeFile('/etc/passwd', 'x'), /no permitida/);
  await assert.rejects(st.readFile('~/Documents/Mis historias-otra/x.json'), /no permitida/);
});
