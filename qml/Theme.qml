pragma Singleton
import QtQuick

QtObject {
    // ------------------------------------------------------------------
    // Base surfaces – deep near-black per the liquid-glass mock-ups (#6)
    // ------------------------------------------------------------------
    readonly property color bg: "#0A0A0D"
    readonly property color bgDeep: "#08080B"
    readonly property color bgElevated: "#141419"
    readonly property color card: "#121217"
    readonly property color cardHover: "#1A1A20"
    readonly property color border: "#232329"
    readonly property color borderStrong: "#32323A"

    // ------------------------------------------------------------------
    // Ambient veil – part of the window background, painted once (Canvas),
    // never animated.  Only before it does the glass read as glass.
    // ------------------------------------------------------------------
    readonly property color ambientBlue: "#210A84FF"    // rgba(10,132,255,0.13)
    readonly property color ambientViolet: "#1C7A56FF"  // rgba(122,86,255,0.11)
    readonly property color ambientGreen: "#0F30D158"   // rgba(48,209,88,0.06)

    // ------------------------------------------------------------------
    // Liquid-glass surfaces – vertical gradient fill, 1 px hairline,
    // inner top sheen line, soft bottom shadow.  No backdrop blur, no
    // layer effects: plain rectangles, buttery on every compositor.
    // ------------------------------------------------------------------
    readonly property color glassFillTop: "#0EFFFFFF"     // rgba(255,255,255,0.055)
    readonly property color glassFillBottom: "#06FFFFFF"  // rgba(255,255,255,0.022)
    readonly property color glassHairline: "#17FFFFFF"    // rgba(255,255,255,0.09)
    readonly property color glassSheenLine: "#1AFFFFFF"   // rgba(255,255,255,0.10)
    readonly property color glassShadow: "#6B000000"      // rgba(0,0,0,0.42)

    // Legacy names kept so existing components keep working.
    readonly property color glass: "#0EFFFFFF"
    readonly property color glassStrong: "#12FFFFFF"
    readonly property color glassBorder: "#17FFFFFF"
    readonly property color glassSheen: "#0DFFFFFF"

    // ------------------------------------------------------------------
    // Text
    // ------------------------------------------------------------------
    readonly property color text: "#F5F5F7"
    readonly property color textDim: "#A1A1AA"
    readonly property color textFaint: "#6E6E78"

    // ------------------------------------------------------------------
    // Accents
    // ------------------------------------------------------------------
    readonly property color accent: "#0A84FF"
    readonly property color accentBright: "#42A5FF"
    readonly property color accentSoft: "#260A84FF"
    readonly property color success: "#30D158"
    readonly property color warning: "#FFD60A"
    readonly property color danger: "#FF453A"

    // ------------------------------------------------------------------
    // Shape – cards/panels 18–20, sidebar 22, small controls 10–14
    // ------------------------------------------------------------------
    readonly property int radius: 20
    readonly property int radiusPanel: 20
    readonly property int radiusSidebar: 22
    readonly property int radiusSmall: 12
    readonly property int radiusTiny: 10

    // ------------------------------------------------------------------
    // Motion – butter-smooth easing tokens.  Only opacity and transform
    // are animated, never width/height/layout (except the nav pill and
    // toggle knob, which are small fixed-size elements).
    // ------------------------------------------------------------------
    readonly property int animFast: 160
    readonly property int animMedium: 220
    readonly property int animSlow: 320
    readonly property int animCardHover: 180
    readonly property int animRing: 200
    readonly property int animPill: 250
    readonly property int animSliderHover: 120
    readonly property int staggerMs: 30

    // ------------------------------------------------------------------
    // Typography & layout
    // ------------------------------------------------------------------
    readonly property string fontFamily: "Noto Sans"
    readonly property string monoFamily: "Noto Sans Mono"
    readonly property int fontSize: 13
    readonly property int smallSize: 11
    readonly property int titleSize: 27
    readonly property int pagePadding: 32
    readonly property int gap: 18
}