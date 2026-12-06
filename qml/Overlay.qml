import QtQuick
import QtQuick.Layouts
import PrismAim

Item {
    id: root

    anchors.fill: parent

    CrosshairItem {
        id: crosshair

        profile: config.activeProfile
        visible: config.overlayEnabled && !config.paused
        x: Math.round((root.width - width) / 2 + config.activeProfile.offsetX)
        y: Math.round((root.height - height) / 2 + config.activeProfile.offsetY)
    }

    // ------------------------------------------------------------------
    // In-game glass pill (Issue #6): bottom-centre, shown when the
    // overlay activates, fades out after 4 s (250 ms, opacity only –
    // no slide).  One-shot animation: after the fade the pill is
    // invisible and the overlay stays a one-time rendered texture.
    // The overlay window is click-through, so the pill never
    // intercepts game input.
    // ------------------------------------------------------------------
    property string gameName: {
        const list = config.profiles;
        for (let i = 0; i < list.length; ++i) {
            if (list[i].id === config.activeProfileId)
                return list[i].game || "";
        }
        return "";
    }

    Rectangle {
        id: pill

        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        anchors.bottomMargin: 26
        height: 34
        width: pillRow.implicitWidth + 32
        radius: height / 2
        color: "#C614141A"
        border.width: 1
        border.color: "#20FFFFFF"
        opacity: 0
        visible: opacity > 0.01

        Behavior on opacity {
            NumberAnimation {
                duration: 250
                easing.type: Easing.OutCubic
            }
        }

        RowLayout {
            id: pillRow
            anchors.centerIn: parent
            spacing: 10

            Text {
                text: "✛ PrismAim aktiv"
                color: Theme.text
                font.family: Theme.fontFamily
                font.pixelSize: 12
                font.weight: Font.DemiBold
            }
            Rectangle {
                width: 1
                height: 14
                color: "#26FFFFFF"
            }
            Text {
                // Only add the game tag when the profile name does not
                // already carry it (e.g. "TenZ (Valorant)").
                text: config.activeProfile.name
                      + (root.gameName !== ""
                         && config.activeProfile.name.indexOf(root.gameName) < 0
                         ? " (" + root.gameName + ")" : "")
                color: Theme.textDim
                font.family: Theme.fontFamily
                font.pixelSize: 12
            }
            Rectangle {
                width: 1
                height: 14
                color: "#26FFFFFF"
            }
            Text {
                // ShortcutManager registers F2 as the toggle key.
                text: "F2 zum Umschalten"
                color: Theme.textFaint
                font.family: Theme.fontFamily
                font.pixelSize: 12
            }
        }
    }

    Timer {
        id: pillHideTimer
        interval: 4000
        repeat: false
        onTriggered: pill.opacity = 0
    }

    function showPill() {
        pill.opacity = 1;
        pillHideTimer.restart();
    }

    Component.onCompleted: {
        if (config.overlayEnabled && !config.paused)
            showPill();
    }

    Connections {
        target: config

        function onOverlayEnabledChanged() {
            if (config.overlayEnabled && !config.paused)
                showPill();
            else
                pill.opacity = 0;
        }

        function onPausedChanged() {
            if (config.overlayEnabled && !config.paused)
                showPill();
        }
    }
}