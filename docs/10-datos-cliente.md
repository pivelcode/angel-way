# Datos del cliente (C-20)

Todo lo que falta de Eduardo va en **un solo archivo**: `docs/plantillas/datos-angel-way.xlsx`. Trae dos hojas para llenar, «Proyecto» y «Unidades». El mensaje para enviárselo está en `docs/plantillas/pedido-eduardo.md`.

## Cuando lo devuelva
1. Guardarlo como `datos-cliente/angel-way.xlsx`. Esa carpeta no se sube a git.
2. `python3 scripts/cliente.py revisar datos-cliente/angel-way.xlsx`: qué respondió, qué falta para lanzar y qué está mal.
3. `python3 scripts/cliente.py importar datos-cliente/angel-way.xlsx`: pone el contacto en `media/manifest.json`. La sección, el menú, «Me interesa» y el folleto lo toman de ahí También escribe u oculta la ciudad del capítulo «Ubicación» según su «Publicar» (docs/11). Y muestra u oculta las seis amenidades de Sí o No (docs/12).
4. `python3 scripts/unidades.py revisar` e `importar` con el mismo archivo (docs/08).
5. Pasar a mano a `docs/04-brief-cliente.md` lo demás: empresa, público, amenidades, dominio, fecha. **Sin teléfonos, correos ni la dirección si no es pública.**
6. `python3 scripts/lanzamiento.py revisar`, volver a sacar el folleto (docs/09) y mirar la web en local.

## Qué se publica
- Solo lo que diga «Publicar = Sí». Vacío cuenta como No, y lo privado tampoco sale en pantalla.
- Si el canal principal pierde el permiso, `importar` retira el contacto de la web.
- El número de la presentación (`media/manifest.local.json`) no cuenta como permiso: Eduardo tiene que escribirlo en el Excel y marcar Sí.

## Dos frases por confirmar
«Respuesta en menos de 24 horas» (`foot.reply`) y «Con cita previa» (`foot.sales`) las escribimos nosotros. Salen junto al contacto, así que el Excel las pregunta. Si responde que no, el comando avisa qué texto cambiar.

## Probado (2026-12-26)
Con respuestas inventadas en una copia: completas, sin permiso, sin indicativo, correo mal escrito, canal sin dato, hojas cambiadas de orden y el Excel anterior. **Falta** probarlo con el archivo que guarde el cliente.
