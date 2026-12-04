import QtQuick
import PrismAim

Rectangle {
    id: root

    property string text: ""
    property string glyph: ""
    property bool primary: false
    property bool danger: false
    property bool subtle: false
    property bool compact: false
    property bool active: false
    signal clicked()

    implicitHeight: compact ? 26 : 32
    implicitWidth: contentRow.implicitWidth + (compact ? 18 : 24)
    radius: Theme.radiusTiny + 2
    color: {
        if (!root.enabled)
            return "transparent";
        if (root.primary)
            return hover.hovered ? Qt.lighter(Theme.accent, 1.12) : Theme.accent;
        if (root.active)
            return Theme.accentSoft;
        if (root.danger)
            return hover.hovered ? "#22FF453A" : "transparent";
        if (root.subtle)
            return hover.hovered ? Theme.border : "transparent";
        return hover.hovered ? Theme.cardHover : Theme.bgElevated;
    }
    border.width: root.primary ? 0 : 1
    border.color: root.danger ? "#55FF453A" : (root.active ? "#660A84FF" : Theme.border)
    opacity: root.enabled ? 1.0 : 0.42

    Behavior on color { ColorAnimation { duration: 120 } }

    Row {
        id: contentRow
        anchors.centerIn: parent
        spacing: 6

        Text {
            visible: root.glyph !== ""
            text: root.glyph
            color: root.primary ? "#FFFFFF" : (root.danger ? Theme.danger : (root.active ? Theme.accent : Theme.textDim))
            font.pixelSize: root.compact ? 11 : 12
            anchors.verticalCenter: parent.verticalCenter
        }

        Text {
            text: root.text
            color: root.primary ? "#FFFFFF" : (root.danger ? Theme.danger : (root.active ? Theme.accent : Theme.text))
            font.family: Theme.fontFamily
            font.pixelSize: root.compact ? 11 : 12
            font.weight: Font.Medium
            anchors.verticalCenter: parent.verticalCenter
        }
    }

    HoverHandler { id: hover }
    TapHandler {
        enabled: root.enabled
        onTapped: root.clicked()
    }
}
