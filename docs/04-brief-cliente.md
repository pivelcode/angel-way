# Brief del cliente · lo llena Camilo (C-01)

Los campos con **(obligatorio)** bloquean la puerta G0. Lo que no se sepa se deja como `PENDIENTE: <a quién se le preguntó y cuándo>`. No guardes aquí teléfonos, correos ni documentos personales del cliente.

Casi todas estas preguntas van en la hoja «Proyecto» de `docs/plantillas/datos-angel-way.xlsx`, que llena el cliente (docs/10).

Para la reunión con el cliente hay un guion con estas preguntas en `docs/plantillas/presentacion-cliente.md`.

## Proyecto
- Nombre comercial **(obligatorio):** Angel Way Apartments, según el PDF de Baena. Falta que el cliente lo confirme.
- Desarrollador o promotor (empresa) **(obligatorio):** Inversiones Palmaria (Colombia), de Eduardo Miranda. PENDIENTE: la empresa que figura en EE. UU. (Camilo, 2026-12-14).
- Ubicación exacta: ciudad y estado **(obligatorio)**; dirección o coordenadas si se pueden publicar: Orlando, Florida (lo dijo el cliente). PENDIENTE: si se publica la dirección.
  - C-21 (2026-12-27): la web muestra «Orlando, Florida» en la portada, en el capítulo «Ubicación» (mapa ilustrativo que marca la ciudad, no el lote), en el folleto y en los datos para buscadores. Antes de unirlo hay que confirmar con el cliente que se puede publicar la ciudad. Si no, `location.city` vuelve a `PENDIENTE` en `media/manifest.json` y todo eso se oculta solo.
- Mercado y público (quién compra o arrienda: familias, retirados, inversionistas, renta…) **(obligatorio):**
- ¿Venta o arriendo?
- Número de unidades y tipos (por ejemplo, 24 × 1 hab., 18 × 2 hab.): PENDIENTE. El showroom 3D (A-13) muestra una distribución ilustrativa de 48 unidades (24 por nivel en los niveles 2 y 3) que sale de la fachada. Hacen falta las plantas reales (C-02) y, por unidad, el estado (disponible, reservado o vendido), el área y las habitaciones, que el cliente llena en `docs/plantillas/datos-angel-way.xlsx` (docs/08) (Andrés, 2026-12-15).
- Amenidades confirmadas (piscina, cabana, gimnasio, parqueadero, etc.) **(obligatorio):** en los planos salen piscina, cabana de baños, lobby y patio. PENDIENTE: que el cliente confirme y diga si hay más.
  - C-22 (2026-12-27): la web lista esas cuatro en «Amenidades». Las demás esperan en `media/manifest.json` con el prefijo `PENDIENTE: ` (docs/12).
- Fecha de lanzamiento o de la presentación **(obligatorio):**

## Web
- Idioma: EN, ES o ambos **(obligatorio):**
- Unidades: ft² o m²:
- Acción principal (agendar visita, lista de espera, WhatsApp, formulario) **(obligatorio):** para la presentación, llamada directa a Eduardo; el número está solo en `media/manifest.local.json`, que no se sube. PENDIENTE: el canal para el sitio publicado.
- ¿Dominio propio? ¿Cuál?
- Leyenda legal exigida por el cliente, si tiene una:

## Gustos (lo más importante para Andrés)
- Paleta y estilo que le gusta (enlaces o capturas en `docs/referencias/`):
- Lo que **no** le gusta:
- Ambiente buscado en la noche (cálido, lujoso, sobrio…):
- ¿Personas en las imágenes? (sí, no o pocas):
- ¿Grúa y obreros en la etapa de estructura? (sí o no):
- ¿Música en el reel? Estilo:
- Referencias de otros proyectos o videos que le gustaron (enlaces):

## Material pedido a Baena (C-02)

| Material | Pedido (fecha) | Recibido (fecha) | Ruta en el repo |
|---|---|---|---|
| Modelo SketchUp (.skp) | | | |
| Elevaciones en PDF vectorial | | | |
| Implantación con el norte | | | |
| Plantas de los 3 niveles | | | |
| Renders originales en alta | | | |
| Paleta de materiales | | | |

## Derechos (C-03)
- Autorización del cliente para usar renders y nombre: sí, 2026-12-16.
- Autorización de Baena Architecture: sí, 2026-12-16. Constancia de las dos en `docs/legal/autorizaciones.md`.

## Textos escritos a partir del PDF (C-11, para revisar en C-07)
La web ya no muestra PENDIENTE en estos textos. Todos describen lo que dice el PDF de Baena (docs/01) y no traen cifras de venta. Camilo o el cliente pueden reemplazarlos en `media/manifest.json`.
- `hero.lead`, `flight.title`, `facts.*` (3 niveles, planta en U, ojo de buey).
- Los 2 puntos de la portada (terrazas de esquina, ventanales) y los 6 del conjunto (piscina, cabana, lobby, ojos de buey, balcones, paisajismo).
- `details.*`: los 6 detalles de arquitectura.

`contact.title` y `contact.body` ya están escritos, sin datos inventados («Agenda una presentación privada»).

Sigue en PENDIENTE `contact.href`, el canal público de ventas (correo, teléfono o WhatsApp), que debe dar el cliente (C-01). Mientras falte, la web oculta la sección de contacto y su enlace del menú, y cierra con la marca: el visitante nunca ve un texto pendiente. Para las presentaciones se pone en `media/manifest.local.json` (no se sube a git). Cuando el cliente lo apruebe, va en `media/manifest.json` y la sección aparece sola.

En C-12 se publicó por un tiempo un correo y un horario **de ejemplo** para que el cierre no se viera a medio terminar. Camilo los retiró el 2026-12-15: no estaban confirmados por el cliente ni se verificó que el dominio fuera suyo. `contact.href`, `contact.email` y `contact.hours` vuelven a `PENDIENTE`, y cada uno aparece en la sección, el menú y el pie cuando se escriba el dato real. «Con cita previa» sale junto con el horario.

## Marca (C-12)
- Angel Way no tiene logotipo propio en el PDF de Baena: en la portada el nombre va en Montserrat Light, en mayúsculas. La barra de la web usa esa misma tipografía. PENDIENTE: preguntar al cliente si hay logotipo del proyecto o de Inversiones Palmaria.
- El logotipo de Baena Architecture (`media/marca/baena-architecture.png`) sale de la página 1 del PDF y se usa como crédito en la portada y el pie. Entra en la autorización de Baena de C-03.
