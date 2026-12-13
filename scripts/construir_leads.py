# ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════
"""
Construye la lista de prospectos a partir de la descarga masiva del DENUE (INEGI).

Uso:
    python -I construir_leads.py <carpeta_con_zips_denue> <archivo_salida.js> [--por-sector 300]

Qué hace:
  1. Lee en streaming los CSV del DENUE que vienen dentro de los ZIP.
  2. Se queda con los sectores de interés (claves SCIAN) en las zonas metropolitanas grandes.
  3. Detecta cadenas y franquicias (mismo nombre o razón social repetidos en varios estados).
  4. Puntúa cada negocio de 0 a 100. Primero los que no tienen web y sí teléfono; entre
     ellos, arriba los que más venden (personas ocupadas) y los de más flujo de gente
     (cuántos negocios hay alrededor, si está sobre avenida o en plaza comercial).
     scripts/verificar_google.py luego afina con las reseñas de Google Maps.
  5. Calcula estadísticas de mercado por sector y ciudad (cuántos hay y cuántos tienen web)
     para poder comparar en la llamada.
  6. Escribe un .js con window.LEADS y window.META para el dashboard.

Fuente: INEGI, Directorio Estadístico Nacional de Unidades Económicas (DENUE).
Los datos del INEGI son de libre uso citando la fuente.
"""

import collections
import csv
import glob
import hashlib
import io
import json
import os
import re
import sys
import unicodedata
import zipfile
from datetime import date

# --------------------------------------------------------------------------
# Sectores: clave interna -> claves SCIAN (prefijos de 6 dígitos)
# El texto de venta, el plan sugerido y el brief del demo viven en app.js.
# --------------------------------------------------------------------------
SECTORES = {
    "taller":       ["811111", "811112", "811113", "811114", "811115", "811116", "811119", "811121", "811199"],
    "estetica":     ["812110"],
    "fonda":        ["722511", "722512"],
    "cafe":         ["722515"],
    "hotel":        ["721111", "721112", "721190"],
    "dentista":     ["621211"],
    "doctor":       ["621113", "621115"],
    "terapia":      ["621311", "621320", "621331", "621341", "621391"],
    "veterinaria":  ["541941"],
    "contador":     ["541211"],
    "abogado":      ["541110", "541120"],
    "inmobiliaria": ["531311", "531319", "531210"],
    "arquitecto":   ["541310", "541330"],
    "fotografo":    ["541920"],
    "escuela":      ["611111", "611121", "611161", "611171", "624411"],
    "academia":     ["611611", "611621", "611631", "611691"],
    "gimnasio":     ["713943"],
}
CODIGO_A_SECTOR = {c: s for s, cods in SECTORES.items() for c in cods}

# Ticket: cuánto puede pagar el giro y qué tanto le sirve una web.
TICKET_ALTO = {"dentista", "doctor", "inmobiliaria", "escuela", "hotel", "abogado", "arquitecto"}
TICKET_MEDIO = {"taller", "veterinaria", "contador", "gimnasio", "academia", "terapia", "fonda", "fotografo"}


def norm(txt):
    """Minúsculas, sin acentos ni signos: sirve para comparar nombres."""
    txt = unicodedata.normalize("NFD", txt or "")
    txt = "".join(c for c in txt if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9 ]+", " ", txt.lower()).strip()


# --------------------------------------------------------------------------
# Zonas metropolitanas: (clave de entidad, municipios normalizados)
# --------------------------------------------------------------------------
METROS = {
    "Hidalgo":             ("13", None),  # todo el estado (prioridad del equipo)
    "Ciudad de México":    ("09", None),  # toda la entidad
    "Valle de México":     ("15", ["naucalpan de juarez", "tlalnepantla de baz", "ecatepec de morelos",
                                   "nezahualcoyotl", "atizapan de zaragoza", "cuautitlan izcalli",
                                   "huixquilucan", "tecamac", "coacalco de berriozabal", "chimalhuacan",
                                   "la paz", "tultitlan", "nicolas romero", "ixtapaluca", "chalco",
                                   "valle de chalco solidaridad", "texcoco", "cuautitlan", "tultepec"]),
    "Guadalajara":         ("14", ["guadalajara", "zapopan", "san pedro tlaquepaque", "tonala",
                                   "tlajomulco de zuniga", "el salto"]),
    "Monterrey":           ("19", ["monterrey", "san pedro garza garcia", "san nicolas de los garza",
                                   "guadalupe", "apodaca", "santa catarina", "general escobedo", "juarez",
                                   "garcia"]),
    "Puebla":              ("21", ["puebla", "san andres cholula", "san pedro cholula", "cuautlancingo"]),
    "Querétaro":           ("22", ["queretaro", "corregidora", "el marques"]),
    "León":                ("11", ["leon"]),
    "Mérida":              ("31", ["merida"]),
    "Tijuana":             ("02", ["tijuana"]),
    "Toluca":              ("15", ["toluca", "metepec", "zinacantepec", "lerma", "san mateo atenco"]),
    "San Luis Potosí":     ("24", ["san luis potosi", "soledad de graciano sanchez"]),
    "Aguascalientes":      ("01", ["aguascalientes"]),
    "Morelia":             ("16", ["morelia"]),
}


