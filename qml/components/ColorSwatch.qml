import QtQuick
import PrismAim

Rectangle {
    id: root

    property color swatchColor: "#FFFFFF"
    property bool selected: false
    signal clicked()

    implicitWidth: 24
    implicitHeight: 24
    radius: 12
    color: swatchColor
    border.width: selected ? 2 : 1
    border.color: selected ? "#FFFFFF" : "#66000000"

    Rectangle {
        anchors.fill: parent
        anchors.margins: -4
        radius: width / 2
        color: "transparent"
        border.width: 1
        border.color: Theme.accent
        visible: root.selected
    }

    TapHandler { onTapped: root.clicked() }
}
