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

## Tramos (después de A-06)
Pendiente: primer, medio y último frame de T1, T2 y T3, y el dron.
