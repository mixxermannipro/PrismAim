// SPDX-License-Identifier: MIT
#include "GameRule.h"

#include <QUuid>

GameRule GameRule::fromVariantMap(const QVariantMap &map)
{
    GameRule rule;
    rule.id = map.value(QStringLiteral("id")).toString().trimmed();
    if (rule.id.isEmpty())
        rule.id = QUuid::createUuid().toString(QUuid::WithoutBraces);
    rule.gameName = map.value(QStringLiteral("gameName")).toString().trimmed();
    rule.pattern = map.value(QStringLiteral("pattern")).toString().trimmed();
    rule.profileId = map.value(QStringLiteral("profileId")).toString().trimmed();
    rule.enabled = map.value(QStringLiteral("enabled"), true).toBool();
    rule.normalize();
    return rule;
}

GameRule GameRule::fromJson(const QJsonObject &object)
{
    return fromVariantMap(object.toVariantMap());
}

QVariantMap GameRule::toVariantMap() const
{
    QVariantMap map;
    map.insert(QStringLiteral("id"), id);
    map.insert(QStringLiteral("gameName"), gameName);
    map.insert(QStringLiteral("pattern"), pattern);
    map.insert(QStringLiteral("profileId"), profileId);
    map.insert(QStringLiteral("enabled"), enabled);
    return map;
}

QJsonObject GameRule::toJson() const
{
    return QJsonObject::fromVariantMap(toVariantMap());
}

void GameRule::normalize()
{
    if (id.trimmed().isEmpty())
        id = QUuid::createUuid().toString(QUuid::WithoutBraces);
    gameName = gameName.trimmed();
    if (gameName.isEmpty())
        gameName = QStringLiteral("Unbekanntes Spiel");
    pattern = pattern.trimmed();
    profileId = profileId.trimmed();
}

bool GameRule::isValid() const
{
    return !id.isEmpty() && !gameName.isEmpty() && pattern.size() >= 2;
}
