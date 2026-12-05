import QtQuick
import PrismAim

Rectangle {
    id: root

    property string label: "F2"

    implicitWidth: keyText.implicitWidth + 14
    implicitHeight: 22
    radius: Theme.radiusTiny - 2
    color: Qt.rgba(1, 1, 1, 0.06)
    border.width: 1
    border.color: Theme.glassBorder

    Text {
        id: keyText
        anchors.centerIn: parent
        text: root.label
        color: Theme.textDim
        font.family: Theme.monoFamily
        font.pixelSize: 10
        font.weight: Font.DemiBold
    }
}