// SPDX-License-Identifier: MIT
#include "CrosshairProfile.h"

#include <QJsonValue>
#include <QUuid>
#include <algorithm>

namespace {

int clampedInt(const QVariantMap &map, const char *key, int fallback, int low, int high)
{
    bool ok = false;
    const int value = map.value(QString::fromLatin1(key), fallback).toInt(&ok);
    if (!ok)
        return fallback;
    return std::clamp(value, low, high);
}

bool boolValue(const QVariantMap &map, const char *key, bool fallback)
{
    const QVariant value = map.value(QString::fromLatin1(key));
    if (!value.isValid())
        return fallback;
    return value.toBool();
}

QColor colorValue(const QVariantMap &map, const char *key, const QColor &fallback)
{
    const QVariant value = map.value(QString::fromLatin1(key));
    if (!value.isValid())
        return fallback;
    const QColor color(value.toString());
    return color.isValid() ? color : fallback;
}

QString stringValue(const QVariantMap &map, const char *key, const QString &fallback)
{
    const QVariant value = map.value(QString::fromLatin1(key));
    if (!value.isValid())
        return fallback;
    const QString text = value.toString().trimmed();
    return text.isEmpty() ? fallback : text;
}

} // namespace

CrosshairProfile CrosshairProfile::defaults()
{
    CrosshairProfile profile;
    profile.id = QUuid::createUuid().toString(QUuid::WithoutBraces);
    profile.name = QStringLiteral("Neues Crosshair");
    return profile;
}

CrosshairProfile CrosshairProfile::fromVariantMap(const QVariantMap &map)
{
    CrosshairProfile p;
    p.id = stringValue(map, "id", QString());
    if (p.id.isEmpty())
        p.id = QUuid::createUuid().toString(QUuid::WithoutBraces);
    p.name = stringValue(map, "name", QStringLiteral("Unbenannt"));

    p.crossEnabled = boolValue(map, "crossEnabled", p.crossEnabled);
    p.showTopLine = boolValue(map, "showTopLine", p.showTopLine);
    p.xForm = boolValue(map, "xForm", p.xForm);
    p.rotation = clampedInt(map, "rotation", p.rotation, 0, 90);
    p.lengthX = clampedInt(map, "lengthX", p.lengthX, 0, 60);
    p.lengthY = clampedInt(map, "lengthY", p.lengthY, 0, 60);
    p.linkedLength = boolValue(map, "linkedLength", p.linkedLength);
    p.thickness = clampedInt(map, "thickness", p.thickness, 1, 12);
    p.gap = clampedInt(map, "gap", p.gap, 0, 60);
    p.roundedCaps = boolValue(map, "roundedCaps", p.roundedCaps);

    p.color = colorValue(map, "color", p.color);
    p.opacity = clampedInt(map, "opacity", p.opacity, 10, 100);

    p.dotEnabled = boolValue(map, "dotEnabled", p.dotEnabled);
    p.dotShape = stringValue(map, "dotShape", p.dotShape);
    if (p.dotShape != QLatin1String("round") && p.dotShape != QLatin1String("square"))
        p.dotShape = QStringLiteral("round");
    p.dotSize = clampedInt(map, "dotSize", p.dotSize, 1, 12);
    const QString dotColorText = map.value(QStringLiteral("dotColor")).toString().trimmed();
    if (!dotColorText.isEmpty()) {
        const QColor dotColor(dotColorText);
        if (dotColor.isValid())
            p.dotColor = dotColor;
    }

    p.circleEnabled = boolValue(map, "circleEnabled", p.circleEnabled);
    p.circleRadius = clampedInt(map, "circleRadius", p.circleRadius, 2, 60);
    p.circleThickness = clampedInt(map, "circleThickness", p.circleThickness, 1, 12);
    p.circleDashed = boolValue(map, "circleDashed", p.circleDashed);
    p.circleOpen = clampedInt(map, "circleOpen", p.circleOpen, 0, 180);
    p.circleOpacity = clampedInt(map, "circleOpacity", p.circleOpacity, 0, 100);
    const QString circleColorText = map.value(QStringLiteral("circleColor")).toString().trimmed();
    if (!circleColorText.isEmpty()) {
        const QColor circleColor(circleColorText);
        if (circleColor.isValid())
            p.circleColor = circleColor;
    }

    p.chevronEnabled = boolValue(map, "chevronEnabled", p.chevronEnabled);
    p.chevronAngle = clampedInt(map, "chevronAngle", p.chevronAngle, 20, 120);
    p.chevronLength = clampedInt(map, "chevronLength", p.chevronLength, 2, 30);
    p.chevronGap = clampedInt(map, "chevronGap", p.chevronGap, 0, 40);

    p.outerEnabled = boolValue(map, "outerEnabled", p.outerEnabled);
    p.outerLength = clampedInt(map, "outerLength", p.outerLength, 1, 40);
    p.outerThickness = clampedInt(map, "outerThickness", p.outerThickness, 1, 12);
    p.outerGap = clampedInt(map, "outerGap", p.outerGap, 0, 60);
    p.outerOpacity = clampedInt(map, "outerOpacity", p.outerOpacity, 0, 100);

    p.outlineEnabled = boolValue(map, "outlineEnabled", p.outlineEnabled);
    p.outlineThickness = clampedInt(map, "outlineThickness", p.outlineThickness, 1, 4);
    p.outlineColor = colorValue(map, "outlineColor", p.outlineColor);
    p.outlineOpacity = clampedInt(map, "outlineOpacity", p.outlineOpacity, 0, 100);

    p.offsetX = clampedInt(map, "offsetX", p.offsetX, -50, 50);
    p.offsetY = clampedInt(map, "offsetY", p.offsetY, -50, 50);
    p.monitor = map.value(QStringLiteral("monitor")).toString().trimmed();

    const QJsonValue sensorsValue = QJsonValue::fromVariant(map.value(QStringLiteral("sensors")));
    if (sensorsValue.isObject())
        p.sensors = sensorsValue.toObject();

    p.normalize();
    return p;
}

