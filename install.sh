#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
#
# PrismAim installer for Fedora / KDE Plasma (Wayland).
# Builds the project, installs the binary, desktop entry and icon.  Autostart
# is opt-in (--autostart); by default the application is started manually.

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="${SCRIPT_DIR}/build"
PREFIX="${PREFIX:-$HOME/.local}"
BIN_DIR="${PREFIX}/bin"
DATA_DIR="${PREFIX}/share"
APPLICATIONS_DIR="${DATA_DIR}/applications"
ICONS_DIR="${DATA_DIR}/icons/hicolor/scalable/apps"
AUTOSTART_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/autostart"
SYSTEMD_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"

ENABLE_AUTOSTART=0
ENABLE_SYSTEMD=0
UNINSTALL=0
SKIP_BUILD=0

usage() {
    cat <<EOF
PrismAim installieren

Aufruf: ./install.sh [Optionen]

Optionen:
  --autostart      Autostart-Eintrag anlegen (Standard: aus, maneller Start)
  --systemd        systemd-User-Dienst installieren und aktivieren
  --skip-build     Vorhandenes Build in ./build verwenden
  --uninstall      Programm, Desktop-Datei, Icon und Autostart entfernen
  -h, --help       Diese Hilfe anzeigen

Umgebungsvariablen:
  PREFIX           Installationspräfix (Standard: \$HOME/.local)
EOF
}

log() {
    printf '\033[1;34m==>\033[0m %s\n' "$*"
}

warn() {
    printf '\033[1;33mWarnung:\033[0m %s\n' "$*" >&2
}

die() {
    printf '\033[1;31mFehler:\033[0m %s\n' "$*" >&2
    exit 1
}

for arg in "$@"; do
    case "$arg" in
        --autostart) ENABLE_AUTOSTART=1 ;;
        --systemd) ENABLE_SYSTEMD=1 ;;
        --skip-build) SKIP_BUILD=1 ;;
        --uninstall) UNINSTALL=1 ;;
        -h|--help) usage; exit 0 ;;
        *) die "Unbekannte Option: $arg (siehe --help)" ;;
    esac
done

require_command() {
    command -v "$1" >/dev/null 2>&1 || die "Befehl '$1' fehlt. Bitte die Abhängigkeiten installieren."
}

