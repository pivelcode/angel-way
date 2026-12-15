# Arquitectura técnica · fase 1 (v0.2)

## Flujo completo

```
source/vistas (PDF de Baena, panorámicas 2,6:1 en C1 y C2)
   │  A-01: subir a vidIQ como referencias (sin recortar)
   ▼
A-02: ancla 16:9 de C1 (outpainting) → media/c1/k3.jpg
   │  A-03: K1, K2 y K4 sobre el ancla · A-04: noche 16:9 de C2
   ▼
C-05e align_check.py --fix: alinea cada keyframe con el ancla (gratis)   ◄── G1
   │  A-06: minimax-h3 768p, 4 s, startFrame = Kn, endFrame = Kn+1
   ▼
media/c1/tN/clip-768.mp4
   │  C-05a extract_frames.sh → d/ (1366 px) y m/ (720×1280)
   ▼
media/c1/tN/d/001.avif…  m/001.avif…
   │  C-05c build_manifest.py → media/manifest.json
   ▼
web/ lee el manifiesto → canvas por scroll, puntos clicables y video del dron
C-09: reel 9:16 con ffmpeg a partir de los mismos clips (gratis)
```

## Cámaras

| ID | Nombre | Referencias | Ancla 16:9 | Uso en la web |
|---|---|---|---|---|
| C1 | Aérea patio y piscina | `render-aereo-piscina.jpg` (2,63:1) + `sketchup-aereo.jpg` | `media/c1/k3.jpg` (A-02) | Secuencia de scroll K0→K4 |
| C2 | Calle, fachada oeste | `render-oeste-dia.jpg` (2,76:1) + `elev-oeste.png` | `media/c2/noche.jpg` (A-04) | Portada de noche con puntos clicables |
| C3 | Aérea del acceso al atardecer | `render-aereo-atardecer.jpg` (ya es 16:9) | `media/c3/base.jpg` | Video del dron y galería |

**Regla:** dentro de una cámara la composición no se mueve entre keyframes. Un desfase menor se corrige con `align_check.py --fix`. Si pasa del 3 %, se repite la imagen (dentro de la reserva).

## Etapas de C1

| Keyframe | Etapa (ES / EN) | Origen | Tramo hacia la siguiente |
|---|---|---|---|
| K0 | Plano / Blueprint | `elev-sur-piscina.png` | T0: **fundido** en la web (0,6 s), sin frames |
| K1 | Lote / Site | IA (A-03) | T1: clip de 4 s |
| K2 | Estructura / Structure | IA (A-03) | T2: clip de 4 s |
| K3 | Fachada / Facade | Ancla (A-02) | T3: clip de 4 s, de día a noche |
| K4 | Noche / Night | IA (A-03) | Fin: botón «Ver vuelo» |

En los tramos con `transition: "crossfade"` la web **no** lee `pattern` ni `count`: hace el fundido entre las imágenes fijas de `from` y `to` según el progreso del scroll. Sirve para T0 y como respaldo de cualquier tramo que falle.

## Frames (C-05a)

Los clips salen de vidIQ a 1344×768 y 24 fps. Se extraen a 12 fps y en **AVIF calidad 50**: en este material WebP pesaba el doble (unos 150 KB por frame) y no entraba en el presupuesto. AVIF lo deja en unos 85 KB por frame sin diferencia visible, y lo soportan Safari 16.4+, Chrome y Firefox.

| Carpeta | Tamaño | Peso medio |
|---|---|---|
| `d/%03d.avif` | 1344×768, nativo | ~85 KB |
| `m/%03d.avif` | 432×768, recorte centrado 9:16 nativo (no se amplía) | ~31 KB |

Recortes de A-09: T1 hasta 3,04 s (37 frames), T2 hasta 3,5 s (42) y T3 completo (54). **Total: 133 frames.**

```bash
scripts/extract_all.sh          # los 3 tramos + fijas web + manifiesto + presupuesto
scripts/extract_frames.sh media/c1/t3/clip-768.mp4 media/c1/t3 12   # un tramo
AVIF_QUALITY=45 scripts/extract_all.sh   # si hay que bajar peso
```

