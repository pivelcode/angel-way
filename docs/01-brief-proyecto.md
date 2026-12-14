# Brief del proyecto · lo que dice el PDF

**Fuente:** `source/pdf/2026-12-03_angel-way_baena-arch.pdf`. Es una presentación de Baena Architecture («Process meeting», archivo CN-0665-DP-DD-10) del 3 de diciembre de 2026, con 6 páginas. Las 10 vistas recortadas a 200 dpi están en `source/vistas/`.

## Qué es
**Angel Way Apartments.** Edificio residencial de 3 niveles: lobby en el primer nivel y los niveles 2 y 3 residenciales, según la elevación sur. Tiene planta en **U** alrededor de un patio con **piscina rectangular**, deck en adoquín, jardineras cuadradas en concreto y una **cabana de baños** de dos volúmenes cúbicos unidos por una losa o pérgola en el extremo abierto de la U. La cubierta es plana, con parapeto y volúmenes técnicos o de escaleras. El paisajismo es tropical: palmeras, hortensias blancas, setos y césped. Probablemente está en Florida, pero hay que confirmarlo (C-01).

## Vistas disponibles

| Archivo | Qué muestra | Uso |
|---|---|---|
| `elev-oeste.png` | Elevación oeste: fachada larga de calle | Referencia de fidelidad para C2 |
| `render-oeste-dia.jpg` | Render de día, calle, en escorzo (2,76:1) | **Referencia de C2** (A-04 lo pasa a 16:9 de noche) |
| `elev-este.png` | Elevación este: dos remates de ala y el patio al centro | Fidelidad |
| `elev-cabana-banos.png` | Elevaciones de la cabana de baños | Fidelidad de la cabana |
| `sketchup-este.jpg` | SketchUp a nivel de calle, lado este | Referencia de volumen (fase 2) |
| `elev-este-lobby.png` | Fachada del lobby vista desde el patio (las alas en corte) | Fidelidad |
| `sketchup-aereo.jpg` | SketchUp aéreo del patio | **Geometría de C1**, segunda referencia de todos sus keyframes |
| `elev-sur-piscina.png` | Fachada interior de un ala hacia la piscina, con los niveles rotulados | **K0, el plano técnico** |
| `render-aereo-piscina.jpg` | Render aéreo de día del patio, casi el mismo ángulo que el SketchUp aéreo (2,63:1) | **Referencia de C1** (A-02 crea el ancla 16:9) |
| `render-aereo-atardecer.jpg` | Render aéreo al atardecer, lado del acceso con escalinata (16:9) | **Base de C3** |

## Lista de fidelidad
Toda imagen o frame generado se revisa contra esta lista. Un punto que falla obliga a repetir la imagen.

1. **Tres niveles**, ni más ni menos. Cubierta plana con parapeto oscuro.
2. **Estuco blanco cálido** liso en toda la fachada. Sin ladrillo, sin madera en fachada y sin otros colores.
3. **Torres verticales salientes** (pilastras anchas) que rompen la fachada en módulos, con una **ranura vertical** fina en el centro de cada una.
4. **Ventanas altas y angostas** con marco oscuro, en pares, entre las torres.
5. **Balcones en voladizo** con **baranda de vidrio** y borde de losa oscuro. En las esquinas son balcones envolventes.
6. **Aleros o cornisas oscuras** delgadas sobre los balcones de esquina del último nivel.
7. **Ventanas circulares tipo ojo de buey** en las esquinas de los niveles 2 y 3. Es el sello del proyecto y la IA tiende a borrarlas.
8. **Ventanales de piso a techo** en el primer nivel de las esquinas y en el lobby.
9. **Apliques de luz** de pared junto a las puertas.
10. **Planta en U** con la piscina rectangular centrada, el deck en adoquín claro y la cabana de dos cubos con losa en el extremo abierto.
11. **Paisajismo:** palmeras, hortensias blancas, setos bajos, césped y andenes en adoquín.
12. **Sin cambios de cantidad:** igual número de módulos y de balcones por ala que en la base. Se cuentan en la base y en el keyframe.
13. Ningún texto, logo ni marca de agua en las imágenes generadas.

## Vacíos y riesgos

| Vacío | Impacto | Acción |
|---|---|---|
| Las cotas de las elevaciones son ilegibles: el PDF trae las elevaciones como imagen de baja resolución | No hay medidas reales para un modelo 3D | C-02: elevaciones en PDF vectorial y `.skp` |
| No hay implantación ni norte | No se puede ubicar el sol real ni la orientación de las fachadas | C-02 |
| No hay plantas | No se sabe cuántas unidades hay ni dónde quedan los puntos clicables | C-02. En la fase 1 los puntos son solo de zonas comunes |
| Los renders del PDF parecen generados con IA y no coinciden 100 % con las elevaciones (balcones y número de módulos en algunos tramos) | La IA podría heredar esas diferencias | La fidelidad se mide contra **elevaciones y SketchUp**, no contra los renders |
| Las imágenes del PDF miden unos 1.700–1.800 px de ancho, y las de C1 y C2 son panorámicas (2,6–2,8:1) | Poco detalle y hay que completarlas a 16:9 con IA | C-02 (renders originales, prioridad 1) y A-02/A-04 (outpainting) |
| Derechos de uso de las imágenes de Baena | Riesgo legal al publicar | C-03 |
| Ubicación y mercado (¿EE. UU.?) | Idioma, unidades (ft² o m²), leyenda legal | C-01 |
