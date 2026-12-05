import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import PrismAim

Item {
    id: page

    signal editRequested()

    property var presetProfiles: {
        const result = [];
        const list = config.profiles;
        for (let i = 0; i < list.length; ++i) {
            if (list[i].isPreset)
                result.push(list[i]);
        }
        return result;
    }

    property var customProfiles: {
        const result = [];
        const list = config.profiles;
        for (let i = 0; i < list.length; ++i) {
            if (!list[i].isPreset)
                result.push(list[i]);
        }
        return result;
    }

    // ------------------------------------------------------------
    // Game filters – "Alle" plus one chip per game found in the
    // preset list.  The active filter is kept stable when presets
    // change (e.g. after a sync) as long as the game still exists.
    // ------------------------------------------------------------
    property string activeFilter: "Alle"

    property var gameFilters: {
        const games = ["Alle"];
        const list = config.profiles;
        for (let i = 0; i < list.length; ++i) {
            if (!list[i].isPreset)
                continue;
            const game = list[i].game;
            if (game && games.indexOf(game) < 0)
                games.push(game);
        }
        return games;
    }

    property var filteredPresets: {
        if (page.activeFilter === "Alle")
            return page.presetProfiles;
        const result = [];
        const list = page.presetProfiles;
        for (let i = 0; i < list.length; ++i) {
            if (list[i].game === page.activeFilter)
                result.push(list[i]);
        }
        return result;
    }

    onGameFiltersChanged: {
        if (gameFilters.indexOf(activeFilter) < 0)
            activeFilter = "Alle";
    }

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

            x: 32
            y: 28
            width: flick.width - 64
            spacing: 18

            PageHeader {
                title: "Crosshairs"
                subtitle: "Nach Spiel gefiltert. Klick wählt das Crosshair aus, „Bearbeiten“ öffnet den Designer."

                AppButton {
                    text: "Neues Profil"
                    glyph: "+"
                    primary: true
                    onClicked: config.createProfile("Eigenes Crosshair")
                }
            }

            // --------------------------------------------------------
            // Filter chips – one per game, butter-smooth selection
            // --------------------------------------------------------
            RowLayout {
                Layout.fillWidth: true
                spacing: 8

                Repeater {
                    model: page.gameFilters

                    delegate: Rectangle {
                        id: chip

                        required property string modelData
                        readonly property bool selected: page.activeFilter === modelData

                        implicitWidth: chipLabel.implicitWidth + 26
                        implicitHeight: 30
                        radius: 15
                        color: chip.selected ? Theme.accentSoft
                             : (chipHover.pressed ? Qt.rgba(1, 1, 1, 0.03)
                              : (chipHover.hovered ? Qt.rgba(1, 1, 1, 0.09)
                                                   : Qt.rgba(1, 1, 1, 0.05)))
                        border.width: 1
                        border.color: chip.selected ? Theme.accent : Theme.glassBorder
                        scale: chipHover.pressed ? 0.96 : 1.0

                        Behavior on color {
                            ColorAnimation {
                                duration: Theme.animFast
                                easing.type: Easing.OutCubic
                            }
                        }
                        Behavior on border.color {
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

                        Text {
                            id: chipLabel
                            anchors.centerIn: parent
                            text: chip.modelData
                            color: chip.selected ? Theme.accent : Theme.textDim
                            font.family: Theme.fontFamily
                            font.pixelSize: 11
                            font.weight: chip.selected ? Font.DemiBold : Font.Medium
                            Behavior on color {
                                ColorAnimation {
                                    duration: Theme.animFast
                                    easing.type: Easing.OutCubic
                                }
                            }
                        }

                        HoverHandler { id: chipHover }
                        TapHandler {
                            onTapped: page.activeFilter = chip.modelData
                        }
                    }
                }

                Item { Layout.fillWidth: true }

                Text {
                    text: page.filteredPresets.length + " Crosshairs"
                    color: Theme.textFaint
                    font.family: Theme.monoFamily
                    font.pixelSize: 10
                }
            }

            GridLayout {
                Layout.fillWidth: true
                columns: 3
                columnSpacing: 14
                rowSpacing: 14

                Repeater {
                    model: page.filteredPresets

                    delegate: Rectangle {
                        id: card

                        required property var modelData
                        property bool isActive: config.activeProfileId === modelData.id

                        Layout.fillWidth: true
                        Layout.preferredHeight: 252
                        // Staggered fade-in when the filter changes: every
                        // delegate starts invisible and fades in with a small
                        // delay per card, capped so big lists stay snappy.
                        opacity: 0

                        Behavior on opacity {
                            NumberAnimation {
                                duration: Theme.animMedium
                                easing.type: Easing.OutCubic
                            }
                        }

                        Timer {
                            interval: Math.min(card.Index, 9) * 35
                            repeat: false
                            running: true
                            onTriggered: card.opacity = 1
                        }
                        radius: Theme.radius
                        color: cardHover.pressed ? Qt.rgba(1, 1, 1, 0.03)
                             : (cardHover.hovered ? Qt.rgba(1, 1, 1, 0.075)
                                                  : Qt.rgba(1, 1, 1, 0.045))
                        border.width: 1
                        border.color: card.isActive ? Theme.accent
                                      : (cardHover.hovered ? Theme.borderStrong : Theme.glassBorder)
                        scale: cardHover.pressed ? 0.99 : (cardHover.hovered ? 1.01 : 1.0)

                        Behavior on color {
                            ColorAnimation {
                                duration: Theme.animFast
                                easing.type: Easing.OutCubic
                            }
                        }
                        Behavior on border.color {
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

                        ColumnLayout {
                            anchors.fill: parent
                            anchors.margins: 14
                            spacing: 9

                            Rectangle {
                                Layout.fillWidth: true
                                Layout.preferredHeight: 112
                                radius: Theme.radiusSmall
                                clip: true

                                Rectangle {
                                    anchors.fill: parent
                                    gradient: Gradient {
                                        GradientStop { position: 0.0; color: "#1E1E24" }
                                        GradientStop { position: 1.0; color: "#0C0C10" }
                                    }
                                }

                                Rectangle {
                                    anchors.centerIn: parent
                                    width: 62
                                    height: 1
                                    color: "#22FFFFFF"
                                }
                                Rectangle {
                                    anchors.centerIn: parent
                                    width: 1
                                    height: 62
                                    color: "#22FFFFFF"
                                }

                                CrosshairItem {
                                    anchors.centerIn: parent
                                    profile: card.modelData
                                    scale: 2.0
                                }

                                Rectangle {
                                    anchors.left: parent.left
                                    anchors.top: parent.top
                                    anchors.margins: 8
                                    implicitWidth: gameLabel.implicitWidth + 12
                                    implicitHeight: 18
                                    radius: 5
                                    color: "#66000000"

                                    Text {
                                        id: gameLabel
                                        anchors.centerIn: parent
                                        text: card.modelData.game
                                        color: "#C8C8D0"
                                        font.family: Theme.monoFamily
                                        font.pixelSize: 9
                                    }
                                }

                                // Active check badge
                                Rectangle {
                                    anchors.right: parent.right
                                    anchors.top: parent.top
                                    anchors.margins: 8
                                    width: 20
                                    height: 20
                                    radius: 10
                                    color: Theme.accent
                                    opacity: card.isActive ? 1 : 0
                                    scale: card.isActive ? 1 : 0.6
                                    visible: opacity > 0.01
                                    Behavior on opacity {
                                        NumberAnimation {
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

                                    Text {
                                        anchors.centerIn: parent
                                        text: "✓"
                                        color: "#FFFFFF"
                                        font.family: Theme.fontFamily
                                        font.pixelSize: 11
                                        font.weight: Font.DemiBold
                                    }
                                }
                            }

                            Text {
                                text: card.modelData.name
                                color: Theme.text
                                font.family: Theme.fontFamily
                                font.pixelSize: 13
                                font.weight: Font.DemiBold
                                elide: Text.ElideRight
                                Layout.fillWidth: true
                            }

                            RowLayout {
                                Layout.fillWidth: true
                                spacing: 6

                                Rectangle {
                                    width: 8
                                    height: 8
                                    radius: 4
                                    color: card.modelData.color
                                    border.width: 1
                                    border.color: "#33FFFFFF"
                                }

                                Text {
                                    text: card.modelData.lengthX + "px · " + card.modelData.thickness
                                          + "px · Gap " + card.modelData.gap
                                    color: Theme.textFaint
                                    font.family: Theme.monoFamily
                                    font.pixelSize: 9
                                }

                                Item { Layout.fillWidth: true }

                                Text {
                                    visible: card.isActive
                                    text: "aktiv"
                                    color: Theme.accent
                                    font.family: Theme.fontFamily
                                    font.pixelSize: 9
                                    font.weight: Font.DemiBold
                                }
                            }

                            Item { Layout.fillHeight: true }

                            AppButton {
                                text: "Bearbeiten"
                                compact: true
                                subtle: true
                                Layout.fillWidth: true
                                onClicked: {
                                    config.selectProfile(card.modelData.id);
                                    page.editRequested();
                                }
                            }
                        }

                        HoverHandler { id: cardHover }
                        TapHandler {
                            onTapped: config.selectProfile(card.modelData.id)
                        }
                    }
                }
            }

            SectionCard {
                title: "Eigene Crosshairs"
                subtitle: "Deine eigenen Profile, unabhängig von den Vorlagen."

                Text {
                    visible: page.customProfiles.length === 0
                    text: "Noch kein eigenes Profil. Dupliziere ein Preset oder erstelle ein neues Crosshair."
                    color: Theme.textFaint
                    font.family: Theme.fontFamily
                    font.pixelSize: 12
                    wrapMode: Text.WordWrap
                    Layout.fillWidth: true
                }

                Repeater {
                    model: page.customProfiles

                    delegate: Rectangle {
                        id: customRow

                        required property var modelData

                        Layout.fillWidth: true
                        implicitHeight: 58
                        radius: Theme.radiusSmall
                        color: customHover.hovered ? Qt.rgba(1, 1, 1, 0.06)
                                                   : Qt.rgba(1, 1, 1, 0.03)
                        border.width: 1
                        border.color: config.activeProfileId === modelData.id ? Theme.accent : Theme.glassBorder
                        Behavior on color {
                            ColorAnimation {
                                duration: Theme.animFast
                                easing.type: Easing.OutCubic
                            }
                        }

                        RowLayout {
                            anchors.fill: parent
                            anchors.leftMargin: 12
                            anchors.rightMargin: 10
                            spacing: 12

                            Rectangle {
                                width: 34
                                height: 34
                                radius: Theme.radiusTiny
                                color: Theme.bg

                                CrosshairItem {
                                    anchors.centerIn: parent
                                    profile: customRow.modelData
                                }
                            }

                            ColumnLayout {
                                Layout.fillWidth: true
                                spacing: 1

                                Text {
                                    text: customRow.modelData.name
                                    color: Theme.text
                                    font.family: Theme.fontFamily
                                    font.pixelSize: 12
                                    font.weight: Font.Medium
                                    elide: Text.ElideRight
                                    Layout.fillWidth: true
                                }
                                Text {
                                    text: customRow.modelData.color + "  ·  "
                                          + customRow.modelData.lengthX + "px"
                                    color: Theme.textFaint
                                    font.family: Theme.monoFamily
                                    font.pixelSize: 9
                                }
                            }

                            AppButton {
                                text: "Bearbeiten"
                                compact: true
                                subtle: true
                                onClicked: {
                                    config.selectProfile(customRow.modelData.id);
                                    page.editRequested();
                                }
                            }
                            IconButton {
                                glyph: "✕"
                                onClicked: config.deleteProfile(customRow.modelData.id)
                            }
                        }

                        HoverHandler { id: customHover }
                        TapHandler {
                            onTapped: config.selectProfile(customRow.modelData.id)
                        }
                    }
                }
            }

            Item { Layout.preferredHeight: 8 }
        }
    }
}