# Regiones que el equipo trabaja primero (salen arriba en el dashboard).
PRIORIDAD = ["Hidalgo", "Ciudad de México"]
PRIORIDAD_TOPE = 150


def metro_de(cve_ent, municipio):
    m = norm(municipio)
    for nombre, (ent, munis) in METROS.items():
        if cve_ent == ent and (munis is None or m in munis):
            return nombre
    return None


# --------------------------------------------------------------------------
# Limpieza de texto y contacto
# --------------------------------------------------------------------------
MINUSCULAS = {"de", "del", "la", "las", "el", "los", "y", "e", "en", "a", "con", "por", "para", "sa", "cv"}


def titulo(txt):
    """'TALLER MECANICO LOS PINOS' -> 'Taller Mecanico los Pinos' (respeta siglas cortas)."""
    palabras = (txt or "").strip().split()
    out = []
    for i, p in enumerate(palabras):
        low = p.lower()
        if i > 0 and low in MINUSCULAS:
            out.append(low)
        elif len(p) <= 3 and p.isupper() and not re.search(r"[AEIOU]", p[1:]):
            out.append(p)  # siglas tipo "SC", "MVZ", "DR"
        else:
            out.append(low[:1].upper() + low[1:])
    return " ".join(out)


def telefono(txt):
    """Deja un teléfono mexicano de 10 dígitos o cadena vacía."""
    dig = re.sub(r"\D", "", txt or "")
    if dig.startswith("52") and len(dig) == 12:
        dig = dig[2:]
    return dig if len(dig) == 10 else ""


def web_limpia(txt):
    t = (txt or "").strip().lower()
    if not t or t in {"na", "n/a", "no", "ninguna", "sin pagina", "0"}:
        return ""
    return t


def correo_limpio(txt):
    t = (txt or "").strip().lower()
    return t if re.match(r"^[^@\s]+@[^@\s]+\.[a-z]{2,}$", t) else ""


# Palabras genéricas: un nombre hecho solo de estas no se puede buscar bien en Maps
# y no sirve para detectar cadenas (hay miles de "Consultorio Dental").
GENERICAS = set("""
taller talleres mecanico mecanica automotriz automotores servicio servicios auto autos car
consultorio consultorios dental dentista dentistas odontologia odontologico clinica clinicas medico medica
estetica esteticas salon belleza peluqueria barberia barber shop unisex beauty spa nails unas
restaurante restaurant cocina economica fonda comida comidas mariscos marisqueria cafeteria cafe coffee
hotel hoteles posada suites motel hostal casa
veterinaria veterinario veterinarias vet pet mascotas
despacho contable contables contador contadores contabilidad asesoria asesores fiscal fiscales
abogados abogado bufete juridico juridicos legal notaria publica numero
inmobiliaria bienes raices inmobiliarios
arquitectos arquitectura ingenieria ingenieros estudio fotografia foto video videos
escuela colegio kinder jardin ninos guarderia instituto preescolar primaria preparatoria
academia idiomas ingles musica danza deporte deportes futbol natacion artes
gimnasio gym fitness crossfit
psicologia psicologo psicologa fisioterapia rehabilitacion nutricion nutriologo optica optometria
sin nombre de la el los las y del en
""".split())

