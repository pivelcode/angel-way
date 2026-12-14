# Plan · Angel Way Apartments · Fase 1: exterior animado

**Objetivo de la fase 1:** una página web que muestre el exterior del proyecto con los mismos efectos de la demo de FJ. El recorrido va del plano técnico al lote vacío, la estructura, la maqueta blanca y la fachada terminada, y sigue con el atardecer, la noche con las ventanas encendidas y un vuelo de dron. Se navega con scroll y tiene puntos clicables sobre el edificio. Los interiores **no** entran en esta fase.

**Insumo único por ahora:** el PDF de Baena Architecture del 3 de diciembre de 2026 (`source/pdf/`) y sus 10 vistas recortadas (`source/vistas/`). El análisis está en [docs/01-brief-proyecto.md](docs/01-brief-proyecto.md).

**Responsables**
- **Andrés (A):** todo lo que genera imagen y video con IA o 3D: cámaras, keyframes, transiciones, dron, reel y la revisión de fidelidad. Es el único que gasta créditos de vidIQ.
- **Camilo (C):** cliente, datos y gustos, contenido de la web, procesamiento de frames, maquetación web, QA y despliegue.
- **Ambos (S):** contratos de datos, aprobaciones y lanzamiento.

La división está pensada para que cada uno trabaje en paralelo sin esperar al otro. El punto de unión es el contrato `media/manifest.json` ([docs/contratos/](docs/contratos/)). Camilo arma la web con frames de prueba y Andrés va reemplazando la media real sin tocar código.

---

## Puertas de aprobación

| Puerta | Qué se aprueba | Quién presenta | Quién aprueba | Bloquea |
|---|---|---|---|---|
| **G0** | Brief del cliente y material extra pedido a Baena | Camilo | Andrés | A-03 en adelante (solo el estilo; A-01 y A-02 pueden avanzar) |
| **G1** | Keyframes fijos de la cámara C1 (K1 a K6) | Andrés | Camilo, con el cliente | A-05 |
| **G2** | Transiciones de prueba en 768p | Andrés | Camilo | A-06 |
| **G3** | Página completa en staging, QA aprobado | Camilo | Ambos, luego el cliente | S-04 |

---

## Tareas de Andrés (3D, IA y vidIQ)

### A-01 · Definir cámaras y pares de referencia
- **Entrada:** `source/vistas/*`.
- **Qué hacer:** fijar 3 cámaras y documentar en `docs/02-arquitectura-tecnica.md` §Cámaras la imagen base de cada una, su encuadre y su relación de aspecto.
  - **C1 · Aérea patio y piscina.** Base: `render-aereo-piscina.jpg`. Referencia de geometría: `sketchup-aereo.jpg`, casi el mismo ángulo. Es la cámara del recorrido de scroll por etapas.
  - **C2 · Calle, fachada oeste.** Base: `render-oeste-dia.jpg`. Es la portada de noche con los puntos clicables.
  - **C3 · Aérea del acceso al atardecer.** Base: `render-aereo-atardecer.jpg`. Es el arranque del vuelo de dron y la galería.
- **Salida:** `media/c1/base.jpg`, `media/c2/base.jpg` y `media/c3/base.jpg`, recortadas a 16:9 sin texto ni logos del PDF.
- **Listo cuando:** cada base está en 16:9, ocupa ≥ 1920 px de ancho tras el reescalado y no tiene leyendas.

### A-02 · Limpieza y reescalado de bases
- **Herramienta:** `vidiq_media_upscale`: lleva la imagen a 3840 px de lado largo por 5 créditos. Úsala si la base mide menos de 1920 px de ancho; las bases salen del PDF a unos 1700 a 3400 px. Para pasarla como referencia a vidIQ, súbela primero con `vidiq_upload_image` y usa su `imageId`.
- **Qué hacer:** quitar el logo y el correo de Baena de C3, en la franja negra inferior del PDF, con un recorte. Cuidar que el reescalado no invente detalle: comparar los ojos de buey, las barandas y las cornisas contra la elevación.
- **Salida:** las bases definitivas en `media/c*/base.jpg`. Las originales quedan en `source/`.

