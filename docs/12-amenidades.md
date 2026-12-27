# Amenidades (C-22)

Todos los proyectos nuevos de Orlando que revisamos publican una lista de amenidades (piscina con cabanas, gimnasio, mascotas, carga eléctrica, lockers, acceso controlado). Angel Way ahora tiene el capítulo «Amenidades», después de «Detalles».

## Qué sale hoy
Solo lo que muestran los planos de Baena (docs/01), que la web ya describe en otras secciones: piscina en el patio, cabana de baños, lobby vidriado y patio con paisajismo tropical. Una nota bajo la lista dice que el resto se publica cuando el desarrollador lo confirme.

## Cómo se confirma una
Cada amenidad es `amen.<id>.n` (nombre) y, si tiene, `amen.<id>.d` (una frase) en `media/manifest.json`. Las que faltan empiezan por `PENDIENTE: ` y la web no las muestra. Para publicar una, se borra ese prefijo en español y `PENDING: ` en inglés; si el cliente la niega, se deja como está.

| id | Nombre | Estado |
|---|---|---|
| piscina | Piscina en el patio | Sale (planos) |
| cabana | Cabana de baños | Sale (planos) |
| lobby | Lobby vidriado | Sale (planos) |
| patio | Patio con paisajismo tropical | Sale (planos) |
| gimnasio | Gimnasio | PENDIENTE |
| parqueadero | Parqueadero | PENDIENTE |
| mascotas | Se aceptan mascotas | PENDIENTE |
| carga | Carga para carros eléctricos | PENDIENTE |
| paquetes | Lockers para paquetes | PENDIENTE |
| acceso | Acceso controlado | PENDIENTE |

El orden de la lista está en `AMENITIES` de `web/app.js`; una amenidad nueva se agrega ahí y en el manifiesto. Si ninguna está confirmada, el capítulo, su enlace del menú y el del pie desaparecen.

El Excel del cliente pregunta las seis pendientes con Sí o No (hoja «Proyecto», sección «Amenidades»). `scripts/cliente.py importar` quita el prefijo con Sí y lo pone con No; si está vacía, no la toca. Lo que escriban en «Amenidades confirmadas» (texto libre) se pasa a mano. `scripts/lanzamiento.py revisar` lista en un solo aviso las que siguen sin confirmar.

## Pendiente
- El folleto (docs/09) no lista las amenidades: sus páginas tienen medidas fijas y hay que verlo impreso antes de sumar una.
- Verlo en el navegador: se escribió sin navegador. Revisar que la lista entra con su línea, que a dos columnas no queda un hueco raro y que en el celular queda en una.
