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
| Modelo 3D navegable | [docs/05-modelo-3d.md](docs/05-modelo-3d.md) · `web/3d/` |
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
python3 -m http.server 8080   # luego abrir http://localhost:8080/web/
```

Scripts (C-05), con un entorno local de Python:
```bash
python3 -m venv .venv && .venv/bin/pip install numpy jsonschema pillow
.venv/bin/python scripts/placeholder_sequence.py   # media de prueba (no se sube; --clean la borra)
.venv/bin/python scripts/build_manifest.py         # cuenta frames y valida el manifiesto
```
