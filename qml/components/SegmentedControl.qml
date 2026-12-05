import QtQuick
import PrismAim

Rectangle {
    id: root

    property var model: []
    property int currentIndex: 0
    signal activated(int index)

    implicitWidth: Math.max(120, model.length * 74)
    implicitHeight: 32
    radius: Theme.radiusSmall
    color: Qt.rgba(1, 1, 1, 0.045)
    border.width: 1
    border.color: Theme.glassBorder

    // Sliding selection indicator – the buttery signature of this control.
    Rectangle {
        id: indicator
        y: 3
        height: parent.height - 6
        radius: Theme.radiusTiny - 2
        color: Theme.accent
        width: (parent.width - 6 - (root.model.length - 1) * 2) / Math.max(1, root.model.length)
        x: 3 + root.currentIndex * (width + 2)
        Behavior on x {
            NumberAnimation {
                duration: Theme.animMedium
                easing.type: Easing.OutCubic
            }
        }
        Behavior on width {
            NumberAnimation {
                duration: Theme.animMedium
                easing.type: Easing.OutCubic
            }
        }
    }

    Row {
        id: row
        anchors.fill: parent
        anchors.margins: 3
        spacing: 2

        Repeater {
            model: root.model

            Rectangle {
                required property int index
                required property var modelData

                width: (row.width - (root.model.length - 1) * 2) / Math.max(1, root.model.length)
                height: row.height
                radius: Theme.radiusTiny - 2
                color: "transparent"

                Text {
                    anchors.centerIn: parent
                    text: modelData
                    color: index === root.currentIndex ? "#FFFFFF" : Theme.textDim
                    font.family: Theme.fontFamily
                    font.pixelSize: 11
                    font.weight: index === root.currentIndex ? Font.DemiBold : Font.Normal
                    Behavior on color {
                        ColorAnimation {
                            duration: Theme.animFast
                            easing.type: Easing.OutCubic
                        }
                    }
                }

                TapHandler {
                    onTapped: root.activated(index)
                }
            }
        }
    }
}