# Plan · Angel Way Apartments · Fase 1: exterior animado

**Versión 0.2** · 14 de diciembre de 2026 · tope de **520 créditos de vidIQ**.

**Objetivo de la fase 1:** una página web que muestre el exterior del proyecto con los efectos de la demo de FJ. El recorrido va del plano técnico al lote vacío, la estructura y la fachada terminada de día, y termina en la noche con las ventanas encendidas. Se navega con scroll e incluye una portada de noche con puntos clicables, un vuelo de dron y un reel 9:16. Los interiores **no** entran en esta fase.

**Insumo único por ahora:** el PDF de Baena Architecture del 3 de diciembre de 2026 (`source/pdf/`) y sus 10 vistas recortadas (`source/vistas/`). El análisis está en [docs/01-brief-proyecto.md](docs/01-brief-proyecto.md).

**Responsables**
- **Andrés (A):** todo lo que genera imagen y video con IA. Es el único que gasta créditos de vidIQ y lleva el registro en [docs/creditos.md](docs/creditos.md).
- **Camilo (C):** cliente, datos y gustos, contenido, procesamiento local (frames, alineación, reel), web, QA y despliegue.
- **Ambos (S):** contrato de datos, aprobaciones y lanzamiento.

El punto de unión es `media/manifest.json` ([docs/contratos/](docs/contratos/)). Camilo arma la web con frames de prueba y la media real se reemplaza sin tocar código.

---

## Cómo se queda en 520 créditos

| Decisión | Ahorro frente a la v0.1 |
|---|---|
| **5 etapas en vez de 7:** se quitan la maqueta blanca y el atardecer. El atardecer va dentro del clip día → noche | 2 keyframes y 2 clips |
| **Clips de 4 s** (48 frames a 12 fps) en vez de 5 s | 20 % por clip |
| **Todo en 768p, sin reescalar video.** Los frames de escritorio salen a 1366 px; la demo de FJ usó 1440 px y se veía bien | ~235 créditos |
| **Una sola imagen 16:9 por cámara como ancla** y los demás keyframes se hacen sobre esa ancla | Menos repeticiones por encuadre |
| **Aprobar imágenes (12 c/u) antes de pagar video (24 c/u)** | Ninguna repetición de video por estilo |
| **Procesamiento local gratis** a cargo de Camilo: alineación, frames, recorte móvil y ensamblaje del reel con ffmpeg | Sin compose ni reescalados en vidIQ |

### Presupuesto

| Paso | Llamada | Créditos |
|---|---|---|
| A-02 · Ancla 16:9 de C1 (fachada de día) | 1 imagen | 12 |
| A-03 · Keyframes de C1: lote, estructura y noche | 3 imágenes, 1 llamada | 36 |
| A-04 · Noche 16:9 de C2 (portada) | 1 imagen | 12 |
| A-05 · Reescalado a 4K de las 3 imágenes fijas que se ven grandes (portada, fachada y noche) | 3 × 5 | 15 |
| A-06 · Tramos T1, T2 y T3, 4 s en 768p | 3 × 24 | 72 |
| A-07 · Dron de C3, 8 s en 768p | 1 × 48 | 48 |
| A-08 · Música del reel (Lyria 3 Pro) | 1 | 25 |
| **Subtotal del plan** | | **220** |
| Reserva de repeticiones: hasta 6 imágenes (72) y 3 clips de 4 s (72) | | 144 |
| **Total con reserva** | | **364** |
| Mejora opcional solo si sobra al final: reescalar el tramo T3 (día → noche) a 2K | 4 × 5 | 20 |
| **Margen libre bajo el tope** | | **136** |

### Reglas de gasto (las aplica Andrés)
1. Antes de cada llamada se cotiza con `vidiq_generation_models_list` (no cuesta) y se anota en `docs/creditos.md`: fecha, tarea, llamada, créditos y saldo.
2. **Máximo 2 repeticiones por imagen y 1 por clip.** Si un tramo falla dos veces, en la web pasa a ser un fundido entre los dos keyframes (`transition: "crossfade"`), que no cuesta nada.
3. Ningún clip se genera antes de que G1 apruebe las imágenes.
4. Si el gasto acumulado llega a **450**, se para y se decide con Camilo qué se recorta.
5. No se elige modelo de imagen (vidIQ asigna uno a 12 créditos). Nano Banana Pro (28) solo si Andrés lo pide explícitamente para una imagen que falló dos veces, y cuenta contra la reserva.

---

## Puertas de aprobación

