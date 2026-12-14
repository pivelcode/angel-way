# Arquitectura técnica · fase 1

## Flujo completo

```
source/vistas (PDF de Baena)
   │  A-01/A-02: recorte 16:9, limpieza, reescalado 4K (vidIQ)
   ▼
media/c1|c2|c3/base.jpg
   │  A-03/A-04: keyframes con vidiq_image_generate (base + SketchUp como referencias)
   ▼
media/c1/k1..k6.jpg · media/c2/noche.jpg          ◄── G1: aprobación de estilo (Camilo + cliente)
   │  A-05: vidiq_generate_video minimax-h3 768p, startFrame = Kn, endFrame = Kn+1
   ▼
media/c1/tN/clip-768.mp4                          ◄── G2
   │  A-06: vidiq_media_upscale 2K (o 2K nativo si T3 lo exige)
   ▼
media/c1/tN/clip-2k.mp4
   │  C-05a: scripts/extract_frames.sh → WebP desktop y móvil
   ▼
media/c1/tN/d/001.webp…  media/c1/tN/m/001.webp…
   │  C-05c: scripts/build_manifest.py → media/manifest.json
   ▼
web/ (C-04) lee manifest.json → canvas por scroll, puntos clicables, video del dron
```

## Cámaras

| ID | Nombre | Base | Ref. de geometría | Uso en la web | Relación |
|---|---|---|---|---|---|
| C1 | Aérea patio y piscina | `render-aereo-piscina.jpg` | `sketchup-aereo.jpg` | Secuencia de scroll K0→K6 | 16:9 |
| C2 | Calle, fachada oeste | `render-oeste-dia.jpg` | `elev-oeste.png` | Portada de noche con puntos clicables | 16:9 (móvil: recorte centrado 9:16, ver §Web) |
| C3 | Aérea del acceso al atardecer | `render-aereo-atardecer.jpg` | `elev-este-lobby.png` | Video del dron y galería | 16:9 |

**Regla:** dentro de una cámara la composición no se mueve entre keyframes. Si un keyframe sale con otro encuadre, se descarta: un tramo con cámara corrida produce un salto en el scroll.

## Etapas de C1

| Keyframe | Etapa (ES / EN) | Tramo hacia la siguiente |
|---|---|---|
| K0 | Plano / Blueprint | Fundido CSS de 0,6 s a K1. **No** es un clip (el encuadre es distinto) |
| K1 | Lote / Site | T1 |
| K2 | Estructura / Structure | T2 |
| K3 | Volumen / Massing | T3 |
| K4 | Fachada / Facade | T4 |
| K5 | Atardecer / Golden hour | T5 |
| K6 | Noche / Night | — (fin; aparece el botón «Ver vuelo») |

## Frames (C-05a)

Cada tramo es un clip de 5 s. Se extraen **12 fps → 60 frames por tramo**, 300 frames en total para C1.

```bash
# desktop: 1920 px de ancho
ffmpeg -y -i clip-2k.mp4 -vf "fps=12,scale=1920:-2:flags=lanczos" \
  -c:v libwebp -quality 75 -compression_level 6 -preset photo d/%03d.webp
# móvil: 960 px de ancho
ffmpeg -y -i clip-2k.mp4 -vf "fps=12,scale=960:-2:flags=lanczos" \
  -c:v libwebp -quality 70 -compression_level 6 -preset photo m/%03d.webp
```

- La numeración empieza en `001`. El último frame de un tramo y el primero del siguiente son casi iguales; la web **no** los dedupe, solo avanza.
- Si ffmpeg no trae libwebp (`ffmpeg -encoders | grep webp`), se instala con `apt-get install -y ffmpeg` (Debian/Ubuntu trae libwebp) o con Homebrew en Mac.

## Contrato de datos

`media/manifest.json`, validado por `docs/contratos/manifest.schema.json`. La web no conoce ninguna ruta: todo sale de aquí. Andrés escribe `cameras`, `stages`, `sequences[].clip` y `hotspots[].points`. Camilo escribe `copy`, `hotspots[].title/body` y, con el script, `sequences[].count/bytes`.

## Web (C-04)

