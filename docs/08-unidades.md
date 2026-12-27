# Unidades y disponibilidad (C-15)

Lo que Eduardo llena en la hoja «Unidades» del Excel sale en la web como la sección **Residencias**: conteo por estado, filtros por nivel y habitaciones, y una fila por apartamento. Mientras no haya datos confirmados, la sección, su enlace del menú y sus archivos no se cargan.

## Cuando lleguen los datos
1. Enviarle al cliente `docs/plantillas/datos-angel-way.xlsx`. Trae listas desplegables y una hoja «Cómo llenar Unidades». La hoja «Proyecto» se carga aparte (docs/10).
2. Guardar lo que devuelva en `datos-cliente/`. Esa carpeta no se sube a git: puede traer precios sin aprobar.
3. `python3 scripts/unidades.py revisar datos-cliente/angel-way.xlsx`: dice, fila por fila, qué está mal o falta.
4. `python3 scripts/unidades.py importar datos-cliente/angel-way.xlsx`: escribe `web/3d/units.json`. Con un solo error no escribe nada.
5. Mirar `http://localhost:8080/web/#residencias` y abrir el PR.

Para una actualización (un apartamento vendido) se repiten los pasos 3 a 5 con el Excel nuevo, que reemplaza todo el archivo. `python3 scripts/unidades.py vaciar` vuelve a ocultar la sección.

## Qué se publica
`units.json` es público. Por eso el importador:
- deja por fuera los precios que no digan «Publicar precio = Sí»; si otras unidades sí lo publican, en esas la web dice «Consultar»;
- no copia las columnas que no conoce (compradores, notas) y avisa cuáles fueron;
- lo que falte sale «Por confirmar», y una columna sin ningún dato no se muestra.

## El showroom 3D
La numeración del 3D es una hipótesis (docs/06). Aunque haya datos reales, el modo «Apartamentos» sigue en «Por confirmar» y la lista no enlaza al 3D, para no pintar «vendido» el apartamento que no es. Cuando lleguen las plantas (C-02):
1. ajustar `unitLayout()` en `web/3d/units.js` y `IDS_3D` en `scripts/unidades.py`;
2. comprobar la numeración contra las plantas;
3. importar con `--plano-3d-confirmado`.

## Ficha de cada apartamento (C-16)
Al tocar una fila se abre su ficha (`web/unit-sheet.js`) con los datos y estos botones:
- **Me interesa:** abre el correo o el WhatsApp del visitante con el mensaje ya escrito y el número del apartamento. El canal es `contact.href` del manifiesto (`mailto:`, `https://wa.me/…` o `tel:`; con `tel:` el botón dice «Llamar»). Sin canal real no aparece, y en un apartamento vendido tampoco. La web no guarda ningún dato del visitante.
- **Copiar enlace:** `/web/?unidad=205#residencias` abre directo esa ficha, sin pantalla de carga. En el celular sale el menú de compartir.
- **Ver en 3D:** solo con la numeración confirmada.

El texto del mensaje está en `units.msg` y `units.msgSubject`; `{unidad}` se cambia por el número. En `?demo=1` el botón muestra el mensaje y no escribe a nadie. En la pantalla de sala (`?presentar=auto`) la ficha sale sin botones y se cierra sola.

## Mostrarlo antes de tener datos
`/web/?demo=1#residencias` enseña la sección con estados inventados y un aviso visible de que son de ejemplo. Se puede combinar con el modo presentación: `/web/?presentar&demo=1`. Con datos confirmados, `demo` no hace nada.

## Probado (2026-12-26)
Con 48 unidades de prueba a 1440 × 900 y 375 × 812, en español y en inglés, y con archivos con errores a propósito (.xlsx y .csv). **Falta** probarlo con el Excel guardado por el cliente y en un celular real.
