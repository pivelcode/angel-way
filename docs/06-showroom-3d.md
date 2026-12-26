# Showroom 3D (A-13)

**Objetivo:** que `web/3d/` deje de verse como una maqueta y funcione como una sala de ventas. El modelo lleva materiales reales, luz de sol de Florida y sombras horneadas. Se elige un piso, se ven sus apartamentos con su estado y se abre la ficha de cada uno con una vista previa.

**Punto de partida:** el visor de Camilo (C-10). Se conservan el edificio paramétrico (`params.js`, `building.js`, `site.js`), las 5 etapas de obra, las vistas, el día y la noche y los dos idiomas. No se rehace la geometría: Blender la toma del mismo código, así que las medidas tienen una sola fuente y, cuando llegue el `.skp` (C-02), se corrigen en `params.js` y todo se regenera.

## Herramientas

| Herramienta | Para qué | Estado |
|---|---|---|
| **Blender 5.3** (Cycles y EEVEE), en modo consola con Python `bpy` | Materiales PBR, cielo físico, sol, horneado de la oclusión ambiental y de la luz, render de las vistas previas | Instalado (Homebrew) |
| **three.js 0.170** | Visor web: carga del GLB, entorno HDR, tone mapping AgX, sombras, GTAO, plano de corte por piso, selección con el puntero | Ya en uso, por CDN |
| **GLTFExporter** (three.js) en **Chrome sin ventana** (`playwright-core`) | Exporta el edificio paramétrico a `.glb`, con un material por nombre (`stucco`, `glass`, `dark`…) | `scripts/3d/` |
| **glTF-Transform CLI** | Comprime el GLB (meshopt), pasa las texturas a WebP, deduplica y mide el peso | `scripts/3d/package.json` |
| **ffmpeg** | Pasa las vistas previas a WebP y arma las hojas de revisión | Instalado |
| Python 3 | Valida `units.json` y arma los reportes | Instalado |

No hace falta ningún servicio pago, ni créditos de vidIQ, ni descargar modelos o HDRI de terceros: el cielo es el físico de Blender (Nishita) y las texturas son procedurales y se hornean.

## Flujo

```
params.js + building.js + site.js            (fuente única de medidas)
        │  scripts/3d/export_glb.mjs           Chrome sin ventana + GLTFExporter
        ▼
build/3d/raw.glb                             (sin versionar)
        │  scripts/3d/showroom.py              Blender en modo consola
        │   · materiales PBR por nombre de material
        │   · cielo físico y sol de Orlando, a media tarde
        │   · UV de luz y horneado de la oclusión ambiental (Cycles)
        │   · vistas previas de cada apartamento (EEVEE)
        ▼
build/3d/showroom.glb + media/showroom/units/*.webp
        │  scripts/3d/optimize.sh              glTF-Transform: meshopt y WebP
        ▼
web/3d/models/angel-way.glb                  (lo que carga el visor)
```

Un solo comando: `scripts/3d/build.sh`.

## Fases

| # | Fase | Qué queda | Hecho cuando |
|---|---|---|---|
| F1 | Exportar el edificio | `raw.glb` con el edificio terminado, el paisajismo y el entorno, un material por nombre | Blender lo abre con las mismas medidas que la web |
| F2 | Materiales y luz en Blender | Estuco con relieve, vidrio con transmisión, aluminio anodizado, adoquín, agua, césped; cielo físico y sol | Un render de prueba se acerca a los renders de Baena (lista de fidelidad de docs/01) |
| F3 | Horneado | Oclusión ambiental en un mapa de luz del edificio y del patio | Esquinas, balcones y aleros con sombra de contacto, sin pasos extra en el celular |
| F4 | Optimización | GLB de menos de 6 MB, con texturas WebP | Carga en menos de 3 s con Wi-Fi |
| F5 | Hecho: AgX, cielo con nubes propio (`sky.js`, que también hace de entorno de reflejos), sol cálido con sombras de 4096 px, GTAO sin follaje, brillo nocturno y gradación final (saturación, contraste y viñeta) |
| F5b | Vegetación (`nature.js`): palmas con tronco anillado y frondas pinnadas arqueadas, árboles de copa por tarjetas con oclusión falsa, arbustos con buganvilia, setos y matas de pasto. Alrededor, un bosque tropical denso (1100 elementos en computador, 450 en celular); el paisajismo suma sendero perimetral de travertino y árboles ornamentales con alcorque |
| F6 | Apartamentos por piso | Modo «Apartamentos»: niveles 2 y 3, corte por piso, unidades por color según su estado, ficha y vista previa | Se puede elegir piso y unidad con el mouse, el dedo y el teclado |
| F7 | QA y documentación | Pruebas a 1440×900 y en móvil, consola limpia, este documento al día | PR revisado por Camilo |

