// SPDX-License-Identifier: MIT
#include "AppController.h"

#include "ConfigManager.h"
#include "GameWatcher.h"
#include "OverlayWindow.h"
#include "ShortcutManager.h"

#include <QAction>
#include <QApplication>
#include <QCoreApplication>
#include <QEvent>
#include <QGuiApplication>
#include <QKeyEvent>
#include <QKeySequence>
#include <QMenu>
#include <QPainter>
#include <QPixmap>
#include <QQmlApplicationEngine>
#include <QQmlContext>
#include <QQuickWindow>
#include <QRegularExpression>
#include <QScreen>
#include <QSystemTrayIcon>
#include <QTimer>

#ifdef PRISMAIM_HAVE_DBUS
#include "ControlAdaptor.h"

#include <QDBusConnection>
#include <QDBusError>
#endif

#include <algorithm>

AppController::AppController(ConfigManager *config, bool trayEnabled, QObject *parent)
    : QObject(parent)
    , m_config(config)
    , m_trayEnabled(trayEnabled)
{
    m_watcher = new GameWatcher(this);
    m_watcher->setRules(m_config->ruleList());

    m_shortcuts = new ShortcutManager(this);

    m_overlay = std::make_unique<OverlayWindow>(m_config);

    buildEngine();
    if (m_trayEnabled)
        setupTray();
    setupDBus();

    connect(m_shortcuts, &ShortcutManager::toggleRequested, this, &AppController::toggleSettings);

    connect(m_watcher, &GameWatcher::gameStarted, this,
            [this](const QString &, const QString &gameName, const QString &profileId) {
                if (m_config->autoMode() && !profileId.isEmpty()
                    && !m_config->profileName(profileId).isEmpty()) {
                    m_config->selectProfile(profileId);
                }
                m_forceOverlay = false;
                m_activeGameName = gameName;
                emit activeGameChanged();
                if (m_config->hideSettingsOnGameStart() && m_settingsVisible)
                    hideSettings();
                updateOverlayState();
            });

    connect(m_watcher, &GameWatcher::gameStopped, this,
            [this](const QString &, const QString &) {
                m_activeGameName.clear();
                m_forceOverlay = false;
                emit activeGameChanged();
                updateOverlayState();
            });

    connect(m_watcher, &GameWatcher::activeRuleChanged, this, &AppController::updateStatus);

    connect(m_config, &ConfigManager::rulesChanged, this, [this] {
        m_watcher->setRules(m_config->ruleList());
        updateOverlayState();
    });
    connect(m_config, &ConfigManager::autoModeChanged, this, [this] {
        m_forceOverlay = false;
        updateOverlayState();
        if (m_autoAction)
            m_autoAction->setChecked(m_config->autoMode());
    });
    connect(m_config, &ConfigManager::pausedChanged, this, [this] {
        updateOverlayState();
        if (m_pauseAction)
            m_pauseAction->setChecked(m_config->paused());
    });
    connect(m_config, &ConfigManager::overlayEnabledChanged, this, [this] {
        updateOverlayState();
        if (m_overlayAction)
            m_overlayAction->setChecked(m_config->overlayEnabled());
    });
    connect(m_config, &ConfigManager::monitorNameChanged, this, &AppController::updateOverlayState);
    connect(m_config, &ConfigManager::profilesChanged, this, &AppController::rebuildProfileMenu);
    connect(m_config, &ConfigManager::activeProfileIdChanged, this, &AppController::rebuildProfileMenu);
    connect(m_config, &ConfigManager::activeProfileChanged, this, &AppController::updateStatus);

    connect(qGuiApp, &QGuiApplication::screenAdded, this, [this] {
        emit monitorsChanged();
        updateOverlayState();
    });
    connect(qGuiApp, &QGuiApplication::screenRemoved, this, [this] {
        emit monitorsChanged();
        updateOverlayState();
    });
    connect(qGuiApp, &QGuiApplication::primaryScreenChanged, this, [this] {
        emit monitorsChanged();
        updateOverlayState();
    });

    m_shortcuts->registerToggleShortcut(QKeySequence(Qt::Key_F2));
    emit shortcutTextChanged();

    m_watcher->start();
    updateOverlayState();
}

