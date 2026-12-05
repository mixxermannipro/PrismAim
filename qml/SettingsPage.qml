import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import PrismAim

Item {
    id: page

    Flickable {
        id: flick

        anchors.fill: parent
        contentWidth: width
        contentHeight: contentColumn.implicitHeight + 56
        clip: true
        boundsBehavior: Flickable.StopAtBounds
        ScrollBar.vertical: ScrollBar { policy: ScrollBar.AsNeeded }

        ColumnLayout {
            id: contentColumn

            x: 28
            y: 24
            width: flick.width - 56
            spacing: 16

            PageHeader {
                title: "Einstellungen"
                subtitle: "Ruhig und übersichtlich. Jede Änderung wird sofort gespeichert."
            }

            SectionCard {
                title: "Crosshair"
                subtitle: "Die wichtigsten Schalter – alles auf einen Blick."

                ToggleRow {
                    label: "Overlay aktiv"
                    description: "Hauptschalter für alle Crosshairs."
                    checked: config.overlayEnabled
                    onToggled: (checked) => config.overlayEnabled = checked
                }
                ToggleRow {
                    label: "Crosshair pausieren"
                    description: "Blendet das Overlay sofort aus, ohne Regeln zu ändern."
                    checked: config.paused
                    onToggled: (checked) => config.paused = checked
                }
                ToggleRow {
                    label: "Automatische Spielerkennung"
                    description: "Overlay erscheint nur, wenn ein Spiel aus der Liste läuft."
                    checked: config.autoMode
                    onToggled: (checked) => config.autoMode = checked
                }
                ToggleRow {
                    label: "Einstellungen bei Spielstart ausblenden"
                    description: "Das Spiel bekommt den Fokus, PrismAim tritt zur Seite."
                    checked: config.hideSettingsOnGameStart
                    onToggled: (checked) => config.hideSettingsOnGameStart = checked
                }
            }

            SectionCard {
                title: "Tastatur & Steuerung"
                subtitle: "Alles bleibt auch ohne Maus erreichbar."

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 12

                    KeyCap { label: app.shortcutText }

                    ColumnLayout {
                        Layout.fillWidth: true
                        spacing: 1

                        Text {
                            text: "Einstellungen ein- und ausblenden"
                            color: Theme.text
                            font.family: Theme.fontFamily
                            font.pixelSize: 12
                        }
                        Text {
                            text: "Globaler Kurzbefehl über KDE GlobalAccel. Funktioniert auch im Spiel."
                            color: Theme.textFaint
                            font.family: Theme.fontFamily
                            font.pixelSize: 10
                        }
                    }
                }

                Rectangle { Layout.fillWidth: true; height: 1; color: Theme.border }

                Text {
                    text: "D-Bus-Steuerung"
                    color: Theme.textDim
                    font.family: Theme.fontFamily
                    font.pixelSize: 11
                    font.weight: Font.Medium
                }

                Text {
                    text: "io.github.prismaim.Control  ·  /io/github/prismaim/Control\n"
                          + "ToggleSettings · ShowSettings · HideSettings · ToggleOverlay · SetProfile(id)"
                    color: Theme.textFaint
                    font.family: Theme.monoFamily
                    font.pixelSize: 10
                    wrapMode: Text.WordWrap
                    Layout.fillWidth: true
                }

                Text {
                    text: "Konfiguration: " + app.configPath
                    color: Theme.textFaint
                    font.family: Theme.monoFamily
                    font.pixelSize: 10
                    elide: Text.ElideMiddle
                    Layout.fillWidth: true
                }
            }

            SectionCard {
                title: "Presets & Daten"
                subtitle: "Vorlagen neu laden – deine eigenen Profile bleiben erhalten."

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 12

                    AppButton {
                        text: "Presets wiederherstellen"
                        onClicked: config.restorePresets()
                    }

                    ColumnLayout {
                        Layout.fillWidth: true
                        spacing: 1

                        Text {
                            text: "Setzt alle Vorlagen-Crosshairs auf den aktuellen Stand zurück."
                            color: Theme.textFaint
                            font.family: Theme.fontFamily
                            font.pixelSize: 10
                            wrapMode: Text.WordWrap
                            Layout.fillWidth: true
                        }
                        Text {
                            text: "Neue Presets werden beim Start automatisch ergänzt – ohne dich zu fragen."
                            color: Theme.textFaint
                            font.family: Theme.fontFamily
                            font.pixelSize: 10
                            wrapMode: Text.WordWrap
                            Layout.fillWidth: true
                        }
                    }
                }

                Rectangle { Layout.fillWidth: true; height: 1; color: Theme.border }

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 8

                    Text {
                        text: "PrismAim v" + app.version
                        color: Theme.textDim
                        font.family: Theme.fontFamily
                        font.pixelSize: 11
                        font.weight: Font.Medium
                    }
                    Item { Layout.fillWidth: true }
                    Text {
                        text: "MIT-Lizenz · Qt 6"
                        color: Theme.textFaint
                        font.family: Theme.monoFamily
                        font.pixelSize: 10
                    }
                }
            }

            Item { Layout.preferredHeight: 8 }
        }
    }
}