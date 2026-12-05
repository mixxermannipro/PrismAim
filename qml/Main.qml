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
        implicitHeight: 50
        radius: Theme.radiusSmall
        color: nav.selected ? Qt.rgba(1, 1, 1, 0.07)
                            : (navHover.hovered ? Qt.rgba(1, 1, 1, 0.04) : "transparent")
        Behavior on color {
            ColorAnimation {
                duration: Theme.animFast
                easing.type: Easing.OutCubic
            }
        }

        // Accent pill that grows into place when selected.
        Rectangle {
            anchors.left: parent.left
            anchors.verticalCenter: parent.verticalCenter
            width: 3
            height: nav.selected ? 22 : 0
            radius: 1.5
            color: Theme.accent
            Behavior on height {
                NumberAnimation {
                    duration: Theme.animMedium
                    easing.type: Easing.OutCubic
                }
            }
        }

        RowLayout {
            anchors.fill: parent
            anchors.leftMargin: 14
            anchors.rightMargin: 10
            spacing: 10

            Text {
                text: nav.glyph
                color: nav.selected ? Theme.accent : Theme.textDim
                font.family: Theme.fontFamily
                font.pixelSize: 15
                horizontalAlignment: Text.AlignHCenter
                Layout.preferredWidth: 18
                Behavior on color {
                    ColorAnimation {
                        duration: Theme.animFast
                        easing.type: Easing.OutCubic
                    }
                }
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
                    Behavior on color {
                        ColorAnimation {
                            duration: Theme.animFast
                            easing.type: Easing.OutCubic
                        }
                    }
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

        // ----------------------------------------------------------------
        // Sidebar – calm glass panel
        // ----------------------------------------------------------------
        Rectangle {
            Layout.preferredWidth: 244
            Layout.fillHeight: true
            color: "#151519"

            ColumnLayout {
                anchors.fill: parent
                anchors.margins: 16
                spacing: 6

                RowLayout {
                    Layout.fillWidth: true
                    Layout.bottomMargin: 20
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
                    glyph: "◈"
                    label: "Crosshairs"
                    hint: "Presets auswählen"
                    selected: stack.currentIndex === 0
                    onClicked: stack.currentIndex = 0
                }
                NavItem {
                    glyph: "✛"
                    label: "Designer"
                    hint: "Form, Farbe & Position"
                    selected: stack.currentIndex === 1
                    onClicked: stack.currentIndex = 1
                }
                NavItem {
                    glyph: "▤"
                    label: "Spiele & Automatik"
                    hint: "Erkennung & Regeln"
                    selected: stack.currentIndex === 2
                    onClicked: stack.currentIndex = 2
                }
                NavItem {
                    glyph: "⚙"
                    label: "Einstellungen"
                    hint: "Schalter, Hotkeys, Daten"
                    selected: stack.currentIndex === 3
                    onClicked: stack.currentIndex = 3
                }

                // --------------------------------------------------------
                // Activate / deactivate – the main action, glass styled
                // --------------------------------------------------------
                Rectangle {
                    id: activateButton
                    Layout.fillWidth: true
                    Layout.topMargin: 18
                    implicitHeight: 48
                    radius: Theme.radiusSmall
                    property bool crosshairActive: config.overlayEnabled
                    color: crosshairActive
                           ? (activateHover.pressed ? "#3A2220"
                                                    : (activateHover.hovered ? "#33201D" : "#2A1A18"))
                           : (activateHover.pressed ? "#1A3D27"
                                                    : (activateHover.hovered ? "#163423" : "#122A1B"))
                    border.width: 1
                    border.color: crosshairActive ? "#66FF453A" : "#6630D158"
                    scale: activateHover.pressed ? 0.97 : 1.0
                    Behavior on color {
                        ColorAnimation {
                            duration: Theme.animFast
                            easing.type: Easing.OutCubic
                        }
                    }
                    Behavior on scale {
                        NumberAnimation {
                            duration: Theme.animFast
                            easing.type: Easing.OutCubic
                        }
                    }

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

                // Status card – glass
                Rectangle {
                    Layout.fillWidth: true
                    implicitHeight: 58
                    radius: Theme.radiusSmall
                    color: Qt.rgba(1, 1, 1, 0.05)
                    border.width: 1
                    border.color: Theme.glassBorder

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
                            Behavior on color {
                                ColorAnimation {
                                    duration: Theme.animFast
                                    easing.type: Easing.OutCubic
                                }
                            }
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
            color: Theme.glassBorder
        }

        // ----------------------------------------------------------------
        // Pages – Crosshairs (home), Designer, Spiele & Automatik, Einstellungen.
        // Butterweicher Wechsel: sanftes Ein-/Ausblenden plus dezente
        // Skalierung, keine hartes Umschalten.
        // ----------------------------------------------------------------
        StackLayout {
            id: stack

            objectName: "pageStack"
            Layout.fillWidth: true
            Layout.fillHeight: true
            currentIndex: 0

            PresetsPage {
                id: presetsPage
                opacity: stack.currentIndex === 0 ? 1 : 0
                scale: stack.currentIndex === 0 ? 1 : 0.985
                visible: opacity > 0.01
                Behavior on opacity {
                    NumberAnimation {
                        duration: Theme.animMedium
                        easing.type: Easing.OutCubic
                    }
                }
                Behavior on scale {
                    NumberAnimation {
                        duration: Theme.animMedium
                        easing.type: Easing.OutCubic
                    }
                }
                onEditRequested: stack.currentIndex = 1
            }

            DesignerPage {
                id: designerPage
                opacity: stack.currentIndex === 1 ? 1 : 0
                scale: stack.currentIndex === 1 ? 1 : 0.985
                visible: opacity > 0.01
                Behavior on opacity {
                    NumberAnimation {
                        duration: Theme.animMedium
                        easing.type: Easing.OutCubic
                    }
                }
                Behavior on scale {
                    NumberAnimation {
                        duration: Theme.animMedium
                        easing.type: Easing.OutCubic
                    }
                }
                onOpenPresets: stack.currentIndex = 0
            }

            GamesPage {
                id: gamesPage
                opacity: stack.currentIndex === 2 ? 1 : 0
                scale: stack.currentIndex === 2 ? 1 : 0.985
                visible: opacity > 0.01
                Behavior on opacity {
                    NumberAnimation {
                        duration: Theme.animMedium
                        easing.type: Easing.OutCubic
                    }
                }
                Behavior on scale {
                    NumberAnimation {
                        duration: Theme.animMedium
                        easing.type: Easing.OutCubic
                    }
                }
            }

            SettingsPage {
                id: settingsPage
                opacity: stack.currentIndex === 3 ? 1 : 0
                scale: stack.currentIndex === 3 ? 1 : 0.985
                visible: opacity > 0.01
                Behavior on opacity {
                    NumberAnimation {
                        duration: Theme.animMedium
                        easing.type: Easing.OutCubic
                    }
                }
                Behavior on scale {
                    NumberAnimation {
                        duration: Theme.animMedium
                        easing.type: Easing.OutCubic
                    }
                }
            }
        }
    }
}