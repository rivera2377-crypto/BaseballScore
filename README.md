# BaseballScore

Aplicación para anotaciones de marcador de juego de béisbol. Se instala como PWA (aplicación web progresiva) y funciona sin conexión, por lo que puedes llevar el marcador del partido desde el celular o la computadora, incluso sin internet.

## ¿Qué permite hacer?

- Llevar el marcador por entradas.
- Registrar carreras, hits y errores de cada equipo.
- Consultar el marcador en cualquier momento durante el juego.
- Guardar los datos del juego en el dispositivo (IndexedDB) y exportar o importar respaldos en formato JSON.

## ¿Cómo usarla?

1. Descarga o clona este repositorio.
2. Abre el archivo `index.html` en el navegador.

## Instalación como aplicación (PWA)

Para instalarla en el celular o en la computadora, la aplicación debe servirse por HTTPS, por ejemplo alojándola en GitHub Pages, Netlify Drop o Cloudflare Pages. Después, ábrela en el navegador y elige la opción «Instalar app» o «Agregar a pantalla de inicio». Una vez instalada, también funciona sin conexión.

## Respaldos

Los juegos se guardan en el dispositivo. Puedes exportar un respaldo en JSON e importarlo después para recuperar el juego.

## Archivos

- `index.html`: página principal de la aplicación.
- `app.js`: lógica principal de la aplicación e interfaz.
- `engine.js`: motor del marcador y de las anotaciones del juego.
- `style.css`: estilos de la aplicación.
- `manifest.json`: manifiesto de la PWA (nombre, ícono y configuración de instalación).
- `sw.js`: service worker que permite que la aplicación funcione sin conexión.
- `icon.svg`: ícono de la aplicación.

## Licencia

Este proyecto está bajo la licencia MIT. Consulta el archivo [LICENSE](LICENSE) para más detalles.
