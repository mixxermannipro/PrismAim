import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import PrismAim

ApplicationWindow {
    id: root

    width: 1180
    height: 800
    minimumWidth: 1020
    minimumHeight: 680
    visible: app.settingsVisible
    title: "PrismAim"
    color: Theme.bg
    font.family: Theme.fontFamily
    font.pixelSize: Theme.fontSize

    palette.window: Theme.bg
    palette.windowText: Theme.text
    palette.base: Theme.bgElevated
    palette.alternateBase: Theme.card
    palette.text: Theme.text
    palette.button: Theme.card
    palette.buttonText: Theme.text
    palette.highlight: Theme.accent
    palette.highlightedText: "#FFFFFF"
    palette.toolTipBase: Theme.bgElevated
    palette.toolTipText: Theme.text
    palette.placeholderText: Theme.textFaint

    onClosing: function(close) {
        close.accepted = false;
        app.hideSettings();
    }

    onVisibleChanged: {
        if (visible) {
            raise();
            requestActivate();
        }
    }

    background: Rectangle { color: Theme.bg }

    component NavItem: Rectangle {
        id: nav

        property string glyph: ""
        property string label: ""
        property string hint: ""
        property bool selected: false
        signal clicked()

        Layout.fillWidth: true
        implicitHeight: 46
        radius: Theme.radiusSmall
        color: nav.selected ? Theme.bgElevated : (navHover.hovered ? "#1B1B1F" : "transparent")
        border.width: nav.selected ? 1 : 0
        border.color: Theme.border
        Behavior on color { ColorAnimation { duration: 130 } }

        RowLayout {
            anchors.fill: parent
            anchors.leftMargin: 12
            anchors.rightMargin: 10
            spacing: 10

            Text {
                text: nav.glyph
                color: nav.selected ? Theme.accent : Theme.textDim
                font.family: Theme.fontFamily
                font.pixelSize: 15
                horizontalAlignment: Text.AlignHCenter
                Layout.preferredWidth: 18
            }

            ColumnLayout {
                Layout.fillWidth: true
                spacing: 0

                Text {
                    text: nav.label
                    color: nav.selected ? Theme.text : Theme.textDim
                    font.family: Theme.fontFamily
                    font.pixelSize: 12
                    font.weight: nav.selected ? Font.DemiBold : Font.Medium
                }
                Text {
                    visible: nav.hint !== ""
                    text: nav.hint
                    color: Theme.textFaint
                    font.family: Theme.fontFamily
                    font.pixelSize: 10
                }
            }
        }

        HoverHandler { id: navHover }
        TapHandler { onTapped: nav.clicked() }
    }

    RowLayout {
        anchors.fill: parent
        spacing: 0

        Rectangle {
            Layout.preferredWidth: 238
            Layout.fillHeight: true
            color: "#131315"

            ColumnLayout {
                anchors.fill: parent
                anchors.margins: 16
                spacing: 6

                RowLayout {
                    Layout.fillWidth: true
                    Layout.bottomMargin: 18
                    spacing: 11

                    Item {
                        width: 32
                        height: 32

                        Rectangle {
                            width: 2
                            height: 22
                            anchors.centerIn: parent
                            color: Theme.accent
                        }
                        Rectangle {
                            width: 22
                            height: 2
                            anchors.centerIn: parent
                            color: Theme.accent
                        }
                        Rectangle {
                            width: 5
                            height: 5
                            radius: 2.5
                            anchors.centerIn: parent
                            color: "#FFFFFF"
                        }
                    }

                    ColumnLayout {
                        spacing: 0
                        Text {
                            text: "PrismAim"
                            color: Theme.text
                            font.family: Theme.fontFamily
                            font.pixelSize: 16
                            font.weight: Font.DemiBold
                        }
                        Text {
                            text: "Crosshair Studio"
                            color: Theme.textFaint
                            font.family: Theme.fontFamily
                            font.pixelSize: 10
                        }
                    }
                }

                NavItem {
                    glyph: "✛"
                    label: "Designer"
                    hint: "Form, Farbe & Position"
                    selected: stack.currentIndex === 0
                    onClicked: stack.currentIndex = 0
                }
                NavItem {
                    glyph: "◈"
                    label: "Profi-Presets"
                    hint: "12 Vorlagen, editierbar"
                    selected: stack.currentIndex === 1
                    onClicked: stack.currentIndex = 1
                }
                NavItem {
                    glyph: "▤"
                    label: "Spiele & Automatik"
                    hint: "Erkennung & Hotkeys"
                    selected: stack.currentIndex === 2
                    onClicked: stack.currentIndex = 2
                }

                Rectangle {
                    id: activateButton
                    Layout.fillWidth: true
                    Layout.topMargin: 16
                    implicitHeight: 48
                    radius: Theme.radiusSmall
                    property bool crosshairActive: config.overlayEnabled
                    color: crosshairActive
                           ? (activateHover.hovered ? "#35201D" : "#2A1A18")
                           : (activateHover.hovered ? "#173823" : "#122A1B")
                    border.width: 1
                    border.color: crosshairActive ? Theme.danger : Theme.success
                    Behavior on color { ColorAnimation { duration: 130 } }

                    RowLayout {
                        anchors.centerIn: parent
                        spacing: 9

                        Text {
                            text: "✛"
                            color: parent.parent.crosshairActive ? Theme.danger : Theme.success
                            font.family: Theme.fontFamily
                            font.pixelSize: 15
                        }
                        Text {
                            text: parent.parent.crosshairActive
                                  ? "Crosshair deaktivieren"
                                  : "Crosshair aktivieren"
                            color: Theme.text
                            font.family: Theme.fontFamily
                            font.pixelSize: 12
                            font.weight: Font.DemiBold
                        }
                    }

                    HoverHandler { id: activateHover }
                    TapHandler { onTapped: activateButton.clicked() }

                    signal clicked()
                    onClicked: {
                        if (config.overlayEnabled) {
                            config.overlayEnabled = false;
                        } else {
                            config.autoMode = false;
                            config.paused = false;
                            config.overlayEnabled = true;
                        }
                    }
                }

                Item { Layout.fillHeight: true }

                Rectangle {
                    Layout.fillWidth: true
                    implicitHeight: 58
                    radius: Theme.radiusSmall
                    color: Theme.card
                    border.width: 1
                    border.color: Theme.border

                    RowLayout {
                        anchors.fill: parent
                        anchors.margins: 10
                        spacing: 9

                        Rectangle {
                            width: 8
                            height: 8
                            radius: 4
                            color: config.paused ? Theme.textFaint
                                   : (app.overlayVisible ? Theme.success : Theme.warning)
                        }

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 1

                            Text {
                                text: app.statusText
                                color: Theme.text
                                font.family: Theme.fontFamily
                                font.pixelSize: 11
                                font.weight: Font.Medium
                                elide: Text.ElideRight
                                Layout.fillWidth: true
                            }
                            Text {
                                text: config.activeProfile.name
                                color: Theme.textFaint
                                font.family: Theme.fontFamily
                                font.pixelSize: 10
                                elide: Text.ElideRight
                                Layout.fillWidth: true
                            }
                        }
                    }
                }

                RowLayout {
                    Layout.fillWidth: true
                    Layout.topMargin: 6
                    spacing: 7

                    KeyCap { label: app.shortcutText }
                    Text {
                        text: "Einstellungen"
                        color: Theme.textFaint
                        font.family: Theme.fontFamily
                        font.pixelSize: 10
                    }
                    Item { Layout.fillWidth: true }
                    Text {
                        text: "v" + app.version
                        color: Theme.textFaint
                        font.family: Theme.monoFamily
                        font.pixelSize: 9
                    }
                }
            }
        }

        Rectangle {
            Layout.preferredWidth: 1
            Layout.fillHeight: true
            color: Theme.border
        }

        StackLayout {
            id: stack

            Layout.fillWidth: true
            Layout.fillHeight: true
            currentIndex: 0

            DesignerPage {
                onOpenPresets: stack.currentIndex = 1
            }

            PresetsPage {
                onEditRequested: stack.currentIndex = 0
            }

            GamesPage {
            }
        }
    }
}
