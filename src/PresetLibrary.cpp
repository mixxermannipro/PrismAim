// SPDX-License-Identifier: MIT
#include "PresetLibrary.h"

#include <QUuid>

namespace {

CrosshairProfile basePreset(const QString &id, const QString &name, const QColor &color,
                            int length, int thickness, int gap)
{
    CrosshairProfile p;
    p.id = id;
    p.name = name;
    p.color = color;
    p.lengthX = length;
    p.lengthY = length;
    p.thickness = thickness;
    p.gap = gap;
    p.crossEnabled = true;
    p.showTopLine = true;
    p.dotEnabled = false;
    p.outlineEnabled = false;
    p.normalize();
    return p;
}

GameRule makeRule(const QString &gameName, const QString &pattern, const QString &profileId,
                  bool enabled = true)
{
    GameRule rule;
    rule.id = QUuid::createUuid().toString(QUuid::WithoutBraces);
    rule.gameName = gameName;
    rule.pattern = pattern;
    rule.profileId = profileId;
    rule.enabled = enabled;
    return rule;
}

} // namespace

CrosshairProfile PresetLibrary::tenz()
{
    // TenZ's current Valorant crosshair (verified late 2025): small cyan plus,
    // inner line length 2, thickness 2, offset 1, no outline, no dot.
    return basePreset(QStringLiteral("preset-tenz"), QStringLiteral("TenZ (Valorant)"),
                      QColor(QStringLiteral("#00FFFF")), 2, 2, 1);
}

CrosshairProfile PresetLibrary::demon1()
{
    CrosshairProfile p = basePreset(QStringLiteral("preset-demon1"), QStringLiteral("Demon1 (Valorant)"),
                                    QColor(QStringLiteral("#FFFFFF")), 3, 1, 2);
    p.outlineEnabled = true;
    p.outlineThickness = 1;
    p.outlineOpacity = 100;
    p.outlineColor = QColor(Qt::black);
    return p;
}

CrosshairProfile PresetLibrary::aspas()
{
    CrosshairProfile p = basePreset(QStringLiteral("preset-aspas"), QStringLiteral("aspas (Valorant)"),
                                    QColor(QStringLiteral("#FF2A2A")), 3, 2, 2);
    p.outlineEnabled = true;
    p.outlineThickness = 1;
    p.outlineOpacity = 50;
    p.outlineColor = QColor(Qt::black);
    return p;
}

CrosshairProfile PresetLibrary::donk()
{
    // donk (Spirit), decoded from his match share code of Sep 2026:
    // classic static, size 1, thickness ~1.5, tight center (gap -4), mint
    // 0/255/165, no dot, no outline.  Gap -4 maps to our tightest gap 0.
    return basePreset(QStringLiteral("preset-donk"), QStringLiteral("donk (CS2)"),
                      QColor(QStringLiteral("#00FFA5")), 1, 2, 0);
}

CrosshairProfile PresetLibrary::zywoo()
{
    // ZywOo (Vitality), Sep 2026: static, size 2, thin lines, tight center,
    // green, no dot, no outline.
    return basePreset(QStringLiteral("preset-zywoo"), QStringLiteral("ZywOo (CS2)"),
                      QColor(QStringLiteral("#00FF00")), 2, 1, 0);
}

CrosshairProfile PresetLibrary::s1mpleMonessy()
{
    // s1mple and m0NESY both run size 1, thickness 1 with a very tight center
    // (gap -4 / -4.5) and no outline.  Gap -4 maps to our tightest gap 0.
    return basePreset(QStringLiteral("preset-s1mple-monessy"),
                      QStringLiteral("s1mple / m0NESY (CS2)"), QColor(QStringLiteral("#00FFFF")),
                      1, 1, 0);
}

CrosshairProfile PresetLibrary::niko()
{
    // NiKo's current CS2 crosshair is a dot with no arms (mint 0/255/145),
    // verified against his 2025/2026 match share codes.
    CrosshairProfile p = basePreset(QStringLiteral("preset-niko"), QStringLiteral("NiKo (CS2)"),
                                    QColor(QStringLiteral("#00FF91")), 1, 1, 0);
    p.crossEnabled = false;
    p.dotEnabled = true;
    p.dotShape = QStringLiteral("round");
    p.dotSize = 2;
    return p;
}

CrosshairProfile PresetLibrary::peterbot()
{
    CrosshairProfile p = basePreset(QStringLiteral("preset-peterbot"), QStringLiteral("Peterbot (Fortnite)"),
                                    QColor(QStringLiteral("#00FFFF")), 3, 1, 3);
    p.dotEnabled = true;
    p.dotShape = QStringLiteral("round");
    p.dotSize = 2;
    p.outlineEnabled = true;
    p.outlineThickness = 1;
    p.outlineOpacity = 100;
    p.outlineColor = QColor(Qt::black);
    return p;
}

CrosshairProfile PresetLibrary::bugha()
{
    CrosshairProfile p = basePreset(QStringLiteral("preset-bugha"), QStringLiteral("Bugha (Fortnite)"),
                                    QColor(QStringLiteral("#00FF00")), 4, 2, 3);
    p.outlineEnabled = true;
    p.outlineThickness = 1;
    p.outlineOpacity = 100;
    p.outlineColor = QColor(Qt::black);
    return p;
}