| Puerta | Qué se aprueba | Presenta | Aprueba | Bloquea |
|---|---|---|---|---|
| **G0** | Brief del cliente y autorización de uso de los renders (C-01 y C-03) | Camilo | Andrés | A-03 y A-04 (A-01 y A-02 pueden avanzar) |
| **G1** | Las 5 imágenes: ancla, lote, estructura, noche de C1 y noche de C2 | Andrés | Camilo, con el cliente | A-06 y A-07 |
| **G2** | Página completa en staging con QA aprobado | Camilo | Ambos y luego el cliente | S-04 |

Ojo con el calendario: G1 depende del cliente. Del 24 al 26 de diciembre y del 31 al 1 de enero son festivos. Camilo debe agendar la revisión de G1 desde ya.

---

## Tareas de Andrés (gasta créditos)

### A-01 · Preparar bases y subirlas a vidIQ · 0 créditos
- **C1** (aérea del patio): `source/vistas/render-aereo-piscina.jpg`, que es panorámica 2,63:1. **No se recorta.** Se sube entera como referencia.
- **C2** (calle): `render-oeste-dia.jpg`, panorámica 2,76:1. Tampoco se recorta.
- **C3** (aérea del acceso al atardecer): `render-aereo-atardecer.jpg`, que ya es 16:9. Se guarda como `media/c3/base.jpg`.
- Subir a vidIQ con `vidiq_upload_image` las 3 bases, `sketchup-aereo.jpg` y `elev-oeste.png`. Anotar los `imageId` en `docs/creditos.md` §Referencias.
- **Ojo con la resolución real:** las imágenes del PDF miden unos 1.700–1.800 px de ancho. Los recortes de 3.400 px salen de renderizar la página y no traen más detalle. Los renders originales de Baena (C-02) mejoran todo; si llegan antes de A-02, se usan esos.

### A-02 · Ancla 16:9 de C1 · 12 créditos
- Una imagen con `vidiq_image_generate`, `aspectRatio: "16:9"` y `referenceImages: [base C1, sketchup-aereo]`. Prompt «ANCLA» de [docs/03](docs/03-prompts-vidiq.md).
- Sirve como **outpainting:** completa cielo y suelo para pasar de 2,63:1 a 16:9 sin recortar el edificio.
- **Salida:** `media/c1/k3.jpg` (fachada de día). Pasa a ser la referencia de encuadre de todo C1.
- **Listo cuando:** cumple la lista de fidelidad de docs/01 y el edificio completo cabe en el cuadro.

### A-03 · Keyframes de C1 (después de G0) · 36 créditos
- **Una llamada** con 3 entradas en `images` (`setKind: "story"`), con `referenceImages: [ancla k3, sketchup-aereo]`:
  - K1 · Lote vacío con estacas
  - K2 · Estructura en concreto
  - K4 · Noche con las ventanas encendidas
- K0 (plano técnico) es `elev-sur-piscina.png` y no se genera.
- **Salida:** `media/c1/k1.jpg`, `k2.jpg` y `k4.jpg`. Camilo los pasa por `scripts/align_check.py` (C-05e) para medir el desfase contra el ancla y corregirlo.
- **Listo cuando:** el desfase después de la alineación es menor al 1 % del ancho y se cumple la lista de fidelidad.

### A-04 · Noche 16:9 de C2 (después de G0) · 12 créditos
- Una imagen con `referenceImages: [base C2, elev-oeste]`. Prompt «C2 NOCHE» de docs/03. También hace outpainting a 16:9.
- **Salida:** `media/c2/noche.jpg`.
- Luego se marcan los puntos clicables (lobby, terrazas de esquina, acceso) en `media/manifest.json` sobre **esta** imagen final, en coordenadas de 0 a 1.

### A-05 · Reescalado de las imágenes fijas grandes (después de G1) · 15 créditos
- `vidiq_media_upscale` sobre `c2/noche.jpg`, `c1/k3.jpg` y `c1/k4.jpg`, que son las que se ven a pantalla completa como imágenes fijas. Los demás keyframes solo sirven de primer y último cuadro de los clips y no se reescalan.

### A-06 · Tramos de C1 (después de G1) · 72 créditos
- `vidiq_generate_video`, `model: "minimax-h3"`, `resolution: "768p"`, `duration: 4`, `startFrameUrl` = Kn y `endFrameUrl` = Kn+1.

