import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import PrismAim

RowLayout {
    id: root

    property string label: ""
    property string description: ""
    property bool checked: false
    property bool enabled: true
    signal toggled(bool checked)

    Layout.fillWidth: true
    spacing: 12

    ColumnLayout {
        Layout.fillWidth: true
        spacing: 1

        Text {
            text: root.label
            color: root.enabled ? Theme.text : Theme.textFaint
            font.family: Theme.fontFamily
            font.pixelSize: 12
            font.weight: Font.Medium
        }

        Text {
            visible: root.description !== ""
            text: root.description
            color: Theme.textFaint
            font.family: Theme.fontFamily
            font.pixelSize: 10
            wrapMode: Text.WordWrap
            Layout.fillWidth: true
        }
    }

    Switch {
        id: control

        enabled: root.enabled
        padding: 0
        spacing: 0
        implicitWidth: 42
        implicitHeight: 24
        onToggled: root.toggled(checked)

        indicator: Rectangle {
            implicitWidth: 42
            implicitHeight: 24
            radius: 12
            color: control.checked ? Theme.accent : Theme.borderStrong
            opacity: root.enabled ? 1.0 : 0.5
            Behavior on color { ColorAnimation { duration: 140 } }

            Rectangle {
                width: 18
                height: 18
                radius: 9
                y: 3
                x: control.checked ? parent.width - width - 3 : 3
                color: "#FFFFFF"
                Behavior on x {
                    NumberAnimation {
                        duration: 150
                        easing.type: Easing.OutCubic
                    }
                }
            }
        }

        contentItem: Item {}
    }

    Binding {
        target: control
        property: "checked"
        value: root.checked
        when: !control.pressed
        restoreMode: Binding.RestoreBindingOrValue
    }
}
