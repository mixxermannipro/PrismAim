pragma Singleton
import QtQuick

QtObject {
    readonly property color bg: "#161618"
    readonly property color bgDeep: "#111113"
    readonly property color bgElevated: "#1E1E22"
    readonly property color card: "#1B1B1F"
    readonly property color cardHover: "#222227"
    readonly property color border: "#2C2C30"
    readonly property color borderStrong: "#3A3A40"

    readonly property color text: "#F2F2F4"
    readonly property color textDim: "#A0A0A8"
    readonly property color textFaint: "#6E6E78"

    readonly property color accent: "#0A84FF"
    readonly property color accentSoft: "#260A84FF"
    readonly property color success: "#30D158"
    readonly property color warning: "#FFD60A"
    readonly property color danger: "#FF453A"

    readonly property int radius: 14
    readonly property int radiusSmall: 10
    readonly property int radiusTiny: 7

    readonly property string fontFamily: "Noto Sans"
    readonly property string monoFamily: "Noto Sans Mono"
    readonly property int fontSize: 13
    readonly property int smallSize: 11
    readonly property int titleSize: 24

    readonly property int pagePadding: 28
    readonly property int gap: 16
}