AppController::~AppController()
{
    if (m_tray) {
        m_tray->hide();
        m_tray->setContextMenu(nullptr);
    }
    delete m_trayMenu;
    m_trayMenu = nullptr;
}

bool AppController::initialize()
{
    return settingsReady() && overlayReady();
}

void AppController::buildEngine()
{
    m_engine = new QQmlApplicationEngine(this);
    m_engine->rootContext()->setContextProperty(QStringLiteral("app"), this);
    m_engine->rootContext()->setContextProperty(QStringLiteral("config"), m_config);
    m_engine->loadFromModule(QStringLiteral("PrismAim"), QStringLiteral("Main"));

    if (!m_engine->rootObjects().isEmpty()) {
        m_window = qobject_cast<QQuickWindow *>(m_engine->rootObjects().constFirst());
        if (m_window)
            m_window->installEventFilter(this);
    }
}

bool AppController::settingsReady() const
{
    return m_window != nullptr;
}

bool AppController::overlayReady() const
{
    return m_overlay && m_overlay->overlayReady();
}

QString AppController::configPath() const
{
    return m_config->configFilePath();
}

QString AppController::version() const
{
    return QCoreApplication::applicationVersion();
}

bool AppController::overlayVisible() const
{
    return m_overlay && m_overlay->isVisible();
}

QStringList AppController::monitors() const
{
    QStringList names;
    const QList<QScreen *> screens = QGuiApplication::screens();
    for (QScreen *screen : screens) {
        if (!screen)
            continue;
        const QString name = screen->name().trimmed();
        names.append(name.isEmpty() ? tr("Bildschirm %1").arg(names.size() + 1) : name);
    }
    return names;
}

QString AppController::shortcutText() const
{
    return m_shortcuts ? m_shortcuts->shortcutText() : QStringLiteral("F2");
}

QScreen *AppController::resolveScreen() const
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

void AppController::updateOverlayState()
{
    if (!m_overlay)
        return;

    const bool manual = !m_config->autoMode();
    const bool gameRunning = m_watcher->hasGame();
    const bool want = m_config->overlayEnabled() && !m_config->paused()
        && (manual || gameRunning || m_forceOverlay);

    if (want)
        m_overlay->showOnScreen(resolveScreen());
    else
        m_overlay->hideOverlay();

    emit overlayVisibleChanged();
    updateStatus();
}

void AppController::updateStatus()
{
    QString status;
    if (m_config->paused()) {
        status = tr("Pausiert");
    } else if (!m_config->autoMode()) {
        status = m_config->overlayEnabled() ? tr("Crosshair aktiv") : tr("Crosshair inaktiv");
    } else if (m_watcher->hasGame()) {
        status = tr("Automatik · %1").arg(m_watcher->activeGameName());
    } else {
        status = tr("Automatik · bereit");
    }

    if (m_statusText != status) {
        m_statusText = status;
        emit statusTextChanged();
    }
    if (m_tray)
        m_tray->setToolTip(QStringLiteral("PrismAim – ") + status);
    if (m_pauseAction)
        m_pauseAction->setChecked(m_config->paused());
    if (m_overlayAction)
        m_overlayAction->setChecked(m_config->overlayEnabled());
    if (m_autoAction)
        m_autoAction->setChecked(m_config->autoMode());
}

void AppController::toggleSettings()
{
    if (m_settingsVisible)
        hideSettings();
    else
        showSettings();
}

void AppController::showSettings()
{
    if (!m_window)
        return;

    if (!m_settingsVisible) {
        m_settingsVisible = true;
        emit settingsVisibleChanged();
    }

    m_window->show();
    m_window->raise();
    m_window->requestActivate();

    // KGlobalAccel 6.32+ forwards an XDG activation token.  Request activation
    // once more after the window is mapped so KWin can honour it reliably.
    QTimer::singleShot(0, m_window, [this] {
        if (m_window && m_settingsVisible) {
            m_window->raise();
            m_window->requestActivate();
        }
    });
}

