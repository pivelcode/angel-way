# Prompts de vidIQ · fase 1 (v0.2, tope de 520 créditos)

Los usa solo Andrés (A-02 a A-08). Van en inglés porque los modelos responden mejor así. Si un prompt se ajusta porque funcionó mejor, se actualiza aquí en el mismo PR. Cada llamada se anota antes en `docs/creditos.md`.

## Bloque fijo de fidelidad
Se agrega **al final** de todo prompt de imagen (FIDELITY):

> Keep the building geometry identical to the references: three storeys only, U-shaped plan around a rectangular pool courtyard, smooth warm-white stucco, projecting vertical pilasters with a thin vertical groove, tall narrow dark-framed windows in pairs, cantilevered balconies with clear glass railings and dark slab edges, thin dark cornices over the top-floor corner balconies, round porthole windows at the corners of levels 2 and 3, floor-to-ceiling glazing on the ground-floor corners, wall sconces beside the doors, flat roof with dark parapet. Same number of bays and balconies as the reference. Photorealistic architectural photograph. No text, no logos, no watermark.

## A-02 · ANCLA (C1, 16:9) · 12 créditos
`vidiq_image_generate`, `aspectRatio: "16:9"`, `referenceImages: [<imageId render-aereo-piscina>, <imageId sketchup-aereo>]`, una sola entrada en `images`.

> Recreate the first reference image (aerial view of the pool courtyard) as a 16:9 photograph. Keep the same camera angle, height and direction, and keep the whole building fully inside the frame. Extend the scene naturally: more sky above and more lawn, sidewalk and street below, so nothing of the building is cropped. Same daylight, same landscaping, same pool and cabana. + FIDELITY

## A-03 · Keyframes de C1 · 36 créditos
**Una llamada**, `aspectRatio: "16:9"`, `setKind: "story"`, `referenceImages: [<imageUrl del ancla>, <imageId sketchup-aereo>]`, 3 entradas en `images`. Cada prompt empieza con: «Keep exactly the same camera position, lens, framing and composition as the first reference image.»

**K1 · Lote**
> Same view before construction: remove the building, pool, cabana, deck and planters. A flat, freshly graded empty lot of compacted light-tan soil, with wooden survey stakes and orange string lines marking the U-shaped footprint and the rectangular pool outline. Surrounding streets, sidewalks, palm trees and neighbouring vegetation unchanged. Soft morning light. Photorealistic aerial photograph. No text.

**K2 · Estructura**
> Same view during construction: the U-shaped three-storey building as exposed grey reinforced-concrete columns and flat slabs on all three levels, no facade, no windows, no railings, rebar at the roof level, scaffolding with safety netting on some sides, a tower crane at the open end of the U, the pool as an excavated rectangular pit with formwork. Same surroundings. Late-morning light. + FIDELITY (solo la parte de volumen y número de niveles)

**K4 · Noche**
> Same view at blue hour just after sunset: deep blue clear sky, every apartment window glowing with warm 2700K interior light, wall sconces on, warm uplights on the palm trees, the pool lit from underwater in bright turquoise, soft reflections on the deck, the cabana lit from inside. Calm, high-end real-estate night photography. + FIDELITY

(K3 es el ancla y K0 es `elev-sur-piscina.png`: no se generan.)

## A-04 · C2 NOCHE (portada) · 12 créditos
`aspectRatio: "16:9"`, `referenceImages: [<imageId render-oeste-dia>, <imageId elev-oeste>]`.

> Recreate the first reference image (street view of the west facade) as a 16:9 photograph at blue hour just after sunset. Keep the same camera angle and the whole facade inside the frame; extend sky above and street below instead of cropping. Deep blue sky, every window glowing with warm 2700K light, wall sconces on, warm uplights on the palm trees and landscaping, wet-looking street with soft reflections. + FIDELITY

## A-06 · Tramos de C1 · 3 × 24 créditos
`vidiq_generate_video`: `model: "minimax-h3"`, `resolution: "768p"`, `duration: 4`, `aspectRatio: "16:9"`, `voiceover: "off_not_suited"`, `lookIntent: "described"`, `startFrameUrl` = Kn y `endFrameUrl` = Kn+1.

Plantilla:
> Static tripod aerial shot, absolutely no camera movement. Smooth continuous time-lapse: {cambio}. Every edge of the building stays aligned between the first and last frame. Photorealistic, no text.

| Tramo | {cambio} |
|---|---|
| T1 K1→K2 | concrete columns and slabs rise floor by floor from the staked lot, the crane swings, the pool pit is dug |
| T2 K2→K3 | walls and glass fill in between the columns, warm-white stucco appears, scaffolding and crane disappear, landscaping and palm trees grow in, the pool fills with water |
| T3 K3→K4 | daylight warms into golden hour, then the sun sets, the sky turns deep blue and the windows light up one by one until every window glows, pool lights switch on |

## A-07 · DRON (C3) · 48 créditos
`minimax-h3`, `768p`, `duration: 8`, `startFrameUrl` = base de C3.

> Slow cinematic drone orbit of about 30 degrees around the building at golden hour, the camera gently lowering toward the courtyard, smooth gimbal motion at a steady speed, building geometry consistent, palm trees swaying lightly. Photorealistic real-estate drone footage, no text.

## A-08 · Música · 25 créditos
`vidiq_audio_generate`, modelo `lyria_3_pro`, unos 20 s:
> Warm, elegant instrumental for a luxury residential real-estate reel: soft piano and light strings over a subtle modern beat, slow build, calm and aspirational, no vocals.

## Si algo sale mal (sin pasarse de la reserva)

| Síntoma | Ajuste antes de repetir |
|---|---|
| Desaparecen los ojos de buey | Empezar con «IMPORTANT: keep the round porthole windows at every corner.» |
| Aparece un cuarto piso | Agregar «Exactly three storeys including the ground floor.» |
| La cámara se mueve en un tramo | Repetir una vez. Si vuelve a moverse, el tramo pasa a fundido (`transition: "crossfade"`) |
| El edificio «se derrite» en T2 | No repetir: fundido K2 → K3 en la web |
| Colores saturados | «natural, true-to-life colours, no HDR look» |
| El encuadre de un keyframe se corre | No regenerar: Camilo lo corrige con `align_check.py --fix` |
