import QtQuick
import PrismAim

// Liquid-glass panel per issue #6: vertical gradient fill
// (rgba(255,255,255,0.055) → 0.022), 1 px hairline, inner top sheen line
// and a soft bottom shadow.  No backdrop blur and no layer effects – plain
// rectangles only, so it stays buttery-smooth and costs no GPU load.
Item {
    id: root

    property color glassColor: "transparent"
    property bool sheenVisible: true
    property bool shadowVisible: true

    property int radius: Theme.radius

    // Soft shadow below the panel (0 24px 60px rgba(0,0,0,0.42)).  It starts
    // exactly at the panel's bottom edge so it never tints the glass fill.
    Rectangle {
        visible: root.shadowVisible
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.top: parent.bottom
        anchors.leftMargin: -8
        anchors.rightMargin: -8
        anchors.bottomMargin: -26
        radius: root.radius
        gradient: Gradient {
            GradientStop { position: 0.0; color: Theme.glassShadow }
            GradientStop { position: 1.0; color: "transparent" }
        }
    }

    // Optional base tint under the glass gradient (dialogs use a darker
    // fill so they read clearly above the app window).
    Rectangle {
        visible: root.glassColor.a > 0
        anchors.fill: parent
        radius: root.radius
        color: root.glassColor
    }

    Rectangle {
        id: glass
        anchors.fill: parent
        radius: root.radius
        color: "transparent"
        gradient: Gradient {
            GradientStop { position: 0.0; color: Theme.glassFillTop }
            GradientStop { position: 1.0; color: Theme.glassFillBottom }
        }
        border.width: 1
        border.color: Theme.glassHairline

        // Inner top sheen line: inset 0 1px 0 rgba(255,255,255,0.10).
        Rectangle {
            visible: root.sheenVisible && parent.height > 4
            anchors.top: parent.top
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.margins: 1
            height: 1
            color: Theme.glassSheenLine
        }
    }
}