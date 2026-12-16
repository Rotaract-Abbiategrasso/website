# Rotaract Club Abbiategrasso — sito web

Sito statico (HTML, CSS e JS senza build). Per vederlo in locale apri `index.html` nel browser,
oppure avvia un server: `python3 -m http.server` e vai su http://localhost:8000.

- `index.html`: home page
- `interact.html`: pagina dell'Interact Club Abbiategrasso
- `robots.txt` e `sitemap.xml`: istruzioni per i motori di ricerca (dominio https://www.rtcabbiategrasso.org)
- `assets/css/style.css`: stile (palette del Distretto Rotaract 2050)
- `assets/js/main.js`: menu mobile, galleria con lightbox, animazioni
- `assets/img/`: foto ottimizzate per il web (metadati EXIF rimossi)
- `assets/models/modellino.glb`: modellino 3D di Astra, mostrato con `<model-viewer>`

Le foto della III AD Rotaract 2050 sono del Circolo Fotografico Abbiatense.

## Pubblicazione

Il sito si pubblica da solo su GitHub Pages a ogni push su `main`
(workflow `.github/workflows/pages.yml`). Nelle impostazioni del repository,
in Settings → Pages, la sorgente deve essere "GitHub Actions".
Per usare un dominio proprio, aggiungi un file `CNAME` con il dominio.