CrosshairProfile CrosshairProfile::fromJson(const QJsonObject &object)
{
    return fromVariantMap(object.toVariantMap());
}

QVariantMap CrosshairProfile::toVariantMap() const
{
    QVariantMap map;
    map.insert(QStringLiteral("id"), id);
    map.insert(QStringLiteral("name"), name);
    map.insert(QStringLiteral("crossEnabled"), crossEnabled);
    map.insert(QStringLiteral("showTopLine"), showTopLine);
    map.insert(QStringLiteral("xForm"), xForm);
    map.insert(QStringLiteral("rotation"), rotation);
    map.insert(QStringLiteral("lengthX"), lengthX);
    map.insert(QStringLiteral("lengthY"), lengthY);
    map.insert(QStringLiteral("linkedLength"), linkedLength);
    map.insert(QStringLiteral("thickness"), thickness);
    map.insert(QStringLiteral("gap"), gap);
    map.insert(QStringLiteral("roundedCaps"), roundedCaps);
    map.insert(QStringLiteral("color"), color.name(QColor::HexRgb));
    map.insert(QStringLiteral("opacity"), opacity);
    map.insert(QStringLiteral("dotEnabled"), dotEnabled);
    map.insert(QStringLiteral("dotShape"), dotShape);
    map.insert(QStringLiteral("dotSize"), dotSize);
    map.insert(QStringLiteral("dotColor"), dotColor.isValid() ? dotColor.name(QColor::HexRgb) : QString());
    map.insert(QStringLiteral("circleEnabled"), circleEnabled);
    map.insert(QStringLiteral("circleRadius"), circleRadius);
    map.insert(QStringLiteral("circleThickness"), circleThickness);
    map.insert(QStringLiteral("circleDashed"), circleDashed);
    map.insert(QStringLiteral("circleOpen"), circleOpen);
    map.insert(QStringLiteral("circleOpacity"), circleOpacity);
    map.insert(QStringLiteral("circleColor"), circleColor.isValid() ? circleColor.name(QColor::HexRgb) : QString());
    map.insert(QStringLiteral("chevronEnabled"), chevronEnabled);
    map.insert(QStringLiteral("chevronAngle"), chevronAngle);
    map.insert(QStringLiteral("chevronLength"), chevronLength);
    map.insert(QStringLiteral("chevronGap"), chevronGap);
    map.insert(QStringLiteral("outerEnabled"), outerEnabled);
    map.insert(QStringLiteral("outerLength"), outerLength);
    map.insert(QStringLiteral("outerThickness"), outerThickness);
    map.insert(QStringLiteral("outerGap"), outerGap);
    map.insert(QStringLiteral("outerOpacity"), outerOpacity);
    map.insert(QStringLiteral("outlineEnabled"), outlineEnabled);
    map.insert(QStringLiteral("outlineThickness"), outlineThickness);
    map.insert(QStringLiteral("outlineColor"), outlineColor.name(QColor::HexRgb));
    map.insert(QStringLiteral("outlineOpacity"), outlineOpacity);
    map.insert(QStringLiteral("offsetX"), offsetX);
    map.insert(QStringLiteral("offsetY"), offsetY);
    map.insert(QStringLiteral("monitor"), monitor);
    if (!sensors.isEmpty())
        map.insert(QStringLiteral("sensors"), QJsonValue(sensors).toVariant());
    return map;
}

