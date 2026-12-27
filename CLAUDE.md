# CLAUDE.md · Angel Way Apartments (NORVIK TECH)

Lo leen todas las sesiones de Claude que trabajen en este repo: la de Andrés y la de Camilo.

## Qué es
Sala de ventas web del proyecto **Angel Way Apartments**, diseñado por Baena Architecture. La **fase 1** es solo el exterior animado: secuencia de scroll del plano a la noche, portada con puntos clicables, video de dron y reel. Los interiores no entran.

## Antes de trabajar, lee solo esto
1. `PLAN.md`, solo tu tarea (A-xx, C-xx o S-xx) y la tabla de estado.
2. El documento que tu tarea cite (docs/01, 02, 03 o 04).
3. `media/manifest.json` si tocas la web o la media.

No leas el PDF ni las imágenes de `source/` salvo que tu tarea lo pida: pesan mucho y gastan tokens. Lo que dicen ya está resumido en `docs/01-brief-proyecto.md`.

## Quién hace qué
- **Andrés:** genera imágenes y videos (vidIQ, Blender). **Solo él gasta créditos de vidIQ**, con un tope de **520 en la fase 1**. Cada llamada se cotiza y se anota antes en `docs/creditos.md`, siguiendo las reglas de gasto de `PLAN.md`. Si eres la sesión de Camilo, no llames herramientas de vidIQ que generen o reescalen: pide el resultado por un issue.
- **Camilo:** cliente, brief, textos, web (`web/`), scripts (`scripts/`), QA y despliegue.
- Ninguno edita las carpetas del otro sin avisar: `media/c*/k*.jpg` y `clip-*.mp4` son de Andrés; `web/` y `scripts/` son de Camilo. `media/manifest.json` es compartido y lo explica docs/02 §Contrato.

## Reglas de trabajo
- Una rama por tarea: `andres/A-03-keyframes`, `camilo/C-04-web`. PR hacia `main` y en el mismo PR la fila de la tarea en la tabla de estado de `PLAN.md`.
- Commits en español, en imperativo y cortos: «Agregar extractor de frames».
- `media/manifest.json` siempre tiene que validar:
  `python3 -c "import json,jsonschema;jsonschema.validate(json.load(open('media/manifest.json')),json.load(open('docs/contratos/manifest.schema.json')))"`
- Un cambio al esquema (`docs/contratos/`) va en un PR solo para eso, aprobado por los dos.
- Solo se sube media aprobada. Los borradores se comparten con el enlace de vidIQ en el issue o PR.
- No subir: clips de más de 50 MB (usar un release de GitHub o almacenamiento externo y poner el enlace en el PR), datos personales del cliente ni credenciales.
- Toda imagen generada lleva la leyenda legal en la web. No inventar datos del proyecto (unidades, precios, áreas, ubicación): si falta, `PENDIENTE` y se anota en `docs/04-brief-cliente.md`.

## Ahorro de tokens
- Trabaja por tarea, no por proyecto: abre una sesión por tarea y ciérrala al hacer el PR.
- Para mirar media usa miniaturas (`ffmpeg -i x.mp4 -vf "select=eq(n\,0)" -frames:v 1 -s 480x270 thumb.jpg`), no los originales.
- Los scripts imprimen resúmenes cortos (cuántos frames y cuántos MB), no listas de archivos.
- Si algo bloquea tu tarea, abre un issue con la etiqueta `bloqueado` y sigue con otra. No intentes resolver la tarea del otro.

## Comandos
- Servir la web y abrirla en el navegador: `scripts/serve.sh` (puerto 8080; recorrido en `/web/recorrido/`).
- Todo el procesamiento de media: `scripts/extract_all.sh` (frames, fijas web, manifiesto y peso).
- Extraer un tramo: `scripts/extract_frames.sh media/c1/t1/clip-768.mp4 media/c1/t1 12 [hasta_s]` (C-05a).
- Medir alineación: `python3 scripts/align_check.py media/c1/k3.jpg media/c1/k1.jpg` (C-05e).
- Actualizar el manifiesto: `python3 scripts/build_manifest.py` (C-05c).
- Revisar peso: `python3 scripts/check_budget.py` (C-05d).
- Unidades del cliente: `python3 scripts/unidades.py revisar|importar datos-cliente/angel-way.xlsx` (C-15, docs/08). `web/3d/units.json` no se edita a mano.
- Contacto y datos del cliente: `python3 scripts/cliente.py revisar|importar datos-cliente/angel-way.xlsx` (C-20, docs/10).
- Folleto en PDF: `node scripts/folleto.mjs` (docs/09, queda en `build/folleto/`) (C-17).
- Lanzamiento: `python3 scripts/lanzamiento.py revisar` (qué falta) e `indexar si|no` (abre o cierra los buscadores; se niega con bloqueos) (S-04).
