# Folleto en PDF (C-17)

Folleto horizontal (16:9), en español e inglés, para enviar por WhatsApp o correo. Usa los textos, imágenes y unidades de la web: no se diseña dos veces.

## Sacar los PDF
`node scripts/folleto.mjs` deja `build/folleto/angel-way-es.pdf` y `angel-way-en.pdf` (unos 5 MB cada uno). Necesita Node 22 o superior y Google Chrome. `build/` no se sube al repo.

También se puede desde el navegador: `/web/folleto/?lang=es`, botón «Guardar en PDF».

## Qué cambia solo
- **Residencias:** aparecen cuando `web/3d/units.json` está confirmado (docs/08), 18 por página y con la fecha en que se hizo el PDF. Los datos de ejemplo nunca salen.
- **Contacto:** la última página usa `contact.href`, `contact.email` y `contact.hours` del manifiesto. Mientras digan `PENDIENTE` solo sale la dirección de la web.
- **Código QR (C-18):** en la última página, abre la web en el celular.
- **Contacto de la presentación:** el folleto no lee `media/manifest.local.json`, porque un PDF circula.

Un PDF enviado no se actualiza: cada vez que cambien precios o estados, hay que volver a sacarlo.

## Dónde se edita
Páginas en `web/folleto/folleto.js`, diseño en `folleto.css` y textos en `media/manifest.json` (`book.*` y los de la web). La dirección de la web sale del `canonical` de `web/folleto/index.html`: si cambia el dominio, se cambia ahí.
