// SPDX-License-Identifier: MIT
/**
 * prismaim-overlay — slim, headless crosshair sidecar.
 *
 * Controlled by the PrismAim Studio (Tauri) app over a line-based JSON IPC on
 * stdin/stdout.  No QML, no scene graph, no GPU context: a plain QWindow with
 * a software backing store repaints only on state changes, so idle load is
 * zero.  Game detection (F2, process watcher) keeps running while the main
 * window is hidden.
 *
 * Commands (stdin, one JSON object per line):
 *   {"cmd":"hello"}                          -> {"event":"ready", ...}
 *   {"cmd":"setConfig","config":{...}}      -> apply + persist, then state
 *   {"cmd":"setActive","profileId":"..."}
 *   {"cmd":"setPaused","paused":true}
 *   {"cmd":"setOverlayEnabled","enabled":true}
 *   {"cmd":"setAutoMode","enabled":true}
 *   {"cmd":"getState"}                      -> {"event":"state", ...}
 *   {"cmd":"quit"}
 *
 * Events (stdout, one JSON object per line):
 *   {"event":"ready","version":1,"appVersion":"...","platform":"...",
 *    "layerShell":bool,"configPath":"...","monitors":["..."],"config":{...}}
 *   {"event":"state","overlayVisible":bool,"overlayEnabled":bool,
 *    "paused":bool,"autoMode":bool,"activeProfileId":"...","activeGame":"...",
 *    "monitorName":"..."}
 *   {"event":"game","running":bool,"name":"...","profileId":"..."}
 *   {"event":"overlay","visible":bool}
 *   {"event":"shortcut","action":"toggleSettings"}
 *   {"event":"error","message":"..."}
 */
#include "ConfigManager.h"
#include "GameWatcher.h"
#include "OverlaySurface.h"
#include "ShortcutManager.h"

#include <QGuiApplication>
#include <QJsonArray>
#include <QJsonDocument>
#include <QKeySequence>
#include <QJsonObject>
#include <QScreen>
#include <QSocketNotifier>

#include <cerrno>
#include <cstdio>
#include <fcntl.h>
#include <memory>
#include <unistd.h>

#ifndef PRISMAIM_VERSION_STRING
#define PRISMAIM_VERSION_STRING "0.0.0"
#endif

namespace {

constexpr int kIpcVersion = 1;

void writeEvent(const QJsonObject &event)
{
    QByteArray line = QJsonDocument(event).toJson(QJsonDocument::Compact);
    line.append('\n');
    ::fwrite(line.constData(), 1, static_cast<size_t>(line.size()), stdout);
    ::fflush(stdout);
}

bool layerShellAvailable()
{
#ifdef PRISMAIM_HAVE_LAYER_SHELL
    return QGuiApplication::platformName().contains(QLatin1String("wayland"));
#else
    return false;
#endif
}

class OverlayService : public QObject
{
    Q_OBJECT

public:
    explicit OverlayService(QObject *parent = nullptr);
    ~OverlayService() override;

    void start();

private slots:
    void handleStdin();

private:
    void handleCommand(const QJsonObject &cmd);
    void emitReady();
    void emitState();
    void updateOverlay();
    void syncOverlayProfile();
    QScreen *resolveScreen() const;

