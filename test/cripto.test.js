const test = require('node:test');
const assert = require('node:assert');
const C = require('../cripto.js');

test('cifra y descifra una historia con la contraseña', async () => {
  const { key, llave } = await C.newVault('una contraseña larga');
  const raw = await C.sealFile(key, '{"titulo":"La casa del lago"}');
  assert.ok(!raw.includes('casa'), 'el archivo no debe dejar ver el texto');
  const key2 = await C.openVault('una contraseña larga', JSON.parse(JSON.stringify(llave)));
  assert.strictEqual(await C.openFile(key2, raw), '{"titulo":"La casa del lago"}');
  assert.strictEqual(await C.openName(key2, await C.sealName(key, 'la-casa.json')), 'la-casa.json');
});

test('rechaza una contraseña equivocada', async () => {
  const { llave } = await C.newVault('correcta');
  await assert.rejects(C.openVault('incorrecta', llave), /incorrecta/);
});

test('cada guardado usa un IV distinto', async () => {
  const { key } = await C.newVault('x');
  assert.notStrictEqual(await C.sealFile(key, 'a'), await C.sealFile(key, 'a'));
});