- La numeración empieza en `001`. Si el recorte centrado de móvil corta el edificio, se agrega `crop_x` (de 0 a 1) al tramo en el manifiesto y el script lo usa. Ese cambio de esquema va en su propio PR.
- **Fijas para la web:** `scripts/web_assets.py` crea un `.webp` (máx. 1920 px, sacado del `-4k.jpg` si existe) junto a cada imagen del manifiesto. La web cambia la extensión y siempre pide el `.webp`. El mismo script arma `media/c1/k0.png` desde la elevación sur y `media/c3/dron-web.mp4` (sin audio, CRF 24, 6,5 s).

## Reel 9:16 (C-09)

```bash
scripts/make_reel.sh                      # → media/reel/angel-way-reel.mp4
LEYENDA="Imagen ilustrativa." scripts/make_reel.sh media/reel/angel-way-reel-es.mp4
```
Usa los recortes de A-09: T1 3,04 s, T2 3,5 s, T3 completo y el dron 6,5 s. Cada clip se recorta al centro en 9:16 y se escala a 1080×1920 a 30 fps. Los clips se unen con `xfade` de 0,3 s, la música entra con un fundido de 0,3 s y sale con uno de 1,5 s, y la leyenda va abajo con `drawtext`. Resultado actual: 16,6 s, 17 MB.

Salida: `media/reel/angel-way-reel.mp4`, H.264, CRF 20, de 15 a 20 s, con la leyenda «Artist's rendering» en la parte inferior.

## Contrato de datos

`media/manifest.json`, validado por `docs/contratos/manifest.schema.json`. La web no conoce ninguna ruta: todo sale de aquí. Andrés escribe `cameras`, `stages`, `sequences[].clip` y `hotspots[].points`. Camilo escribe `copy`, `hotspots[].title/body` y, con el script, `sequences[].count/bytes`.

## Web (C-04)

**Pila:** HTML, CSS y JS (módulos ES) sin framework ni compilación. Se sirve estático. Para desarrollo local: `python3 -m http.server -d . 8080` desde la raíz del repo y abrir `http://localhost:8080/web/`. La web pide `../media/manifest.json`.

**Archivos:** `web/index.html`, `web/styles.css`, `web/app.js`, `web/sequence.js` (motor de secuencia), `web/pins.js` (puntos sobre imágenes con cover), `web/motion.js` (scroll con inercia y bucle de animación, C-12), `web/home.css` (dirección de arte de la portada, C-12; reemplaza a `experiencia.css`) y `web/flight.js` + `web/flight.css` (el recorrido en vuelo continuo, ahora un capítulo de la portada en `#recorrido`; C-12). `web/lens.js` es la postproducción en vivo (WebGL, un pase): efecto maqueta (tilt-shift), bloom, aberración cromática, viñeta, color y desenfoque por velocidad; se aplica al vuelo y a la secuencia, con un look por toma, y sin WebGL o con movimiento reducido se ve el lienzo 2D. `web/recorrido/` solo redirige a `../#recorrido` y `?p=N` lleva a la parada N+1 (`#recorrido-N`).

**Secciones en orden:**
1. **Portada (C2, noche).** Imagen a pantalla completa con `object-fit: cover`. Los puntos clicables son un SVG superpuesto con `viewBox="0 0 1 1"` y `preserveAspectRatio` igual que la imagen. Al tocar un punto se abre una ficha lateral (título, texto y botón «Contactar»). En móvil la imagen se recorta al centro y los puntos se recalculan con la misma transformación de `cover`.
2. **De plano a realidad (C1).** Sección alta (`height: 400vh`) con un `<canvas>` fijo (`position: sticky; top: 0`). Se calcula el progreso `p` de 0 a 1 y se elige el frame. Hay una barra de etapas (K0…K4) que marca la etapa actual y permite saltar con clic, con desplazamiento suave.
3. **Vuelo (C3).** `<video muted playsinline loop preload="none" poster="...">` que se reproduce al entrar en pantalla (IntersectionObserver).
4. **Galería.** Fachada de día (K3), noche (K4) y C3, con un selector tipo píldora.
5. **Contacto.** Formulario o enlace a WhatsApp o correo, según C-01, con la leyenda legal.