check_dependencies() {
    local missing=()
    require_command cmake
    require_command ninja
    require_command c++

    if command -v rpm >/dev/null 2>&1; then
        local packages=(
            qt6-qtbase-devel
            qt6-qtdeclarative-devel
            qt6-qtwayland-devel
        )
        local optional_packages=(
            layer-shell-qt-devel
            kf6-kglobalaccel-devel
        )
        for package in "${packages[@]}"; do
            if ! rpm -q "$package" >/dev/null 2>&1; then
                missing+=("$package")
            fi
        done
        # Optionare Pakete: fehlen sie, baut PrismAim mit Fallback.
        local absent_optional=()
        for package in "${optional_packages[@]}"; do
            if ! rpm -q "$package" >/dev/null 2>&1; then
                absent_optional+=("$package")
            fi
        done
        if ((${#absent_optional[@]} > 0)); then
            warn "Ohne diese Pakete fehlt der Vollausbau (echtes Layer-Overlay, globale F2-Taste):"
            printf '  %s\n' "${absent_optional[@]}" >&2
        fi
    fi

    if ((${#missing[@]} > 0)); then
        warn "Folgende Entwicklungs-Pakete scheinen zu fehlen:"
        printf '  %s\n' "${missing[@]}" >&2
        warn "Installiere sie mit:"
        printf '  sudo dnf install %s\n' "${missing[*]}" >&2
        die "Build-Abhängigkeiten unvollständig."
    fi
}

build_project() {
    log "Baue PrismAim (Release)"
    cmake -S "$SCRIPT_DIR" -B "$BUILD_DIR" -G Ninja -DCMAKE_BUILD_TYPE=Release
    cmake --build "$BUILD_DIR" --parallel
    log "Führe Tests aus"
    ctest --test-dir "$BUILD_DIR" --output-on-failure
}

install_files() {
    [[ -x "$BUILD_DIR/prismaim" ]] || die "Build fehlt: $BUILD_DIR/prismaim"

    log "Installiere nach $PREFIX"
    install -d "$BIN_DIR" "$APPLICATIONS_DIR" "$ICONS_DIR"
    install -m 0755 "$BUILD_DIR/prismaim" "$BIN_DIR/prismaim"
    install -m 0644 "$SCRIPT_DIR/assets/io.github.prismaim.desktop" \
        "$APPLICATIONS_DIR/io.github.prismaim.desktop"
    install -m 0644 "$SCRIPT_DIR/assets/prismaim.svg" "$ICONS_DIR/prismaim.svg"

    if command -v update-desktop-database >/dev/null 2>&1; then
        update-desktop-database "$APPLICATIONS_DIR" >/dev/null 2>&1 || true
    fi
    if command -v gtk-update-icon-cache >/dev/null 2>&1; then
        gtk-update-icon-cache -f -t "$DATA_DIR/icons/hicolor" >/dev/null 2>&1 || true
    fi

    if ((ENABLE_AUTOSTART)); then
        install -d "$AUTOSTART_DIR"
        cat > "$AUTOSTART_DIR/io.github.prismaim.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=PrismAim
Comment=Crosshair-Overlay im Hintergrund starten
Exec=${BIN_DIR}/prismaim --background
Icon=prismaim
Terminal=false
X-KDE-autostart-after=panel
X-GNOME-Autostart-enabled=true
EOF
        log "Autostart aktiviert: $AUTOSTART_DIR/io.github.prismaim.desktop"
    elif [[ -f "$AUTOSTART_DIR/io.github.prismaim.desktop" ]]; then
        rm -f "$AUTOSTART_DIR/io.github.prismaim.desktop"
        log "Vorhandenen Autostart-Eintrag entfernt (Standard: maneller Start)."
    fi

    if ((ENABLE_SYSTEMD)); then
        install -d "$SYSTEMD_DIR"
        cat > "$SYSTEMD_DIR/prismaim.service" <<EOF
[Unit]
Description=PrismAim Crosshair Overlay
After=graphical-session.target plasma-kglobalaccel.service
PartOf=graphical-session.target

[Service]
Type=simple
ExecStart=${BIN_DIR}/prismaim --background
Restart=on-failure
RestartSec=3

[Install]
WantedBy=graphical-session.target
EOF
        systemctl --user daemon-reload || true
        systemctl --user enable --now prismaim.service || warn "systemd-Dienst konnte nicht aktiviert werden."
        log "systemd-User-Dienst installiert: $SYSTEMD_DIR/prismaim.service"
    fi

    log "Fertig. Starte mit: $BIN_DIR/prismaim"
}

uninstall_files() {
    log "Entferne PrismAim"
    rm -f "$BIN_DIR/prismaim"
    rm -f "$APPLICATIONS_DIR/io.github.prismaim.desktop"
    rm -f "$ICONS_DIR/prismaim.svg"
    rm -f "$AUTOSTART_DIR/io.github.prismaim.desktop"

    if [[ -f "$SYSTEMD_DIR/prismaim.service" ]]; then
        systemctl --user disable --now prismaim.service >/dev/null 2>&1 || true
        rm -f "$SYSTEMD_DIR/prismaim.service"
        systemctl --user daemon-reload >/dev/null 2>&1 || true
    fi

    if command -v update-desktop-database >/dev/null 2>&1; then
        update-desktop-database "$APPLICATIONS_DIR" >/dev/null 2>&1 || true
    fi

    log "Programm entfernt."
    log "Konfiguration bleibt erhalten: ${XDG_CONFIG_HOME:-$HOME/.config}/prismaim"
    log "Zum vollständigen Entfernen: rm -rf '${XDG_CONFIG_HOME:-$HOME/.config}/prismaim'"
}

main() {
    if ((UNINSTALL)); then
        uninstall_files
        exit 0
    fi

    check_dependencies
    if ((SKIP_BUILD == 0)); then
        build_project
    else
        log "Überspringe Build (--skip-build)"
    fi
    install_files
}

main
