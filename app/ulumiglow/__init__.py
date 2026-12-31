"""UlumiGlow - Sistema Ambilight para PC con ESP32-C3.

Copyright (c) 2025-2026 Ulises Agustin Rodriguez - Licencia MIT
"""

import os
import sys

APP_NAME = "UlumiGlow"
VERSION = "2.1.0"

# La versión portable trae un archivo portable.txt al lado del .exe.
EXE_DIR = os.path.dirname(sys.executable)
PORTABLE = getattr(sys, "frozen", False) and os.path.exists(os.path.join(EXE_DIR, "portable.txt"))

# Datos del usuario (config + log): %APPDATA%\UlumiGlow, o "datos" en la portable.
if PORTABLE:
    DATA_DIR = os.path.join(EXE_DIR, "datos")
else:
    DATA_DIR = os.path.join(os.environ.get("APPDATA") or os.path.expanduser("~/.config"), APP_NAME)
os.makedirs(DATA_DIR, exist_ok=True)

# Carpeta de recursos (assets y web). Con PyInstaller viven en sys._MEIPASS.
RES_DIR = getattr(sys, "_MEIPASS", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def resource(*parts):
    return os.path.join(RES_DIR, *parts)
