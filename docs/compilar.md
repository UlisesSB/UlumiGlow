# Compilar y publicar

[← Volver al README](../README.md) · [English](building.md)

GitHub compila y publica cada versión solo. Compilar en tu PC hace falta únicamente para probar cambios.

## Publicar una versión

1. Cambiá el número en `VERSION`, en `app/ulumiglow/__init__.py`. Es el único lugar donde se escribe.
2. Agregá una sección con ese número en `CHANGELOG.md` (`## [2.1.0] - fecha`). Ese texto va a ser la descripción de la release.
3. Subí los cambios y después la etiqueta, con una `v` adelante:
   ```powershell
   git push
   git tag v2.1.0
   git push origin v2.1.0
   ```

En unos minutos aparece la release con el instalador y la versión portable. El avance se ve en la pestaña **Actions**. Si la etiqueta no coincide con `VERSION`, o falta la sección en el changelog, la compilación se detiene y no publica nada.

**Probar sin publicar:** en **Actions → Release → Run workflow**. Compila lo mismo y deja los archivos para descargar al pie de esa ejecución, sin crear una release.

El proceso está en [`.github/workflows/release.yml`](../.github/workflows/release.yml).

### Aviso de versión nueva

El programa consulta la última release de GitHub al arrancar y una vez por día. Si es más nueva, avisa en la ventana, en el menú de la bandeja y con una sola notificación. No descarga ni instala nada, y las versiones marcadas como *pre-release* no se avisan.

## Probar desde el código

Necesitás Windows 10 u 11 (64 bits) y [Python](https://www.python.org/downloads/) 3.10 o superior (marcá *Add python.exe to PATH* al instalarlo).

```powershell
cd app
pip install -r requirements.txt
python main.py
```

`python main.py --tray` arranca directo en la bandeja, igual que cuando se inicia con Windows.

## Compilar en tu PC

Hacé doble clic en `app\build.bat`. Deja en `app\dist`:

| Archivo | Qué es |
|---|---|
| `UlumiGlow\UlumiGlow.exe` | El programa, para probarlo |
| `UlumiGlow_Setup_x.y.z.exe` | Instalador. Necesita [Inno Setup 6](https://jrsoftware.org/isdl.php) (6.3 o superior); si no está, se saltea |
| `UlumiGlow_Portable_x.y.z.zip` | Versión portable: guarda la configuración en su propia carpeta `datos` |

El instalador es para el usuario actual, sin permisos de administrador. Ofrece iniciar con Windows (marcado) y un acceso directo en el escritorio (desmarcado).

### Vista previa al compartir el repositorio

En **Settings → General → Social preview** del repositorio podés subir `assets/banner/social-preview.png` para que el enlace se vea con el banner al compartirlo.

## Firmware

```powershell
cd firmware
pio run -t upload      # compila y carga
pio device monitor     # monitor serie (115200)
```

La plataforma está fijada en `espressif32 @ ^6.9.0` (core Arduino 2.0.x), que es la que tiene `ledcSetup()` y `ledcAttachPin()`.

## Si venís de UlisesGlow 1.x

1. Desinstalá **UlisesGlow** desde *Configuración → Aplicaciones*.
2. La v1 intentaba crear una tarea programada llamada `UlisesGlow`. Si quedó, borrala desde una terminal **como administrador**:
   ```powershell
   schtasks /Delete /TN "UlisesGlow" /F
   ```
3. Cargá el firmware nuevo en el ESP32. Es necesario: con el anterior, la app nueva no puede usar el color fijo ni apagar la tira al pausar.
4. Instalá UlumiGlow.