### A-03 · Keyframes de la cámara C1 (después de G0)
- **Herramienta:** `vidiq_image_generate`, `aspectRatio: 16:9`, con `referenceImages` = [imageId de la base de C1, imageId de `sketchup-aereo.jpg`]. Sin `model`, vidIQ elige y cobra 12 créditos por imagen. Si la fidelidad falla dos veces, Andrés puede pedir explícitamente `nano_banana_pro` (28 créditos), que vidIQ recomienda para editar desde referencias. Generar los 5 keyframes en **una sola llamada** (`images` con 5 entradas, `setKind: story`) para que salgan coherentes entre sí.
- **Keyframes** (prompts exactos en [docs/03-prompts-vidiq.md](docs/03-prompts-vidiq.md)):

| ID | Etapa | Origen |
|---|---|---|
| K0 | Plano técnico | `elev-sur-piscina.png`, sin IA. En la web entra con un fundido, no con un clip |
| K1 | Lote vacío con estacas | IA desde la base |
| K2 | Estructura en concreto y piscina excavada | IA desde la base |
| K3 | Maqueta blanca | IA desde la base, con SketchUp como referencia |
| K4 | Fachada terminada de día | La base misma |
| K5 | Atardecer, primeras luces | IA desde la base |
| K6 | Noche, ventanas encendidas y piscina iluminada | IA desde la base |

- **Regla de fidelidad:** cada keyframe pasa la lista de [docs/01-brief-proyecto.md](docs/01-brief-proyecto.md) §Lista de fidelidad. Si falla un punto, se repite (máximo 3 intentos por keyframe; si no sale, se escala a Camilo con las opciones).
- **Salida:** `media/c1/k1.jpg` a `media/c1/k6.jpg`, del mismo tamaño que la base.
- **Listo cuando:** se superponen al 50 % sobre la base y los bordes del edificio coinciden (sin desplazamientos visibles).

### A-04 · Noche de C2 y coordenadas de los puntos clicables
- Generar `media/c2/noche.jpg` con el prompt K6 adaptado a la calle.
- Marcar en `media/manifest.json` los polígonos normalizados (de 0 a 1) del lobby, las terrazas de esquina, el acceso y la cubierta. El contenido de cada punto lo escribe Camilo en C-07.

### A-05 · Transiciones de prueba en 768p (después de G1)
- **Herramienta:** `vidiq_generate_video`, modelo `minimax-h3`, `resolution: 768p`, `duration: 5`, `startFrameUrl` = keyframe de origen y `endFrameUrl` = keyframe de destino.
- **Tramos de C1:** T1 K1→K2, T2 K2→K3, T3 K3→K4, T4 K4→K5, T5 K5→K6.
- **Costo:** unos 30 créditos por tramo. 5 tramos con 1 repetición promedio ≈ 300 créditos.
- **Salida:** `media/c1/t*/clip-768.mp4`. Se avisa a Camilo para que extraiga frames de prueba (C-05).

### A-06 · Transiciones finales en 2K (después de G2)
- **Opción 1, recomendada:** reescalar a 2K los clips de 768p ya aprobados con `vidiq_media_upscale` (`mcpJobId` del clip, `target: 2k`). Cuesta 5 créditos por segundo: 25 por tramo y 125 los 5.
- **Opción 2:** generar de nuevo en `resolution: 2k`, a 22 créditos por segundo (110 por tramo, unos 720 con repeticiones). Úsala solo si el reescalado de un tramo de prueba (T3) se ve blando frente al 2K nativo.
- El primer paso es comparar T3 con las dos opciones y dejar la decisión en `docs/qa/fidelidad.md`.
- **Salida:** `media/c1/t*/clip-2k.mp4`.

### A-07 · Vuelo de dron (C3)
- Un clip de 10 s en `minimax-h3` 768p (60 créditos) y luego reescalado a 2K (50 créditos), con `startFrameUrl` = la base de C3 (atardecer). Es un orbital lento de 30° alrededor del patio con la cámara bajando un poco.
- Opcional: extender con `extendJobId` hacia la noche.
- **Salida:** `media/c3/dron-2k.mp4`, que en la web se usa como video (no frames).

### A-08 · Reel vertical 9:16
- `vidiq_compose` con los tramos finales, el dron y la música (`vidiq_generate_music`, 25 a 40 créditos). Duración de 15 a 20 s, con la leyenda «Artist's rendering / Imagen ilustrativa».
- **Salida:** `media/reel/angel-way-reel-1080x1920.mp4`.

