# Registro de créditos de vidIQ · fase 1

**Tope: 520 créditos.** Alerta a los 450: se para y se decide con Camilo qué se recorta. Solo Andrés gasta créditos y anota **cada** llamada **antes** de hacerla, con el precio cotizado en `vidiq_generation_models_list` (no cuesta).

Saldo de la cuenta al iniciar (14-dic-2026): 1.490 (1.390 renovables y 100 adicionales). Se renuevan 2.000 el 12-ene-2027. El tope de esta fase es independiente del saldo.

## Presupuesto por tarea

| Tarea | Presupuesto | Gastado | Diferencia |
|---|---:|---:|---:|
| A-02 · Ancla de C1 | 12 | 12 | 0 |
| A-03 · K1, K2 y K4 | 36 | 36 | 0 |
| A-04 · Noche de C2 | 12 | 12 | 0 |
| A-05 · Reescalado de 3 imágenes fijas | 15 | 15 | 0 |
| A-06 · T1–T3 (4 s, 768p) | 72 | 72 | 0 |
| A-07 · Dron (8 s, 768p) | 48 | 48 | 0 |
| A-08 · Música | 25 | 25 | 0 |
| Reserva de repeticiones | 144 | 0 | 144 |
| Opcional: T3 en 2K | 20 | 0 | 20 |
| **Total** | **384** | **220** | **164** |

**Gastado: 220 de 520.** No se usó la reserva. Quedan 300 bajo el tope, incluidos los 20 de la mejora opcional de T3 a 2K.

## Bitácora

G1: Andrés aprobó las 5 imágenes y fusionó el PR 2 el 14-dic-2026, y dio la orden de seguir con los clips. Falta la revisión del cliente.
Camilo aprobó la calidad de las imágenes y los clips después de A-09, así que G1 queda cerrada por el equipo. Falta la revisión del cliente.

| Fecha | Tarea | Llamada (herramienta, modelo, parámetros) | Créditos | Acumulado | Resultado (aprobada, repetir o descartada) |
|---|---|---|---:|---:|---|
| 14-dic-2026 | A-01 | `vidiq_upload_image` × 5 | 0 | 0 | Subidas |
| 14-dic-2026 | A-02 | `vidiq_image_generate`, sin modelo, 16:9, refs piscina + sketchup, prompt ANCLA (vidIQ asignó GPT Image 2.6) | 12 | 12 | Candidata, pendiente de G1 |
| 14-dic-2026 | A-03 | `vidiq_image_generate`, sin modelo, 16:9, story × 3 (K1, K2, K4), refs ancla + sketchup (GPT Image 2.6) | 36 | 48 | Candidatas G1, sin repeticiones |
| 14-dic-2026 | A-04 | `vidiq_image_generate`, sin modelo, 16:9, refs render oeste + elev-oeste, prompt C2 NOCHE (GPT Image 2.6) | 12 | 60 | Candidata G1, sin repeticiones |
| 14-dic-2026 | A-06 | `vidiq_generate_video` minimax-h3 768p 4 s, T1 K1→K2 (cotizado 24) | 24 | 84 | Aprobado, sin repeticiones |
| 14-dic-2026 | A-06 | `vidiq_generate_video` minimax-h3 768p 4 s, T2 K2→K3 (cotizado 24) | 24 | 108 | Aprobado, sin repeticiones |
| 14-dic-2026 | A-06 | `vidiq_generate_video` minimax-h3 768p 4 s, T3 K3→K4 (cotizado 24) | 24 | 132 | Aprobado, sin repeticiones |
| 14-dic-2026 | A-07 | `vidiq_generate_video` minimax-h3 768p 8 s, dron desde base C3 (cotizado 48) | 48 | 180 | Aprobado, sin repeticiones |
| 14-dic-2026 | A-05 | `vidiq_media_upscale` a 4K de c2/noche, c1/k3 y c1/k4 (3 × 5) | 15 | 195 | Hecho: `*-4k.jpg` 3840×2160 |
| 14-dic-2026 | A-08 | `vidiq_audio_generate` lyria_3_pro, 20 s, instrumental (cotizado 25) | 25 | 220 | Hecho: `media/reel/musica.mp3`, 20 s |
| 14-dic-2026 | A-10, A-12 | `vidiq_image_generate`, sin modelo, 16:9 × 3 (ancla P1 patio-lobby, cabana, calle de mañana), refs A-01 + k4 (GPT Image 2.6) | 36 | 256 | Aprobadas por Andrés en sesión: fieles (U, ojos de buey, cabana de dos cubos) |
| 14-dic-2026 | A-12 | `vidiq_image_generate`, sin modelo, 1:1 × 2 (esquina, cenital), refs A-01 + elev-oeste (GPT Image 2.6) | 24 | 280 | Aprobadas |
| 14-dic-2026 | A-11 | `vidiq_generate_video` minimax-h3 768p 8 s, V1 último frame del dron → k4 (cotizado 48) | 48 | 328 | Aprobado, sin repeticiones |
| 14-dic-2026 | A-12 | `vidiq_media_upscale` 4K de cabana, calle, esquina y cenital (4 × 5) | 20 | 348 | Hecho: `media/galeria/*-4k.jpg` |
| 14-dic-2026 | A-11 | `vidiq_generate_video` minimax-h3 768p 8 s, V2 k4 → P1 (cotizado 48) | 48 | 396 | Aprobado, sin repeticiones |
| 14-dic-2026 | A-11 | `vidiq_generate_video` minimax-h3 768p 8 s, V3 P1 → ventanales del lobby, sin frame final (cotizado 48) | 48 | 444 | Aceptado: avanza por la piscina pero no llega tan cerca del lobby como se pidió |