## Estado (15 dic 2026)

| # | Estado |
|---|---|
| F1 | Hecho: `scripts/3d/export_glb.mjs` saca `build/3d/raw.glb` (7 MB) del visor, siempre del modelo paramétrico |
| F2 | Hecho en el visor, no en Blender: estuco cálido con relieve, travertino de 60 × 120 con vetas, aluminio bronce, vidrio que refleja el cielo con un interior cálido detrás, agua con ondas y césped con franjas de corte y manchas. Todo procedural, en `textures.js` |
| F3 | Hecho: `scripts/3d/showroom.py` hornea la oclusión en Cycles (GPU Metal) a 4096 px y 128 muestras, unos 30 s. Antes borra las caras ocultas de abajo para ganar resolución |
| F4 | Hecho: `scripts/3d/optimize.sh` produce `web/3d/models/angel-way.glb` (2,5 MB, oclusión a 4096 px) y `angel-way-m.glb` (1,3 MB, 2048 px, para móvil) |
| F5 | En parte: el visor carga el GLB, cambia la geometría de las mallas horneadas y les pone el `aoMap`. Si el archivo falla, queda el modelo de siempre. Siguen pendientes el entorno HDR, AgX y la cámara de transición |
| F6 | Hecho: botón «Apartamentos» (`units.js`) con los niveles 2 y 3, el corte por piso, color según el estado, conteos, la ficha, la grilla de unidades (funciona con teclado y con el dedo) y la vista previa en rayos X desde la fachada. `?units=1` abre directo en ese modo |
| F7 | Hecho: probado a 1440×900 y a 390×844, de día y de noche, en es y en en, con la consola limpia. En producción todas las unidades dicen «Por confirmar» |

Todo se rehace con un comando: `scripts/3d/build.sh` (de forma opcional, `build.sh 2048 32` para una prueba rápida).

## Apartamentos: lo que es hipótesis

El PDF de Baena **no trae plantas ni número de unidades** (docs/01, «Vacíos y riesgos»). Por decisión de Andrés (15-dic-2026), la distribución sale de la fachada:

- Solo los niveles 2 y 3 son residenciales (elevación sur). El nivel 1 es el lobby.
- Cada ala tiene un pasillo central: unidades hacia la calle o el exterior, y unidades hacia el patio.
- Los cortes siguen los módulos de fachada (torre + par de ventanas + vano con balcón ≈ 11,7 m). Las esquinas son unidades con balcón envolvente y ojo de buey.

Todo vive en `web/3d/units.json`: el id, el nivel, el polígono en planta, la orientación y el estado. Desde C-15 ese archivo lo escribe `scripts/unidades.py`; qué hacer cuando lleguen las plantas está en docs/08.

**Reglas de honestidad:**
- La web siempre muestra «Distribución ilustrativa».
- Área, habitaciones y precio dicen «Por confirmar» hasta que el cliente los dé.
- La **disponibilidad de ejemplo** (disponible, reservado, vendido) solo aparece en `localhost` o con `?demo=1` para presentaciones. En el sitio publicado todas las unidades salen «Por confirmar» hasta tener los datos reales.

## Calidad visual: lista de control

1. Estuco blanco cálido con relieve fino; nada de blanco puro (#fff) que se queme al sol.
2. Vidrio con reflejo del cielo y, de noche, interiores cálidos en ventanas al azar.
3. Sombras suaves del sol y sombra de contacto horneada bajo balcones, aleros y jardineras.
4. Tone mapping AgX y exposición pensada para estuco al sol.
5. Agua de la piscina con reflejo y color turquesa; de noche, iluminada desde adentro.
6. Paisajismo con variación de tono y tamaño, no copias iguales.
7. Cámaras con lente de arquitectura (sin deformación), transiciones con easing y sin atravesar el edificio.
8. Interfaz sobria, con la tipografía de la web, y estados claros: disponible, reservado, vendido y por confirmar.
