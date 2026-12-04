import QtQuick
import PrismAim

Rectangle {
    id: root

    property string glyph: "✕"
    property string tooltip: ""
    signal clicked()

    implicitWidth: 26
    implicitHeight: 26
    radius: Theme.radiusTiny
    color: hover.hovered ? Theme.border : "transparent"
    border.width: hover.hovered ? 1 : 0
    border.color: Theme.borderStrong

    Text {
        anchors.centerIn: parent
        text: root.glyph
        color: hover.hovered ? Theme.text : Theme.textDim
        font.family: Theme.fontFamily
        font.pixelSize: 12
    }

    HoverHandler { id: hover }
    TapHandler { onTapped: root.clicked() }
}
