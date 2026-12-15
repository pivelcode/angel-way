# Recorrido del exterior (C-10)

## Versión actual: recorrido fotorrealista (`web/recorrido/`)
**Qué es:** un recorrido que avanza con el scroll, armado solo con media aprobada. Sigue el mismo patrón de la sala de Alameda: lienzo fijo, paradas con ficha, puntos sobre la imagen, minimapa, barra de progreso y cierre con contacto. Se abre desde «Recorrer el proyecto» en la portada y «Recorrido» en la barra. No gasta créditos.

| # | Parada | Media | Movimiento |
|---|---|---|---|
| 1 | El conjunto | `media/c3/vuelo/` · 96 frames del dron (A-07) | vuelo real del dron |
| 2 | Patio y piscina | `media/c1/k3.webp` | acercamiento a la piscina |
| 3 | Terrazas de esquina | `media/c3/base.webp` | paneo hacia la esquina |
| 4 | Del día a la noche | `media/c1/t3/` · 54 frames (A-06) | transición real de luz |
| 5 | Fachada a la calle | `media/c2/noche.webp` | acercamiento a la esquina |

- **Paradas y encuadres:** en `SHOTS`, en `web/recorrido/recorrido.js`. Cambiar un encuadre es cambiar `from`/`to`: `s` es el acercamiento y `x`/`y` el punto que queda al centro.
- **Textos:** en el manifiesto, claves `tour.*`. Son descripciones de lo que se ve en las imágenes y C-07 los valida. No llevan datos del proyecto.
- **Peso:** los frames del vuelo se sacaron con `AVIF_QUALITY=45 scripts/extract_frames.sh media/c3/dron-768.mp4 media/c3/vuelo 12`; luego se ampliaron con Real-ESRGAN a 1920×1098 y 618×1098 (AVIF 35, C-13): 8,1 MB en escritorio y 2,9 MB en móvil. Solo se cargan al entrar al recorrido, empezando por las fijas y luego los frames cercanos a la parada actual. Está listo para usarse en unos 2–3 s.
- **Probado en Chromium**, a 1440×900 y en iPhone 13: sin errores de consola ni de red; funcionan las 5 paradas, los saltos, ES/EN y el cierre.
- **Para crecer:** si hay créditos, una toma de dron del patio a nivel de piscina y otra del acceso del lobby agregan dos paradas. Cada una son 48 créditos por 8 s, y se agregan sumando una entrada en `SHOTS`.

## Versión anterior: maqueta en three.js (`web/3d/`)
Se dejó fuera de la navegación porque se veía de maqueta escolar: sin texturas ni luz realista, lejos de los renders. El código sigue en `web/3d/`. Sirve como base de proporciones para Blender (A-10) cuando llegue el `.skp`. Lo que sigue describe esa maqueta.

**Qué es:** una maqueta 3D paramétrica del exterior en three.js.

**Por qué así (opción A, acordada con Camilo el 14-dic-2026):** el edificio se arma con código en three.js a partir de unas pocas medidas. Es liviano, no gasta créditos de vidIQ y se ajusta cambiando números. Se descartaron por ahora:
- **B · Blender exportado a GLB:** más realista, pero más pesado, depende del `.skp` y es la tarea A-10 de Andrés.
- **C · Sketchfab u otro visor externo:** igual hay que hacer el modelo, y además se depende de un tercero con su marca.

El código del edificio puede generar más adelante la base de Blender si se quiere la calidad de B.

## Archivos

| Archivo | Qué hace |
|---|---|
| `web/3d/params.js` | **Todas las medidas**, aproximadas: huella de 62 × 62 m, alas de 18,5 m, niveles de 3,66 + 3,2 + 3,2 m, módulos de fachada, piscina y cabana |
| `web/3d/building.js` | Edificio paramétrico: U, torres con ranura, ventanas en pares, vanos con balcón de vidrio, esquinas envolventes con ojo de buey y cornisa, remates de ala con puerta y apliques, y acceso del lobby |
| `web/3d/site.js` | Patio, piscina, cabana, camastros, sombrillas, jardineras, palmeras, calle y vegetación |
| `web/3d/kit.js` | Utilidades: junta las piezas por material (una malla por material) y ubica piezas sobre cada fachada |
| `web/3d/main.js` | Visor: cámara, controles, vistas, recorrido, día y noche, etiquetas y ficha, en ES y EN |

three.js 0.170 se carga desde jsDelivr con un `importmap`, sin compilación.

## De dónde salen las medidas
Las cotas del PDF no se leen. Se escaló cada elevación con la figura humana (~1,8 m):
- **Fachada oeste:** unos 62 m de ancho.
- **Elevación sur:** ala de unos 45 m más el fondo del lobby, de unos 17 m.
- **Remates del ala:** unos 18,5 m de ancho.
- **Módulo de fachada:** torre 3,2 + paño 3,9 + vano 4,6 = 11,7 m.
- **Cabana:** dos cubos de 1,9 × 2,7 × 3,7 m separados 3,6 m.

**Orientación:** la U abre al este, y el bloque del lobby y la calle quedan al oeste, según los nombres de las elevaciones del PDF. **Hay que confirmarla con la implantación (C-02).**

Cuando llegue el `.skp` o las elevaciones vectoriales, se corrigen los números de `params.js` y el modelo entero se ajusta solo.

## Uso
- Vistas: Aérea, Calle, Acceso, Patio, Esquina y ▶ Recorrido (se detiene al tocar).
- Botón Noche/Día: ventanas, apliques y piscina se encienden.
- Enlace directo a una vista: `web/3d/?view=courtyard&mode=night`.
- Etiquetas (Lobby, Piscina, Cabana, Terrazas de esquina): abren una ficha con texto PENDIENTE (C-07). Se ocultan cuando un edificio las tapa.
- Leyenda fija: «Modelo ilustrativo con medidas aproximadas».
- **Obra:** cinco etapas (Lote, Cimientos, Estructura, Fachada, Terminado) y ▶ Ver la obra, que las recorre con los tres niveles subiendo uno tras otro. Enlace directo: `web/3d/?stage=2`. Cada etapa dice que el proceso es ilustrativo: el real lo define la constructora.
  - Lote: cerramiento, caseta, acopios y replanteo con estacas e hilos.
  - Cimientos: placa, arranques de columnas y excavación de la piscina.
  - Estructura: columnas cada ~6,5 m, losas, núcleos de escaleras, barandas de seguridad y grúa torre que gira despacio.
  - Fachada: el edificio cerrado con los vanos en gris, andamios por las fachadas exteriores y el vaso de la piscina.
  - Código: `construction.js`; las texturas procedurales están en `textures.js`.
- **Realismo:** cielo con atmósfera (`Sky` de three.js) que también da los reflejos del vidrio y del agua, texturas procedurales con UV en metros (estuco, adoquín, césped, tierra, concreto, asfalto, grava y madera) y oclusión ambiental (GTAO) en computador. En celular no hay oclusión, por rendimiento.

## Pendiente
- Confirmar la orientación y las medidas con material de Baena (C-02).
- Textos de las fichas (C-07).
- Pulido visual: rejilla de las barandas de cubierta y árboles con más forma.
- Decidir si la página 3D vuelve a la navegación de la web; la animación de obra puede reemplazar el tramo T2 de la secuencia.
- QA en móviles (C-06): peso, cuadros por segundo y gestos.
