// SPDX-License-Identifier: MIT
#include "GameWatcher.h"

#include <QCoreApplication>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QRegularExpression>
#include <QSet>

#include <algorithm>

#ifdef Q_OS_UNIX
#include <unistd.h>
#endif

namespace {

const QSet<QString> &processBlocklist()
{
    static const QSet<QString> blocklist = {
        QStringLiteral("prismaim"),
        QStringLiteral("kwin_wayland"),
        QStringLiteral("kwin_x11"),
        QStringLiteral("kwin_wayland_wrapper"),
        QStringLiteral("plasmashell"),
        QStringLiteral("kded6"),
        QStringLiteral("kded5"),
        QStringLiteral("kactivitymanagerd"),
        QStringLiteral("systemd"),
        QStringLiteral("systemd-user"),
        QStringLiteral("dbus-daemon"),
        QStringLiteral("dbus-broker"),
        QStringLiteral("pipewire"),
        QStringLiteral("wireplumber"),
        QStringLiteral("pulseaudio"),
        QStringLiteral("xdg-desktop-portal"),
        QStringLiteral("xdg-desktop-portal-kde"),
        QStringLiteral("xdg-dbus-proxy"),
        QStringLiteral("kdeconnectd"),
        QStringLiteral("discover"),
        QStringLiteral("packagekitd"),
        QStringLiteral("konsole"),
        QStringLiteral("yakuake"),
        QStringLiteral("dolphin"),
        QStringLiteral("systemsettings"),
        QStringLiteral("spectacle"),
        QStringLiteral("gwenview"),
        QStringLiteral("steam"),
        QStringLiteral("steamwebhelper"),
        QStringLiteral("heroic"),
        QStringLiteral("lutris"),
        QStringLiteral("bottles"),
        QStringLiteral("gamescope"),
        QStringLiteral("wine"),
        QStringLiteral("wineserver"),
        QStringLiteral("proton"),
        QStringLiteral("python3"),
        QStringLiteral("python"),
        QStringLiteral("node"),
        QStringLiteral("kworker"),
    };
    return blocklist;
}

QString cleanExeTarget(QString target)
{
    if (target.endsWith(QLatin1String(" (deleted)")))
        target.chop(10);
    return target;
}

} // namespace

GameWatcher::GameWatcher(QObject *parent)
    : QObject(parent)
{
    m_timer.setInterval(scanIntervalMs);
    m_timer.setTimerType(Qt::CoarseTimer);
    connect(&m_timer, &QTimer::timeout, this, &GameWatcher::scan);
}

void GameWatcher::setRules(const QList<GameRule> &rules)
{
    m_rules = rules;
    if (m_timer.isActive())
        scan();
}

void GameWatcher::start()
{
    scan();
    m_timer.start();
}

void GameWatcher::stop()
{
    m_timer.stop();
    if (!m_activeRuleId.isEmpty()) {
        const QString oldId = m_activeRuleId;
        const QString oldName = m_activeGameName;
        m_activeRuleId.clear();
        m_activeGameName.clear();
        emit gameStopped(oldId, oldName);
        emit activeRuleChanged();
    }
}

GameRule GameWatcher::activeRule() const
{
    for (const GameRule &rule : m_rules) {
        if (rule.id == m_activeRuleId)
            return rule;
    }
    return {};
}

QList<ProcessInfo> GameWatcher::scanProcesses()
{
    QList<ProcessInfo> result;
    const QDir procDir(QStringLiteral("/proc"));
    const QStringList entries =
        procDir.entryList(QDir::Dirs | QDir::NoDotAndDotDot, QDir::Name);
#ifdef Q_OS_UNIX
    const uid_t ownUid = ::getuid();
#endif
    const qint64 ownPid = QCoreApplication::applicationPid();

    result.reserve(entries.size() / 3);

    for (const QString &entry : entries) {
        bool ok = false;
        const qint64 pid = entry.toLongLong(&ok);
        if (!ok || pid <= 0 || pid == ownPid)
            continue;

        const QString base = QStringLiteral("/proc/") + entry;
        const QFileInfo procInfo(base);
        if (!procInfo.exists())
            continue;
#ifdef Q_OS_UNIX
        if (procInfo.ownerId() != ownUid)
            continue;
#endif

        QFile commFile(base + QStringLiteral("/comm"));
        if (!commFile.open(QIODevice::ReadOnly))
            continue;
        const QString comm = QString::fromLocal8Bit(commFile.readAll()).trimmed();
        if (comm.isEmpty())
            continue;

        QString cmdline;
        QFile cmdlineFile(base + QStringLiteral("/cmdline"));
        if (cmdlineFile.open(QIODevice::ReadOnly)) {
            QByteArray data = cmdlineFile.readAll();
            for (char &c : data) {
                if (c == '\0')
                    c = ' ';
            }
            cmdline = QString::fromLocal8Bit(data).trimmed();
        }

        QString exePath;
        const QFileInfo exeInfo(base + QStringLiteral("/exe"));
        if (exeInfo.isSymLink())
            exePath = cleanExeTarget(exeInfo.symLinkTarget());

        ProcessInfo info;
        info.pid = pid;
        info.comm = comm;
        info.cmdline = cmdline;
        info.exePath = exePath;
        info.exeName = exePath.isEmpty() ? QString() : QFileInfo(exePath).fileName();
        if (info.exeName.isEmpty() && !cmdline.isEmpty())
            info.exeName = QFileInfo(cmdline.section(QLatin1Char(' '), 0, 0)).fileName();
        result.append(info);
    }
    return result;
}