void AppController::hideSettings()
{
    if (!m_settingsVisible && (!m_window || !m_window->isVisible()))
        return;
    m_settingsVisible = false;
    emit settingsVisibleChanged();
    if (m_window)
        m_window->hide();
}

void AppController::toggleOverlay()
{
    if (m_overlay && m_overlay->isVisible()) {
        m_forceOverlay = false;
        m_config->setOverlayEnabled(false);
    } else {
        m_forceOverlay = true;
        m_config->setOverlayEnabled(true);
    }
    updateOverlayState();
}

void AppController::setProfile(const QString &profileId)
{
    m_config->selectProfile(profileId);
}

void AppController::setPaused(bool paused)
{
    m_config->setPaused(paused);
}

void AppController::quit()
{
    m_config->saveNow();
    if (m_tray)
        m_tray->hide();
    QCoreApplication::quit();
}

bool AppController::grabScreenshot(const QString &path)
{
    if (!m_window)
        return false;
    m_window->show();
    m_window->raise();
    m_window->requestActivate();
    const QImage image = m_window->grabWindow();
    if (image.isNull())
        return false;
    return QPixmap::fromImage(image).save(path);
}

void AppController::setInitialPage(int index)
{
    if (!m_window)
        return;
    if (QObject *stack = m_window->findChild<QObject *>(QStringLiteral("pageStack")))
        stack->setProperty("currentIndex", std::clamp(index, 0, 2));
}

QVariantList AppController::listProcesses() const
{
    return GameWatcher::listProcesses();
}

QString AppController::cleanGameName(const QString &raw) const
{
    QString name = raw.trimmed();
    if (name.isEmpty())
        return tr("Unbekanntes Spiel");
    name.remove(QRegularExpression(QStringLiteral("\\.exe$"), QRegularExpression::CaseInsensitiveOption));
    name.remove(QRegularExpression(QStringLiteral("-(Win64|Win32)-(Shipping|Debug|Test)$"),
                                   QRegularExpression::CaseInsensitiveOption));
    name.remove(QRegularExpression(QStringLiteral("[-_](x64|x86|dx11|dx12|vk)$"),
                                   QRegularExpression::CaseInsensitiveOption));
    name.replace(QLatin1Char('_'), QLatin1Char(' '));
    return name.trimmed();
}

QString AppController::addRuleFromProcess(qint64 pid, const QString &profileId)
{
    const QList<ProcessInfo> processes = GameWatcher::scanProcesses();
    for (const ProcessInfo &process : processes) {
        if (process.pid != pid)
            continue;
        const QString pattern = process.exeName.isEmpty() ? process.comm : process.exeName;
        if (pattern.isEmpty())
            return QString();
        const QString name = cleanGameName(pattern);
        return m_config->addRule(name, pattern, profileId);
    }
    return QString();
}

bool AppController::eventFilter(QObject *watched, QEvent *event)
{
    if (watched == m_window && event->type() == QEvent::KeyPress) {
        auto *keyEvent = static_cast<QKeyEvent *>(event);
        if (keyEvent->key() == Qt::Key_F2) {
            toggleSettings();
            return true;
        }
    }
    return QObject::eventFilter(watched, event);
}

QIcon AppController::makeTrayIcon() const
{
    QPixmap pixmap(64, 64);
    pixmap.fill(Qt::transparent);

    QPainter painter(&pixmap);
    painter.setRenderHint(QPainter::Antialiasing, true);

    // Dark halo for light panels, then bright crosshair arms.
    painter.setPen(QPen(QColor(0, 0, 0, 150), 11, Qt::SolidLine, Qt::SquareCap));
    painter.drawLine(32, 8, 32, 24);
    painter.drawLine(32, 40, 32, 56);
    painter.drawLine(8, 32, 24, 32);
    painter.drawLine(40, 32, 56, 32);

    painter.setPen(QPen(QColor(0xF2, 0xF2, 0xF4), 7, Qt::SolidLine, Qt::SquareCap));
    painter.drawLine(32, 8, 32, 24);
    painter.drawLine(32, 40, 32, 56);
    painter.drawLine(8, 32, 24, 32);
    painter.drawLine(40, 32, 56, 32);

    painter.setPen(Qt::NoPen);
    painter.setBrush(QColor(0x0A, 0x84, 0xFF));
    painter.drawEllipse(QPointF(32, 32), 5.0, 5.0);
    painter.end();

    return QIcon(pixmap);
}