MARCAS_CADENA = re.compile(
    r"\b(oxxo|similares|simi|starbucks|vips|toks|sanborns|italian coffee|smart fit|sport city|"
    r"kumon|harmon hall|quick learning|berlitz|dominos|little caesars|pizza hut|kfc|burger king|"
    r"mcdonalds|carls jr|subway|wings army|el portón|el porton|sushi itto|la parroquia|cielito querido|"
    r"punta del cielo|cafe punta|mr lube|midas|goodyear|euzkadi|tecnomotor|fiesta inn|city express|"
    r"one hotel|holiday inn|best western|hampton|marriott|hilton|ibis|camino real|dentalia|"
    r"ultradent|dr dental|salud digna|farmacias guadalajara|benavides|del ahorro|century 21|"
    r"remax|re max|coldwell|keller williams|anytime fitness|energy fitness|curves|bodytech|"
    r"vidal sassoon|marbella|the barber|chilis|applebees|fridays|hooters|la mansion|benedettis|"
    r"crowne plaza|fiesta americana|sheraton|westin|hyatt|radisson|novotel|sleep inn|comfort inn|"
    r"hotel mision|mision express|gamma|krystal|real inn|courtyard|fairfield|wyndham|ramada|la quinta|"
    r"ac hotel|intercontinental|presidente|galeria plaza|quality inn|microtel|hampton inn|staybridge|"
    r"four points|aloft|ritz|st regis|grand fiesta|live aqua|nh collection|nh hotel|"
    r"sonora grill|casa de tono|fogoncito|potzollcalli|italianni|california pizza|olive garden|pf chang|"
    r"pollo loco|pollo feliz|kentucky|papa johns|cinnabon|krispy kreme|dunkin|tim hortons|cafe la selva|"
    r"el globo|restaurante el bajio|garabatos|finca santa veracruz|los bisquets|bisquets obregon|"
    r"tecnologico de monterrey|tec de monterrey|uvm|universidad del valle de mexico|unitec|univer|icel|"
    r"anahuac|la salle|instituto cumbres|universidad|hospital|christus|star medica|medica sur|angeles|"
    r"sports world|golds gym|snap fitness|f45|orangetheory|24 hour|sport fitness|"
    r"imss|issste|dif|pemex|sedena|secretaria|gobierno|municipal)\b")

# Tamaño = cuánto vende: más personas ocupadas, más clientes atiende.
# Los muy grandes bajan un poco porque suelen tener corporativo que decide.
ESTRATOS = {
    "0 a 5 personas": (5, "0–5"),
    "6 a 10 personas": (14, "6–10"),
    "11 a 30 personas": (22, "11–30"),
    "31 a 50 personas": (28, "31–50"),
    "51 a 100 personas": (30, "51–100"),
    "101 a 250 personas": (26, "101–250"),
    "251 y más personas": (20, "251+"),
}

# Vialidades con más paso de gente y autos.
VIAS_TRANSITADAS = {"AVENIDA", "BOULEVARD", "CALZADA", "PERIFERICO", "CARRETERA", "EJE VIAL", "VIADUCTO", "CIRCUITO"}

# Celda de ~275 m para medir cuántos negocios hay alrededor (flujo de gente).
CELDA = 0.0025


def celda(lat, lon):
    try:
        return (int(float(lat) / CELDA), int(float(lon) / CELDA))
    except ValueError:
        return None


def nombre_distintivo(nombre_n):
    return any(p not in GENERICAS and len(p) > 2 for p in nombre_n.split())


def direccion(row):
    partes = []
    via = " ".join(x for x in [row["TIPO_VIAL"], row["NOM_VIAL"]] if x and x.upper() != "NINGUNO")
    num = row["NUMERO_EXT"] if row["NUMERO_EXT"] not in ("", "0") else "s/n"
    if via:
        partes.append(titulo(via) + " " + num + (" int. " + row["NUMERO_INT"] if row["NUMERO_INT"] else ""))
    if row["NOMB_ASENT"]:
        partes.append(titulo(row["NOMB_ASENT"]))
    if row["COD_POSTAL"]:
        partes.append("CP " + row["COD_POSTAL"])
    return ", ".join(partes)


def filas(carpeta):
    """Itera todas las filas de todos los ZIP del DENUE en la carpeta."""
    for zp in sorted(glob.glob(os.path.join(carpeta, "*.zip"))):
        z = zipfile.ZipFile(zp)
        nombre = [x for x in z.namelist() if x.startswith("conjunto_de_datos/") and x.endswith(".csv")][0]
        with z.open(nombre) as f:
            for row in csv.DictReader(io.TextIOWrapper(f, encoding="latin-1", newline="")):
                yield row