### A-09 · Revisión final de fidelidad
- Se revisa cada keyframe y una muestra de frames por tramo (inicio, mitad y final) contra la lista de fidelidad. Los resultados quedan en `docs/qa/fidelidad.md`.

### A-10 · (Condicional) Base 3D en Blender
- Solo si Camilo consigue el `.skp` o el modelo de Baena (C-02).
- Importar el modelo a Blender, ubicar el sol con Sun Position y las coordenadas reales, y renderizar las bases de C1, C2 y C3 desde la geometría exacta. Esto reemplaza las bases tomadas del PDF y prepara la fase 2 (reloj de sol e interiores).

---

## Tareas de Camilo (cliente, datos, web y procesamiento)

### C-01 · Brief del cliente → G0
- Llenar [docs/04-brief-cliente.md](docs/04-brief-cliente.md) con el cliente: público, idioma de la web (EN, ES o ambos), nombre comercial, paleta, referencias que le gustan y que no, ubicación exacta, número de unidades y tipos, amenidades y fecha de lanzamiento.
- **Listo cuando:** no quedan campos marcados como obligatorios vacíos.

### C-02 · Pedir material a Baena Architecture
- Pedir:
  - El modelo SketchUp (`.skp`), que es el material más valioso.
  - Las elevaciones en PDF vectorial: en el PDF actual las cotas son ilegibles.
  - La implantación con el norte.
  - Las plantas de los tres niveles.
  - Los renders originales en máxima resolución.
  - La paleta de materiales de fachada: estuco, carpintería y barandas.
- Guardar todo en `source/` (crear subcarpetas por tipo) y anotar en el PR qué llegó.

### C-03 · Derechos de uso
- Confirmar por escrito (un correo basta) que el cliente y Baena autorizan usar los renders y el nombre «Angel Way Apartments» en la web y en redes. Guardar la constancia en `docs/legal/`, sin datos personales en el repo.

### C-04 · Web: esqueleto y secuencia de scroll
- Seguir la especificación de [docs/02-arquitectura-tecnica.md](docs/02-arquitectura-tecnica.md) §Web. Resumen:
  - HTML, CSS y JS sin framework ni paso de compilación, en `web/`.
  - Leer **todo** desde `media/manifest.json`: nada de rutas escritas a mano en el código.
  - Componentes: portada con puntos clicables (C2), secuencia de scroll por etapas con barra de etapas (C1), video de dron (C3), galería día, atardecer y noche, y contacto.
- Trabajar desde el día 1 con **frames de prueba** (C-05b), sin esperar la media real.

### C-05 · Scripts de procesamiento
- a) `scripts/extract_frames.sh <clip.mp4> <carpeta_tramo> [fps=12]`: genera `d/%03d.webp` a 1920 px de ancho, calidad 75, y `m/%03d.webp` a 960 px de ancho, calidad 70, con ffmpeg y libwebp. Comandos exactos en docs/02 §Frames.
- b) `scripts/placeholder_sequence.py`: genera frames de prueba con fundidos entre las imágenes de `source/vistas/` siguiendo los tramos del manifiesto, para poder construir la web antes de tener los clips.
- c) `scripts/build_manifest.py`: recorre `media/` y actualiza `count` y `bytes` de cada tramo en el manifiesto.
- d) `scripts/check_budget.py`: falla (código de salida 1) si se pasa el presupuesto de peso de docs/02 §Presupuesto.
- **Listo cuando:** los 4 scripts corren con Python 3.11 o superior y ffmpeg, sin otras dependencias que Pillow, y documentan su uso con `--help`.

### C-06 · QA en dispositivos
- Probar en un iPhone (Safari), un Android de gama media (Chrome) y un computador, sobre 4G real y Wi-Fi. Usar la lista de docs/02 §QA y dejar los resultados en `docs/qa/dispositivos.md`, con capturas.

### C-07 · Textos y puntos clicables
- Textos de la web y contenido de cada punto clicable en el idioma que se defina en C-01, con la leyenda legal. Van en `media/manifest.json` → `hotspots[].title/body` y `copy`.

