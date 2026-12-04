// SPDX-License-Identifier: MIT
#pragma once

#include "GameRule.h"

#include <QList>
#include <QObject>
#include <QString>
#include <QTimer>
#include <QVariantList>

struct ProcessInfo
{
    qint64 pid = 0;
    QString comm;
    QString cmdline;
    QString exePath;
    QString exeName;
};

/**
 * Tiny /proc scanner.  Runs every 1.5 s, matches enabled game rules against
 * the process name/executable and emits exactly one transition per game
 * session.  Arguments are ignored.  No compositor polling, no GPU work, no
 * injection.
 */
class GameWatcher : public QObject
{
    Q_OBJECT

public:
    explicit GameWatcher(QObject *parent = nullptr);

    void setRules(const QList<GameRule> &rules);
    void start();
    void stop();

    bool hasGame() const { return !m_activeRuleId.isEmpty(); }
    GameRule activeRule() const;
    QString activeGameName() const { return m_activeGameName; }

    static QList<ProcessInfo> scanProcesses();
    static QVariantList listProcesses();
    static bool matchesProcess(const QString &comm, const QString &cmdline, const QString &pattern);
    static bool isRelevantProcess(const ProcessInfo &process);

    static constexpr int scanIntervalMs = 1500;

signals:
    void gameStarted(const QString &ruleId, const QString &gameName, const QString &profileId);
    void gameStopped(const QString &ruleId, const QString &gameName);
    void activeRuleChanged();

private slots:
    void scan();

private:
    QTimer m_timer;
    QList<GameRule> m_rules;
    QString m_activeRuleId;
    QString m_activeGameName;
};
