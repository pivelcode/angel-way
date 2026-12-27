# Modo presentación (C-14)

La misma web, manejada por paradas, para mostrarla en una pantalla grande. Solo se activa con `?presentar` en la dirección; sin eso la web no descarga nada de más.

| Dirección | Para qué |
|---|---|
| `/web/?presentar` | Reunión: la maneja quien presenta |
| `/web/?presentar=auto` | Sala de ventas: tras 60 s sin uso se recorre sola, en bucle. Oculta «3D» y bloquea los enlaces que sacan de la página |
| `/web/?presentar=auto&espera=30` | Igual, con otra espera en segundos (mínimo 10) |

## Controles
| Tecla | Acción |
|---|---|
| → ↓ AvPág, Espacio, Enter | Siguiente parada |
| ← ↑ RePág | Parada anterior |
| Inicio / Fin | Primera / última |
| A | Automático (pausar o seguir) |
| F | Pantalla completa |

Un control de diapositivas que mande AvPág y RePág sirve sin configurar nada. Al mover el ratón o tocar la pantalla aparecen los botones; se van a los 3,5 s. Un toque detiene el automático.

## Códigos QR (C-18)
Solo en `?presentar=auto`:
- **Recorrido automático:** en la obra, el vuelo y el contacto sale abajo a la derecha un código que abre la web en el celular. Se va al tocar la pantalla, y no sale donde taparía textos o botones.
- **Ficha de un apartamento:** en vez de botones muestra un código que abre esa misma ficha en el celular, con «Me interesa». Un apartamento vendido no lo lleva.

El folleto (docs/09) lleva el de la web en la última página. Los códigos los hace `web/qr.js` en el navegador, sin servicios externos, y no cuentan quién los escanea. Llevan la dirección del `canonical` de cada página: **si cambia el dominio**, se cambia en `web/index.html` y `web/folleto/index.html`, y hay que volver a sacar los PDF. Lo impreso con la dirección vieja solo sirve mientras esa dirección siga abierta.

## Cómo funciona
- `web/present.js` y `web/present.css` tienen todo el modo; `web/app.js` solo le pasa la lista de paradas.
- Las paradas salen del manifiesto: capítulos, etapas de la obra y paradas del vuelo. Un capítulo más alto que la pantalla se reparte en varias.
- El navegador solo deja entrar a pantalla completa con un toque o una tecla: hay que pulsar F o el botón una vez.

## Probado (2026-12-26)
Navegador de escritorio a 1920 × 1080 y emulación de celular a 375 × 812. **Falta** probarlo con un control físico, en un televisor y en una pantalla táctil reales.
