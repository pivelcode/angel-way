# QA en navegador (parte de C-06) · 14-dic-2026

Se probó en el Mac de Andrés, con la web servida en local con `scripts/serve.sh` en `main` (antes de #16 y después de #16 y #17). El recorrido de la página lo hizo un script de Playwright sobre el Chrome instalado.

## Dónde
| Navegador | Tamaño | Modo |
|---|---|---|
| Chrome 158, macOS 26.5 | 1440 × 900 | escritorio |
| Chrome 158, emulando iPhone 13 | 390 × 664, DPR 3, táctil | móvil |

No se probó en Safari ni en un celular real: queda para la QA en dispositivos de C-06.

## Qué se probó
- **Portada:** carga, los 2 puntos clicables (abren el panel y cierran), la leyenda legal y los botones.
- **Secuencia:** plano → noche, con capturas en cada etapa (k0 → k4).
- **Vuelo:** el video del dron arranca en silencio y avanza.
- **Galería y contacto:** se ven, y el contacto queda deshabilitado mientras falta C-01.
- **ES/EN** en la web y en el recorrido.
- **Recorrido (`/web/recorrido/`):** las 5 paradas, el salto a una parada, el idioma, el cierre y la vuelta a la web.
- **Maqueta 3D (`/web/3d/`):** la ficha al cambiar de vista y al iniciar el recorrido.
- Errores de consola y de red, textos que se salen de la pantalla y tiempos de carga.

## Resultado
| | Escritorio | iPhone 13 |
|---|---|---|
| Errores de consola o de red | 1 antes (404 de `favicon.ico`), **0 después** | igual |
| Etapas de la secuencia | k0 → k4 | k0 → k4 |
| Puntos de la portada | 2 de 2 abren | 2 de 2 abren |
| Recorrido listo (local) | ~0,1 s | ~0,1 s |
| Textos fuera de pantalla | ninguno visible¹ | ninguno visible¹ |

¹ Las únicas alertas son del panel cerrado, que se esconde fuera de la pantalla a propósito, y de los puntos del recorrido de otras paradas, que están en opacidad 0. Ninguna se ve.

**Peso** (`scripts/check_budget.py`): todo dentro del presupuesto.
- Primera carga: 0,21 MB.
- Frames: 10,86 MB en escritorio y 3,97 MB en móvil.
- Dron: 2,81 MB.
- JS propio: 15 KB.
- El recorrido suma 6,8 MB en escritorio y 2,5 MB en móvil (`media/c3/vuelo`), que solo bajan al entrar a él. Ese script no los mide.

El manifiesto valida.

## Qué se corrigió
| Problema | Arreglo | PR |
|---|---|---|
| El título de la portada tapaba media fachada | Título a 96 px como máximo y caja de 620 px | [#16](https://github.com/pivelcode/angel-way/pull/16) |
| En Site y Structure el texto blanco y las etapas se leían mal sobre el cielo y la tierra claros | Degradado oscuro arriba y abajo, excepto en Blueprint | #16 |
| La barra fija tapaba el comienzo de la sección al llegar desde el menú | `scroll-margin-top` en las secciones | #16 |
| 404 de `favicon.ico` | Ícono SVG en línea en las 3 páginas | #16 |
| En la maqueta 3D la ficha quedaba abierta al cambiar de vista | Se cierra al cambiar de vista y al iniciar el recorrido | [#17](https://github.com/pivelcode/angel-way/pull/17) |

![Antes (izquierda) y después (derecha): portada y Site](navegador-antes-despues.jpg)

![iPhone 13: portada, Structure, recorrido 1 y 5](navegador-movil.jpg)

## Pendiente
- **Textos en PENDIENTE (C-07):** se ven con borde punteado. Son la entrada de la portada, el título del vuelo, el contacto y las fichas de los puntos.
- **Contacto sin enlace** hasta que llegue C-01.
- **QA en dispositivos reales:** Safari en iPhone y Android, con red móvil (C-06). La carga en local no dice cuánto tarda con 4G.

## C-11 · experiencia nueva (14-dic-2026)
Mismo equipo y tamaños: Chrome 158 a 1440 × 900 y emulando iPhone 13.

**Portada:** 0 errores en los dos tamaños y ningún texto fuera de pantalla. Funcionan la entrada, los 2 puntos con su panel, la ficha de datos, la secuencia k0 → k4, la cortina día/noche con 6 puntos (4 visibles en móvil por el recorte), el vuelo que se abre, los detalles con el visor, el reel, ES/EN y la salida al recorrido.

**Recorrido:** 0 errores. Funcionan las franjas de entrada, el zoom que atraviesa de una parada a la siguiente, los nombres por letras, la inercia del scroll, el cierre y el enlace directo `?p=4`, que usa el panel de la portada.

Una transición de vista abortada daba un error de consola sin efecto visible; ahora se atrapa en las dos páginas.

**Peso:** primera carga de 0,24 MB y JS propio dentro de los 30 KB.

## Velocidad y contraste en celular (C-19, 2026-12-26)
Lighthouse con celular simulado, sobre dos copias servidas en local en las mismas condiciones (dos corridas de cada una):

| | Antes | Después |
|---|---|---|
| Nota de velocidad | 88 | 91 |
| Primer contenido | 2,3 s | 2,0–2,1 s |
| Contenido principal (título de la portada) | 3,6 s | 3,2 s |

- Las letras de Google se pedían con `@import` dentro de `styles.css` y bajaban en fila. Ahora van enlazadas en cada página: **una página nueva que use `styles.css` tiene que enlazarlas**.
- `web/index.html` precarga los módulos que importa `app.js`. Si se agrega o quita uno, se actualiza esa lista.
- `--muted`, los números de capítulo y el pie subieron de contraste para llegar a 4,5:1.
- Queda a propósito el texto de «El proyecto», que empieza tenue y se oscurece al bajar; con «reducir movimiento» sale completo. Por eso la nota de accesibilidad sigue en 96.
- No mide un celular de verdad: eso sigue pendiente en C-06.
