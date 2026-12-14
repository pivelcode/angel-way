# QA automática de la web (C-04)

Fecha: 14-dic-2026, desde la sesión de Andrés. Se probó con Playwright y Chromium sobre `python3 -m http.server`. **No reemplaza C-06**: el iPhone y el Android reales, el 4G y Lighthouse los hace Camilo y van en `docs/qa/dispositivos.md`.

| Prueba | Escritorio 1440×900 | iPhone 13 (emulado) |
|---|---|---|
| Errores de consola o de red | 0 | 0 |
| Puntos clicables en la portada (2) | Abren la ficha y cierran con Esc | Igual |
| Scroll K0 → K4 | Pasos 3, 31, 70, 109 y 153 de 157; etiquetas Plano → Lote → Estructura → Fachada → Noche | Igual, con frames de móvil |
| Video del dron | Se reproduce al entrar, en silencio | Igual (`playsinline`) |
| `prefers-reduced-motion` | 5 fijas apiladas y ningún canvas | — |

**Presupuesto de peso** (`scripts/check_budget.py`):

| Medida | Resultado |
|---|---|
| Primera carga | 0,2 MB |
| Frames de escritorio | 10,9 MB |
| Frames de móvil | 4,0 MB |
| Dron | 2,8 MB |
| JS propio | ~15 KB |

Capturas en `docs/qa/web-hoja.jpg`.

## Pendiente antes de publicar
- **Textos de C-07:** los que faltan se ven con un borde punteado y la consola los lista (`[C-07] textos pendientes`). También falta el enlace de contacto (`contact.href`, de C-01): mientras sea `PENDIENTE`, el botón de contacto queda desactivado.
- **Tipografía:** usa fuentes del sistema (sin Google Fonts). Si el cliente quiere una condensada específica, se carga en `styles.css` (`--font-display`).
- **Paleta:** los colores son provisionales. Se cambian en las variables de `:root` cuando llegue C-01.
- **Staging (C-08):** esperando G0 (derechos de uso). La página ya trae `noindex`.
