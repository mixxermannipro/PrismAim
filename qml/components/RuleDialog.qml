import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import PrismAim

Dialog {
    id: root

    property string titleText: "Spielregel"
    property string initialGameName: ""
    property string initialPattern: ""
    property string initialProfileId: ""
    property bool editMode: false

    signal submitted(string gameName, string pattern, string profileId)

    modal: true
    width: 500
    padding: 20
    anchors.centerIn: Overlay.overlay
    closePolicy: Popup.CloseOnEscape

    enter: Transition {
        ParallelAnimation {
            NumberAnimation {
                property: "opacity"
                from: 0
                to: 1
                duration: Theme.animFast
                easing.type: Easing.OutCubic
            }
            NumberAnimation {
                property: "scale"
                from: 0.96
                to: 1
                duration: Theme.animMedium
                easing.type: Easing.OutCubic
            }
        }
    }
    exit: Transition {
        ParallelAnimation {
            NumberAnimation {
                property: "opacity"
                from: 1
                to: 0
                duration: Theme.animFast
                easing.type: Easing.OutCubic
            }
            NumberAnimation {
                property: "scale"
                from: 1
                to: 0.96
                duration: Theme.animFast
                easing.type: Easing.OutCubic
            }
        }
    }

    background: GlassSurface {
        glassColor: "#F01C1C22"
        sheenRatio: 0.22
    }

    contentItem: ColumnLayout {
        spacing: 12

        Text {
            text: root.titleText
            color: Theme.text
            font.family: Theme.fontFamily
            font.pixelSize: 17
            font.weight: Font.DemiBold
        }

        Text {
            text: "Name des Spiels"
            color: Theme.textDim
            font.family: Theme.fontFamily
            font.pixelSize: 11
        }
        TextField {
            id: gameField

            Layout.fillWidth: true
            implicitHeight: 36
            placeholderText: "z. B. Fortnite"
            color: Theme.text
            placeholderTextColor: Theme.textFaint
            selectionColor: Theme.accent
            selectedTextColor: "#FFFFFF"
            font.family: Theme.fontFamily
            font.pixelSize: 13
            leftPadding: 12
            rightPadding: 12
            background: Rectangle {
                radius: Theme.radiusSmall
                color: Qt.rgba(1, 1, 1, 0.05)
                border.width: 1
                border.color: gameField.activeFocus ? Theme.accent : Theme.glassBorder
                Behavior on border.color {
                    ColorAnimation {
                        duration: Theme.animFast
                        easing.type: Easing.OutCubic
                    }
                }
            }
        }

        Text {
            text: "Prozess-Muster (Teilstring, Alternativen mit | trennen)"
            color: Theme.textDim
            font.family: Theme.fontFamily
            font.pixelSize: 11
        }
        TextField {
            id: patternField

            Layout.fillWidth: true
            implicitHeight: 36
            placeholderText: "z. B. FortniteClient-Win64-Shipping"
            color: Theme.text
            placeholderTextColor: Theme.textFaint
            selectionColor: Theme.accent
            selectedTextColor: "#FFFFFF"
            font.family: Theme.monoFamily
            font.pixelSize: 12
            leftPadding: 12
            rightPadding: 12
            background: Rectangle {
                radius: Theme.radiusSmall
                color: Qt.rgba(1, 1, 1, 0.05)
                border.width: 1
                border.color: patternField.activeFocus ? Theme.accent : Theme.glassBorder
                Behavior on border.color {
                    ColorAnimation {
                        duration: Theme.animFast
                        easing.type: Easing.OutCubic
                    }
                }
            }
        }

        Text {
            text: "Crosshair-Profil"
            color: Theme.textDim
            font.family: Theme.fontFamily
            font.pixelSize: 11
        }
        ProfileComboBox {
            id: profileBox

            Layout.fillWidth: true
            profilesModel: config.profiles
            currentProfileId: root.initialProfileId
            onProfileSelected: (id) => root.initialProfileId = id
        }
    }

    footer: RowLayout {
        spacing: 8

        Item { Layout.fillWidth: true }

        AppButton {
            text: "Abbrechen"
            onClicked: root.reject()
        }

        AppButton {
            text: root.editMode ? "Speichern" : "Hinzufügen"
            primary: true
            onClicked: {
                if (gameField.text.trim() === "" || patternField.text.trim().length < 2)
                    return;
                root.submitted(gameField.text.trim(), patternField.text.trim(), root.initialProfileId);
                root.accept();
            }
        }
    }

    onOpened: {
        gameField.text = root.initialGameName;
        patternField.text = root.initialPattern;
        gameField.forceActiveFocus();
    }
}