| Tramo | De → a | Qué pasa |
|---|---|---|
| T0 | K0 → K1 | **Fundido en la web, sin clip** (el encuadre es distinto) |
| T1 | K1 → K2 | Se levanta la estructura |
| T2 | K2 → K3 | Fachada, vidrio, paisajismo y piscina con agua |
| T3 | K3 → K4 | Día → atardecer → noche; las ventanas se encienden |

- **Salida:** `media/c1/t1/clip-768.mp4` a `t3/clip-768.mp4`. Avisar a Camilo para C-05a.

### A-07 · Vuelo de dron · 48 créditos
- `minimax-h3`, `768p`, `duration: 8`, `startFrameUrl` = base de C3. Prompt «DRON» de docs/03.
- **Salida:** `media/c3/dron-768.mp4`. En la web va como video, no como frames.

### A-08 · Música del reel · 25 créditos
- `vidiq_audio_generate` con `lyria_3_pro`, 20 s, instrumental, cálida y elegante. El reel lo ensambla Camilo con ffmpeg (C-09) sin costo de créditos.
- Si el cliente prefiere música de biblioteca libre, se omite y se ahorran 25.

### A-09 · Revisión final de fidelidad · 0 créditos
- Revisar cada keyframe y el primer, el medio y el último frame de cada tramo contra la lista de fidelidad. Resultados en `docs/qa/fidelidad.md`.

### A-10 · (Condicional) Base 3D en Blender · 0 créditos
- Solo si llega el `.skp` de Baena (C-02). Renderizar las bases de C1, C2 y C3 desde la geometría real con el sol ubicado. Reemplaza el outpainting y prepara la fase 2.

---

## Tareas de Camilo (sin créditos de vidIQ)

### C-01 · Brief del cliente → G0
- Llenar [docs/04-brief-cliente.md](docs/04-brief-cliente.md). **Listo cuando** no quedan campos obligatorios vacíos.

### C-02 · Pedir material a Baena Architecture
- En orden de prioridad:
  1. **Renders originales en máxima resolución.** Es lo que más mejora la calidad sin gastar créditos.
  2. Modelo SketchUp (`.skp`).
  3. Elevaciones en PDF vectorial (las cotas del PDF actual son ilegibles).
  4. Implantación con el norte.
  5. Plantas de los tres niveles.
  6. Paleta de materiales.
- Guardar en `source/`, en subcarpetas por tipo, y registrar en el brief qué llegó.

### C-03 · Derechos de uso → G0
- Autorización por escrito del cliente y de Baena para usar los renders, sus versiones con IA y el nombre del proyecto. **Bloquea G0**, porque en G1 ya se muestran derivados de los renders. Constancia en `docs/legal/`, sin datos personales.

### C-04 · Web
- Especificación en [docs/02-arquitectura-tecnica.md](docs/02-arquitectura-tecnica.md) §Web. HTML, CSS y JS sin framework, en `web/`. Todo se lee de `media/manifest.json`. Se trabaja desde el día 1 con frames de prueba (C-05b).

### C-05 · Scripts de procesamiento (Python 3.11+, ffmpeg, Pillow, numpy y jsonschema)
- **a)** `scripts/extract_frames.sh <clip.mp4> <carpeta_tramo> [fps=12]`: escribe `d/%03d.webp` a 1366 px de ancho y `m/%03d.webp` a 720×1280, con recorte centrado 9:16. Comandos en docs/02 §Frames.
- **b)** `scripts/placeholder_sequence.py`: genera frames de prueba con fundidos entre las vistas de `source/` según los tramos del manifiesto.
- **c)** `scripts/build_manifest.py`: actualiza `count` y `bytes` de cada tramo.
- **d)** `scripts/check_budget.py`: sale con código 1 si se pasa el presupuesto de peso de docs/02.
- **e)** `scripts/align_check.py <ancla.jpg> <imagen.jpg> [--fix salida.jpg]`: estima el desfase y la escala entre dos imágenes con correlación de fase (numpy). Reporta el desfase en % del ancho y, con `--fix`, aplica el ajuste de escala y posición y recorta al tamaño del ancla. Imprime una línea por imagen.
- **Listo cuando:** los 5 corren con `--help` y sin otras dependencias.

### C-06 · QA en dispositivos
- iPhone (Safari), Android de gama media (Chrome) y computador, sobre 4G y Wi-Fi. Lista de docs/02 §QA. Resultados en `docs/qa/dispositivos.md`.

### C-07 · Textos y puntos clicables
- Textos de la web y contenido de cada punto clicable, en el idioma de C-01, con la leyenda legal. Van en `media/manifest.json` → `copy` y `hotspots[].title/body`.