QJsonObject CrosshairProfile::toJson() const
{
    return QJsonObject::fromVariantMap(toVariantMap());
}

void CrosshairProfile::normalize()
{
    if (id.trimmed().isEmpty())
        id = QUuid::createUuid().toString(QUuid::WithoutBraces);
    name = name.trimmed();
    if (name.isEmpty())
        name = QStringLiteral("Unbenannt");

    rotation = std::clamp(rotation, 0, 90);
    lengthX = std::clamp(lengthX, 0, 60);
    lengthY = std::clamp(lengthY, 0, 60);
    thickness = std::clamp(thickness, 1, 12);
    gap = std::clamp(gap, 0, 60);
    opacity = std::clamp(opacity, 10, 100);

    if (!color.isValid())
        color = QColor(QStringLiteral("#00FFFF"));
    if (dotShape != QLatin1String("round") && dotShape != QLatin1String("square"))
        dotShape = QStringLiteral("round");
    dotSize = std::clamp(dotSize, 1, 12);

    circleRadius = std::clamp(circleRadius, 2, 60);
    circleThickness = std::clamp(circleThickness, 1, 12);
    circleOpen = std::clamp(circleOpen, 0, 180);
    circleOpacity = std::clamp(circleOpacity, 0, 100);

    chevronAngle = std::clamp(chevronAngle, 20, 120);
    chevronLength = std::clamp(chevronLength, 2, 30);
    chevronGap = std::clamp(chevronGap, 0, 40);

    outerLength = std::clamp(outerLength, 1, 40);
    outerThickness = std::clamp(outerThickness, 1, 12);
    outerGap = std::clamp(outerGap, 0, 60);
    outerOpacity = std::clamp(outerOpacity, 0, 100);

    outlineThickness = std::clamp(outlineThickness, 1, 4);
    outlineOpacity = std::clamp(outlineOpacity, 0, 100);
    if (!outlineColor.isValid())
        outlineColor = QColor(Qt::black);

    offsetX = std::clamp(offsetX, -50, 50);
    offsetY = std::clamp(offsetY, -50, 50);
    monitor = monitor.trimmed();
}

bool CrosshairProfile::isValid() const
{
    return !id.isEmpty() && !name.isEmpty() && color.isValid() && outlineColor.isValid()
        && thickness >= 1 && opacity >= 10 && opacity <= 100;
}
