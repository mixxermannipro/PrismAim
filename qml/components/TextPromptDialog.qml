import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import PrismAim

Dialog {
    id: root

    property string titleText: "Eingabe"
    property string label: ""
    property string initialText: ""
    property string placeholder: ""
    signal submitted(string text)

    modal: true
    width: 420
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
            visible: root.label !== ""
            text: root.label
            color: Theme.textDim
            font.family: Theme.fontFamily
            font.pixelSize: 12
        }

        TextField {
            id: input

            Layout.fillWidth: true
            implicitHeight: 36
            placeholderText: root.placeholder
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
                border.color: input.activeFocus ? Theme.accent : Theme.glassBorder
                Behavior on border.color {
                    ColorAnimation {
                        duration: Theme.animFast
                        easing.type: Easing.OutCubic
                    }
                }
            }

            onAccepted: {
                root.submitted(text);
                root.accept();
            }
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
            text: "Übernehmen"
            primary: true
            onClicked: {
                root.submitted(input.text);
                root.accept();
            }
        }
    }

    onOpened: {
        input.text = root.initialText;
        input.forceActiveFocus();
        input.selectAll();
    }
}