### C-08 · Staging
- Cloudflare Pages o Vercel (gratis), con `noindex` mientras sea staging.
- **Listo para conectar:** `scripts/build_site.sh` arma `dist/` con solo `web/` y la media versionada, sin `source/` (PDF y renders de Baena), `docs/`, `scripts/` ni archivos locales. Agrega `_redirects` (`/` → `/web/`) y `_headers` (`X-Robots-Tag: noindex`).
- En Cloudflare Pages: conectar el repo, comando de build `bash scripts/build_site.sh`, directorio de salida `dist`. Solo después de cerrar C-03.

### C-09 · Reel 9:16 con ffmpeg
- Une T1, T2 y T3 con el dron, recortados a 1080×1920 al centro y con fundidos de 0,3 s entre clips. Agrega la música de A-08 y la leyenda «Artist's rendering» abajo.
- Comando base en docs/02 §Reel. **Salida:** `media/reel/angel-way-reel.mp4`, de 15 a 20 s.

---

## Tareas compartidas
- **S-01 · Contrato de datos:** el esquema y el manifiesto, ya en el repo. Un cambio al esquema va en un PR propio, aprobado por los dos.
- **S-02 · Ritmo:** un PR por tarea en ramas `andres/A-0X-...` o `camilo/C-0X-...`, actualizando la tabla de estado.
- **S-03 · Presentación al cliente (G1):** Camilo presenta y Andrés aplica los ajustes, dentro de la reserva.
- **S-04 · Lanzamiento:** dominio, indexación y analítica básica.

**Media en git:** solo se sube media aprobada (`status: "approved"`). Los borradores se comparten con el enlace de vidIQ en el issue o PR, para que el historial del repo no crezca con versiones descartadas.

---

## Estado

