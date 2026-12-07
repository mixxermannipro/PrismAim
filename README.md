# PrismAim

Präzises Crosshair-Overlay für **KDE Plasma auf Wayland**. Native C++20/Qt 6,
echtes Layer-Shell-Overlay, globale F2-Taste, System-Tray und automatische
Spielerkennung. Kein Injection, kein Eingriff in den Spielprozess.

Zusätzlich gibt es **PrismAim Studio**: dieselbe Web-Oberfläche als Desktop-App
für Linux, Windows und macOS – mit Autoupdater (siehe
[PrismAim Studio](#prismaim-studio--web--und-desktop-version)).

[![GitHub](https://img.shields.io/badge/GitHub-mixxermannipro%2FPrismAim-181717?logo=github)](https://github.com/mixxermannipro/PrismAim)
[![Build und Tests](https://github.com/mixxermannipro/PrismAim/actions/workflows/build.yml/badge.svg)](https://github.com/mixxermannipro/PrismAim/actions/workflows/build.yml)
[![Web und Desktop](https://github.com/mixxermannipro/PrismAim/actions/workflows/web.yml/badge.svg)](https://github.com/mixxermannipro/PrismAim/actions/workflows/web.yml)
![Plattform](https://img.shields.io/badge/Plattform-Linux%20%C2%B7%20Windows-0A84FF)
![Qt](https://img.shields.io/badge/Qt-6.5%2B-41CD52)
![Lizenz](https://img.shields.io/badge/Lizenz-MIT-blue)

![PrismAim – Crosshair-Designer mit Live-Vorschau](assets/screenshot-designer.png)

*Der Designer im Schnell-Modus: nur die wichtigen Regler – alles andere ist
unter „Erweitert“ und „Profi-Formen“ einklappbar.*

## Neu in 1.2.0

- **Neue Oberfläche**: die Startseite filtert jetzt per Spiel-Chips
  (Valorant, CS2, Fortnite, Minecraft, …), die Karten faden gestaffelt ein,
  und eine neue **Einstellungen-Seite** bündelt alle Schalter, Hotkeys und
  Daten – aufgeräumt und mit weichen Übergängen.
- **20 Presets**: neben den recherchierten Pro-Settings jetzt auch eigene
  Vorlagen für Minecraft (PVP-Dot, Builder), Fortnite (Turbo-Dot, Clean Cross),
  Valorant (Clean, Dot) plus zwei Allzweck-Formen (Neon-Blitz X, Halo-Ring).
  Neue Presets landen beim Start automatisch in bestehenden Installationen –
  vorhandene Profile und Bearbeitungen bleiben unangetastet.
- **Minecraft-Regel**: neue Standard-Spielregel verknüpft Minecraft
  automatisch mit dem PVP-Dot.
- **PrismAim Studio (Web & Desktop)**: die Web-Oberfläche jetzt auch als
  Desktop-App für Linux, Windows und macOS – gebaut mit Tauri 2 und mit
  signiertem Autoupdater. Der Code liegt im Unterordner `web/`.

## Neu in 1.1.0

- **Presets recherchiert und korrigiert** (Stand Dez 2025 / Sep 2026):
  TenZ jetzt 2 px Länge mit Offset 1, donk/ZywOo/s1mple/m0NESY mit engem
  Zentrum (Gap 0) und ihren echten Farben, NiKo als Mint-Dot-Crosshair.
  Bestehende Installationen erhalten die neuen Werte automatisch.
- **Designer vereinfacht**: Schnell-Modus mit 7 Bedienelementen, der Rest
  einklappbar („Erweitert“, „Profi-Formen“).
- **Reproducible Screenshots**: `--screenshot <datei> [--screenshot-page …]`
  rendert die App und speichert ein PNG – die README-Bilder stammen direkt
  aus diesem Modus.

<details>
<summary>Benchmarks (Fedora 45, KDE Plasma 6 Wayland, Qt 6.11, deze Maschine)</summary>

| Messung | Wert |
|---|---|
| Start bis einsatzbereit | ~0,3 s (Smoke-Test inkl. 0,6 s Stabilitätsprüfung: 0,93 s) |
| RAM im Betrieb (PSS, mit gemeinsam genutzten Qt-Bibliotheken) | ~137 MB (Einstellungen-Fenster offen; im Hintergrund-Modus ~92 MB) |
| CPU im Leerlauf (App läuft, kein Spiel) | ~0 % |
| CPU mit aktivem Overlay | ~0 % – das Crosshair ist eine kleine, einmal gerenderte Textur |
| GPU im Leerlauf | keine Last; nur eine winzige Textur, kein per-Frame-Rendering |

Gemessen mit `/proc` (CPU-Jiffies über 10 s, `smaps_rollup` PSS) und
`/usr/bin/time`. Werte sind messabhängig; Reihenwerte, keine Garantien.

</details>

<details>
<summary>Weiterer Screenshot: die Profi-Presets</summary>

![PrismAim – Profi-Presets mit Live-Vorschau](assets/screenshot-presets.png)

*Zwanzig Vorlagen – recherchierte Pro-Settings und eigene Spiel-Presets –
mit Live-Vorschau, einem Klick anwendbar.*

</details>

## Funktionen

- **Crosshair-X-Ablauf**: App öffnen, Profil wählen, auf **Aktivieren** drücken
  und das Fenster schließen – das Crosshair bleibt, solange PrismAim läuft.
  Zum Ausmachen das Overlay deaktivieren oder die App über den Tray beenden.
  Kein Autostart: die App startest du selbst.
- **Echtes Wayland-Overlay** über LayerShellQt (`LayerOverlay`, ohne Exclusive
  Zone, ohne Tastaturfokus, komplett klickdurchlässig) – auf Systemen ohne
  LayerShell ein generisches Topmost-Overlay.
- **20 Presets**: zwölf e-sportliche Vorlagen aus verifizierten Pro-Settings
  (TenZ, Demon1, aspas, donk, ZywOo, s1mple/m0NESY, NiKo, Peterbot, Bugha,
  Clix, T-Shape, Shotgun Ring) plus eigene Spiel-Presets: Minecraft PvP-Dot
  und Builder, Fortnite Turbo-Dot und Clean Cross, Valorant Clean und Dot,
  dazu die Allzweck-Formen Neon-Blitz (X) und Halo-Ring.
  Alle Presets sind normale, editierbare Profile; neue Vorlagen werden beim
  Start automatisch ergänzt, ohne eigene Bearbeitungen zu überschreiben.
- **Vollständiger Crosshair-Designer**: aufgeräumter Schnell-Modus mit nur den
  wichtigen Reglern (Farbe, Länge, Stärke, Abstand, T-Form, Punkt, Kontur);
  alles Weitere – X-Form, Rotation, Ring, Chevron, äußere Linien, Deckkraft,
  Position – einklappbar unter „Erweitert“ und „Profi-Formen“. Kreuz, T-Form,
  rotierbares X, Center-Punkt, Ring (gestrichelt/offen), Chevron und äußere
  Linien stehen weiterhin zur Auswahl. Länge X/Y, Stärke, Abstand, Farbe,
  Deckkraft, Kontur und Fein-Offset (−50 bis +50 px).
- **Multi-Monitor**: Primärmonitor automatisch oder ein bestimmter Bildschirm.
- **Live-Vorschau** in der App und sofortige Übernahme ins Overlay.
- **Globale F2-Taste** über KDE GlobalAccel – auch im Spiel (auf anderen
  Systemen ohne KF6: F2 im Fenster, Tray als sicherer Weg).
- **System-Tray**: Profil wechseln, pausieren, Overlay umschalten, Einstellungen,
  Automatik und Beenden.
- **Spielerkennung** über `/proc` unter Linux (alle 1,5 s): Regeln verknüpfen
  Prozessmuster mit Crosshair-Profilen. Alternativen mit `|`, reguläre
  Ausdrücke mit `re:`. (Unter Windows noch nicht aktiv.)
- **„Laufendes Spiel erfassen“**: Prozess auswählen, Regel wird automatisch
  angelegt.
- **D-Bus-Steuerung** für Skripte und Tastenkombinationen (falls Qt DBus
  beim Bauen gefunden wurde).
- **Persistenz** in `~/.config/prismaim/config.json` (atomar, mit Sicherung
  beschädigter Dateien). Import und Export einzelner Profile als JSON.
- **Eine Instanz**: ein zweiter Start aktiviert das laufende Fenster.

## Voraussetzungen

Pflicht ist nur **Qt 6.5 oder neuer** (Core, Gui, Qml, Quick,
QuickControls2, Widgets) plus Compiler und CMake. Das Programm läuft so
auf KDE/Wayland, GNOME, anderen Linux-Distributionen, X11 und Windows.

Optionale Plattform-Bausteine – werden beim Bauen automatisch erkannt:

| Baustein | Bringt | Ohne ihn |
|---|---|---|
| LayerShellQt (nur KDE/Wayland) | Echtes `LayerOverlay`, klickdurchlässig | Generischer Topmost-Fenster-Fallback |
| KF6 GlobalAccel | Globale F2-Taste im Spiel | F2 nur im Fenster; Tray bleibt |
| Qt DBus | D-Bus-Steuerung für Skripte | Kein D-Bus, alles andere gleich |

Getestet mit **Fedora 45**, **KDE Plasma 6 (Wayland)**, Qt 6.11,
LayerShellQt 6.8 und KF6 GlobalAccel 6.32.

Benötigte Pakete für den Vollausbau (Fedora):

```bash
sudo dnf install \
  gcc-c++ cmake ninja-build \
  qt6-qtbase-devel qt6-qtdeclarative-devel qt6-qtwayland-devel \
  layer-shell-qt-devel kf6-kglobalaccel-devel
```

Unter Ubuntu/Debian reicht dafür:

```bash
sudo apt install \
  g++ cmake ninja-build \
  qt6-base-dev qt6-declarative-dev \
  layer-shell-qt liblayer-shell-qt-dev qml6-module-org-kde-globalaccel
```

Auf anderen Distributionen bzw. ohne diese Zusatzpakete baut PrismAim
einfach mit dem Fallback-Verhalten (siehe Tabelle oben).

### Windows

1. [Qt Installer](https://www.qt.io/download-qt-installer) starten und
   **Qt 6.5+** mit dem MSVC-Kit (z. B. `MinGW` oder `MSVC 2022 64-bit`)
   installieren.
2. Im Qt-Command-Prompt (oder VS-Developer-Prompt) im Quellordner:

   ```bat
   cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="C:\Qt\6.x\msvc2022_64"
   cmake --build build --parallel
   ```

3. Starten: `build\prismaim.exe`.

Unter Windows gelten derzeit diese Grenzen: kein globaler Hotkey und
keine automatische Spielerkennung (beide sind für einen späteren
Ausbau vorgesehen). Overlay, Tray, Designer und alle Crosshair-Funktionen
arbeiten wie unter Linux.

## Schnellstart

```bash
git clone https://github.com/mixxermannipro/PrismAim.git
cd PrismAim

# Bauen
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build

# Starten
./build/prismaim
```

Oder bequem installieren:

```bash
./install.sh
```

Das Installationsskript baut die App, legt sie unter `~/.local/bin/prismaim` ab,
installiert Desktop-Datei und Icon und richtet optional den Autostart ein.

## Bedienung

Der Ablauf ist absichtlich einfach: PrismAim startet nicht von selbst. Du
öffnest die App, wählst auf der Startseite **Crosshairs** ein Profil, drückst
auf **Crosshair aktivieren** und schließt das Fenster. Das Overlay bleibt
aktiv, bis du es deaktivierst oder die App beendest.

| Aktion | Weg |
|---|---|
| Crosshair aussuchen | Startseite „Crosshairs" – Karte anklicken |
| Crosshair aktivieren/deaktivieren | Großer Knopf in der Seitenleiste |
| Einstellungen ein-/ausblenden | **F2** oder Tray-Symbol |
| Fenster schließen | Blendet nur aus – PrismAim und das Overlay laufen weiter |
| Overlay sofort ein-/ausblenden | Tray → „Overlay anzeigen" oder D-Bus |
| Profil wechseln | Tray → „Crosshair-Profil" oder Designer |
| Pausieren | Tray → „Crosshair pausieren" |
| Spiel automatisch erkennen | Tray → „Automatische Spielerkennung" |
| Beenden | Tray → „Beenden" |

### Kommandozeile

```
prismaim [Optionen]

  --settings            Einstellungen beim Start anzeigen (Standard)
  --background          Nur Watcher und Tray starten (kein Fenster)
  --profile <id>        Crosshair-Profil beim Start auswählen
  --config <ordner>     Alternativer Konfigurationsordner
  --no-tray             Kein System-Tray-Icon anlegen
  --smoke-test          QML, Konfiguration und Start prüfen, dann beenden
  --screenshot <datei>  Fenster als PNG speichern, dann beenden
  --screenshot-page     crosshairs | designer | spiele (für --screenshot)
  --version             Version anzeigen
  -h, --help            Hilfe anzeigen
```

### D-Bus

Dienst: `io.github.prismaim.Control`
Pfad: `/io/github/prismaim/Control`

```bash
# Einstellungen umschalten
qdbus io.github.prismaim.Control /io/github/prismaim/Control ToggleSettings

# Overlay umschalten
qdbus io.github.prismaim.Control /io/github/prismaim/Control ToggleOverlay

# Profil setzen (IDs stehen in config.json)
qdbus io.github.prismaim.Control /io/github/prismaim/Control SetProfile preset-tenz
```

Verfügbare Methoden: `ToggleSettings`, `ShowSettings`, `HideSettings`,
`ToggleOverlay`, `SetProfile(QString)`.

Unter Fedora liegt `qdbus` manchmal unter `/usr/lib64/qt6/bin/qdbus`.

## Konfiguration

Alles liegt in:

```
~/.config/prismaim/config.json
```

Die Datei wird automatisch angelegt. Profile, Regeln und Einstellungen lassen
sich in der App bearbeiten; manuelles Editieren ist möglich, aber nicht nötig.
Einzelne Profile können über den Designer als JSON exportiert und importiert
werden.

### Eigene Spielregeln

Eine Regel besteht aus:

- **Name** – z. B. `Fortnite`
- **Muster** – case-insensitiver Teilstring im Prozessnamen bzw. im Namen der
  Programmdatei. Alternativen mit `|`, z. B. `FortniteClient-Win64-Shipping|FortniteLauncher`.
  Reguläre Ausdrücke beginnen mit `re:`, z. B. `re:^VALORANT`. Argumente der
  Kommandozeile werden bewusst ignoriert, damit etwa ein Editor mit einem
  Spieletitel im Dateinamen keine Regel auslöst.
- **Profil** – welches Crosshair beim Start des Spiels aktiv wird.

Die Erkennung liest ausschließlich `/proc/<pid>/comm` und `/proc/<pid>/exe`
des eigenen Benutzers; die Kommandozeile dient nur als Ersatz, wenn der
Programmname nicht lesbar ist. Es findet keine Injection und kein Lesen von
Spielspeicher statt.

## Bauen und Testen

```bash
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build
ctest --test-dir build --output-on-failure
QT_QPA_PLATFORM=offscreen ./build/prismaim --smoke-test
```

Die Tests prüfen Profil-Serialisierung, Wertebereiche, alle 20 Presets
inklusive der recherchierten Pro-Werte, Standard-Spielregeln,
Konfigurations-Roundtrip, Import/Export, den automatischen Preset-Sync,
Prozess-Muster und den Renderer.

## Installation

```bash
./install.sh                 # baut und installiert nach ~/.local (kein Autostart)
./install.sh --autostart     # zusätzlich Autostart beim Anmelden aktivieren
./install.sh --systemd       # zusätzlich systemd-User-Dienst
./install.sh --uninstall     # entfernt Programm, Desktop-Datei und Icon
```

Ohne `--autostart` wird ein vorhandener Autostart-Eintrag beim Installieren
entfernt. Die App startet dann nur, wenn du sie selbst öffnest.

Alternativ mit eigenem Präfix:

```bash
PREFIX="$HOME/.local" ./install.sh
```

Die Deinstallation lässt `~/.config/prismaim/` absichtlich stehen. Lösche den
Ordner manuell, wenn auch Profile und Regeln entfernt werden sollen.

## PrismAim Studio – Web- & Desktop-Version

Neben dem Qt-Overlay gibt es **PrismAim Studio**: die Web-Oberfläche aus
Google AI Studio als eigenständige App. Der Code liegt im Unterordner `web/`
(React + Vite), der Desktop-Wrapper nutzt **Tauri 2** (`web/src-tauri/`).
Die Qt-App bleibt davon unangetastet – beide können parallel installiert sein.

### Beziehen

Fertige Pakete gibt es im [GitHub-Release v1.2.0](https://github.com/mixxermannipro/PrismAim/releases/tag/v1.2.0):

| Plattform | Paket | Hinweis |
|---|---|---|
| Linux | `.AppImage` | für den Autoupdater; einfach ausführbar machen und starten |
| Linux | `.deb` / `.rpm` | für die Systeminstallation |
| Windows | `.msi` / `setup.exe` | Installer |
| macOS | `.dmg` (Apple Silicon und Intel) | siehe Hinweis unten |

**macOS-Hinweis:** Die App ist *nicht* mit einem Apple-Developer-Zertifikat
signiert und nicht notarisert. Gatekeeper meldet deshalb beim ersten Start
eine Warnung („der Entwickler kann nicht bestätigt werden" oder „beschädigt").
So öffnest du sie trotzdem:

1. Beim ersten Start: Rechtsklick auf die App → **Öffnen** → im Dialog erneut
   **Öffnen**. Alternativ: Systemeinstellungen → Datenschutz & Sicherheit →
   „Trotzdem öffnen" klicken.
2. Falls macOS die App als „beschädigt" markiert (Quarantäne-Attribut), im
   Terminal: `xattr -dr com.apple.quarantine /Pfad/zur/PrismAim\ Studio.app`

Der Autoupdater funktioniert auf macOS ebenfalls, prüft aber nur auf
Übereinstimmung der Signatur – neue Versionen werden weiterhin über den
Release-Link installiert.

### Im Browser entwickeln

```bash
cd web
npm install
npm run dev        # Entwicklungsserver auf http://localhost:3000
npm run lint       # TypeScript-Prüfung
npm run build      # Produktions-Build nach web/dist/
```

### Desktop-App bauen

Voraussetzungen unter Linux: `webkit2gtk-4.1`, `libsoup-3.0`, Rust/Cargo und
Node. Unter Windows/macOS gelten die Standard-Tauri-Voraussetzungen.

```bash
cd web
npm run tauri:dev    # App im Dev-Modus starten
npm run tauri:build  # release bauen (AppImage, .deb, .rpm …)
```

Die Pakete landen in `web/src-tauri/target/release/bundle/`. Unter Linux ist
das **AppImage** das Paket für den Autoupdater.

**Wichtig:** Die Release-Pakete werden signiert. Dafür muss die Umgebungs-
Variable `TAURI_SIGNING_PRIVATE_KEY` (Inhalt des privaten Schlüssels) und
`TAURI_SIGNING_PRIVATE_KEY_PASSWORD` gesetzt sein. Ohne Schlüssel bricht der
Build mit „A public key has been found, but no private key" ab – dann entweder
Key setzen oder `-- --no-sign` anhängen (nur für lokale Tests, der Updater
akzeptiert unsignierte Pakete nicht).

### Autoupdater

Beim Start und alle 30 Minuten sucht die App auf GitHub nach einer neueren
Version (`https://github.com/mixxermannipro/PrismAim/releases/latest/download/latest.json`),
lädt signierte Updates im Hintergrund und startet nach Bestätigung neu.
Neue Versionen werden über den GitHub-Release-Prozess veröffentlicht:
Tag `v<Version>` pushen (muss zur `version` in `web/src-tauri/tauri.conf.json`
passen) – der Workflow `.github/workflows/release.yml` baut dann alle
Plattformen und legt `latest.json` an.

## Technischer Aufbau

```
src/
  CrosshairProfile.*   Wertetyp + Serialisierung/Normalisierung
  CrosshairPainter.*   pixelgenauer QPainter-Renderer (DPR-korrekt)
  PresetLibrary.*      20 Presets + Standard-Spielregeln
  ProfileObject.*      QML-Fassade für das aktive Profil
  ConfigManager.*      Persistenz, Import/Export, Debounce
  GameWatcher.*        /proc-Scanner und Regel-Matching
  CrosshairItem.*      QQuickPaintedItem für QML
  OverlayWindow.*      LayerShellQt-Overlay, sonst generischer Fallback
  ShortcutManager.*    KF6 GlobalAccel (F2), optional
  AppController.*      Fenster, Tray, Status, Overlay-Logik
  ControlAdaptor.*     D-Bus-Interface
  main.cpp             CLI, Einzelinstanz, Start
qml/
  Main.qml             Fenster + Sidebar
  PresetsPage.qml      Crosshair-Auswahl mit Spiel-Filtern (Startseite)
  DesignerPage.qml     Crosshair-Designer (Schnell-Modus + Erweitert)
  GamesPage.qml        Spielregeln und Erkennung
  SettingsPage.qml     Schalter, Hotkeys, Presets-Daten
  Overlay.qml          Overlay-Inhalt
  Theme.qml            Farben, Maße und Motion (Singleton)
  components/          Glas-Flächen, Buttons, Slider, Dialoge, Karten,
                       ProShapesCard (Punkt/Ring/Chevron/äußere Linien)
tests/
  tst_core.cpp         Unit-Tests
```

Das Overlay rendert das Crosshair in ein kleines Bild in Gerätepixeln. Dadurch
bleiben 1-px-Linien auch bei fraktionaler HiDPI-Skalierung scharf, und es wird
nur eine winzige Textur hochgeladen. Im Leerlauf entsteht keine GPU-Last.

## Fehlerbehebung

**Overlay erscheint nicht**

- Läuft eine Wayland-Sitzung? `echo $XDG_SESSION_TYPE` sollte `wayland` zeigen.
- Ist das Overlay aktiv? Tray → „Overlay anzeigen“ oder D-Bus `ToggleOverlay`.
- Im Automatikmodus erscheint das Overlay nur bei erkanntem Spiel. Schalte
  testweise auf manuellen Modus oder nutze „Overlay testen“.
- Prüfe den gewählten Monitor im Designer.

**F2 reagiert nicht**

- KDE GlobalAccel muss im Hintergrund laufen. Prüfe
  `systemctl --user status plasma-kglobalaccel.service`.
- Unter „Systemeinstellungen → Kurzbefehle“ kann F2 von einer anderen Anwendung
  belegt sein.

**Tray-Symbol fehlt**

- KDE Plasma zeigt StatusNotifier-Symbole im Panel. Prüfe, ob die App läuft:
  `pgrep -a prismaim`.
- Starte mit `--no-tray` nur dann, wenn du ausschließlich F2/D-Bus nutzt.

**Spiel wird nicht erkannt**

- Öffne „Spiel erfassen“ und wähle den laufenden Prozess aus.
- Bei Proton/Wine erscheint das Spiel oft als Windows-Prozess. Das Muster wird
  aus dem Prozessnamen gebildet und kann im Regel-Dialog angepasst werden.
- Cloud-Gaming (GeForce NOW) ist standardmäßig deaktiviert.

**Protokoll ansehen**

```bash
QT_LOGGING_RULES="qt.qml.binding.removal.info=true" ./build/prismaim
```

## Sicherheit und Grenzen

- PrismAim liest nur Prozess-Metadaten des eigenen Benutzers.
- Es schreibt nicht in Spielprozesse, injiziert keinen Code und umgeht keine
  Anti-Cheat-Systeme.
- Ein Crosshair-Overlay kann von Spielen oder Turnier-Regeln als unerlaubt
  eingestuft werden. Nutze es nur, wo es erlaubt ist.
- Wayland-Overlays hängen vom Compositor ab. Getestet ist KWin (KDE Plasma).
  Andere Compositor können Layer-Shell anders behandeln.

## Lizenz

MIT – siehe [LICENSE](LICENSE).
