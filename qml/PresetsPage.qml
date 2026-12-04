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
                title: "Profi-Presets"
                subtitle: "Zwölf e-sportliche Vorlagen. Jede ist ein normales Profil und bleibt voll editierbar."

                AppButton {
                    text: "Presets wiederherstellen"
                    onClicked: config.restorePresets()
                }
                AppButton {
                    text: "Neues Profil"
                    glyph: "+"
                    primary: true
                    onClicked: config.createProfile("Eigenes Crosshair")
                }
            }

            GridLayout {
                Layout.fillWidth: true
                columns: 3
                columnSpacing: 14
                rowSpacing: 14

                Repeater {
                    model: page.presetProfiles

                    delegate: Rectangle {
                        id: card

                        required property var modelData

                        Layout.fillWidth: true
                        Layout.preferredHeight: 248
                        radius: Theme.radius
                        color: Theme.card
                        border.width: 1
                        border.color: config.activeProfileId === modelData.id ? Theme.accent : Theme.border

                        ColumnLayout {
                            anchors.fill: parent
                            anchors.margins: 14
                            spacing: 9

                            Rectangle {
                                Layout.fillWidth: true
                                Layout.preferredHeight: 108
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
                            }

                            Item { Layout.fillHeight: true }

                            RowLayout {
                                Layout.fillWidth: true
                                spacing: 6

                                AppButton {
                                    text: config.activeProfileId === card.modelData.id ? "Aktiv" : "Anwenden"
                                    primary: config.activeProfileId === card.modelData.id
                                    compact: true
                                    Layout.fillWidth: true
                                    onClicked: config.selectProfile(card.modelData.id)
                                }
                                AppButton {
                                    text: "Bearbeiten"
                                    compact: true
                                    Layout.fillWidth: true
                                    onClicked: {
                                        config.selectProfile(card.modelData.id);
                                        page.editRequested();
                                    }
                                }
                            }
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
                        color: customHover.hovered ? Theme.cardHover : Theme.bgElevated
                        border.width: 1
                        border.color: config.activeProfileId === modelData.id ? Theme.accent : Theme.border

                        RowLayout {
                            anchors.fill: parent
                            anchors.leftMargin: 12
                            anchors.rightMargin: 10
                            spacing: 12

                            Rectangle {
                                width: 34
                                height: 34
                                radius: 8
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
                                text: "Anwenden"
                                compact: true
                                onClicked: config.selectProfile(customRow.modelData.id)
                            }
                            AppButton {
                                text: "Bearbeiten"
                                compact: true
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
                    }
                }
            }

            Item { Layout.preferredHeight: 8 }
        }
    }
}
