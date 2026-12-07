// SPDX-License-Identifier: MIT
#pragma once

#include <QColor>
#include <QJsonObject>
#include <QString>
#include <QVariantMap>

/**
 * Plain value type describing one crosshair.  It is deliberately independent
 * from QtQuick so it can be unit-tested and serialized without a GUI.
 */
struct CrosshairProfile
{
    QString id;
    QString name = QStringLiteral("Unbenannt");

    // Inner cross
    bool crossEnabled = true;
    bool showTopLine = true;      // false => T shape
    bool xForm = false;           // rotated cross
    int rotation = 0;             // 0..90 degrees
    int lengthX = 4;
    int lengthY = 4;
    bool linkedLength = true;
    int thickness = 2;
    int gap = 2;
    bool roundedCaps = false;     // rounded line ends (web parity)

    // Colour and visibility
    QColor color = QColor(QStringLiteral("#00FFFF"));
    int opacity = 100;            // 10..100 percent

    // Centre dot
    bool dotEnabled = false;
    QString dotShape = QStringLiteral("round"); // round | square
    int dotSize = 2;
    QColor dotColor;              // invalid => inherit color

    // Ring / circle
    bool circleEnabled = false;
    int circleRadius = 14;
    int circleThickness = 1;
    bool circleDashed = false;
    int circleOpen = 0;           // degrees of the ring that are omitted (0..180)
    int circleOpacity = 100;
    QColor circleColor;           // invalid => inherit color

    // Chevron
    bool chevronEnabled = false;
    int chevronAngle = 60;
    int chevronLength = 6;
    int chevronGap = 4;

    // Outer lines
    bool outerEnabled = false;
    int outerLength = 8;
    int outerThickness = 1;
    int outerGap = 10;
    int outerOpacity = 100;

    // Outline
    bool outlineEnabled = false;
    int outlineThickness = 1;
    QColor outlineColor = QColor(Qt::black);
    int outlineOpacity = 100;

    // Placement
    int offsetX = 0;
    int offsetY = 0;
    QString monitor;              // empty => primary screen

    // Reactive sensors (web feature).  Stored and round-tripped verbatim so
    // the desktop overlay never loses data; the overlay itself renders the
    // static profile (sensor dynamics are a preview-only feature).
    QJsonObject sensors;

    static CrosshairProfile defaults();
    static CrosshairProfile fromVariantMap(const QVariantMap &map);
    static CrosshairProfile fromJson(const QJsonObject &object);

    QVariantMap toVariantMap() const;
    QJsonObject toJson() const;

    /** Clamps every value into its supported range and repairs invalid data. */
    void normalize();

    bool isValid() const;

    friend inline bool operator==(const CrosshairProfile &lhs, const CrosshairProfile &rhs)
    {
        return lhs.toJson() == rhs.toJson();
    }
    friend inline bool operator!=(const CrosshairProfile &lhs, const CrosshairProfile &rhs)
    {
        return !(lhs == rhs);
    }
};

using CrosshairProfileList = QList<CrosshairProfile>;
