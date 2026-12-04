// SPDX-License-Identifier: MIT
#pragma once

#include <QJsonObject>
#include <QString>
#include <QVariantMap>

/** A game detection rule: a process pattern mapped to a crosshair profile. */
struct GameRule
{
    QString id;
    QString gameName;
    QString pattern;      // case-insensitive substring, alternatives separated by '|'
    QString profileId;
    bool enabled = true;

    static GameRule fromVariantMap(const QVariantMap &map);
    static GameRule fromJson(const QJsonObject &object);
    QVariantMap toVariantMap() const;
    QJsonObject toJson() const;
    void normalize();

    bool isValid() const;
};
