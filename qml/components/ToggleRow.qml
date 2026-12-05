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
        implicitWidth: 44
        implicitHeight: 26
        onToggled: root.toggled(checked)

        indicator: Rectangle {
            implicitWidth: 44
            implicitHeight: 26
            radius: 13
            color: control.checked ? Theme.accent : Theme.borderStrong
            opacity: root.enabled ? 1.0 : 0.5
            Behavior on color {
                ColorAnimation {
                    duration: Theme.animFast
                    easing.type: Easing.OutCubic
                }
            }

            Rectangle {
                width: 20
                height: 20
                radius: 10
                y: 3
                x: control.checked ? parent.width - width - 3 : 3
                color: "#FFFFFF"
                scale: control.pressed ? 1.1 : 1.0
                Behavior on x {
                    NumberAnimation {
                        duration: Theme.animMedium
                        easing.type: Easing.OutCubic
                    }
                }
                Behavior on scale {
                    NumberAnimation {
                        duration: Theme.animFast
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