**Pila:** HTML, CSS y JS (módulos ES) sin framework ni compilación. Se sirve estático. Para desarrollo local: `python3 -m http.server -d . 8080` desde la raíz del repo y abrir `http://localhost:8080/web/`. La web pide `../media/manifest.json`.

**Archivos:** `web/index.html`, `web/styles.css`, `web/app.js`, `web/sequence.js` (motor de secuencia) y `web/hotspots.js`.

**Secciones en orden:**
1. **Portada (C2, noche).** Imagen a pantalla completa con `object-fit: cover`. Los puntos clicables son un SVG superpuesto con `viewBox="0 0 1 1"` y `preserveAspectRatio` igual que la imagen. Al tocar un punto se abre una ficha lateral (título, texto y botón «Contactar»). En móvil la imagen se recorta al centro y los puntos se recalculan con la misma transformación de `cover`.
2. **De plano a realidad (C1).** Sección alta (`height: 600vh`) con un `<canvas>` fijo (`position: sticky; top: 0`). Se calcula el progreso `p` de 0 a 1 y se elige el frame. Hay una barra de etapas (K0…K6) que marca la etapa actual y permite saltar con clic, con desplazamiento suave.
3. **Vuelo (C3).** `<video muted playsinline loop preload="none" poster="...">` que se reproduce al entrar en pantalla (IntersectionObserver).
4. **Galería.** Día, atardecer y noche de C1 y C3, con un selector tipo píldora.
5. **Contacto.** Formulario o enlace a WhatsApp o correo, según C-01, con la leyenda legal.

**Motor de secuencia (`sequence.js`):**
- Toma la lista plana de frames de todos los tramos, en orden.
- **Carga progresiva:** al iniciar, primero los frames extremos de cada tramo (inicio y fin), luego el tramo actual completo y después los vecinos. Concurrencia máxima de 6 descargas.
- Si el frame pedido no ha cargado, dibuja el más cercano que sí esté (nunca una pantalla negra).
- Elige `d/` o `m/` según `matchMedia('(max-width: 900px)')` **y** `navigator.connection?.saveData`.
- Dibuja con `requestAnimationFrame`, solo cuando cambia el índice. Calcula el `cover` a mano: escala = max(cw/iw, ch/ih), centrado, multiplicando por `devicePixelRatio` hasta un máximo de 2.
- Con `prefers-reduced-motion: reduce` no hay scroll animado: muestra los keyframes K0…K6 como imágenes fijas apiladas.

**Diseño:** el lenguaje de la demo de FJ (minimalista, tipografía condensada grande, retícula fina, botones tipo píldora) como punto de partida, **ajustado a la paleta y los gustos que traiga C-01**. Los tokens van en variables CSS (`--paper`, `--ink`, `--accent`, `--night`) para cambiarlos sin tocar componentes.

**Leyenda legal** visible bajo toda imagen generada: «Artist's rendering. For illustrative purposes only.» o «Imagen ilustrativa», según el idioma.

## Presupuesto de peso (C-05d)

| Medida | Límite |
|---|---|
| Primera carga, antes de interactuar (HTML, CSS, JS y la portada) | ≤ 1,5 MB |
| Frames de C1 desktop (300) | ≤ 30 MB en total, ~100 KB por frame |
| Frames de C1 móvil (300) | ≤ 12 MB en total, ~40 KB por frame |
| Video del dron | ≤ 8 MB (H.264, CRF 26, 1920 px de ancho) |
| JS propio | ≤ 30 KB sin minificar |

Si se pasa: bajar la calidad de WebP 5 puntos o pasar a 10 fps (50 frames por tramo).

## QA (C-06)

- [ ] El scroll de K0 a K6 avanza sin saltos ni pantallas negras en iPhone Safari, Android Chrome y un computador.
- [ ] Sobre 4G real, la portada aparece en menos de 3 s y la secuencia es usable en menos de 6 s.
- [ ] Los puntos clicables caen sobre el elemento correcto en vertical y horizontal.
- [ ] El video del dron no se reproduce con sonido ni abre pantalla completa en iOS.
- [ ] Con `prefers-reduced-motion` se ven los keyframes fijos.
- [ ] Lighthouse móvil: Performance ≥ 80, Accessibility ≥ 95.
- [ ] La leyenda legal se ve bajo cada imagen generada.
- [ ] Sin errores en la consola.