void AppController::setupTray()
{
    if (!QSystemTrayIcon::isSystemTrayAvailable())
        return;

    m_tray = new QSystemTrayIcon(makeTrayIcon(), this);
    m_tray->setToolTip(QStringLiteral("PrismAim"));

    m_trayMenu = new QMenu();
    QAction *settingsAction = m_trayMenu->addAction(tr("Einstellungen …\tF2"));
    connect(settingsAction, &QAction::triggered, this, &AppController::showSettings);

    m_profileMenu = m_trayMenu->addMenu(tr("Crosshair-Profil"));
    rebuildProfileMenu();

    m_trayMenu->addSeparator();

    m_overlayAction = m_trayMenu->addAction(tr("Overlay anzeigen"));
    m_overlayAction->setCheckable(true);
    m_overlayAction->setChecked(m_config->overlayEnabled());
    connect(m_overlayAction, &QAction::toggled, this, [this](bool checked) {
        m_forceOverlay = checked && m_config->autoMode() && !m_watcher->hasGame();
        m_config->setOverlayEnabled(checked);
        updateOverlayState();
    });

    m_pauseAction = m_trayMenu->addAction(tr("Crosshair pausieren"));
    m_pauseAction->setCheckable(true);
    m_pauseAction->setChecked(m_config->paused());
    connect(m_pauseAction, &QAction::toggled, this, &AppController::setPaused);

    m_autoAction = m_trayMenu->addAction(tr("Automatische Spielerkennung"));
    m_autoAction->setCheckable(true);
    m_autoAction->setChecked(m_config->autoMode());
    connect(m_autoAction, &QAction::toggled, this, [this](bool checked) {
        m_config->setAutoMode(checked);
    });

    m_trayMenu->addSeparator();
    QAction *quitAction = m_trayMenu->addAction(tr("Beenden"));
    connect(quitAction, &QAction::triggered, this, &AppController::quit);

    m_tray->setContextMenu(m_trayMenu);
    connect(m_tray, &QSystemTrayIcon::activated, this,
            [this](QSystemTrayIcon::ActivationReason reason) {
                if (reason == QSystemTrayIcon::Trigger || reason == QSystemTrayIcon::DoubleClick)
                    toggleSettings();
                else if (reason == QSystemTrayIcon::MiddleClick)
                    toggleOverlay();
            });
    m_tray->show();
}

void AppController::rebuildProfileMenu()
{
    if (!m_profileMenu)
        return;

    m_profileMenu->clear();
    const CrosshairProfileList &profiles = m_config->profileList();
    for (const CrosshairProfile &profile : profiles) {
        QAction *action = m_profileMenu->addAction(profile.name);
        action->setCheckable(true);
        action->setChecked(profile.id == m_config->activeProfileId());
        const QString id = profile.id;
        connect(action, &QAction::triggered, this, [this, id] {
            m_config->selectProfile(id);
            updateOverlayState();
        });
    }
}

void AppController::setupDBus()
{
#ifdef PRISMAIM_HAVE_DBUS
    QDBusConnection bus = QDBusConnection::sessionBus();
    if (!bus.isConnected())
        return;

    new ControlAdaptor(this);

    if (!bus.registerObject(QStringLiteral("/io/github/prismaim/Control"), this)) {
        qWarning("PrismAim: D-Bus object could not be registered: %s",
                 qPrintable(bus.lastError().message()));
    }
    if (!bus.registerService(QStringLiteral("io.github.prismaim.Control"))) {
        qWarning("PrismAim: D-Bus service could not be registered: %s",
                 qPrintable(bus.lastError().message()));
    }
#endif
}