CrosshairProfile PresetLibrary::clix()
{
    CrosshairProfile p = basePreset(QStringLiteral("preset-clix"), QStringLiteral("Clix (Fortnite)"),
                                    QColor(QStringLiteral("#00FF88")), 0, 1, 0);
    p.crossEnabled = false;
    p.dotEnabled = true;
    p.dotShape = QStringLiteral("round");
    p.dotSize = 3;
    p.outlineEnabled = true;
    p.outlineThickness = 1;
    p.outlineOpacity = 100;
    p.outlineColor = QColor(Qt::black);
    return p;
}

CrosshairProfile PresetLibrary::tShape()
{
    CrosshairProfile p = basePreset(QStringLiteral("preset-tshape"), QStringLiteral("T-Shape Headshot Pro"),
                                    QColor(QStringLiteral("#00FFFF")), 4, 2, 2);
    p.showTopLine = false;
    p.outlineEnabled = true;
    p.outlineThickness = 1;
    p.outlineOpacity = 100;
    p.outlineColor = QColor(Qt::black);
    return p;
}

CrosshairProfile PresetLibrary::shotgunRing()
{
    CrosshairProfile p;
    p.id = QStringLiteral("preset-shotgun-ring");
    p.name = QStringLiteral("Shotgun Ring + Dot");
    p.crossEnabled = false;
    p.color = QColor(QStringLiteral("#00FF00"));
    p.opacity = 100;
    p.circleEnabled = true;
    p.circleColor = QColor(QStringLiteral("#FFFFFF"));
    p.circleRadius = 14;
    p.circleThickness = 1;
    p.circleOpacity = 70;
    p.dotEnabled = true;
    p.dotShape = QStringLiteral("round");
    p.dotSize = 2;
    p.dotColor = QColor(QStringLiteral("#00FF00"));
    p.outlineEnabled = true;
    p.outlineThickness = 1;
    p.outlineOpacity = 100;
    p.outlineColor = QColor(Qt::black);
    p.normalize();
    return p;
}

CrosshairProfileList PresetLibrary::presets()
{
    return {
        tenz(),        demon1(), aspas(),        donk(),
        zywoo(),       s1mpleMonessy(), niko(),  peterbot(),
        bugha(),       clix(),    tShape(),      shotgunRing(),
    };
}

CrosshairProfile PresetLibrary::presetById(const QString &id)
{
    const CrosshairProfileList all = presets();
    for (const CrosshairProfile &profile : all) {
        if (profile.id == id)
            return profile;
    }
    return {};
}

bool PresetLibrary::isPresetId(const QString &id)
{
    return id.startsWith(QLatin1String("preset-"));
}

QString PresetLibrary::gameForPreset(const QString &id)
{
    if (id.contains(QLatin1String("valorant")))
        return QStringLiteral("Valorant");
    if (id == QLatin1String("preset-tenz") || id == QLatin1String("preset-demon1")
        || id == QLatin1String("preset-aspas"))
        return QStringLiteral("Valorant");
    if (id == QLatin1String("preset-donk") || id == QLatin1String("preset-zywoo")
        || id == QLatin1String("preset-s1mple-monessy") || id == QLatin1String("preset-niko"))
        return QStringLiteral("CS2");
    if (id == QLatin1String("preset-peterbot") || id == QLatin1String("preset-bugha")
        || id == QLatin1String("preset-clix"))
        return QStringLiteral("Fortnite");
    if (id == QLatin1String("preset-tshape"))
        return QStringLiteral("Apex Legends");
    if (id == QLatin1String("preset-shotgun-ring"))
        return QStringLiteral("Shotguns");
    return QStringLiteral("Eigenes Profil");
}

QList<GameRule> PresetLibrary::defaultRules()
{
    return {
        makeRule(QStringLiteral("Fortnite"),
                 QStringLiteral("FortniteClient-Win64-Shipping|FortniteLauncher|FortniteGame"),
                 QStringLiteral("preset-peterbot")),
        makeRule(QStringLiteral("Valorant"),
                 QStringLiteral("VALORANT-Win64-Shipping|VALORANT.exe|VALORANT"),
                 QStringLiteral("preset-tenz")),
        makeRule(QStringLiteral("Counter-Strike 2"), QStringLiteral("cs2|Counter-Strike 2"),
                 QStringLiteral("preset-donk")),
        makeRule(QStringLiteral("Apex Legends"), QStringLiteral("r5apex"), QStringLiteral("preset-tshape")),
        makeRule(QStringLiteral("Overwatch 2"), QStringLiteral("Overwatch"), QStringLiteral("preset-demon1")),
        makeRule(QStringLiteral("Deadlock"), QStringLiteral("deadlock"), QStringLiteral("preset-s1mple-monessy")),
        makeRule(QStringLiteral("Marvel Rivals"), QStringLiteral("MarvelRivals|Marvel-Win64-Shipping"),
                 QStringLiteral("preset-niko")),
        makeRule(QStringLiteral("The Finals"), QStringLiteral("Discovery.exe|TheFinals"),
                 QStringLiteral("preset-zywoo")),
        makeRule(QStringLiteral("Call of Duty"), QStringLiteral("cod.exe|CallOfDuty"),
                 QStringLiteral("preset-aspas")),
        makeRule(QStringLiteral("Battlefield 2042"), QStringLiteral("bf2042|Battlefield"),
                 QStringLiteral("preset-bugha")),
        makeRule(QStringLiteral("GeForce NOW (Cloud)"), QStringLiteral("GeForceNOW|GeForce NOW"),
                 QStringLiteral("preset-tenz"), false),
    };
}
