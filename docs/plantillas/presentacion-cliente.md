# Presentación a Eduardo · guion y preguntas (C-01)

Sirve para la reunión con el cliente: mostrar lo que hay y salir con el brief (C-01) y los derechos (C-03) resueltos. Lo que responda va en `docs/04-brief-cliente.md`, sin teléfonos ni correos.

## Antes de la reunión
1. `git pull` en `main`.
2. Si quieres que el botón Contactar funcione, crea `media/manifest.local.json` con el contacto (ver README, «Contacto para presentaciones»). No se sube a git.
3. `scripts/serve.sh` abre la web en `http://localhost:8080/web/`.
4. Ten a mano `docs/qa/g1-hoja.jpg` y `media/reel/angel-way-reel.mp4`.
5. Prueba el sonido del reel: nadie lo ha escuchado todavía (C-09).

## Orden sugerido (unos 10 minutos)
1. **Portada**: la fachada de noche y los puntos clicables (terrazas de esquina, ventanales).
2. **Del plano a la realidad**: hacer scroll despacio; del plano técnico de Baena al lote, la estructura, la fachada y la noche.
3. **Vuelo y galería.**
4. **Recorrido** (botón «Recorrido»): las 5 paradas con sus fichas.
5. **Reel** de 17 s, pensado para redes.
6. Cerrar con el aviso: son imágenes ilustrativas hechas a partir de los renders de Baena, no un documento técnico.

## Preguntas para salir con el brief
Marcadas con ★ las que bloquean publicar.

**Proyecto**
- ★ ¿El nombre comercial queda «Angel Way Apartments»?
- ★ ¿Qué empresa figura como desarrolladora en EE. UU.? (Inversiones Palmaria es la de Colombia.)
- ★ ¿Se puede publicar la ubicación? ¿Solo «Orlando, Florida» o la dirección?
- ★ ¿Venta o arriendo? ¿A quién va dirigido?
- ¿Cuántas unidades y de qué tipos? ¿Áreas en ft²?
- ★ ¿Qué amenidades confirmamos? (Piscina y cabana salen en los planos; ¿hay gimnasio, parqueadero, otras?)
- ★ ¿Para qué fecha necesita tenerlo en línea?

**Web**
- ★ ¿Inglés, español o ambos? (Hoy tiene los dos.)
- ★ ¿Qué queremos que haga quien entra: llamar, escribir por WhatsApp, dejar sus datos, agendar visita? ¿A qué número o correo llega?
- ¿Tiene dominio propio?
- ¿Exige alguna leyenda legal?

**Gustos**
- ¿Qué le gustó y qué no? ¿La transición de la obra al edificio le convence?
- ¿Paleta y tipografía? ¿Tiene manual de marca?
- ¿Quiere personas en las imágenes? ¿Grúa y obreros en la etapa de estructura?
- ¿La música del reel le sirve?

**Lo que muestran los proyectos nuevos de Orlando (C-21)**
Los edificios nuevos parecidos (Lake Nona, Baldwin Park, Milk District, Packing District) publican en su web la zona, los tipos de unidad con área y precio, y una lista de amenidades. Para que Angel Way compita con ellos:
- ¿En qué zona o barrio de Orlando queda? ¿Se puede nombrar aunque no se publique la dirección?
- ¿Qué tipos de unidad hay (estudio, 1, 2 o 3 habitaciones) y de qué área en ft²? ¿Se publican precios o «desde»?
- ¿Cuáles de estas tiene cada unidad: lavadora y secadora, cocina con mesones de cuarzo, cerradura y termostato inteligentes, balcón?
- ¿Cuáles tiene el conjunto: gimnasio, parqueadero o garajes, carga de carros eléctricos, zona de mascotas, lockers de paquetes, acceso controlado?
- ¿Se aceptan mascotas?
- ¿Hay fecha estimada de entrega?

**Derechos (C-03), sin esto no se publica**
- ★ Que firme la autorización de `docs/plantillas/autorizacion-uso.md`.
- ★ ¿Quién habla con Baena para su autorización y para pedir el material de `docs/plantillas/pedido-baena.md`?

## Después
- Pasar las respuestas a `docs/04-brief-cliente.md`.
- Los textos que cambien van en `media/manifest.json` → `copy` (C-07), y luego `python3 scripts/build_manifest.py --check`.
- Si pide cambios de imagen, abrir un issue para Andrés: él cotiza los créditos.
