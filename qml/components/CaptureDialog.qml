import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import PrismAim

Dialog {
    id: root

    property var processes: []
    property string selectedProfileId: ""

    signal processChosen(int pid)

    modal: true
    width: 640
    height: 580
    padding: 20
    anchors.centerIn: Overlay.overlay
    closePolicy: Popup.CloseOnEscape

    background: Rectangle {
        color: Theme.bgElevated
        radius: Theme.radius
        border.width: 1
        border.color: Theme.border
    }

    contentItem: ColumnLayout {
        spacing: 12

        RowLayout {
            Layout.fillWidth: true

            ColumnLayout {
                Layout.fillWidth: true
                spacing: 2

                Text {
                    text: "Laufendes Spiel erfassen"
                    color: Theme.text
                    font.family: Theme.fontFamily
                    font.pixelSize: 17
                    font.weight: Font.DemiBold
                }
                Text {
                    text: "Wähle den Spielprozess. PrismAim legt daraus eine Regel an."
                    color: Theme.textDim
                    font.family: Theme.fontFamily
                    font.pixelSize: 11
                }
            }

            IconButton {
                glyph: "✕"
                onClicked: root.close()
            }
        }

        TextField {
            id: search

            Layout.fillWidth: true
            implicitHeight: 36
            placeholderText: "Prozesse durchsuchen …"
            color: Theme.text
            placeholderTextColor: Theme.textFaint
            selectionColor: Theme.accent
            selectedTextColor: "#FFFFFF"
            font.family: Theme.fontFamily
            font.pixelSize: 12
            leftPadding: 12
            rightPadding: 12

            background: Rectangle {
                radius: Theme.radiusTiny
                color: Theme.bg
                border.width: 1
                border.color: search.activeFocus ? Theme.accent : Theme.border
            }
        }

        Rectangle {
            Layout.fillWidth: true
            Layout.fillHeight: true
            radius: Theme.radiusSmall
            color: Theme.bg
            border.width: 1
            border.color: Theme.border
            clip: true

            ListView {
                id: list

                anchors.fill: parent
                anchors.margins: 6
                clip: true
                spacing: 2

                model: {
                    const query = search.text.trim().toLowerCase();
                    if (query === "")
                        return root.processes;
                    return root.processes.filter((process) => {
                        const haystack = (process.name + " " + process.exe + " " + process.cmdline).toLowerCase();
                        return haystack.indexOf(query) >= 0;
                    });
                }

                delegate: Rectangle {
                    id: row

                    required property var modelData

                    width: ListView.view ? ListView.view.width : 0
                    height: 48
                    radius: Theme.radiusTiny
                    color: rowHover.hovered ? Theme.cardHover : "transparent"

                    RowLayout {
                        anchors.fill: parent
                        anchors.leftMargin: 10
                        anchors.rightMargin: 8
                        spacing: 10

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 1

                            Text {
                                text: row.modelData.name
                                color: Theme.text
                                font.family: Theme.fontFamily
                                font.pixelSize: 12
                                font.weight: Font.Medium
                            }
                            Text {
                                text: (row.modelData.exe || row.modelData.pattern) + "  ·  PID " + row.modelData.pid
                                color: Theme.textFaint
                                font.family: Theme.monoFamily
                                font.pixelSize: 10
                                elide: Text.ElideRight
                                Layout.fillWidth: true
                            }
                        }

                        AppButton {
                            text: "Hinzufügen"
                            compact: true
                            onClicked: root.processChosen(row.modelData.pid)
                        }
                    }

                    HoverHandler { id: rowHover }
                }

                Text {
                    anchors.centerIn: parent
                    visible: list.count === 0
                    text: "Keine passenden Prozesse gefunden."
                    color: Theme.textFaint
                    font.family: Theme.fontFamily
                    font.pixelSize: 12
                }
            }
        }

        RowLayout {
            Layout.fillWidth: true
            spacing: 10

            Text {
                text: "Profil für die neue Regel"
                color: Theme.textDim
                font.family: Theme.fontFamily
                font.pixelSize: 11
            }

            ProfileComboBox {
                Layout.preferredWidth: 260
                profilesModel: config.profiles
                currentProfileId: root.selectedProfileId
                onProfileSelected: (id) => root.selectedProfileId = id
            }

            Item { Layout.fillWidth: true }

            AppButton {
                text: "Schließen"
                onClicked: root.close()
            }
        }
    }

    onOpened: {
        search.text = "";
        processes = app.listProcesses();
        if (root.selectedProfileId === "")
            root.selectedProfileId = config.activeProfileId;
    }
}
