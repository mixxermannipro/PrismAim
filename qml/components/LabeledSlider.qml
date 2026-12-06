import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import PrismAim

ColumnLayout {
    id: root

    property string label: ""
    property real from: 0
    property real to: 100
    property real stepSize: 1
    property real value: 0
    property string suffix: "px"
    property int decimals: 0
    property bool enabled: true
    signal moved(real value)

    Layout.fillWidth: true
    spacing: 5

    RowLayout {
        Layout.fillWidth: true
        spacing: 8

        Text {
            text: root.label
            color: root.enabled ? Theme.textDim : Theme.textFaint
            font.family: Theme.fontFamily
            font.pixelSize: 12
        }

        Item { Layout.fillWidth: true }

        Rectangle {
            implicitWidth: valueLabel.implicitWidth + 14
            implicitHeight: 20
            radius: Theme.radiusTiny - 2
            color: Qt.rgba(1, 1, 1, 0.05)
            border.width: 1
            border.color: Theme.glassBorder

            Text {
                id: valueLabel
                anchors.centerIn: parent
                text: Number(root.value).toFixed(root.decimals)
                      + (root.suffix.length > 0 ? " " + root.suffix : "")
                color: root.enabled ? Theme.text : Theme.textFaint
                font.family: Theme.monoFamily
                font.pixelSize: 11
            }
        }
    }

    Slider {
        id: slider

        Layout.fillWidth: true
        Layout.preferredHeight: 24
        from: root.from
        to: root.to
        stepSize: root.stepSize
        enabled: root.enabled
        onMoved: root.moved(value)

        // 5 px track, gradient fill #0A84FF → #42A5FF with a soft glow.
        background: Rectangle {
            x: slider.leftPadding
            y: slider.topPadding + slider.availableHeight / 2 - height / 2
            width: slider.availableWidth
            height: 5
            radius: 2.5
            color: Theme.borderStrong

            Rectangle {
                id: fill
                width: Math.max(0, slider.visualPosition * parent.width)
                height: parent.height
                radius: 2.5
                gradient: Gradient {
                    orientation: Gradient.Horizontal
                    GradientStop { position: 0.0; color: root.enabled ? Theme.accent : Theme.textFaint }
                    GradientStop { position: 1.0; color: root.enabled ? Theme.accentBright : Theme.textFaint }
                }
                Behavior on width {
                    NumberAnimation {
                        duration: 50
                        easing.type: Easing.OutCubic
                    }
                }

                // Soft glow under the filled part – static, no blur effect.
                Rectangle {
                    anchors.centerIn: parent
                    width: parent.width
                    height: 11
                    radius: 5.5
                    color: root.enabled ? Theme.accent : "transparent"
                    opacity: 0.18
                }
            }
        }

        handle: Rectangle {
            id: handle
            x: slider.leftPadding + slider.visualPosition * (slider.availableWidth - width)
            y: slider.topPadding + slider.availableHeight / 2 - height / 2
            width: 17
            height: 17
            radius: 8.5
            color: "#FFFFFF"
            border.width: 1
            border.color: "#33000000"
            // 15 % growth on hover, 120 ms.
            scale: slider.pressed ? 1.2 : (handleHover.hovered ? 1.15 : 1.0)
            Behavior on scale {
                NumberAnimation {
                    duration: Theme.animSliderHover
                    easing.type: Easing.OutCubic
                }
            }

            HoverHandler { id: handleHover }
        }
    }

    Binding {
        target: slider
        property: "value"
        value: root.value
        when: !slider.pressed
        restoreMode: Binding.RestoreBindingOrValue
    }
}