def orden_estable(txt):
    """Desempate determinista pero 'mezclado' (evita que gane siempre la A)."""
    return hashlib.md5(txt.encode()).hexdigest()


def main():
    carpeta, salida = sys.argv[1], sys.argv[2]
    por_sector = int(sys.argv[sys.argv.index("--por-sector") + 1]) if "--por-sector" in sys.argv else 300

    # ---------- Pasada 1: contar nombres y razones sociales para detectar cadenas ----------
    estados_por_nombre = collections.defaultdict(set)
    conteo_razon = collections.Counter()
    densidad = collections.Counter()  # negocios por celda, de TODOS los archivos
    for row in filas(carpeta):
        c = celda(row["LATITUD"], row["LONGITUD"])
        if c:
            densidad[c] += 1
        sector = CODIGO_A_SECTOR.get(row["CODIGO_ACT"])
        if not sector:
            continue
        n = norm(row["NOM_ESTAB"])
        if nombre_distintivo(n):
            estados_por_nombre[(sector, n)].add(row["CVE_ENT"])
        r = norm(row["RAZ_SOCIAL"])
        if len(r) > 6:
            conteo_razon[r] += 1
    print("pasada 1 lista", file=sys.stderr)

    def es_cadena(sector, n, r):
        if MARCAS_CADENA.search(n) or MARCAS_CADENA.search(r):
            return True
        if len(estados_por_nombre.get((sector, n), ())) >= 3:
            return True
        return conteo_razon.get(r, 0) >= 5

    # ---------- Pasada 2: estadísticas de mercado y candidatos ----------
    mercado = collections.defaultdict(lambda: {"total": 0, "web": 0, "tel": 0})
    nacional = collections.defaultdict(lambda: {"total": 0, "web": 0, "tel": 0})
    candidatos = collections.defaultdict(list)
    vistos = set()

    for row in filas(carpeta):
        sector = CODIGO_A_SECTOR.get(row["CODIGO_ACT"])
        if not sector:
            continue
        tel = telefono(row["TELEFONO"])
        web = web_limpia(row["WWW"])
        nac = nacional[sector]
        nac["total"] += 1
        nac["web"] += bool(web)
        nac["tel"] += bool(tel)

        metro = metro_de(row["CVE_ENT"], row["MUNICIPIO"])
        if not metro:
            continue
        mk = mercado[sector + "|" + metro]
        mk["total"] += 1
        mk["web"] += bool(web)
        mk["tel"] += bool(tel)

        correo = correo_limpio(row["CORREOELEC"])
        if not tel and not correo:
            continue
        n = norm(row["NOM_ESTAB"])
        r = norm(row["RAZ_SOCIAL"])
        if not n or "sin nombre" in n:
            continue
        if es_cadena(sector, n, r):
            continue
        clave = (n, tel or correo)
        if clave in vistos:
            continue
        vistos.add(clave)

        estrato_pts, estrato_txt = ESTRATOS.get(row["PER_OCU"], (0, row["PER_OCU"]))
        distintivo = nombre_distintivo(n)

        # ---- Flujo de gente: negocios en la celda y sus 8 vecinas (~800 m x 800 m) ----
        c = celda(row["LATITUD"], row["LONGITUD"])
        vecinos = sum(densidad[(c[0] + dy, c[1] + dx)] for dy in (-1, 0, 1) for dx in (-1, 0, 1)) if c else 0
        avenida = row["TIPO_VIAL"].upper() in VIAS_TRANSITADAS
        plaza = titulo(row["NOM_CENCOM"]) if norm(row["NOM_CENCOM"]) not in ("", "sin nombre", "ninguno") else ""

        # ---- Puntuación base (el flujo se suma después, cuando ya se conoce el reparto) ----
        p = 15 if tel else 3
        p += 0 if web else 15
        p += estrato_pts                      # hasta 30: lo que vende
        p += 4 if correo else 0
        p += min(8, (6 if avenida else 0) + (6 if plaza else 0))
        p += 3 if distintivo else -5
        p += 2 if row["TIPOUNIECO"] == "Fijo" else 0

        candidatos[sector].append({
            "i": row["ID"],
            "n": titulo(row["NOM_ESTAB"]),
            "r": titulo(row["RAZ_SOCIAL"]) if r and r != n else "",
            "s": sector,
            "a": row["NOMBRE_ACT"],
            "e": estrato_txt,
            "m": metro,
            "mu": titulo(row["MUNICIPIO"]),
            "es": "Estado de México" if row["CVE_ENT"] == "15" else row["ENTIDAD"],
            "co": titulo(row["NOMB_ASENT"]),
            "d": direccion(row),
            "t": tel,
            "x": correo,
            "w": web,
            "la": round(float(row["LATITUD"] or 0), 6),
            "lo": round(float(row["LONGITUD"] or 0), 6),
            "p": p,
            "g": 0 if distintivo else 1,  # 1 = nombre genérico, difícil de buscar
            "fa": row["FECHA_ALTA"],
            "dn": vecinos,                # negocios alrededor
            "av": 1 if avenida else 0,
            "pc": plaza,
        })
    print("pasada 2 lista", file=sys.stderr)

    # ---------- Flujo: percentil de densidad dentro de su ciudad (0–100), vale hasta 30 puntos ----------
    por_metro = collections.defaultdict(list)
    for lista in candidatos.values():
        for x in lista:
            por_metro[x["m"]].append(x["dn"])
    for v in por_metro.values():
        v.sort()
    import bisect
    for lista in candidatos.values():
        for x in lista:
            v = por_metro[x["m"]]
            x["fl"] = round(100 * bisect.bisect_left(v, x["dn"]) / max(1, len(v) - 1))
            x["p"] = max(0, min(100, x["p"] + round(0.30 * x["fl"])))

    # ---------- Selección ----------
    # Regiones prioritarias: entran hasta PRIORIDAD_TOPE por sector, aparte de las 300 del resto.
    tope_ciudad = max(20, (por_sector * 2) // (len(METROS) - len(PRIORIDAD)))
    leads = []
    for sector, lista in candidatos.items():
        lista.sort(key=lambda x: (-x["p"], orden_estable(x["i"])))
        por_ciudad = collections.Counter()
        prioritarios, resto = [], []
        for x in lista:
            if x["m"] in PRIORIDAD:
                if por_ciudad[x["m"]] < PRIORIDAD_TOPE:
                    por_ciudad[x["m"]] += 1
                    prioritarios.append(x)
            elif len(resto) < por_sector and por_ciudad[x["m"]] < tope_ciudad:
                por_ciudad[x["m"]] += 1
                resto.append(x)
        leads.extend(prioritarios + resto)
        print(f"{sector:13s} candidatos={len(lista):6d} prioridad={len(prioritarios)} resto={len(resto)}", file=sys.stderr)

    meta = {
        "generado": date.today().isoformat(),
        "fuente": "INEGI, Directorio Estadístico Nacional de Unidades Económicas (DENUE), descarga masiva 11/2026",
        "mercado": mercado,
        "nacional": nacional,
        "candidatos": {s: len(v) for s, v in candidatos.items()},
        "prioridad": PRIORIDAD,
    }
    FIRMA = "/*! " + "═" * 20 + " Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © " + str(__import__("datetime").date.today().year) + " " + "═" * 20 + " */\n"
    with open(salida, "w", encoding="utf-8") as f:
        f.write(FIRMA)
        f.write("// Generado por scripts/construir_leads.py — no editar a mano.\n")
        f.write("window.META=" + json.dumps(meta, ensure_ascii=False, separators=(",", ":")) + ";\n")
        f.write("window.LEADS=" + json.dumps(leads, ensure_ascii=False, separators=(",", ":")) + ";\n")
        f.write(FIRMA)
    # Cifras para la portada, que no carga la lista completa.
    resumen = {
        "total": len(leads),
        "estados": len({l["es"] for l in leads}),
        "sectores": len({l["s"] for l in leads}),
        "prioridad": sum(1 for l in leads if l["m"] in PRIORIDAD),
        "generado": meta["generado"],
    }
    with open(os.path.join(os.path.dirname(os.path.abspath(salida)), "resumen.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write(FIRMA)
        f.write("// Generado por scripts/construir_leads.py — no editar a mano.\n")
        f.write("window.RESUMEN=" + json.dumps(resumen, ensure_ascii=False, separators=(",", ":")) + ";\n")
        f.write(FIRMA)
    print(f"listo: {len(leads)} leads -> {salida}", file=sys.stderr)


if __name__ == "__main__":
    main()
# ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════
