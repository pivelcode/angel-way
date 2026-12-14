# Prompts de vidIQ · fase 1

Los usa solo Andrés (A-03 a A-08). Los prompts van en inglés porque los modelos responden mejor así. Cada vez que un prompt se ajuste porque funcionó mejor, se actualiza aquí en el mismo PR.

## Bloque fijo de fidelidad
Se agrega **al final** de todo prompt de imagen:

> Keep the exact same camera position, lens, framing and composition as the reference image. Keep the building geometry identical: three storeys only, U-shaped plan around a rectangular pool courtyard, smooth warm-white stucco, projecting vertical pilasters with a thin vertical groove, tall narrow dark-framed windows in pairs, cantilevered balconies with clear glass railings and dark slab edges, thin dark cornices over the top-floor corner balconies, round porthole windows at the corners of levels 2 and 3, floor-to-ceiling glazing on the ground floor corners, wall sconces beside the doors, flat roof with dark parapet. Same number of bays and balconies as the reference. Photorealistic architectural photograph. No text, no logos, no watermark.

## Keyframes de C1 (A-03)
Una sola llamada a `vidiq_image_generate` con 5 entradas en `images`, `setKind: "story"`, `aspectRatio: "16:9"` y `referenceImages: [<imageId base C1>, <imageId sketchup-aereo>]`.

**K1 · Lote**
> Aerial photograph of the same site before construction. Remove the building, the pool, the cabana, the deck and all planters. Show a flat, freshly graded empty lot of compacted light-tan soil, with wooden survey stakes and orange string lines marking the U-shaped building footprint and the rectangular pool outline. Keep the surrounding streets, sidewalks, palm trees and neighbouring vegetation exactly as in the reference. Soft morning light. + [bloque fijo, sin la parte de geometría del edificio]

**K2 · Estructura**
> Aerial photograph of the same U-shaped three-storey building under construction: exposed grey reinforced-concrete columns and flat slabs for all three levels, no facade, no windows, no railings yet, rebar sticking out at the roof level, perimeter scaffolding with safety netting on some sides, a tower crane at the open end of the U, the pool as an excavated rectangular pit with formwork, construction materials and a few workers in hi-vis vests in the courtyard. Same surroundings and palm trees. Late-morning light. + [bloque fijo]

**K3 · Volumen**
> The same building as a matte white architectural massing model, like the SketchUp reference: all surfaces plain white, windows and glass as flat light-grey panels, pool as flat pale blue, ground as light-grey paving and flat green lawn areas, trees removed, soft even overcast light, subtle ambient occlusion. + [bloque fijo]

**K4 · Fachada:** la base misma. No se genera.

**K5 · Atardecer**
> The same finished building at golden hour, about 30 minutes before sunset: warm low sun from the side, long soft shadows across the courtyard, sky gradient from pale gold to soft blue, interior lights starting to glow warmly in about a third of the windows, wall sconces on, pool water reflecting the sky. + [bloque fijo]

**K6 · Noche**
> The same finished building at blue hour just after sunset: deep blue clear sky, every apartment window glowing with warm 2700K interior light, wall sconces on, warm uplights on the palm trees, the pool lit from underwater in bright turquoise, soft reflections on the wet-looking deck, the cabana lit from inside. Luxurious, calm, high-end real-estate night photography. + [bloque fijo]

## Noche de C2 (A-04)
Llamada aparte con `referenceImages: [<imageId base C2>]` y el prompt de K6, cambiando «pool» por «street-side landscaping and sidewalk».

## Transiciones de C1 (A-05)
`vidiq_generate_video` con `model: "minimax-h3"`, `resolution: "768p"`, `duration: 5`, `aspectRatio: "16:9"`, `voiceover: "off_not_suited"`, `lookIntent: "described"`, `startFrameUrl` = imageUrl de Kn y `endFrameUrl` = imageUrl de Kn+1.

Plantilla:
> Locked-off static aerial camera, absolutely no camera movement. Smooth continuous construction time-lapse: {cambio}. The building footprint and every edge stay perfectly aligned between the first and last frame. Photorealistic, no text.

| Tramo | {cambio} |
|---|---|
| T1 K1→K2 | concrete columns and slabs rise floor by floor from the staked lot, the crane swings, the pool pit is dug |
| T2 K2→K3 | walls fill in between the columns and the whole structure turns into a clean white massing model, scaffolding and crane disappear |
| T3 K3→K4 | the white model gains materials: warm-white stucco, glass railings, dark window frames, landscaping and palm trees grow in, the pool fills with water |
| T4 K4→K5 | daylight warms into golden hour, shadows lengthen, the first interior lights switch on |
| T5 K5→K6 | the sun sets, the sky turns deep blue and windows light up one by one until every window glows, pool lights switch on |

## Dron de C3 (A-07)
`minimax-h3`, `768p`, `duration: 10`, `startFrameUrl` = base de C3.
> Slow cinematic drone orbit of about 30 degrees around the building at golden hour, the camera gently lowering toward the courtyard, smooth gimbal motion, steady speed, the building geometry stays consistent, palm trees sway lightly. Photorealistic real-estate drone footage, no text.

Luego `vidiq_media_upscale` con `target: "2k"`.

## Si algo sale mal

| Síntoma | Ajuste |
|---|---|
| Desaparecen los ojos de buey | Agregar al inicio: «IMPORTANT: keep the round porthole windows at every corner.» |
| Aparece un cuarto piso | Agregar: «Exactly three storeys including the ground floor.» |
| La cámara se mueve en una transición | Subir al inicio: «Static tripod shot.» y bajar a `duration: 4` |
| El tramo «derrite» el edificio | Partir en dos clips con un keyframe intermedio |
| Colores saturados | Agregar: «natural, true-to-life colours, no HDR look» |
