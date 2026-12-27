#!/usr/bin/env python3
"""Datos del cliente (C-20): lee la hoja «Proyecto» del Excel que llena Eduardo y pone el contacto en la web.

Uso:
  python3 scripts/cliente.py revisar  datos-cliente/angel-way.xlsx     dice qué respondió, qué falta y qué está mal; no escribe
  python3 scripts/cliente.py importar datos-cliente/angel-way.xlsx     escribe el contacto autorizado en media/manifest.json

Las unidades van aparte, con scripts/unidades.py y el mismo archivo.
Solo se publica lo que diga «Publicar = Sí». Los demás datos no se escriben en ningún archivo: salen en pantalla
para decidir con el equipo dónde van. No muestra teléfonos ni correos que no se puedan publicar.
"""
import json
import re
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

from unidades import norm, read_xlsx, text

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "media/manifest.json"
YES, NO = {"si", "yes"}, {"no"}
# clave, pregunta (así está en el Excel), obligatoria para lanzar
QUESTIONS = [
    ("canal", "Canal principal de ventas", True),
    ("whatsapp", "WhatsApp de ventas", False),
    ("telefono", "Teléfono de ventas", False),
    ("correo", "Correo de ventas", False),
    ("horario", "Horario de atención", False),
    ("horario_en", "Horario en inglés", False),
    ("rapido", "¿Responden en menos de 24 horas?", True),
    ("cita", "¿La sala de ventas atiende solo con cita previa?", True),
    ("nombre", "¿El nombre comercial es «Angel Way Apartments»?", True),
    ("empresa", "Empresa que desarrolla en EE. UU.", True),
    ("direccion", "Dirección del proyecto", False),
    ("negocio", "¿Venta, arriendo o ambos?", True),
    ("publico", "¿A quién va dirigido?", True),
    ("amenidades", "Amenidades confirmadas", True),
    ("idiomas", "Idiomas de la web", True),
    ("dominio", "Dominio propio de la web", True),
    ("fecha", "Fecha de lanzamiento", True),
    ("legal", "Texto legal obligatorio", False),
    ("logo", "¿Hay logotipo del proyecto o de la empresa?", False),
    ("ciudad", "Ciudad que muestra la web", False),
    ("amen_gimnasio", "¿Hay gimnasio?", False),
    ("amen_parqueadero", "¿Hay parqueadero?", False),
    ("amen_mascotas", "¿Se aceptan mascotas?", False),
    ("amen_carga", "¿Hay carga para carros eléctricos?", False),
    ("amen_paquetes", "¿Hay lockers para paquetes?", False),
    ("amen_acceso", "¿Hay acceso controlado?", False),
]
NEWER = {"ciudad", "amen_gimnasio", "amen_parqueadero", "amen_mascotas", "amen_carga", "amen_paquetes", "amen_acceso"}                                            # preguntas que no traen las copias viejas del Excel (C-21)
OFF = {"es": "PENDIENTE", "en": "PENDING"}                    # así la web oculta el dato
PRIVATE = {"whatsapp", "telefono", "correo", "direccion"}   # no se muestran si no se pueden publicar


def phone(v):
    """Número internacional solo con dígitos, o None si no trae el indicativo del país."""
    s = re.sub(r"[\s().-]", "", text(v))
    s = re.sub(r"^00", "+", s)
    return s[1:] if re.fullmatch(r"\+[1-9]\d{7,14}", s) else None


def parse(path):
    rows = read_xlsx(path, "Proyecto", only=True)
    if rows is None:
        return {}, {}, ["el archivo no tiene la hoja «Proyecto»: usa docs/plantillas/datos-angel-way.xlsx"], []
    labels = {norm(q): k for k, q, _ in QUESTIONS}
    answers, public, seen, errors, notes = {}, {}, set(), [], []
    for line, r in rows:
        k = labels.get(norm(r[0])) if r else None
        if not k:
            continue
        seen.add(k)
        value = text(r[1]) if len(r) > 1 else ""
        allow = norm(r[2]) if len(r) > 2 else ""
        if value:
            answers[k] = value
            public[k] = allow in YES
            if k in PRIVATE | {"horario", "horario_en", "ciudad"} and allow not in YES | NO:
                notes.append(f"fila {line}: falta decir si se publica «{r[0]}»; por ahora no se publica")
    gone = [q for k, q, _ in QUESTIONS if k not in seen and k not in NEWER]
    if gone:
        errors.append(f"faltan preguntas en la hoja (¿se borraron?): {'; '.join(gone)}")
    for k in ("whatsapp", "telefono"):
        if k in answers and not phone(answers[k]):
            errors.append(f"{k}: escribe el número completo con + y el indicativo del país, por ejemplo +1 407 555 0100")
    if "correo" in answers and not re.fullmatch(r"[^@\s,;<>?&]+@[^@\s,;<>?&]+\.[A-Za-z]{2,}", answers["correo"]):
        errors.append("correo: no parece un correo válido")
    for k in ("rapido", "cita", "nombre") + tuple(k for k in answers if k.startswith("amen_")):
        if k in answers and norm(answers[k]) not in YES | NO:
            errors.append(f"{dict((a, q) for a, q, _ in QUESTIONS)[k] if k.startswith('amen_') else k}: responde Sí o No")
    return answers, public, errors, notes


