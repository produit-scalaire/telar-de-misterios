# Telar de misterios

Herramienta para planear la tensión de una novela o un cuento.

- Cada **misterio** es una barra sobre el eje de escenas, desde que se plantea hasta que se resuelve.
- Encima se marcan las **pistas** reales y falsas, y arriba una **curva de tensión**.
- Se puede alternar entre **orden de lectura** y **orden cronológico**.
- Debajo hay un **carril por personaje** con sus cambios, unidos por líneas punteadas a la revelación que los provoca.

## Instalar en Windows

Descarga `Telar-de-misterios-Setup-X.Y.Z.exe` de la última versión en [Releases](../../releases) y ejecútalo.

La app guarda cada historia sola, como archivo `.json`, en **Documentos\Mis historias**:

- Al abrirla por primera vez crea el archivo de la historia en curso.
- Cada cambio se guarda solo, menos de un segundo después.
- **Mis historias** lista los archivos de la carpeta; toca uno para abrirlo.
- Al volver a abrir la app, retoma la última historia.

Windows puede mostrar el aviso de SmartScreen porque el instalador no está firmado: «Más información» → «Ejecutar de todas formas».

## Usarla en el navegador

`index.html` también funciona solo, abierto en cualquier navegador. Ahí la historia queda en el almacenamiento del navegador; usa **Copiar** o **Abrir archivo .json** para respaldarla.

## Desarrollo

- Ramas: se trabaja en `dev` y se fusiona a `main` con un pull request. Cada push a `main` publica una versión.
- Antes de fusionar a `main`, sube `version` en `package.json`; si no, la versión existente se reemplaza.
- `npm install`, luego `npm start` abre la app; `npm test` corre las pruebas; `npm run dist:win` arma el instalador.
- La app de escritorio es [Electron](https://www.electronjs.org/): `desktop/main.js` abre la ventana, `desktop/storage.js` lee y escribe solo dentro de la carpeta de historias.