    ConfigManager *m_config = nullptr;
    GameWatcher *m_watcher = nullptr;
    ShortcutManager *m_shortcuts = nullptr;
    std::unique_ptr<OverlaySurface> m_overlay;
    QSocketNotifier *m_stdinNotifier = nullptr;
    QByteArray m_stdinBuffer;
    bool m_forceOverlay = false;
    QString m_activeGameName;
    bool m_lastOverlayVisible = false;
};

OverlayService::OverlayService(QObject *parent)
    : QObject(parent)
{
    m_config = new ConfigManager(this, QString(), /*seedPresets=*/false);
    m_watcher = new GameWatcher(this);
    m_watcher->setRules(m_config->ruleList());
    m_shortcuts = new ShortcutManager(this);
    m_overlay = std::make_unique<OverlaySurface>();

    connect(m_shortcuts, &ShortcutManager::toggleRequested, this, [this] {
        QJsonObject event;
        event.insert(QStringLiteral("event"), QStringLiteral("shortcut"));
        event.insert(QStringLiteral("action"), QStringLiteral("toggleSettings"));
        writeEvent(event);
    });

    connect(m_watcher, &GameWatcher::gameStarted, this,
            [this](const QString &, const QString &gameName, const QString &profileId) {
                if (m_config->autoMode() && !profileId.isEmpty()
                    && !m_config->profileName(profileId).isEmpty()) {
                    m_config->selectProfile(profileId);
                }
                m_forceOverlay = false;
                m_activeGameName = gameName;
                syncOverlayProfile();

                QJsonObject event;
                event.insert(QStringLiteral("event"), QStringLiteral("game"));
                event.insert(QStringLiteral("running"), true);
                event.insert(QStringLiteral("name"), gameName);
                event.insert(QStringLiteral("profileId"), profileId);
                writeEvent(event);
                updateOverlay();
            });

    connect(m_watcher, &GameWatcher::gameStopped, this,
            [this](const QString &, const QString &gameName) {
                m_activeGameName.clear();
                m_forceOverlay = false;

                QJsonObject event;
                event.insert(QStringLiteral("event"), QStringLiteral("game"));
                event.insert(QStringLiteral("running"), false);
                event.insert(QStringLiteral("name"), gameName);
                writeEvent(event);
                updateOverlay();
            });

    connect(m_config, &ConfigManager::rulesChanged, this, [this] {
        m_watcher->setRules(m_config->ruleList());
        updateOverlay();
    });
    connect(m_config, &ConfigManager::autoModeChanged, this, [this] {
        m_forceOverlay = false;
        updateOverlay();
    });
    connect(m_config, &ConfigManager::pausedChanged, this, [this] { updateOverlay(); });
    connect(m_config, &ConfigManager::overlayEnabledChanged, this, [this] { updateOverlay(); });
    connect(m_config, &ConfigManager::monitorNameChanged, this, [this] { updateOverlay(); });
    connect(m_config, &ConfigManager::activeProfileChanged, this, [this] {
        syncOverlayProfile();
        updateOverlay();
    });

    connect(qGuiApp, &QGuiApplication::screenAdded, this, [this] { updateOverlay(); });
    connect(qGuiApp, &QGuiApplication::screenRemoved, this, [this] { updateOverlay(); });
    connect(qGuiApp, &QGuiApplication::primaryScreenChanged, this, [this] { updateOverlay(); });

    m_stdinNotifier = new QSocketNotifier(STDIN_FILENO, QSocketNotifier::Read, this);
    // Non-blocking, damit die Qt-Eventloop zwischen zwei Kommandos weiterläuft
    // (Expose-Events, Repaints, Timer). Ohne O_NONBLOCK blockiert read() nach
    // dem letzten Kommando und das Overlay bekommt nie ein Bild.
    const int stdinFlags = ::fcntl(STDIN_FILENO, F_GETFL, 0);
    if (stdinFlags >= 0)
        ::fcntl(STDIN_FILENO, F_SETFL, stdinFlags | O_NONBLOCK);

    connect(m_stdinNotifier, &QSocketNotifier::activated, this, &OverlayService::handleStdin);
}

OverlayService::~OverlayService()
{
    m_config->saveNow();
}

void OverlayService::start()
{
    m_shortcuts->registerToggleShortcut(QKeySequence(Qt::Key_F2));
    m_watcher->start();
    updateOverlay();
}

void OverlayService::handleStdin()
{
    // Drain everything available; the parent may write several commands at once.
    char buffer[8192];
    ssize_t count = 0;
    while ((count = ::read(STDIN_FILENO, buffer, sizeof(buffer))) > 0) {
        m_stdinBuffer.append(buffer, static_cast<int>(count));
        int newline = 0;
        while ((newline = m_stdinBuffer.indexOf('\n')) >= 0) {
            const QByteArray line = m_stdinBuffer.left(newline).trimmed();
            m_stdinBuffer.remove(0, newline + 1);
            if (line.isEmpty())
                continue;
            const QJsonDocument doc = QJsonDocument::fromJson(line);
            if (!doc.isObject()) {
                QJsonObject event;
                event.insert(QStringLiteral("event"), QStringLiteral("error"));
                event.insert(QStringLiteral("message"), QStringLiteral("Ungültiges JSON-Kommando."));
                writeEvent(event);
                continue;
            }
            handleCommand(doc.object());
        }
    }

    if (count == 0 || (count < 0 && errno != EAGAIN)) {
        // stdin closed: the parent app is gone, shut down cleanly.
        QCoreApplication::quit();
    }
}

void OverlayService::handleCommand(const QJsonObject &cmd)
{
    const QString command = cmd.value(QStringLiteral("cmd")).toString();

    if (command == QLatin1String("hello")) {
        emitReady();
    } else if (command == QLatin1String("setConfig")) {
        QString error;
        if (!m_config->applyExternalConfig(cmd.value(QStringLiteral("config")).toObject(), &error)) {
            QJsonObject event;
            event.insert(QStringLiteral("event"), QStringLiteral("error"));
            event.insert(QStringLiteral("message"), error);
            writeEvent(event);
            return;
        }
        syncOverlayProfile();
        emitState();
    } else if (command == QLatin1String("setActive")) {
        const QString profileId = cmd.value(QStringLiteral("profileId")).toString();
        if (!m_config->selectProfile(profileId)) {
            QJsonObject event;
            event.insert(QStringLiteral("event"), QStringLiteral("error"));
            event.insert(QStringLiteral("message"),
                         QStringLiteral("Profil nicht gefunden: %1").arg(profileId));
            writeEvent(event);
        }
    } else if (command == QLatin1String("setPaused")) {
        m_config->setPaused(cmd.value(QStringLiteral("paused")).toBool());
    } else if (command == QLatin1String("setOverlayEnabled")) {
        const bool enabled = cmd.value(QStringLiteral("enabled")).toBool();
        m_forceOverlay = enabled && m_config->autoMode() && !m_watcher->hasGame();
        m_config->setOverlayEnabled(enabled);
    } else if (command == QLatin1String("setAutoMode")) {
        m_config->setAutoMode(cmd.value(QStringLiteral("enabled")).toBool());
    } else if (command == QLatin1String("getState")) {
        emitState();
    } else if (command == QLatin1String("quit")) {
        m_config->saveNow();
        QCoreApplication::quit();
    } else {
        QJsonObject event;
        event.insert(QStringLiteral("event"), QStringLiteral("error"));
        event.insert(QStringLiteral("message"), QStringLiteral("Unbekanntes Kommando: %1").arg(command));
        writeEvent(event);
    }
}

void OverlayService::emitReady()
{
    QJsonObject event;
    event.insert(QStringLiteral("event"), QStringLiteral("ready"));
    event.insert(QStringLiteral("version"), kIpcVersion);
    event.insert(QStringLiteral("appVersion"),
                 QString::fromLatin1(PRISMAIM_VERSION_STRING));
    event.insert(QStringLiteral("platform"), QGuiApplication::platformName());
    event.insert(QStringLiteral("layerShell"), layerShellAvailable());
    event.insert(QStringLiteral("configPath"), m_config->configFilePath());

    QJsonArray monitors;
    const QList<QScreen *> screens = QGuiApplication::screens();
    for (QScreen *screen : screens) {
        if (screen)
            monitors.append(screen->name());
    }
    event.insert(QStringLiteral("monitors"), monitors);

    event.insert(QStringLiteral("config"), m_config->configJson());
    writeEvent(event);
}

void OverlayService::emitState()
{
    QJsonObject event;
    event.insert(QStringLiteral("event"), QStringLiteral("state"));
    event.insert(QStringLiteral("overlayVisible"), m_overlay->isVisible());
    event.insert(QStringLiteral("overlayEnabled"), m_config->overlayEnabled());
    event.insert(QStringLiteral("paused"), m_config->paused());
    event.insert(QStringLiteral("autoMode"), m_config->autoMode());
    event.insert(QStringLiteral("activeProfileId"), m_config->activeProfileId());
    event.insert(QStringLiteral("activeGame"), m_activeGameName);
    event.insert(QStringLiteral("monitorName"), m_config->monitorName());
    writeEvent(event);
}

void OverlayService::updateOverlay()
{
    const bool manual = !m_config->autoMode();
    const bool gameRunning = m_watcher->hasGame();
    const bool want = m_config->overlayEnabled() && !m_config->paused()
        && (manual || gameRunning || m_forceOverlay);

    if (want)
        m_overlay->showOnScreen(resolveScreen());
    else
        m_overlay->hideOverlay();

    if (m_overlay->isVisible() != m_lastOverlayVisible) {
        m_lastOverlayVisible = m_overlay->isVisible();
        QJsonObject event;
        event.insert(QStringLiteral("event"), QStringLiteral("overlay"));
        event.insert(QStringLiteral("visible"), m_lastOverlayVisible);
        writeEvent(event);
    }
    emitState();
}

void OverlayService::syncOverlayProfile()
{
    if (ProfileObject *object = m_config->activeProfile())
        m_overlay->setProfile(object->profile());
}

QScreen *OverlayService::resolveScreen() const
{
    if (m_config->monitorName().isEmpty())
        return QGuiApplication::primaryScreen();
    const QList<QScreen *> screens = QGuiApplication::screens();
    for (QScreen *screen : screens) {
        if (screen && screen->name() == m_config->monitorName())
            return screen;
    }
    return QGuiApplication::primaryScreen();
}

} // namespace

int main(int argc, char *argv[])
{
    QGuiApplication app(argc, argv);
    QCoreApplication::setApplicationName(QStringLiteral("prismaim-overlay"));
    QCoreApplication::setApplicationVersion(QString::fromLatin1(PRISMAIM_VERSION_STRING));
    QCoreApplication::setOrganizationName(QStringLiteral("PrismAim"));

    OverlayService service;
    service.start();
    return app.exec();
}

#include "overlay_main.moc"