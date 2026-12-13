# ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════
"""
Compara cada prospecto con Google Maps usando la API oficial de Google Places (Text Search, versión nueva).

Trae por negocio: si sigue abierto, estrellas, número de reseñas (la mejor señal de flujo de clientes),
si Google le conoce página web y el enlace a su ficha de Maps.

Uso (PowerShell):
    $env:GOOGLE_MAPS_KEY = "tu-clave"          # nunca la pongas en el código ni en GitHub
    python -I verificar_google.py ..\\data\\leads.js ..\\data\\google.js --limite 900

Costo: los campos rating, userRatingCount y websiteUri cobran como "Text Search Enterprise".
Google da una cuota gratis al mes por SKU; revisa la tuya en la consola de Google Cloud
antes de correrlo y usa --limite para no pasarte. El script guarda lo ya consultado en el
archivo de salida y no repite consultas: se puede correr por partes, un poco cada mes.

Orden de consulta: primero los de mayor puntuación de cada sector, para que lo gratis rinda
en los que más importan.
"""

import json
import math
import os
import re
import sys
import time
import unicodedata
import urllib.request

URL = "https://places.googleapis.com/v1/places:searchText"
CAMPOS = ",".join([
    "places.id", "places.displayName", "places.location", "places.businessStatus",
    "places.rating", "places.userRatingCount", "places.websiteUri", "places.googleMapsUri",
])


def norm(txt):
    txt = unicodedata.normalize("NFD", txt or "")
    txt = "".join(c for c in txt if unicodedata.category(c) != "Mn")
    return set(w for w in re.sub(r"[^a-z0-9 ]+", " ", txt.lower()).split() if len(w) > 2)


def distancia_m(la1, lo1, la2, lo2):
    r = 6371000
    p1, p2 = math.radians(la1), math.radians(la2)
    dp, dl = p2 - p1, math.radians(lo2 - lo1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def leer_js(ruta, variable):
    if not os.path.exists(ruta):
        return None
    txt = open(ruta, encoding="utf-8").read()
    m = re.search(r"window\." + variable + r"=(.*?);\n", txt, re.S)
    return json.loads(m.group(1)) if m else None


def buscar(clave, lead):
    cuerpo = {
        "textQuery": f'{lead["n"]}, {lead["mu"]}',
        "languageCode": "es",
        "regionCode": "MX",
        "maxResultCount": 5,
        "locationBias": {"circle": {"center": {"latitude": lead["la"], "longitude": lead["lo"]}, "radius": 400.0}},
    }
    req = urllib.request.Request(URL, data=json.dumps(cuerpo).encode(), method="POST", headers={
        "Content-Type": "application/json",
        "X-Goog-Api-Key": clave,
        "X-Goog-FieldMask": CAMPOS,
    })
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r).get("places", [])


def elegir(lead, lugares):
    """El resultado correcto: cerca (≤ 400 m) y con nombre parecido."""
    mejor, mejor_puntos = None, 0
    nombre = norm(lead["n"])
    for lu in lugares:
        loc = lu.get("location") or {}
        d = distancia_m(lead["la"], lead["lo"], loc.get("latitude", 0), loc.get("longitude", 0))
        comunes = len(nombre & norm((lu.get("displayName") or {}).get("text", "")))
        puntos = comunes * 2 + (2 if d < 150 else 1 if d < 400 else -3)
        if comunes and puntos > mejor_puntos:
            mejor, mejor_puntos = lu, puntos
    return mejor


def main():
    entrada, salida = sys.argv[1], sys.argv[2]
    limite = int(sys.argv[sys.argv.index("--limite") + 1]) if "--limite" in sys.argv else 500
    # La clave sale de la variable GOOGLE_MAPS_KEY o del archivo scripts/.clave_google
    # (una sola línea; está en .gitignore para que nunca llegue a GitHub).
    clave = os.environ.get("GOOGLE_MAPS_KEY")
    archivo_clave = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".clave_google")
    if not clave and os.path.exists(archivo_clave):
        clave = open(archivo_clave, encoding="utf-8").read().strip()
    if not clave:
        sys.exit("Falta la clave: ponla en scripts/.clave_google o en la variable GOOGLE_MAPS_KEY.")

    leads = leer_js(entrada, "LEADS")
    hechos = leer_js(salida, "GOOGLE") or {}

    # Primero Hidalgo y CDMX; dentro de cada grupo se intercalan sectores
    # (el mejor de cada sector, luego el segundo de cada uno, etc.).
    meta = leer_js(entrada, "META") or {}
    prioridad = meta.get("prioridad", [])
    orden = []
    for grupo in [[x for x in leads if x["m"] in prioridad], [x for x in leads if x["m"] not in prioridad]]:
        por_sector = {}
        for x in sorted(grupo, key=lambda x: -x["p"]):
            por_sector.setdefault(x["s"], []).append(x)
        for i in range(max((len(v) for v in por_sector.values()), default=0)):
            orden += [v[i] for v in por_sector.values() if i < len(v)]

    nuevos = 0
    for lead in orden:
        if nuevos >= limite:
            break
        if lead["i"] in hechos:
            continue
        try:
            lu = elegir(lead, buscar(clave, lead))
        except Exception as e:  # cuota agotada, red, etc.: guarda lo que haya y para
            print("se detuvo:", e, file=sys.stderr)
            break
        nuevos += 1
        hechos[lead["i"]] = {
            "ok": 1 if lu else 0,                         # 0 = no se encontró en Maps
            "st": (lu or {}).get("businessStatus", ""),   # OPERATIONAL, CLOSED_PERMANENTLY…
            "r": (lu or {}).get("rating"),
            "rc": (lu or {}).get("userRatingCount", 0),
            "w": (lu or {}).get("websiteUri", ""),
            "u": (lu or {}).get("googleMapsUri", ""),
            "f": time.strftime("%Y-%m-%d"),
        }
        if nuevos % 50 == 0:
            print(f"{nuevos} consultados…", file=sys.stderr)
        time.sleep(0.05)

    FIRMA = "/*! " + "═" * 20 + " Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © " + str(__import__("datetime").date.today().year) + " " + "═" * 20 + " */\n"
    with open(salida, "w", encoding="utf-8") as f:
        f.write(FIRMA)
        f.write("// Generado por scripts/verificar_google.py con Google Places API.\n")
        f.write("window.GOOGLE=" + json.dumps(hechos, ensure_ascii=False, separators=(",", ":")) + ";\n")
        f.write(FIRMA)
    print(f"listo: {nuevos} nuevos, {len(hechos)} en total -> {salida}", file=sys.stderr)


if __name__ == "__main__":
    main()
# ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════
