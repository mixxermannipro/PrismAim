import QtQuick
import QtQuick.Controls
import PrismAim

ComboBox {
    id: root

    property var profilesModel: []
    property string currentProfileId: ""
    signal profileSelected(string id)

    implicitHeight: 34
    implicitWidth: 260
    font.family: Theme.fontFamily
    font.pixelSize: 12

    model: profilesModel
    textRole: "name"
    valueRole: "id"

    function syncIndex() {
        const list = root.profilesModel;
        for (let i = 0; i < list.length; ++i) {
            if (list[i].id === root.currentProfileId) {
                root.currentIndex = i;
                return;
            }
        }
        root.currentIndex = list.length > 0 ? 0 : -1;
    }

    Component.onCompleted: syncIndex()
    onProfilesModelChanged: syncIndex()
    onCurrentProfileIdChanged: syncIndex()

    onActivated: (index) => {
        if (index >= 0 && index < root.profilesModel.length)
            root.profileSelected(root.profilesModel[index].id);
    }

    background: Rectangle {
        radius: Theme.radiusSmall
        color: Qt.rgba(1, 1, 1, 0.05)
        border.width: 1
        border.color: root.activeFocus ? Theme.accent : Theme.glassBorder
        Behavior on border.color {
            ColorAnimation {
                duration: Theme.animFast
                easing.type: Easing.OutCubic
            }
        }
    }

    contentItem: Text {
        leftPadding: 12
        rightPadding: 28
        text: root.displayText
        color: Theme.text
        font.family: Theme.fontFamily
        font.pixelSize: 12
        verticalAlignment: Text.AlignVCenter
        elide: Text.ElideRight
    }

    indicator: Text {
        x: root.width - width - 10
        y: root.topPadding + (root.availableHeight - height) / 2
        text: "⌄"
        color: Theme.textDim
        font.family: Theme.fontFamily
        font.pixelSize: 14
    }

    popup: Popup {
        y: root.height + 6
        width: root.width
        padding: 5

        enter: Transition {
            ParallelAnimation {
                NumberAnimation {
                    property: "opacity"
                    from: 0
                    to: 1
                    duration: Theme.animFast
                    easing.type: Easing.OutCubic
                }
                NumberAnimation {
                    property: "scale"
                    from: 0.96
                    to: 1
                    duration: Theme.animFast
                    easing.type: Easing.OutCubic
                }
            }
        }
        exit: Transition {
            ParallelAnimation {
                NumberAnimation {
                    property: "opacity"
                    from: 1
                    to: 0
                    duration: Theme.animFast
                    easing.type: Easing.OutCubic
                }
                NumberAnimation {
                    property: "scale"
                    from: 1
                    to: 0.96
                    duration: Theme.animFast
                    easing.type: Easing.OutCubic
                }
            }
        }

        background: Rectangle {
            color: Theme.bgElevated
            radius: Theme.radiusSmall
            border.width: 1
            border.color: Theme.border
        }

        contentItem: ListView {
            clip: true
            implicitHeight: Math.min(contentHeight, 280)
            model: root.delegateModel
            currentIndex: root.highlightedIndex

            delegate: ItemDelegate {
                id: item

                required property var modelData
                required property int index

                width: ListView.view ? ListView.view.width : 0
                height: 32
                highlighted: root.highlightedIndex === item.index

                background: Rectangle {
                    radius: Theme.radiusTiny - 2
                    color: item.highlighted ? Qt.rgba(1, 1, 1, 0.08) : "transparent"
                    Behavior on color {
                        ColorAnimation {
                            duration: Theme.animFast
                            easing.type: Easing.OutCubic
                        }
                    }
                }

                contentItem: Text {
                    leftPadding: 10
                    rightPadding: 10
                    text: item.modelData.name
                    color: Theme.text
                    font.family: Theme.fontFamily
                    font.pixelSize: 12
                    verticalAlignment: Text.AlignVCenter
                    elide: Text.ElideRight
                }

                onClicked: {
                    root.activated(item.index);
                    root.popup.close();
                }
            }
        }
    }
}