def contact(answers, public, errors, notes):
    """Lo que va al manifiesto: {clave: {es, en}}. Sin permiso, el contacto se retira; sin canal elegido, no se toca."""
    want = norm(answers.get("canal", ""))
    if not want:
        return {}
    kind = {"whatsapp": "whatsapp", "llamada": "telefono", "correo": "correo"}.get(want)
    if not kind:
        errors.append(f"canal: «{answers['canal']}» no está en la lista (WhatsApp, Correo o Llamada)")
        return {}
    if kind not in answers:
        errors.append(f"canal: eligió {answers['canal']}, pero no escribió el dato")
        return {}
    if not public[kind]:
        notes.append(f"el canal elegido ({answers['canal']}) no tiene permiso de publicar: la web queda sin contacto")
        return {k: dict(OFF) for k in ("contact.href", "contact.email", "contact.hours")}
    if kind == "correo":
        href = f"mailto:{answers['correo']}"
    else:
        digits = phone(answers[kind])
        if not digits:
            return {}                       # el error ya está anotado
        href = f"https://wa.me/{digits}" if kind == "whatsapp" else f"tel:+{digits}"
    out = {"contact.href": {"es": href, "en": href}}
    ok = lambda k: answers.get(k) if public.get(k) else None
    out["contact.email"] = {"es": ok("correo") or OFF["es"], "en": ok("correo") or OFF["en"]}
    out["contact.hours"] = {"es": ok("horario") or OFF["es"], "en": ok("horario_en") or OFF["en"]}
    if ok("horario") and not ok("horario_en"):
        notes.append("falta el horario en inglés: la web en inglés no lo muestra")
    return out


def place(answers, public, notes):
    """C-21 · la ciudad del capítulo «Ubicación»: con «Publicar = Sí» se escribe; si no, la web la oculta. Sin respuesta, no se toca."""
    city = answers.get("ciudad", "").strip()
    if not city:
        return {}
    if len(city) > 60 or re.search(r"\d", city):
        notes.append("ciudad: escribe solo la ciudad y el estado (por ejemplo «Orlando, Florida»), sin dirección ni números")
        return {}
    if not public.get("ciudad"):
        notes.append("la ciudad no tiene permiso de publicar: la web oculta el capítulo «Ubicación»")
        return {"location.city": dict(OFF)}
    return {"location.city": {"es": city, "en": city}}


def amenities(answers, current):
    """C-22 · Sí quita el prefijo PENDIENTE del nombre de la amenidad (la web la muestra); No lo pone (la oculta)."""
    out = {}
    for k, v in answers.items():
        if not k.startswith("amen_") or norm(v) not in YES | NO:
            continue
        key = f"amen.{k[5:]}.n"
        names = current.get(key)
        if not names:
            continue
        bare = {lang: re.sub(r"^(PENDIENTE|PENDING):\s*", "", t) for lang, t in names.items()}
        out[key] = bare if norm(v) in YES else {lang: f"{OFF[lang]}: {t}" for lang, t in bare.items()}
    return {k: v for k, v in out.items() if v != current.get(k)}


def main(argv):
    if len(argv) != 3 or argv[1] not in ("revisar", "importar"):
        print(__doc__.strip())
        return 0 if set(argv[1:]) & {"-h", "--help"} else 2
    path = Path(argv[2])
    if not path.is_file():
        sys.exit(f"no encuentro {path}")
    try:
        answers, public, errors, notes = parse(path)
    except (zipfile.BadZipFile, KeyError, ET.ParseError):
        sys.exit(f"{path.name}: no parece un Excel .xlsx válido (si es .xls, guárdalo como .xlsx)")
    copy = contact(answers, public, errors, notes)
    where = place(answers, public, notes)
    where.update(amenities(answers, json.loads(MANIFEST.read_text(encoding="utf-8"))["copy"]))
    # lo que la web ya dice y el cliente niega
    for k, key, what in (("rapido", "foot.reply", "«Respuesta en menos de 24 horas»"), ("cita", "foot.sales", "«Con cita previa»"),
                         ("nombre", "hero.title", "el nombre «Angel Way Apartments»")):
        if norm(answers.get(k, "")) in NO:
            notes.append(f"la web dice {what} y el cliente respondió que no: cambiar {key} en media/manifest.json")
    missing = [q for k, q, must in QUESTIONS if must and k not in answers]

    print(f"{len(answers)} de {len(QUESTIONS)} preguntas respondidas")
    for k, q, _ in QUESTIONS:
        if k in answers:
            print(f"  {q} {'(dato privado, no se publica)' if k in PRIVATE and not public[k] else answers[k]}")
    print(f"Faltan para lanzar ({len(missing)}):" + "".join(f"\n  – {q}" for q in missing))
    print(f"Errores ({len(errors)}):" + "".join(f"\n  ✗ {e}" for e in errors))
    print(f"Avisos ({len(notes)}):" + "".join(f"\n  · {n}" for n in notes))
    if errors:
        print("No escribí nada: corrige el Excel y vuelve a correrlo.")
        return 1
    if argv[1] == "importar":
        if not copy and not where:
            print("No escribí nada: falta elegir el canal principal de ventas.")
            return 1
        m = json.loads(MANIFEST.read_text(encoding="utf-8"))
        m["copy"].update(copy)
        m["copy"].update(where)
        MANIFEST.write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        if copy:
            state = "retirado" if copy["contact.href"] == OFF else "escrito"
            print(f"Contacto {state} en media/manifest.json. Lo demás se pasa a mano a docs/04, sin teléfonos ni correos.")
        else:
            print("Falta elegir el canal principal de ventas: el contacto no cambió.")
        if "location.city" in where:
            shown = where["location.city"] != OFF
            print(f"Ciudad {'escrita' if shown else 'oculta'} en media/manifest.json (capítulo «Ubicación»). "
                  "Si cambió, revisa también la descripción de web/index.html (scripts/lanzamiento.py revisar lo avisa).")
        changed = [k.split(".")[1] for k in where if k.startswith("amen.")]
        if changed:
            print(f"Amenidades actualizadas en media/manifest.json: {', '.join(changed)} (docs/12).")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
