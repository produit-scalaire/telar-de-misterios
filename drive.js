// Guardado en Google Drive, cifrado. Ofrece la misma forma que usa la página en la app
// de escritorio (fs.readdir, fs.readFile, fs.writeFile…), así que el resto del código no cambia.
//
// Qué ve Google: archivos «telar-xxxx.enc» con texto cifrado y una descripción cifrada.
// Ni los títulos ni el contenido de las historias salen del navegador sin cifrar.
//
// Permiso pedido: drive.file. La página solo ve los archivos que ella misma creó en tu Drive;
// no puede leer ni tocar el resto.
(function (root) {
  const C = root.TelarCripto;
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const API = 'https://www.googleapis.com/drive/v3';
  const UP = 'https://www.googleapis.com/upload/drive/v3';
  const FOLDER = 'Telar de misterios';
  const LLAVE = 'telar-llave.json';

  function createDrive(clientId) {
    let token = null, tokenExp = 0, tokenClient = null;
    let key = null, folderId = null, llave = null, llaveId = null;
    const files = new Map();      // nombre legible → {id, version}
    let queue = Promise.resolve(); // las escrituras van de a una

    function loadGis() {
      if (root.google?.accounts?.oauth2) return Promise.resolve();
      return new Promise((ok, fail) => {
        const s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
        s.onload = ok; s.onerror = () => fail(new Error('No pude cargar el inicio de sesión de Google. ¿Hay internet?'));
        document.head.append(s);
      });
    }

    // Pide (o renueva) el permiso. La primera vez abre la ventana de Google; luego suele ser automático.
    async function signIn(interactive = true) {
      await loadGis();
      const p = new Promise((ok, fail) => {
        tokenClient = root.google.accounts.oauth2.initTokenClient({
          client_id: clientId, scope: SCOPE,
          callback: r => {
            if (r.error) return fail(new Error(r.error_description || r.error));
            token = r.access_token; tokenExp = Date.now() + (r.expires_in - 60) * 1000;
            try { localStorage.setItem('telar-drive', '1'); } catch {}
            ok();
          },
          error_callback: e => fail(new Error(e.type === 'popup_closed' ? 'Cerraste la ventana de Google.' : (e.message || 'Google no dio permiso.'))),
        });
        tokenClient.requestAccessToken({ prompt: interactive ? '' : 'none' });
      });
      if (interactive) return p;
      // Sin interacción, Google puede no responder (ventana bloqueada): no esperamos para siempre.
      return Promise.race([p, new Promise((_, fail) => setTimeout(() => fail(new Error('sin respuesta')), 15000))]);
    }

    async function call(url, opts = {}, retry = true) {
      if (!token || Date.now() > tokenExp) await signIn(false).catch(() => { throw Object.assign(new Error('La sesión de Google venció. Toca «Conectar Google Drive».'), { code: 'auth' }); });
      const r = await fetch(url, { ...opts, headers: { Authorization: `Bearer ${token}`, ...(opts.headers || {}) } });
      if (r.status === 401 && retry) { token = null; return call(url, opts, false); }
      if (!r.ok) {
        let m = r.statusText, reason = '';
        try { const e = (await r.json()).error; m = e.message; reason = e.errors?.[0]?.reason || ''; } catch {}
        if (reason === 'storageQuotaExceeded' || /quota/i.test(m) && /storage/i.test(m))
          throw Object.assign(new Error('Tu Drive está lleno. Mueve la carpeta «Telar de misterios» a una unidad compartida y vuelve a intentar.'), { code: 'quota' });
        throw new Error(`Drive: ${m}`);
      }
      return r;
    }
    // Funciona también si la carpeta está en una unidad compartida.
    const all = url => url + (url.includes('?') ? '&' : '?') + 'supportsAllDrives=true';
    const json = async (url, opts) => (await call(url, opts)).json();
    const q = s => encodeURIComponent(s);

    async function find(query, fields = 'files(id,name,description,version,modifiedTime)') {
      return (await json(all(`${API}/files?q=${q(query + ' and trashed=false')}&fields=${q(fields)}&corpora=allDrives&includeItemsFromAllDrives=true&pageSize=1000`))).files;
    }

    async function upload(meta, body, id) {
      // Multipart: metadatos + contenido en una sola petición.
      const b = 'telar' + Math.random().toString(36).slice(2);
      const data = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--`;
      return json(all(`${UP}/files${id ? '/' + id : ''}?uploadType=multipart&fields=id,version,modifiedTime`), {
        method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body: data });
    }

    async function ensureFolder() {
      if (folderId) return folderId;
      const f = await find(`mimeType='application/vnd.google-apps.folder' and appProperties has { key='telar' and value='carpeta' }`);
      if (f.length) return (folderId = f[0].id);
      return (folderId = (await json(all(`${API}/files?fields=id`), { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder', appProperties: { telar: 'carpeta' } }) })).id);
    }

    // ¿Ya hay contraseña creada en este Drive?
    async function hasVault() {
      await ensureFolder();
      const f = await find(`'${folderId}' in parents and appProperties has { key='telar' and value='llave' }`);
      if (!f.length) return false;
      llaveId = f[0].id;
      llave = JSON.parse(await (await call(all(`${API}/files/${llaveId}?alt=media`))).text());
      return true;
    }
    async function createVault(password) {
      const v = await C.newVault(password);
      llaveId = (await upload({ name: LLAVE, parents: [folderId], appProperties: { telar: 'llave' } }, JSON.stringify(v.llave))).id;
      llave = v.llave; key = v.key;
    }
    async function unlock(password) { key = await C.openVault(password, llave); }
    function useKey(k) { key = k; }
    async function checkKey(k) { try { await C.decryptText(k, llave.check); return true; } catch { return false; } }

    async function refresh() {
      const list = await find(`'${folderId}' in parents and appProperties has { key='telar' and value='historia' }`);
      files.clear();
      for (const f of list) {
        let name; try { name = await C.openName(key, f.description); } catch { continue; }
        files.set(name, { id: f.id, version: f.version, modifiedTime: f.modifiedTime });
      }
      return files;
    }
    const base = p => String(p).split('/').pop();

    const fs = {
      async mkdir() {},
      async exists(p) { if (!files.size) await refresh(); return files.has(base(p)); },
      async readdir() { await refresh(); return [...files.keys()].sort().map(name => ({ name, isFile: true, isDirectory: false })); },
      async readFile(p) {
        const name = base(p); if (!files.has(name)) await refresh();
        const f = files.get(name); if (!f) throw new Error(`No existe ${name}`);
        const meta = await json(all(`${API}/files/${f.id}?fields=version,modifiedTime`));
        const text = await C.openFile(key, await (await call(all(`${API}/files/${f.id}?alt=media`))).text());
        f.version = meta.version; f.modifiedTime = meta.modifiedTime;
        return text;
      },
      writeFile(p, data) {
        const run = async () => {
          const name = base(p);
          if (!files.has(name)) await refresh();
          const f = files.get(name), body = await C.sealFile(key, data);
          if (f) {
            // Si otro dispositivo guardó desde que abrimos el archivo, no lo pisamos.
            const now = await json(all(`${API}/files/${f.id}?fields=version`));
            if (now.version !== f.version) throw Object.assign(new Error('Otro dispositivo cambió esta historia.'), { code: 'conflict' });
            const r = await upload({}, body, f.id);
            f.version = r.version; f.modifiedTime = r.modifiedTime;
          } else {
            const r = await upload({ name: `telar-${Math.random().toString(36).slice(2, 10)}.enc`, parents: [folderId],
              description: await C.sealName(key, name), appProperties: { telar: 'historia' } }, body);
            files.set(name, { id: r.id, version: r.version, modifiedTime: r.modifiedTime });
          }
        };
        const p2 = queue.then(run, run); queue = p2.catch(() => {}); return p2;
      },
    };

    // ¿Cambió la historia en otro dispositivo? (se consulta al volver a la pestaña)
    async function remoteChanged(name) {
      const f = files.get(name); if (!f) return false;
      const now = await json(all(`${API}/files/${f.id}?fields=version`));
      return now.version !== f.version;
    }

    async function info(name) { await refresh(); return files.get(name) || null; }

    return { kind: 'drive', fs, info, signIn, hasVault, createVault, unlock, useKey, checkKey, remoteChanged, get key() { return key; }, get ready() { return !!key; } };
  }

  // Recordar la clave en este dispositivo: se guarda como CryptoKey no exportable en IndexedDB.
  const DB = 'telar', STORE = 'llaves';
  function idb() {
    return new Promise((ok, fail) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
  }
  async function idbDo(mode, fn) {
    const db = await idb();
    return new Promise((ok, fail) => { const t = db.transaction(STORE, mode), r = fn(t.objectStore(STORE)); t.oncomplete = () => ok(r && r.result); t.onerror = () => fail(t.error); });
  }
  const rememberKey = k => idbDo('readwrite', s => s.put(k, 'drive'));
  const recallKey = () => idbDo('readonly', s => s.get('drive')).catch(() => null);
  const forgetKey = () => idbDo('readwrite', s => s.delete('drive')).catch(() => {});

  root.TelarDrive = { createDrive, rememberKey, recallKey, forgetKey };
})(window);
