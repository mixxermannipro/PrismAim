import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import PrismAim

// Detail-Editor für Punkt, Ring, Chevron und äußere Linien.
// Bewusst ausgeklappt: wer sie braucht, klappt sie einmal auf.
SectionCard {
    title: "Profi-Formen"
    subtitle: "Punkt-Details, Ring, Chevron und äußere Linien."
    collapsible: true
    expanded: false

    ColumnLayout {
        Layout.fillWidth: true
        spacing: 12

        ToggleRow {
            label: "Center-Punkt"
            description: "Rund oder quadratisch, 1–12 px"
            checked: config.activeProfile.dotEnabled
            onToggled: (checked) => config.activeProfile.dotEnabled = checked
        }
        RowLayout {
            Layout.fillWidth: true
            spacing: 12
            enabled: config.activeProfile.dotEnabled

            SegmentedControl {
                model: ["Rund", "Eckig"]
                currentIndex: config.activeProfile.dotShape === "round" ? 0 : 1
                onActivated: (index) => config.activeProfile.dotShape = index === 0 ? "round" : "square"
            }
            LabeledSlider {
                label: "Durchmesser"
                from: 1
                to: 12
                value: config.activeProfile.dotSize
                onMoved: (value) => config.activeProfile.dotSize = Math.round(value)
            }
        }
        RowLayout {
            Layout.fillWidth: true
            spacing: 10
            enabled: config.activeProfile.dotEnabled

            AppButton {
                text: "Auto"
                compact: true
                active: config.activeProfile.dotColor === ""
                onClicked: config.activeProfile.dotColor = ""
            }
            Repeater {
                model: ["#FFFFFF", "#00FF00", "#00FFFF", "#FF2A2A"]
                ColorSwatch {
                    swatchColor: modelData
                    selected: config.activeProfile.dotColor.toLowerCase() === modelData.toLowerCase()
                    onClicked: config.activeProfile.dotColor = modelData
                }
            }
            Item { Layout.fillWidth: true }
        }

        Rectangle { Layout.fillWidth: true; height: 1; color: Theme.border }

        ToggleRow {
            label: "Kreis / Ring"
            description: "Perfekt für Shotgun-Spread"
            checked: config.activeProfile.circleEnabled
            onToggled: (checked) => config.activeProfile.circleEnabled = checked
        }
        RowLayout {
            Layout.fillWidth: true
            spacing: 12
            enabled: config.activeProfile.circleEnabled

            LabeledSlider {
                label: "Radius"
                from: 2
                to: 60
                value: config.activeProfile.circleRadius
                onMoved: (value) => config.activeProfile.circleRadius = Math.round(value)
            }
            LabeledSlider {
                label: "Stärke"
                from: 1
                to: 12
                value: config.activeProfile.circleThickness
                onMoved: (value) => config.activeProfile.circleThickness = Math.round(value)
            }
        }
        LabeledSlider {
            label: "Ring-Deckkraft"
            from: 0
            to: 100
            value: config.activeProfile.circleOpacity
            suffix: "%"
            enabled: config.activeProfile.circleEnabled
            onMoved: (value) => config.activeProfile.circleOpacity = Math.round(value)
        }
        LabeledSlider {
            label: "Offener Bogen"
            from: 0
            to: 180
            value: config.activeProfile.circleOpen
            suffix: "°"
            enabled: config.activeProfile.circleEnabled
            onMoved: (value) => config.activeProfile.circleOpen = Math.round(value)
        }
        RowLayout {
            Layout.fillWidth: true
            enabled: config.activeProfile.circleEnabled

            ToggleRow {
                label: "Gestrichelt"
                checked: config.activeProfile.circleDashed
                onToggled: (checked) => config.activeProfile.circleDashed = checked
            }
            AppButton {
                text: "Auto"
                compact: true
                active: config.activeProfile.circleColor === ""
                onClicked: config.activeProfile.circleColor = ""
            }
            Repeater {
                model: ["#FFFFFF", "#00FFFF", "#FF2A2A"]
                ColorSwatch {
                    swatchColor: modelData
                    selected: config.activeProfile.circleColor.toLowerCase() === modelData.toLowerCase()
                    onClicked: config.activeProfile.circleColor = modelData
                }
            }
        }

        Rectangle { Layout.fillWidth: true; height: 1; color: Theme.border }

        ToggleRow {
            label: "Chevron / Pfeilspitze"
            description: "Zeigt nach oben, ideal für Headshots"
            checked: config.activeProfile.chevronEnabled
            onToggled: (checked) => config.activeProfile.chevronEnabled = checked
        }
        RowLayout {
            Layout.fillWidth: true
            spacing: 12
            enabled: config.activeProfile.chevronEnabled

            LabeledSlider {
                label: "Winkel"
                from: 20
                to: 120
                value: config.activeProfile.chevronAngle
                suffix: "°"
                onMoved: (value) => config.activeProfile.chevronAngle = Math.round(value)
            }
            LabeledSlider {
                label: "Schenkel"
                from: 2
                to: 30
                value: config.activeProfile.chevronLength
                onMoved: (value) => config.activeProfile.chevronLength = Math.round(value)
            }
        }
        LabeledSlider {
            label: "Chevron-Abstand"
            from: 0
            to: 40
            value: config.activeProfile.chevronGap
            enabled: config.activeProfile.chevronEnabled
            onMoved: (value) => config.activeProfile.chevronGap = Math.round(value)
        }

        Rectangle { Layout.fillWidth: true; height: 1; color: Theme.border }

        ToggleRow {
            label: "Äußere Linien"
            description: "Vier zusätzliche Arme außerhalb des Kreuzes"
            checked: config.activeProfile.outerEnabled
            onToggled: (checked) => config.activeProfile.outerEnabled = checked
        }
        RowLayout {
            Layout.fillWidth: true
            spacing: 12
            enabled: config.activeProfile.outerEnabled

            LabeledSlider {
                label: "Länge"
                from: 1
                to: 40
                value: config.activeProfile.outerLength
                onMoved: (value) => config.activeProfile.outerLength = Math.round(value)
            }
            LabeledSlider {
                label: "Stärke"
                from: 1
                to: 12
                value: config.activeProfile.outerThickness
                onMoved: (value) => config.activeProfile.outerThickness = Math.round(value)
            }
        }
        RowLayout {
            Layout.fillWidth: true
            spacing: 12
            enabled: config.activeProfile.outerEnabled

            LabeledSlider {
                label: "Abstand"
                from: 0
                to: 60
                value: config.activeProfile.outerGap
                onMoved: (value) => config.activeProfile.outerGap = Math.round(value)
            }
            LabeledSlider {
                label: "Deckkraft"
                from: 0
                to: 100
                value: config.activeProfile.outerOpacity
                suffix: "%"
                onMoved: (value) => config.activeProfile.outerOpacity = Math.round(value)
            }
        }
    }
}