**Motor de secuencia (`sequence.js`):**
- Toma la lista plana de frames de todos los tramos, en orden. Los tramos `crossfade` ocupan un largo de scroll equivalente a 24 frames y se dibujan mezclando las dos imágenes fijas con `globalAlpha`.
- **Carga progresiva:** al iniciar, primero los frames extremos de cada tramo (inicio y fin), luego el tramo actual completo y después los vecinos. Concurrencia máxima de 6 descargas.
- Si el frame pedido no ha cargado, dibuja el más cercano que sí esté (nunca una pantalla negra).
- Elige `d/` o `m/` según `matchMedia('(max-width: 900px)')` **y** `navigator.connection?.saveData`.
- Dibuja con `requestAnimationFrame`, solo cuando cambia el índice. Calcula el `cover` a mano: escala = max(cw/iw, ch/ih), centrado, multiplicando por `devicePixelRatio` hasta un máximo de 2.
- Con `prefers-reduced-motion: reduce` no hay scroll animado: muestra los keyframes K0…K4 como imágenes fijas apiladas.

**Convenciones de la implementación (14-dic-2026):**
- Las fijas se piden siempre en `.webp`: la web cambia la extensión de la ruta del manifiesto (`webStill()` en `sequence.js`).
- Los textos de la interfaz están en `copy`, con claves `nav.*`, `hero.*`, `seq.*`, `flight.*`, `gallery.*`, `contact.*`, `ui.*` y `footer.*`. Si un texto empieza por `PENDIENTE` o `PENDING`, se marca con borde punteado y se lista en la consola. `contact.href` es el enlace del botón de contacto (`mailto:`, `tel:` o WhatsApp).
- El idioma inicial sale del navegador, se cambia con el botón de la barra y se recuerda en `localStorage`.
- La etapa activa es el keyframe más cercano al paso actual. En K0 el texto pasa a oscuro porque el plano es blanco.

**Diseño:** el lenguaje de la demo de FJ (minimalista, tipografía condensada grande, retícula fina, botones tipo píldora) como punto de partida, **ajustado a la paleta y los gustos que traiga C-01**. Los tokens van en variables CSS (`--paper`, `--ink`, `--accent`, `--night`) para cambiarlos sin tocar componentes.

**Leyenda legal** visible bajo toda imagen generada: «Artist's rendering. For illustrative purposes only.» o «Imagen ilustrativa», según el idioma.

## Frames en alta resolución (C-12)

`scripts/upscale_frames.sh` amplía los clips del scroll en el Mac, sin créditos, con la superresolución de video de macOS 26. Deja dos versiones y no toca `d/`:

| Carpeta | Tamaño | Quién la usa |
|---|---|---|
| `h/` | 2304×1316 | pantallas que muestran más de 1500 px reales, sin ahorro de datos |
| `d/` | 1920×1098, ampliada con Real-ESRGAN (C-13) | pantallas más pequeñas, tabletas o conexión lenta |
| `m/` | 720×1280 | teléfono vertical |

`h/` pesa unos 66 MB en total y queda fuera del presupuesto de abajo, que mide `d/`. Los frames se piden al acercarse a cada sección, y `web/frames.js` solo mantiene abiertos los que están cerca del scroll. `scripts/extract_all.sh` vuelve a escribir `m/` en baja: después de usarlo hay que correr `upscale_frames.sh`.

## Presupuesto de peso (C-05d)

| Medida | Límite |
|---|---|
| Primera carga, antes de interactuar (HTML, CSS, JS y la portada) | ≤ 1,5 MB |
| Frames de C1 escritorio (133) | ≤ 12 MB, ~85 KB por frame (AVIF) |
| Frames de C1 móvil (133) | ≤ 6 MB, ~31 KB por frame (AVIF) |
| Video del dron | ≤ 5 MB (H.264, CRF 24) |
| JS propio | ≤ 30 KB sin minificar |

Si se pasa, bajar `AVIF_QUALITY` 5 puntos. Medición actual: primera carga 0,2 MB, escritorio 10,9 MB, móvil 4,0 MB y dron 2,8 MB.

## QA (C-06)

- [ ] El scroll de K0 a K4 avanza sin saltos ni pantallas negras en iPhone Safari, Android Chrome y un computador.
- [ ] Sobre 4G real, la portada aparece en menos de 3 s y la secuencia es usable en menos de 6 s.
- [ ] Los puntos clicables caen sobre el elemento correcto en vertical y horizontal.
- [ ] El video del dron no se reproduce con sonido ni abre pantalla completa en iOS.
- [ ] Con `prefers-reduced-motion` se ven los keyframes fijos.
- [ ] Lighthouse móvil: Performance ≥ 80, Accessibility ≥ 95.
- [ ] La leyenda legal se ve bajo cada imagen generada.
- [ ] Sin errores en la consola.