bool GameWatcher::isRelevantProcess(const ProcessInfo &process)
{
    if (process.cmdline.isEmpty())
        return false;
    const QString exe = process.exeName.toLower();
    const QString comm = process.comm.toLower();
    if (processBlocklist().contains(exe) || processBlocklist().contains(comm))
        return false;
    // Kernel threads and containers with unreadable command lines.
    if (process.cmdline.startsWith(QLatin1Char('[')))
        return false;
    return true;
}

QVariantList GameWatcher::listProcesses()
{
    QVariantList list;
    QSet<QString> seen;
    const QList<ProcessInfo> processes = scanProcesses();
    for (const ProcessInfo &process : processes) {
        if (!isRelevantProcess(process))
            continue;
        const QString key = process.exeName.toLower() + QLatin1Char('|') + process.comm.toLower();
        if (seen.contains(key))
            continue;
        seen.insert(key);

        const QString pattern = process.exeName.isEmpty() ? process.comm : process.exeName;
        QVariantMap map;
        map.insert(QStringLiteral("pid"), process.pid);
        map.insert(QStringLiteral("name"), process.comm);
        map.insert(QStringLiteral("exe"), process.exeName);
        map.insert(QStringLiteral("pattern"), pattern);
        map.insert(QStringLiteral("cmdline"), process.cmdline.left(300));
        list.append(map);
    }

    std::sort(list.begin(), list.end(), [](const QVariant &a, const QVariant &b) {
        return a.toMap().value(QStringLiteral("name")).toString().toLower()
            < b.toMap().value(QStringLiteral("name")).toString().toLower();
    });
    return list;
}

bool GameWatcher::matchesProcess(const QString &comm, const QString &cmdline, const QString &pattern)
{
    // Only the executable counts. Arguments can contain arbitrary words (file
    // names, URLs, search terms) and must never trigger a game rule.
    const QString executable = cmdline.section(QLatin1Char(' '), 0, 0);
    const QString executableName = QFileInfo(executable).fileName();
    const QStringList haystack = {comm, executable, executableName};

    const QStringList alternatives = pattern.split(QLatin1Char('|'), Qt::SkipEmptyParts);
    for (QString alternative : alternatives) {
        alternative = alternative.trimmed();
        if (alternative.size() < 2)
            continue;

        if (alternative.startsWith(QLatin1String("re:"))) {
            const QString expressionText = alternative.mid(3);
            if (expressionText.isEmpty())
                continue;
            QRegularExpression expression(expressionText,
                                          QRegularExpression::CaseInsensitiveOption);
            if (!expression.isValid())
                continue;
            for (const QString &value : haystack) {
                if (expression.match(value).hasMatch())
                    return true;
            }
            continue;
        }

        for (const QString &value : haystack) {
            if (value.contains(alternative, Qt::CaseInsensitive))
                return true;
        }
    }
    return false;
}

void GameWatcher::scan()
{
    const QList<ProcessInfo> processes = scanProcesses();

    QString matchedRuleId;
    QString matchedGameName;
    for (const GameRule &rule : m_rules) {
        if (!rule.enabled || rule.pattern.trimmed().isEmpty())
            continue;
        for (const ProcessInfo &process : processes) {
            const QString executable = process.exeName.isEmpty()
                ? process.cmdline.section(QLatin1Char(' '), 0, 0)
                : process.exeName;
            if (matchesProcess(process.comm, executable, rule.pattern)) {
                matchedRuleId = rule.id;
                matchedGameName = rule.gameName;
                break;
            }
        }
        if (!matchedRuleId.isEmpty())
            break;
    }

    if (matchedRuleId == m_activeRuleId)
        return;

    if (!m_activeRuleId.isEmpty())
        emit gameStopped(m_activeRuleId, m_activeGameName);

    m_activeRuleId = matchedRuleId;
    m_activeGameName = matchedGameName;

    if (!m_activeRuleId.isEmpty()) {
        const GameRule rule = activeRule();
        emit gameStarted(m_activeRuleId, m_activeGameName, rule.profileId);
    }
    emit activeRuleChanged();
}
