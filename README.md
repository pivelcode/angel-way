# Angel Way Apartments · sala de ventas 3D

Proyecto de NORVIK TECH. Arquitectura: Baena Architecture.

**Fase 1:** exterior animado, con un tope de 520 créditos de vidIQ. Es una secuencia de scroll que pasa del plano al lote, la estructura, la fachada de día y la noche. Incluye una portada de noche con puntos clicables, un video de dron y un reel 9:16.

| Para | Lee |
|---|---|
| Plan, tareas, responsables y estado | [PLAN.md](PLAN.md) |
| Lo que sabemos del proyecto y la lista de fidelidad | [docs/01-brief-proyecto.md](docs/01-brief-proyecto.md) |
| Flujo técnico, web, frames, peso y QA | [docs/02-arquitectura-tecnica.md](docs/02-arquitectura-tecnica.md) |
| Prompts de vidIQ | [docs/03-prompts-vidiq.md](docs/03-prompts-vidiq.md) |
| Registro de créditos | [docs/creditos.md](docs/creditos.md) |
| Brief del cliente (lo llena Camilo) | [docs/04-brief-cliente.md](docs/04-brief-cliente.md) |
| Contrato de datos | [docs/contratos/](docs/contratos/) y [media/manifest.json](media/manifest.json) |
| Recorrido del exterior | [docs/05-modelo-3d.md](docs/05-modelo-3d.md) · `web/recorrido/` (la maqueta `web/3d/` queda fuera de la navegación) |
| Ubicación en la web (Orlando, Florida) | [docs/11-ubicacion.md](docs/11-ubicacion.md) |
| Amenidades en la web | [docs/12-amenidades.md](docs/12-amenidades.md) |
| Reglas para Claude | [CLAUDE.md](CLAUDE.md) |

## Estructura

```
source/   PDF de Baena y vistas recortadas (solo lectura)
docs/     plan técnico, prompts, brief, contratos y QA
media/    keyframes, clips y frames (salida) + manifest.json
web/      sitio estático (Camilo)
scripts/  procesamiento de frames y manifiesto (Camilo)
```

## Arranque rápido
```bash
git clone https://github.com/pivelcode/angel-way && cd angel-way
scripts/serve.sh   # abre http://localhost:8080/web/ en el navegador
# para presentar en pantalla grande: http://localhost:8080/web/?presentar (docs/07)
```

### Contacto para presentaciones
Para mostrar la web al cliente con su contacto real sin subirlo al repo, crea `media/manifest.local.json` (está en `.gitignore`) con las claves de `copy` que quieras reemplazar, por ejemplo `contact.title`, `contact.body` y `contact.href` (`tel:+1...`). Solo se lee en `localhost`.
