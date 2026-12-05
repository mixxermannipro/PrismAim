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
    scale: swatchHover.pressed ? 0.92 : (swatchHover.hovered ? 1.12 : 1.0)

    Behavior on scale {
        NumberAnimation {
            duration: Theme.animFast
            easing.type: Easing.OutCubic
        }
    }

    Rectangle {
        anchors.fill: parent
        anchors.margins: -4
        radius: width / 2
        color: "transparent"
        border.width: 1
        border.color: Theme.accent
        opacity: root.selected ? 1 : 0
        visible: opacity > 0.01
        Behavior on opacity {
            NumberAnimation {
                duration: Theme.animFast
                easing.type: Easing.OutCubic
            }
        }
    }

    HoverHandler { id: swatchHover }
    TapHandler { onTapped: root.clicked() }
}