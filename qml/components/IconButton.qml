import QtQuick
import PrismAim

Rectangle {
    id: root

    property string glyph: "✕"
    property string tooltip: ""
    signal clicked()

    implicitWidth: 28
    implicitHeight: 28
    radius: Theme.radiusTiny
    color: hover.pressed ? Qt.rgba(1, 1, 1, 0.12)
                         : (hover.hovered ? Qt.rgba(1, 1, 1, 0.08) : "transparent")
    scale: hover.pressed ? 0.9 : 1.0

    Behavior on color {
        ColorAnimation {
            duration: Theme.animFast
            easing.type: Easing.OutCubic
        }
    }
    Behavior on scale {
        NumberAnimation {
            duration: Theme.animFast
            easing.type: Easing.OutCubic
        }
    }

    Text {
        anchors.centerIn: parent
        text: root.glyph
        color: hover.hovered ? Theme.text : Theme.textDim
        font.family: Theme.fontFamily
        font.pixelSize: 12
        Behavior on color {
            ColorAnimation {
                duration: Theme.animFast
                easing.type: Easing.OutCubic
            }
        }
    }

    HoverHandler { id: hover }
    TapHandler { onTapped: root.clicked() }
}