# Building and releasing

[← Back to the README](../README.en.md) · [Español](compilar.md)

GitHub builds and publishes every version by itself. Building on your PC is only needed to try out changes.

## Publishing a version

1. Change `VERSION` in `app/ulumiglow/__init__.py`. It is the only place where the number is written.
2. Add a section with that number to `CHANGELOG.md` (`## [2.1.0] - date`). That text becomes the release description.
3. Push your changes and then the tag, with a leading `v`:
   ```powershell
   git push
   git tag v2.1.0
   git push origin v2.1.0
   ```

A few minutes later the release appears with the installer and the portable version. Follow the progress in the **Actions** tab. If the tag does not match `VERSION`, or the changelog section is missing, the build stops and nothing is published.

**Trying it without publishing:** use **Actions → Release → Run workflow**. It builds the same files and leaves them to download at the bottom of that run, without creating a release.

The process lives in [`.github/workflows/release.yml`](../.github/workflows/release.yml).

### New version notice

The app checks the latest GitHub release on startup and once a day. If it is newer, it says so in the window, in the tray menu and with a single notification. It does not download or install anything, and versions marked as *pre-release* are not announced.

## Running from source

You need Windows 10 or 11 (64-bit) and [Python](https://www.python.org/downloads/) 3.10 or newer (tick *Add python.exe to PATH* when installing).

```powershell
cd app
pip install -r requirements.txt
python main.py
```

`python main.py --tray` starts straight in the tray, just like when it starts with Windows.

## Building on your PC

Double-click `app\build.bat`. It leaves in `app\dist`:

| File | What it is |
|---|---|
| `UlumiGlow\UlumiGlow.exe` | The app, to try it out |
| `UlumiGlow_Setup_x.y.z.exe` | Installer. Needs [Inno Setup 6](https://jrsoftware.org/isdl.php) (6.3 or newer); skipped if missing |
| `UlumiGlow_Portable_x.y.z.zip` | Portable version: keeps its settings in its own `datos` folder |

The installer is per user, without administrator rights. It offers to start with Windows (checked) and a desktop shortcut (unchecked).

### Link preview

Under the repository's **Settings → General → Social preview** you can upload `assets/banner/social-preview.png` so shared links show the banner.

## Firmware

```powershell
cd firmware
pio run -t upload      # build and flash
pio device monitor     # serial monitor (115200)
```

The platform is pinned to `espressif32 @ ^6.9.0` (Arduino core 2.0.x), which provides `ledcSetup()` and `ledcAttachPin()`.

## Upgrading from UlisesGlow 1.x

1. Uninstall **UlisesGlow** from *Settings → Apps*.
2. Version 1 tried to create a scheduled task named `UlisesGlow`. If it is still there, remove it from a terminal **run as administrator**:
   ```powershell
   schtasks /Delete /TN "UlisesGlow" /F
   ```
3. Flash the new firmware to the ESP32. This is required: with the old one, the new app cannot use solid color or switch the strip off when paused.
4. Install UlumiGlow.
