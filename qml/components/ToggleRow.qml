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

        // iOS-style switch: 44×26 track, knob glides with a slight overshoot.
        indicator: Rectangle {
            implicitWidth: 44
            implicitHeight: 26
            radius: 13
            color: Theme.borderStrong
            opacity: root.enabled ? 1.0 : 0.5

            // Accent gradient fades in over the gray track (160 ms).
            Rectangle {
                anchors.fill: parent
                anchors.margins: -1
                radius: parent.radius + 1
                gradient: Gradient {
                    GradientStop { position: 0.0; color: Theme.accent }
                    GradientStop { position: 1.0; color: Theme.accentBright }
                }
                opacity: control.checked ? 1 : 0
                visible: opacity > 0.01
                Behavior on opacity {
                    NumberAnimation {
                        duration: Theme.animFast
                        easing.type: Easing.OutCubic
                    }
                }
            }

            Rectangle {
                id: knob
                width: 22
                height: 22
                radius: 11
                y: 2
                x: control.checked ? parent.width - width - 2 : 2
                color: "#FFFFFF"
                scale: control.pressed ? 1.12 : 1.0
                // Overshoot: the knob springs slightly past its target.
                Behavior on x {
                    NumberAnimation {
                        duration: 260
                        easing.type: Easing.OutBack
                        easing.overshoot: 1.4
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