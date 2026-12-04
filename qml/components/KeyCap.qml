import QtQuick
import PrismAim

Rectangle {
    id: root

    property string label: "F2"

    implicitWidth: keyText.implicitWidth + 14
    implicitHeight: 22
    radius: 5
    color: Theme.bgElevated
    border.width: 1
    border.color: Theme.borderStrong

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
