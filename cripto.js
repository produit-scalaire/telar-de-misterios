// Cifrado de las historias, todo dentro del navegador.
// La contraseña nunca sale del dispositivo: de ella se deriva una clave AES-GCM de 256 bits
// con PBKDF2-SHA256, y Drive solo recibe el texto cifrado.
(function (root) {
  const subtle = (root.crypto || globalThis.crypto).subtle;
  const ITER = 600000;
  const CHECK = 'telar-ok';
  const enc = new TextEncoder(), dec = new TextDecoder();

  const b64 = buf => {
    const bytes = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const rand = n => (root.crypto || globalThis.crypto).getRandomValues(new Uint8Array(n));

  async function deriveKey(password, salt, iter = ITER) {
    const base = await subtle.importKey('raw', enc.encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    // La clave no se puede exportar: ni siquiera el código de la página puede leerla.
    return subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  async function encryptText(key, text) {
    const iv = rand(12);
    const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text));
    return { iv: b64(iv), ct: b64(ct) };
  }

  async function decryptText(key, box) {
    try {
      const pt = await subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct));
      return dec.decode(pt);
    } catch {
      throw new Error('No se pudo descifrar: la contraseña no corresponde o el archivo está dañado.');
    }
  }

  // La «llave» guarda la sal y una prueba cifrada para saber si la contraseña es correcta.
  // No contiene la contraseña ni la clave.
  async function newVault(password) {
    const salt = rand(16);
    const key = await deriveKey(password, salt);
    return { key, llave: { telar: 'llave', v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), check: await encryptText(key, CHECK) } };
  }

  async function openVault(password, llave) {
    const key = await deriveKey(password, unb64(llave.salt), llave.iter);
    let ok = false;
    try { ok = (await decryptText(key, llave.check)) === CHECK; } catch {}
    if (!ok) throw new Error('Contraseña incorrecta.');
    return key;
  }

  async function sealFile(key, text) { return JSON.stringify({ telar: 'cifrado', v: 1, ...(await encryptText(key, text)) }); }
  async function openFile(key, raw) {
    const box = JSON.parse(raw);
    if (box.telar !== 'cifrado') throw new Error('No es un archivo cifrado de Telar.');
    return decryptText(key, box);
  }
  // Nombre cifrado en una sola cadena (iv.ct), para guardarlo en la descripción del archivo.
  async function sealName(key, name) { const b = await encryptText(key, name); return `${b.iv}.${b.ct}`; }
  async function openName(key, s) { const [iv, ct] = String(s).split('.'); return decryptText(key, { iv, ct }); }

  const api = { ITER, deriveKey, encryptText, decryptText, newVault, openVault, sealFile, openFile, sealName, openName };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.TelarCripto = api;
})(typeof window !== 'undefined' ? window : globalThis);
