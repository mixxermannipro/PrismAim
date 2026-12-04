import QtQuick
import PrismAim

Rectangle {
    id: root

    property var model: []
    property int currentIndex: 0
    signal activated(int index)

    implicitWidth: Math.max(120, model.length * 74)
    implicitHeight: 30
    radius: Theme.radiusTiny
    color: Theme.bgElevated
    border.width: 1
    border.color: Theme.border

    Row {
        id: row
        anchors.fill: parent
        anchors.margins: 2
        spacing: 2

        Repeater {
            model: root.model

            Rectangle {
                required property int index
                required property var modelData

                width: (row.width - (root.model.length - 1) * 2) / Math.max(1, root.model.length)
                height: row.height
                radius: Theme.radiusTiny - 2
                color: index === root.currentIndex ? Theme.accent : "transparent"
                Behavior on color { ColorAnimation { duration: 130 } }

                Text {
                    anchors.centerIn: parent
                    text: modelData
                    color: index === root.currentIndex ? "#FFFFFF" : Theme.textDim
                    font.family: Theme.fontFamily
                    font.pixelSize: 11
                    font.weight: index === root.currentIndex ? Font.DemiBold : Font.Normal
                }

                TapHandler {
                    onTapped: root.activated(index)
                }
            }
        }
    }
}
