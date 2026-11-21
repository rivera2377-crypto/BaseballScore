# Béisbol Score (PWA)
Archivos: index.html, style.css, engine.js (motor de eventos y estadísticas), app.js (IndexedDB, interfaz, respaldos), manifest.json, sw.js, icon.svg.
## Instalar en Android
Una PWA necesita HTTPS (o localhost). Sube la carpeta a un hosting estático gratuito (GitHub Pages, Netlify Drop, Cloudflare Pages), abre la URL en Chrome y elige menú ⋮ → “Instalar aplicación” / “Agregar a pantalla principal”. Después funciona sin conexión.
## Respaldos
Inicio → Exportar JSON (guarda el archivo). Para recuperar: Inicio → Importar JSON; valida el esquema (versión 1), pide confirmación y combina por ID sin duplicar.
## Limitaciones
No hay edición de jugadas antiguas (solo deshacer en orden), robos/pickoffs como jugada propia, registro de pitcheos, ni lanzador ganador/perdedor. Orden de bateo = orden del roster. Hecha sin probar en un teléfono real.
