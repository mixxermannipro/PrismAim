import QtQuick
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
}
