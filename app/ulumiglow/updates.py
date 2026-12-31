"""Aviso de versión nueva.

Consulta la última release publicada en GitHub. Solo avisa: no descarga
ni instala nada, y no envía ningún dato del usuario.
"""

import json
import logging
import threading
import time
import urllib.request

from . import APP_NAME, VERSION

REPO = "UlisesSB/UlumiGlow"
API_URL = f"https://api.github.com/repos/{REPO}/releases/latest"
PAGE_URL = f"https://github.com/{REPO}/releases/latest"

FIRST_CHECK = 10            # segundos: deja que el programa arranque tranquilo
DAY, HOUR = 86400, 3600


def parse(version):
    """'v2.10.0' -> (2, 10, 0), para comparar números y no texto."""
    return tuple(int(n) for n in version.lstrip("v").split("."))


def newer_version():
    """Número de la última release si es más nueva que esta; si no, None."""
    request = urllib.request.Request(API_URL, headers={"User-Agent": APP_NAME})
    with urllib.request.urlopen(request, timeout=10) as r:
        latest = json.load(r)["tag_name"]
    return latest.lstrip("v") if parse(latest) > parse(VERSION) else None


def watch(on_new):
    """Busca al arrancar y después una vez por día; si no hay internet, cada hora."""
    def loop():
        time.sleep(FIRST_CHECK)
        while True:
            try:
                version = newer_version()
                if version:
                    return on_new(version)
                wait = DAY
            except Exception as e:
                logging.info("No pude buscar versiones nuevas: %r", e)
                wait = HOUR
            time.sleep(wait)

    threading.Thread(target=loop, daemon=True, name="updates").start()
