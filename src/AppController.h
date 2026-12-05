// SPDX-License-Identifier: MIT
#pragma once

#include <QIcon>
#include <QObject>
#include <QPointer>
#include <QStringList>
#include <QVariantList>

#include <memory>

class ConfigManager;
class GameWatcher;
class ShortcutManager;
class OverlayWindow;
class QQmlApplicationEngine;
class QQuickWindow;
class QSystemTrayIcon;
class QMenu;
class QScreen;
class QAction;
class QEvent;
class ControlAdaptor;

class AppController : public QObject
{
    Q_OBJECT
    Q_PROPERTY(bool settingsVisible READ settingsVisible NOTIFY settingsVisibleChanged)
    Q_PROPERTY(bool overlayVisible READ overlayVisible NOTIFY overlayVisibleChanged)
    Q_PROPERTY(QString activeGameName READ activeGameName NOTIFY activeGameChanged)
    Q_PROPERTY(QString statusText READ statusText NOTIFY statusTextChanged)
    Q_PROPERTY(QStringList monitors READ monitors NOTIFY monitorsChanged)
    Q_PROPERTY(QString shortcutText READ shortcutText NOTIFY shortcutTextChanged)
    Q_PROPERTY(bool settingsReady READ settingsReady CONSTANT)
    Q_PROPERTY(bool overlayReady READ overlayReady CONSTANT)
    Q_PROPERTY(QString configPath READ configPath CONSTANT)
    Q_PROPERTY(QString version READ version CONSTANT)

public:
    explicit AppController(ConfigManager *config, bool trayEnabled = true, QObject *parent = nullptr);
    ~AppController() override;

    bool initialize();

    bool settingsVisible() const { return m_settingsVisible; }
    bool overlayVisible() const;
    QString activeGameName() const { return m_activeGameName; }
    QString statusText() const { return m_statusText; }
    QStringList monitors() const;
    QString shortcutText() const;
    bool settingsReady() const;
    bool overlayReady() const;
    QString configPath() const;
    QString version() const;

    Q_INVOKABLE QVariantList listProcesses() const;
    Q_INVOKABLE QString addRuleFromProcess(qint64 pid, const QString &profileId);
    Q_INVOKABLE QString cleanGameName(const QString &raw) const;

    bool eventFilter(QObject *watched, QEvent *event) override;

public slots:
    void toggleSettings();
    void showSettings();
    void hideSettings();
    void toggleOverlay();
    void setProfile(const QString &profileId);
    void setPaused(bool paused);
    void quit();

    /** Renders the settings window into a PNG file; used by --screenshot. */
    bool grabScreenshot(const QString &path);
    /** Jumps to page 0 (Crosshairs), 1 (Designer), 2 (Spiele) or 3 (Einstellungen); --screenshot. */
    void setInitialPage(int index);

signals:
    void settingsVisibleChanged();
    void overlayVisibleChanged();
    void activeGameChanged();
    void statusTextChanged();
    void monitorsChanged();
    void shortcutTextChanged();

private:
    void buildEngine();
    void setupTray();
    void rebuildProfileMenu();
    void setupDBus();
    void updateOverlayState();
    void updateStatus();
    QScreen *resolveScreen() const;
    QIcon makeTrayIcon() const;

    ConfigManager *m_config = nullptr;
    GameWatcher *m_watcher = nullptr;
    ShortcutManager *m_shortcuts = nullptr;
    std::unique_ptr<OverlayWindow> m_overlay;
    QQmlApplicationEngine *m_engine = nullptr;
    QQuickWindow *m_window = nullptr;
    QSystemTrayIcon *m_tray = nullptr;
    QMenu *m_trayMenu = nullptr;
    QMenu *m_profileMenu = nullptr;
    QAction *m_pauseAction = nullptr;
    QAction *m_overlayAction = nullptr;
    QAction *m_autoAction = nullptr;

    bool m_settingsVisible = false;
    bool m_forceOverlay = false;
    bool m_trayEnabled = true;
    QString m_activeGameName;
    QString m_statusText;
};
