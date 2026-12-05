import QtQuick
import QtQuick.Layouts
import PrismAim

GlassSurface {
    id: root

    property string title: ""
    property string subtitle: ""
    property bool collapsible: false
    property bool expanded: true
    default property alias content: contentColumn.data

    glassColor: Theme.glassStrong
    Layout.fillWidth: true
    implicitHeight: layout.implicitHeight + 36

    ColumnLayout {
        id: layout
        x: 18
        y: 18
        width: parent.width - 36
        spacing: 12

        RowLayout {
            Layout.fillWidth: true
            visible: root.title !== ""
            spacing: 8

            ColumnLayout {
                Layout.fillWidth: true
                spacing: 2

                Text {
                    text: root.title
                    color: Theme.text
                    font.family: Theme.fontFamily
                    font.pixelSize: 14
                    font.weight: Font.DemiBold
                }
                Text {
                    visible: root.subtitle !== ""
                    text: root.subtitle
                    color: Theme.textFaint
                    font.family: Theme.fontFamily
                    font.pixelSize: 11
                    wrapMode: Text.WordWrap
                    Layout.fillWidth: true
                }
            }

            IconButton {
                visible: root.collapsible
                glyph: root.expanded ? "−" : "+"
                onClicked: root.expanded = !root.expanded
            }
        }

        ColumnLayout {
            id: contentColumn
            Layout.fillWidth: true
            spacing: 12
            opacity: (root.collapsible && !root.expanded) ? 0 : 1
            visible: opacity > 0.01
            Behavior on opacity {
                NumberAnimation {
                    duration: Theme.animMedium
                    easing.type: Easing.OutCubic
                }
            }
        }
    }
}