### C-08 · Despliegue de staging
- Cloudflare Pages o Vercel (plan gratis), publicando la carpeta `web/` con `media/`. Staging protegido con contraseña o con una URL no indexada (`<meta name="robots" content="noindex">`).

---

## Tareas compartidas

### S-01 · Contrato de datos (ya está en el repo)
- `docs/contratos/manifest.schema.json` y `media/manifest.json`. Cualquier cambio al esquema va en un PR propio, aprobado por los dos.

### S-02 · Ritmo de trabajo
- Un PR por tarea, en ramas `andres/A-0X-...` y `camilo/C-0X-...`, siempre hacia `main`.
- Actualizar el estado en la tabla de abajo en el mismo PR.

### S-03 · Presentación al cliente (G1 y G3)
- Camilo presenta; Andrés prepara las versiones y aplica los ajustes.

### S-04 · Lanzamiento
- Dominio, `index` habilitado y analítica básica.

---

## Estado

| ID | Tarea | Dueño | Depende de | Estado |
|---|---|---|---|---|
| A-01 | Cámaras y pares | Andrés | — | Pendiente |
| A-02 | Limpieza y reescalado | Andrés | A-01 | Pendiente |
| A-03 | Keyframes C1 | Andrés | A-02, G0 | Pendiente |
| A-04 | Noche C2 y puntos clicables | Andrés | A-02 | Pendiente |
| A-05 | Transiciones 768p | Andrés | G1 | Pendiente |
| A-06 | Transiciones 2K | Andrés | G2 | Pendiente |
| A-07 | Vuelo de dron | Andrés | A-02 | Pendiente |
| A-08 | Reel 9:16 | Andrés | A-06, A-07 | Pendiente |
| A-09 | Revisión de fidelidad | Andrés | A-06 | Pendiente |
| A-10 | Blender (condicional) | Andrés | C-02 | Esperando `.skp` |
| C-01 | Brief del cliente | Camilo | — | Pendiente |
| C-02 | Material de Baena | Camilo | — | Pendiente |
| C-03 | Derechos de uso | Camilo | — | Pendiente |
| C-04 | Web | Camilo | S-01 | Pendiente |
| C-05 | Scripts | Camilo | S-01 | Pendiente |
| C-06 | QA | Camilo | C-04, A-06 | Pendiente |
| C-07 | Textos y puntos | Camilo | C-01 | Pendiente |
| C-08 | Staging | Camilo | C-04 | Pendiente |
| S-01 | Contrato de datos | Ambos | — | Hecho (v0.1) |

## Orden sugerido (días hábiles)

| Día | Andrés | Camilo |
|---|---|---|
| 1–2 | A-01, A-02, A-04 | C-01, C-02, C-03 y C-05b (frames de prueba) |
| 3–4 | A-03 (keyframes) → **G1** | C-04 (web con frames de prueba) y C-05a/c/d |
| 5–6 | A-05 (768p) → **G2**, A-07 | C-07, y C-05a con los clips de 768p |
| 7–8 | A-06 (2K), A-08 | Integración de la media real y C-08 |
| 9–10 | A-09 | C-06 (QA) → **G3** |

Ojo con las fechas: los días del 24 al 26 y del 31 de diciembre al 1 de enero son festivos.

## Créditos de vidIQ para la fase 1

| Concepto | Créditos |
|---|---|
| Reescalado de bases y keyframes a 4K (unas 12 imágenes a 5) | ~60 |
| Keyframes (5 de C1 y 1 de C2, con ~2 intentos, a 12 c/u) | ~150 |
| Transiciones de prueba en 768p (5 tramos de 5 s a 6 c/s, con 1 repetición) | ~300 |
| Finales: reescalado a 2K de los 5 tramos aprobados | ~125 |
| Prueba de 2K nativo en T3 (decisión de A-06) | ~110 |
| Dron: 10 s en 768p y reescalado a 2K | ~110 |
| Música y compose del reel | ~60 |
| **Total** | **~915** |

Saldo al 14 de diciembre de 2026: 1.490 créditos (se renuevan 2.000 el 12 de enero de 2027). Alcanza con margen. Si se termina eligiendo 2K nativo para todo (opción 2 de A-06), el total sube a unos 1.500 y queda justo. Boost no permite comprar créditos sueltos, así que eso conviene decidirlo con T3.
