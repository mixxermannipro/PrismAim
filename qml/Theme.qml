pragma Singleton
import QtQuick

QtObject {
    // ------------------------------------------------------------------
    // Base surfaces – calm, near-black, Apple-like
    // ------------------------------------------------------------------
    readonly property color bg: "#131316"
    readonly property color bgDeep: "#0E0E11"
    readonly property color bgElevated: "#1C1C21"
    readonly property color card: "#1A1A1F"
    readonly property color cardHover: "#222228"
    readonly property color border: "#26262C"
    readonly property color borderStrong: "#34343C"

    // ------------------------------------------------------------------
    // Liquid-glass surfaces – translucent panels with a soft top sheen.
    // Pure look, no backdrop blur: stays buttery on every compositor.
    // ------------------------------------------------------------------
    readonly property color glass: "#991A1A20"
    readonly property color glassStrong: "#B3202026"
    readonly property color glassBorder: "#1FFFFFFF"
    readonly property color glassSheen: "#0DFFFFFF"
    readonly property color glassShadow: "#59000000"

    // ------------------------------------------------------------------
    // Text
    // ------------------------------------------------------------------
    readonly property color text: "#F4F4F6"
    readonly property color textDim: "#A2A2AA"
    readonly property color textFaint: "#6C6C76"

    // ------------------------------------------------------------------
    // Accents
    // ------------------------------------------------------------------
    readonly property color accent: "#0A84FF"
    readonly property color accentSoft: "#260A84FF"
    readonly property color success: "#30D158"
    readonly property color warning: "#FFD60A"
    readonly property color danger: "#FF453A"

    // ------------------------------------------------------------------
    // Shape – generous, soft radii
    // ------------------------------------------------------------------
    readonly property int radius: 18
    readonly property int radiusSmall: 12
    readonly property int radiusTiny: 8

    // ------------------------------------------------------------------
    // Motion – butter-smooth easing tokens
    // ------------------------------------------------------------------
    readonly property int animFast: 160
    readonly property int animMedium: 220
    readonly property int animSlow: 320

    // ------------------------------------------------------------------
    // Typography & layout
    // ------------------------------------------------------------------
    readonly property string fontFamily: "Noto Sans"
    readonly property string monoFamily: "Noto Sans Mono"
    readonly property int fontSize: 13
    readonly property int smallSize: 11
    readonly property int titleSize: 26
    readonly property int pagePadding: 32
    readonly property int gap: 18
}