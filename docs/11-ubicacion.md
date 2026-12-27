# Ubicación (C-21)

La web dice dónde queda Angel Way solo a nivel de ciudad: **Orlando, Florida**, como lo dijo el cliente (docs/04). La dirección exacta no se publica.

## Dónde sale
| Lugar | Qué muestra | De dónde lo toma |
|---|---|---|
| Portada | «Orlando, Florida» sobre la frase principal | `location.city` |
| Capítulo «Ubicación» (después de la galería) | La ciudad, sus coordenadas, una frase y un mapa de Florida con la ciudad marcada | `location.*` |
| Menú y pie | Enlace «Ubicación» | `nav.location` |
| Folleto (docs/09) | La ciudad arriba a la izquierda de la portada | `location.city` |
| Cabecera de `web/index.html` | Descripción, vista previa al compartir y `address` del JSON-LD | Escrito a mano |

## Cómo se oculta
Igual que el contacto: si `location.city` es `PENDIENTE` en `media/manifest.json`, la web quita la línea de la portada, el capítulo, sus enlaces y la ciudad del folleto. La cabecera de `web/index.html` no se oculta sola: `scripts/lanzamiento.py revisar` lo marca como bloqueo si la cabecera nombra la ciudad y el manifiesto no.

## Con el Excel del cliente
La hoja «Proyecto» tiene la pregunta «Ciudad que muestra la web» con su columna «Publicar». `scripts/cliente.py importar`:
- con «Publicar = Sí», escribe la ciudad en `location.city`;
- con «No» o vacío, la deja en `PENDIENTE` y la web la oculta;
- sin respuesta, no la toca. Si trae números (una dirección), avisa y no la escribe.

## El mapa
- El contorno sale de los límites estatales del censo de EE. UU. (dominio público), en la copia de MapLibre `docs/assets/us_states.geojson`, con una proyección simple (longitud × cos 28°) a 200 de ancho y puntos a 0,6 de distancia mínima.
- El punto es el centro de Orlando (28,54° N, 81,38° O), no el lote. La nota bajo el texto lo dice.
- Si el cliente autoriza otra ciudad, hay que mover el punto (`.loc__pin` en `web/index.html`) y la etiqueta (`.loc__cap` en `web/home.css`).

## Pendiente
- Que el cliente confirme que se puede publicar la ciudad (pregunta del guion, `docs/plantillas/presentacion-cliente.md`).
- Verlo en el navegador de escritorio y en el celular: se escribió sin navegador.
