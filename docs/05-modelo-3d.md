# Modelo 3D navegable · exterior (C-10)

**Qué es:** un recorrido 3D del exterior de Angel Way que se abre en el navegador (`web/3d/`). Se puede girar alrededor del edificio, acercarse, saltar a vistas guiadas o ver un recorrido automático, de día o de noche. Por ahora se abre directo en `/web/3d/`. Falta un enlace desde la web principal: un botón «Explorar en 3D» en la portada y en la barra superior.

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

## Pendiente
- Confirmar la orientación y las medidas con material de Baena (C-02).
- Textos de las fichas (C-07).
- Pulido visual: materiales con textura, rejilla de las barandas de cubierta y árboles con más forma.
- Posible animación de obra (pisos que suben), como alternativa al tramo T2 de la secuencia.
- QA en móviles (C-06): peso, cuadros por segundo y gestos.
