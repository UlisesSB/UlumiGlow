"""Arma la descripción de la release con la sección de esa versión del CHANGELOG.

    python .github/notas.py 2.1.0 notas.md
"""

import re
import sys

version, output = sys.argv[1:]
changelog = open("CHANGELOG.md", encoding="utf-8").read()
section = re.search(rf"^## \[{re.escape(version)}\][^\n]*\n(.*?)(?=^## \[|\Z)", changelog, re.S | re.M)
if not section:
    sys.exit(f"::error::CHANGELOG.md no tiene una sección [{version}]")

notes = f"""{section[1].strip()}

### Descargas
- **UlumiGlow_Setup_{version}.exe**: instalador. Puede iniciar con Windows y actualiza la versión anterior.
- **UlumiGlow_Portable_{version}.zip**: portable. Se descomprime y se abre `UlumiGlow.exe`, sin instalar nada.

Windows puede mostrar un aviso de SmartScreen porque el programa no está firmado: **Más información → Ejecutar de todas formas**.

**English:** download the installer (`Setup`) or the portable version (`Portable`, just unzip and run). SmartScreen may warn because the app is unsigned: *More info → Run anyway*.
"""
open(output, "w", encoding="utf-8").write(notes)
