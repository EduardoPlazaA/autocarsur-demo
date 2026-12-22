# Versión «Lluvia»
- `index.html`, `estilos.css`, `main.js`: página, sin compilación.
- `fuente/parabrisas.js`: escena de la portada. Solo si se modifica hay que recompilar:
  `npm i three@0.170 esbuild` y
  `npx esbuild fuente/parabrisas.js --bundle --minify --format=iife --global-name=ACS_PARABRISAS --target=es2019 --outfile=lib/parabrisas.min.js`
- `config.js`: con `API_URL` vacía usa datos de ejemplo.
- Auto: "2023 Toyota Corolla Hybrid" de tonielpro520 (Sketchfab, CC BY 4.0), sin logos. El crédito del pie es obligatorio.
- Tipografía: Archivo (OFL).
