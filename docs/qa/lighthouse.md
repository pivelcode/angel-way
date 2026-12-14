# Lighthouse · C-06

Fecha: 2026-12-14. Chrome con Lighthouse en modo móvil, sobre `localhost`.

| Página | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|
| `/web/` antes | 92 | 96 | 63 |
| `/web/` después | 100 | 100 | 63 |
| `/web/recorrido/` antes | 100 (con aviso) | 96 | 60 |
| `/web/recorrido/` después | 100 | 100 | 60 |

## Qué se corrigió
- **Contraste:** el contador de la ficha de la portada («01 / 03») tenía contraste 3,7:1. Pasó de blanco al 40 % al 62 %.
- **Títulos animados letra por letra** (etapa de la secuencia y parada del recorrido): llevaban `aria-label` sobre un `<p>`, y eso no es válido. Ahora el texto completo va en un span oculto a la vista.
- **Botones 01–05 del recorrido:** el nombre accesible no incluía el número visible. Ahora es «01 · El conjunto».
- **Buenas prácticas en 96:** era el 404 del archivo local de presentación, que solo se pide en `localhost` y solo cuando no existe.

## Lo que queda a propósito
- **SEO bajo:** la página lleva `noindex` mientras sea staging. Se quita en el lanzamiento (S-04).
- **Rendimiento:** no se midió aquí. Falta medirlo en dispositivos reales con 4G (C-06, `docs/qa/dispositivos.md`).
