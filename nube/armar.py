# ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════
"""Arma nube/dist para el Worker de ferveeph.com.

Uso (desde cualquier carpeta):  python -I armar.py
  1. Copia La Lista a una carpeta de paso, sin nube/ ni la mudanza (esa solo vive en la dirección de GitHub).
  2. La pasa por preparar_despliegue.py de la fábrica (solo lo publicable, firmado y auditado) a dist/prospecciones.
  3. Pone en dist/ la página de espera de la raíz (raiz/).
Luego, desde nube/: npx wrangler deploy --dry-run  y, con el OK de Joseph, npx wrangler deploy
"""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

AQUI = Path(__file__).resolve().parent
LISTA = AQUI.parent
DIST = AQUI / "dist"
PREPARAR = Path.home() / ".claude" / "skills" / "fabrica-web" / "scripts" / "preparar_despliegue.py"
FUERA = {"nube", "mudanza.html", "mudanza.js", ".git", ".nojekyll", "SPEC.md", "README.md", "scripts", "__pycache__"}


def main():
    for flujo in (sys.stdout, sys.stderr):
        flujo.reconfigure(encoding="utf-8", errors="replace")
    if not PREPARAR.exists():
        raise SystemExit(f"No encuentro {PREPARAR}")
    with tempfile.TemporaryDirectory() as tmp:
        paso = Path(tmp) / "la-lista"
        shutil.copytree(LISTA, paso, ignore=lambda carpeta, nombres: [n for n in nombres if Path(carpeta) == LISTA and n in FUERA])
        if DIST.exists():
            shutil.rmtree(DIST)
        r = subprocess.run([sys.executable, "-I", str(PREPARAR), str(paso),
                            "--destino", str(DIST / "prospecciones"), "--interno"])
        if r.returncode != 0:
            raise SystemExit("preparar_despliegue.py marcó errores: no se arma.")
    for archivo in (AQUI / "raiz").iterdir():
        shutil.copy2(archivo, DIST / archivo.name)
    # La licencia OFL viaja junto a las fuentes aunque ninguna página la enlace.
    shutil.copy2(LISTA / "fonts" / "LICENSE.txt", DIST / "prospecciones" / "fonts" / "LICENSE.txt")
    faltan = [n for n in ("index.html", "entrar.html", "sincronia.js", "app.js", "data/leads.js") if not (DIST / "prospecciones" / n).exists()]
    if faltan:
        raise SystemExit(f"Faltan en dist/prospecciones: {', '.join(faltan)}")
    total = sum(p.stat().st_size for p in DIST.rglob("*") if p.is_file())
    print(f"Listo: {DIST} ({sum(1 for p in DIST.rglob('*') if p.is_file())} archivos, {total / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