## C-12 · Vuelo continuo y galería (cotizado el 14-dic-2026, aprobado por Andrés en chat)

Cotización con `vidiq_generation_models_list`: minimax-h3 8 s a 768p = 48; a 2K = 176 (no cabe en el tope). Imagen sin modelo = 12. Reescalado 4K de imagen = 5.

| Partida | Créditos | Acumulado si todo sale |
|---|---:|---:|
| A-10 · Ancla P1: patio a nivel de suelo hacia el lobby, de noche | 12 | 232 |
| A-11 · V1 8 s 768p: último frame del dron → C1 noche (k4) | 48 | 280 |
| A-11 · V2 8 s 768p: k4 → ancla P1 | 48 | 328 |
| A-11 · V3 8 s 768p: P1 → ventanales del lobby | 48 | 376 |
| A-12 · 4 imágenes de galería | 48 | 424 |
| A-12 · 4K de las 4 imágenes de galería | 20 | 444 |

Queda un margen de 6 hasta 450: cualquier repetición o el reescalado 2K de los clips (40 por clip) se decide con Camilo antes.

**Gastado tras C-12: 444 de 520** (sin repeticiones). Detalle en la bitácora.

## Referencias subidas a vidIQ (A-01)

| Archivo | imageId |
|---|---|
| render-aereo-piscina.jpg | `cc57c806-7eae-487f-90a6-f11c09f50891` |
| sketchup-aereo.jpg | `55000a1e-a4dc-431f-bd4c-7a8df2de617b` |
| render-oeste-dia.jpg | `5aac9f4f-7ce7-4c7d-a7c9-fa3bc9a598f5` |
| elev-oeste.png | `566ce792-e05a-4483-968f-884b6ab0f344` |
| render-aereo-atardecer.jpg | `11fc3c51-3e8c-403b-bc5a-1b35ac21827c` |

## Referencias subidas a vidIQ (C-12)

| Archivo | imageId |
|---|---|
| último frame de `c3/dron-768.mp4` | `97dc8d21-19b0-4a81-9b00-5307ac494701` |
| `c1/k4.jpg` | `f9ebc350-6558-4f84-9046-0593e1b35944` |
