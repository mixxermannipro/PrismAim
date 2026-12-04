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
            radius: 6
            color: Theme.bgElevated
            border.width: 1
            border.color: Theme.border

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

        background: Rectangle {
            x: slider.leftPadding
            y: slider.topPadding + slider.availableHeight / 2 - height / 2
            width: slider.availableWidth
            height: 4
            radius: 2
            color: Theme.borderStrong

            Rectangle {
                width: Math.max(0, slider.visualPosition * parent.width)
                height: parent.height
                radius: 2
                color: root.enabled ? Theme.accent : Theme.textFaint
                Behavior on width { NumberAnimation { duration: 40 } }
            }
        }

        handle: Rectangle {
            x: slider.leftPadding + slider.visualPosition * (slider.availableWidth - width)
            y: slider.topPadding + slider.availableHeight / 2 - height / 2
            width: 16
            height: 16
            radius: 8
            color: "#FFFFFF"
            border.width: 1
            border.color: "#33000000"
            scale: slider.pressed ? 1.15 : 1.0
            Behavior on scale { NumberAnimation { duration: 90 } }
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
