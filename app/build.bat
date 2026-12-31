@echo off
REM ===================================================================
REM  UlumiGlow - genera el programa, el instalador y la version portable
REM    dist\UlumiGlow\UlumiGlow.exe
REM    dist\UlumiGlow_Setup_x.y.z.exe      (necesita Inno Setup 6)
REM    dist\UlumiGlow_Portable_x.y.z.zip
REM  La version sale de ulumiglow\__init__.py
REM ===================================================================
setlocal
cd /d "%~dp0"

for /f %%v in ('python -c "from ulumiglow import VERSION; print(VERSION)"') do set "VERSION=%%v"
if not defined VERSION goto :error

python -m pip install -r requirements.txt pyinstaller || goto :error

python -m PyInstaller --noconfirm --clean --windowed ^
  --name UlumiGlow ^
  --icon assets\ulumiglow.ico ^
  --add-data "assets;assets" ^
  --add-data "ulumiglow\ui\web;ulumiglow\ui\web" ^
  --hidden-import pystray._win32 ^
  main.py || goto :error

REM --- Instalador ---
set "ISCC=%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe"
if not exist "%ISCC%" set "ISCC=%LocalAppData%\Programs\Inno Setup 6\ISCC.exe"
if not exist "%ISCC%" (
  echo No encontre Inno Setup 6: salteo el instalador.
  goto :portable
)
"%ISCC%" /Q /DAppVersion=%VERSION% installer\UlumiGlow.iss || goto :error

REM --- Portable: la misma carpeta, con la marca que guarda los datos al lado ---
:portable
echo Este archivo hace que UlumiGlow guarde su configuracion en la carpeta "datos".> dist\UlumiGlow\portable.txt
powershell -NoProfile -Command "Compress-Archive -Force dist\UlumiGlow dist\UlumiGlow_Portable_%VERSION%.zip" || goto :error
del dist\UlumiGlow\portable.txt

echo.
echo Listo: UlumiGlow %VERSION% en la carpeta dist
if not defined CI pause
exit /b 0

:error
echo.
echo Hubo un error. Revisa los mensajes de arriba.
if not defined CI pause
exit /b 1