| ID | Tarea | Dueño | Depende de | Créditos | Estado |
|---|---|---|---|---|---|
| A-01 | Preparar bases y subirlas | Andrés | — | 0 | Hecho |
| A-02 | Ancla 16:9 de C1 | Andrés | A-01 | 12 | Hecho (G1 aprobada) |
| A-03 | Keyframes de C1 | Andrés | A-02, G0 | 36 | Hecho (G1 aprobada) |
| A-04 | Noche de C2 y puntos | Andrés | A-01, G0 | 12 | Hecho (G1 aprobada) |
| A-05 | Reescalado de fijas | Andrés | G1 | 15 | Hecho |
| A-06 | Tramos T1–T3 | Andrés | G1 | 72 | Hecho |
| A-07 | Dron | Andrés | G1 | 48 | Hecho |
| A-08 | Música | Andrés | G1 | 25 | Hecho |
| A-09 | Fidelidad | Andrés | A-06 | 0 | Hecho (ver docs/qa) |
| A-10 | Blender (condicional) | Andrés | C-02 | 0 | Esperando `.skp` |
| C-01 | Brief | Camilo | — | — | Pendiente |
| C-02 | Material de Baena | Camilo | — | — | Pendiente |
| C-03 | Derechos de uso | Camilo | — | — | Hecho: cliente y Baena firmaron el 2026-12-16 (`docs/legal/autorizaciones.md`) |
| C-04 | Web | Camilo | S-01 | — | Hecho (sesión de Andrés); faltan textos C-07 |
| C-05 | Scripts | Camilo | S-01 | — | Hecho (sesión de Andrés) |
| C-06 | QA | Camilo | C-04, A-06 | — | En curso: navegador hecho (docs/qa/navegador.md); faltan dispositivos reales |
| C-07 | Textos y puntos | Camilo | C-01 | — | Textos listos; falta el canal de contacto (`contact.href`) del cliente |
| C-08 | Staging | Camilo | C-04 | — | En curso: Vercel publica `main` desde el merge de #30; `vercel.json` limita lo publicado a `web/` y `media/` (sin `source/`) y pide no indexar hasta el lanzamiento (S-04). C-03 ya está cerrada |
| C-10 | Recorrido del exterior (docs/05) | Camilo | — | 0 | Hecho: recorrido fotorrealista; la maqueta three.js (`web/3d/`, obra por etapas) vuelve a la navegación con «Explorar en 3D» y «Ver la obra en 3D» (#27) |
| C-09 | Reel con ffmpeg | Camilo | A-06, A-07, A-08 | — | Hecho (sesión de Andrés); falta escuchar la música |
| C-11 | Experiencia inmersiva de la web (portada, día y noche, vuelo, detalles, recorrido) | Andrés | C-04, C-10 | 0 | Hecho; contacto espera C-01 |
| C-12 | Dirección de arte de la web y una sola página en capítulos: carga, portada, proyecto, del plano a la realidad, recorrido en vuelo continuo, detalles, galería y contacto | Andrés | C-11 | 0 | En revisión; faltan imágenes nuevas (vidIQ) y QA en dispositivos reales |
| C-13 | Fluidez y nitidez de la web: mezcla entre frames, lente sin aberración y con menos desenfoque, inercia igual a 60 y 120 Hz | Camilo | C-12 | 0 | En revisión; `d/` a 1920 px y reintento de frames; frames `h/` y `m/` ampliados en el Mac de Andrés, 0 créditos (`scripts/upscale_frames.sh`) |
| A-10–A-12 | Vuelo continuo (V1–V3 encadenados al dron) y 5 imágenes de galería | Andrés | C-12 | 224 | Hecho; acumulado 444 de 520 |
| A-13 | Showroom 3D: oclusión horneada en Blender y modo «Apartamentos» por piso con ficha y vista previa (docs/06) | Andrés | C-10 | 0 | En revisión; acabados de render (materiales, cielo, vegetación y gradación) listos; las unidades siguen como hipótesis hasta tener las plantas (C-02) |
| S-01 | Contrato de datos | Ambos | — | — | Hecho (v0.2) |
| C-14 | Modo presentación para pantalla grande (`?presentar`, docs/07) | Camilo | C-12 | 0 | En revisión; falta probarlo con control físico, televisor y pantalla táctil |
| C-15 | Unidades y disponibilidad: plantilla de Excel, importador y sección «Residencias» (docs/08) | Camilo | C-01, C-02 | 0 | En revisión; la sección queda oculta hasta que el cliente confirme las unidades |
| C-16 | Ficha de cada apartamento: enlace para compartir y «Me interesa» con mensaje escrito (docs/08) | Camilo | C-15, C-07 | 0 | En revisión; se activa con las unidades y el canal de contacto del cliente |
| C-17 | Folleto en PDF, español e inglés, con los textos y las unidades de la web (docs/09) | Camilo | C-15 | 0 | En revisión; las unidades y el contacto entran cuando el cliente los envíe |
| C-18 | Códigos QR en la pantalla de sala y el folleto (docs/07) | Camilo | C-14, C-16, C-17 | 0 | En revisión; falta escanearlos con celulares desde un televisor |
| C-19 | Velocidad de carga y contraste en el celular (docs/qa/navegador.md) | Camilo | C-13 | 0 | En revisión; falta medir en celulares de verdad (C-06) |
| C-20 | Un solo Excel para los datos del cliente y comando que carga el contacto (docs/10) | Camilo | C-01, C-15 | 0 | En revisión; falta enviárselo a Eduardo |
| C-21 | Capítulo «Ubicación»: Orlando, Florida en la portada, un mapa de Florida con la ciudad marcada, el folleto y los datos para buscadores. Se oculta solo si `location.city` vuelve a `PENDIENTE` | Camilo | C-01 | 0 | En revisión; falta que el cliente confirme que se puede publicar la ciudad (la dirección sigue sin publicarse). El Excel pregunta la ciudad y `scripts/cliente.py` la escribe u oculta (docs/11) |
| C-22 | Capítulo «Amenidades»: las de los planos de Baena y, cuando el cliente las confirme, gimnasio, parqueadero, mascotas, carga eléctrica, lockers y acceso controlado (docs/12) | Camilo | C-01 | 0 | En revisión; 6 amenidades esperan confirmación del cliente |
| S-04 | Lanzamiento: dominio, indexación y analítica | Camilo | C-01, C-07, G2 | — | En curso: `scripts/lanzamiento.py revisar` lista lo que falta e `indexar si` abre /web/ en un paso (robots.txt, sitemap.xml, cabeceras y meta). Esperando los datos del cliente (enero); falta decidir dominio y analítica |

## Orden sugerido (días hábiles)

| Día | Andrés | Camilo |
|---|---|---|
| 1 | A-01, A-02 (12 créditos) | C-01, C-02, C-03 y C-05b, e |
| 2 | A-03, A-04 (48 créditos) → **G1** | C-05e sobre los keyframes, C-04 con frames de prueba |
| 3–4 | Esperar G1 | C-04, C-05a, c, d y C-07 |
| 5 | A-05 a A-08 (160 créditos) | C-05a con los clips reales y C-09 |
| 6–7 | A-09 | C-08, C-06 → **G2** |
