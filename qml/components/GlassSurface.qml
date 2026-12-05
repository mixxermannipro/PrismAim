import QtQuick
import PrismAim

// Translucent glass panel with a soft top sheen and a hairline border.
// Visual core of the liquid-glass look: no backdrop blur, so it stays
// buttery-smooth on every compositor and costs no GPU load.
Rectangle {
    id: root

    property color glassColor: Theme.glass
    property bool sheenVisible: true
    property real sheenRatio: 0.45

    radius: Theme.radius
    color: root.glassColor
    border.width: 1
    border.color: Theme.glassBorder

    Rectangle {
        visible: root.sheenVisible && root.height > 4
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.top: parent.top
        anchors.margins: 1
        height: Math.max(0, Math.min(parent.height * root.sheenRatio, parent.height - 2))
        topLeftRadius: parent.radius - 1
        topRightRadius: parent.radius - 1
        gradient: Gradient {
            GradientStop { position: 0.0; color: Theme.glassSheen }
            GradientStop { position: 1.0; color: "transparent" }
        }
    }
}