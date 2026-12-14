# Revisión de fidelidad · fase 1 (A-09)

Compara cada imagen generada con la lista de 13 puntos de `docs/01-brief-proyecto.md` y con el render de Baena del que sale. ✔ = cumple, ~ = cumple con diferencias, ✘ = no cumple, — = no aplica en esa etapa.

## Imágenes de G1 (14-dic-2026)

| Punto | K1 lote | K2 estructura | K3 ancla | K4 noche | C2 noche |
|---|:-:|:-:|:-:|:-:|:-:|
| 3 pisos | — | ✔ | ✔ | ✔ | ✔ |
| Estuco blanco | — | — | ✔ | ✔ | ✔ |
| Pilastras con ranura | — | — | ✔ | ✔ | ✔ |
| Ventanas altas en pares | — | — | ✔ | ✔ | ✔ |
| Balcones con baranda de vidrio | — | — | ~ (1) | ~ (1) | ✔ |
| Cornisas oscuras | — | — | ✔ | ✔ | ✔ |
| Ojos de buey en niveles 2 y 3 | — | — | ✔ | ✔ | ✔ |
| Ventanales en las esquinas del primer nivel | — | — | ~ (2) | ~ (2) | ✔ |
| Apliques junto a las puertas | — | — | ✔ | ✔ | ✔ |
| Planta en U con piscina y cabana | ~ (3) | ✔ | ✔ | ✔ | — |
| Paisajismo tropical | ✔ | ✔ | ✔ | ✔ | ✔ |
| Mismo número de vanos | — | ~ | ✔ | ✔ | ✔ |
| Sin texto | ✔ | ✔ | ✔ | ✔ | ✔ |

**Desfase contra el ancla** (correlación de fase a 1024 px de ancho, antes de `align_check.py`): K1 0,1 %, K2 0,1 %, K4 0,0 %. Todos están por debajo del 1 % que pide A-03, así que en principio no hace falta `--fix`. Camilo lo confirma con C-05e.

**Notas**
1. En la vista aérea las barandas se leen como barrotes oscuros, no como vidrio claro. En C2, que está más cerca, sí salen de vidrio. Confirmar con el render original.
2. En las esquinas del primer nivel salen puertas y ventanas en vez de ventanal de piso a techo. Se nota poco a esa altura.
3. Las estacas marcan un rectángulo con la piscina, no una U clara. No afecta porque el tramo T1 levanta la estructura encima.

Otras diferencias:
- **K3:** la luz es más de mediodía que en el render de Baena.
- **K4:** no todas las ventanas están encendidas.
- **C2:** las palmeras quedaron en los extremos y el frente tiene árboles de hoja.

## Tramos y dron (14-dic-2026)

Los 4 clips son de 1344×768 a 24 fps: los tramos tienen 107 frames (4,46 s) y el dron 192 (8 s).

| Clip | Cámara fija | Qué se revisó | Resultado |
|---|---|---|---|
| T1 lote → estructura | Desfase de la calle primer→último frame: 0 px | La estructura sube por niveles, aparecen la grúa y la fosa de la piscina | ✔ |
| T2 estructura → fachada | −1 px | La fachada sale en el primer tercio y luego llegan paisajismo y agua | ✔ (rápido al inicio, pero con el scroll no molesta) |
| T3 día → noche | −1, 2 px | Atardecer gradual, ventanas y piscina se encienden | ✔ |
| Dron (C3) | No aplica: es un giro | Giro suave y descenso hacia el patio. La geometría no se deforma | ✔ |

Ningún tramo pasa a fundido. La alineación final la confirma Camilo con `align_check.py` sobre los frames extraídos.

## Reescalado (A-05)
`media/c1/k3-4k.jpg`, `media/c1/k4-4k.jpg` y `media/c2/noche-4k.jpg` miden 3840×2160 (1,5–2,1 MB). Son las maestras de las fijas que se ven a pantalla completa. Camilo decide en C-04 el tamaño de la versión web, dentro del presupuesto de peso de docs/02. Los `.jpg` de 2048 px siguen siendo los primeros y últimos cuadros de los clips.

## Música (A-08)
`media/reel/musica.mp3`: 20 s, instrumental, Lyria 3 Pro. La revisión fue técnica (duración y formato). **Falta escucharla**: Andrés o Camilo antes de C-09.
