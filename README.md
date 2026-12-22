# Telar de misterios

Herramienta para planear la tensión de una novela o un cuento.

- Cada **misterio** es una barra sobre el eje de escenas, desde que se plantea hasta que se resuelve.
- Encima se marcan las **pistas** reales y falsas, y arriba una **curva de tensión**.
- Se puede alternar entre **orden de lectura** y **orden cronológico**.
- Cada escena tiene un **tamaño** (grande, mediana o pequeña) y el gráfico tiene tres niveles de **zoom**: Panorama muestra solo las grandes, Intermedio suma las medianas y Detalle las muestra todas. Las que no caben en el nivel quedan agrupadas en una columna «+N» que se abre al tocarla. También funciona Ctrl + rueda, o pellizcar en el celular.
- Debajo hay un **carril por personaje** con sus cambios, unidos por líneas punteadas a la revelación que los provoca.

## Instalar en Windows

Descarga `Telar-de-misterios-Setup-X.Y.Z.exe` de la última versión en [Releases](../../releases) y ejecútalo.

La app guarda cada historia sola, como archivo `.json`, en **Documentos\Mis historias**:

- Al abrirla por primera vez crea el archivo de la historia en curso.
- Cada cambio se guarda solo, menos de un segundo después.
- **Mis historias** lista los archivos de la carpeta; toca uno para abrirlo.
- Al volver a abrir la app, retoma la última historia.

Windows puede mostrar el aviso de SmartScreen porque el instalador no está firmado: «Más información» → «Ejecutar de todas formas».

## Usarla en la web (PC y celular)

Ábrela en **https://produit-scalaire.github.io/telar-de-misterios/**. En el celular, «Añadir a la pantalla de inicio» la deja como app.

En **Mis historias → Conectar Google Drive**, las historias se guardan en tu Drive, en la carpeta «Telar de misterios», y se sincronizan solas entre dispositivos:

- **Cifradas de extremo a extremo.** Se cifran en el navegador (AES-GCM de 256 bits, con la clave derivada de tu contraseña por PBKDF2-SHA256 con 600 000 iteraciones) antes de subir. Drive solo guarda archivos `telar-xxxx.enc` ilegibles; ni los títulos se ven.
- **Tu contraseña no sale del dispositivo.** Ni Google, ni GitHub, ni nadie más la recibe. Si la olvidas, las historias no se pueden recuperar.
- **Permiso mínimo.** La página pide `drive.file`: solo ve los archivos que ella misma creó, no el resto de tu Drive.
- **Recordar en este dispositivo** guarda la clave (no la contraseña) en el navegador de ese equipo, sin posibilidad de exportarla. «Olvidar en este dispositivo» la borra.
- **Carpeta:** «Telar de misterios», creada en Mi unidad. Puedes moverla o renombrarla, también a una **unidad compartida** (útil si Mi unidad está llena): la página la encuentra igual. Las historias tienen que quedarse dentro de ella.
- **Si Drive rechaza un guardado** (sin espacio, sin internet), los cambios quedan cifrados en el navegador y se suben solos en cuanto se pueda.
- **Sincronización:** al volver a la página, o cada 30 s, trae los cambios hechos en otro dispositivo. Si cambiaste la misma historia en dos lados a la vez, guarda tus cambios como copia en vez de pisar los otros.

La página nunca descarga las historias como `.json` legible. Sin Drive, la historia queda solo en ese navegador; al conectar Drive se sube cifrada y se borra la copia del navegador. Para traer un `.json` antiguo, usa **Mis historias → Traer un .json antiguo…**: se guarda cifrado en Drive.

### Configurar el acceso a Google (una vez)

La página necesita un «ID de cliente» de Google, que se pega en `GOOGLE_CLIENT_ID` en `index.html`. No es secreto.

1. En [Google Cloud Console](https://console.cloud.google.com/projectcreate) crea un proyecto, por ejemplo «Telar de misterios».
2. Activa la [Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com) en ese proyecto.
3. En [Google Auth Platform](https://console.cloud.google.com/auth/overview) configura la pantalla de consentimiento: tipo **Externo**, nombre de la app y tu correo. En **Público** (Audience) deja la app en modo **Prueba** y agrega tu correo como usuario de prueba.
4. En **Clientes** (Clients) crea un cliente de tipo **Aplicación web**. En **Orígenes de JavaScript autorizados** pon `https://produit-scalaire.github.io` (y `http://localhost:8000` si quieres probar en tu PC).
5. Copia el ID de cliente (termina en `.apps.googleusercontent.com`) en `GOOGLE_CLIENT_ID`.

## Desarrollo

- Ramas: se trabaja en `dev` y se fusiona a `main` con un pull request. Cada push a `main` publica una versión del instalador y actualiza la página web.
- Antes de fusionar a `main`, sube `version` en `package.json`; si no, la versión existente se reemplaza.
- `npm install`, luego `npm start` abre la app; `npm test` corre las pruebas; `npm run dist:win` arma el instalador.
- La app de escritorio es [Electron](https://www.electronjs.org/): `desktop/main.js` abre la ventana, `desktop/storage.js` lee y escribe solo dentro de la carpeta de historias.
