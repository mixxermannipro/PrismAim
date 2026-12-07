// SPDX-License-Identifier: MIT
#pragma once

#include "CrosshairProfile.h"
#include "GameRule.h"
#include "ProfileObject.h"

#include <QObject>
#include <QTimer>
#include <QUrl>
#include <QVariantList>
#include <QVariantMap>

/**
 * Owns all persistent state: profiles, game rules and global preferences.
 * Writes are debounced and atomic (QSaveFile).  A single ProfileObject is
 * reused for the active profile so QML bindings stay valid across switches.
 */
class ConfigManager : public QObject
{
    Q_OBJECT
    Q_PROPERTY(ProfileObject *activeProfile READ activeProfile NOTIFY activeProfileChanged)
    Q_PROPERTY(QString activeProfileId READ activeProfileId NOTIFY activeProfileIdChanged)
    Q_PROPERTY(QVariantList profiles READ profiles NOTIFY profilesChanged)
    Q_PROPERTY(QVariantList rules READ rules NOTIFY rulesChanged)

    Q_PROPERTY(bool autoMode READ autoMode WRITE setAutoMode NOTIFY autoModeChanged)
    Q_PROPERTY(bool paused READ paused WRITE setPaused NOTIFY pausedChanged)
    Q_PROPERTY(bool overlayEnabled READ overlayEnabled WRITE setOverlayEnabled NOTIFY overlayEnabledChanged)
    Q_PROPERTY(bool hideSettingsOnGameStart READ hideSettingsOnGameStart WRITE setHideSettingsOnGameStart
                   NOTIFY hideSettingsOnGameStartChanged)
    Q_PROPERTY(QString monitorName READ monitorName WRITE setMonitorName NOTIFY monitorNameChanged)
    Q_PROPERTY(QString configFilePath READ configFilePath CONSTANT)
    Q_PROPERTY(QString lastError READ lastError NOTIFY lastErrorChanged)

public:
    explicit ConfigManager(QObject *parent = nullptr, const QString &configDirectory = QString(),
                           bool seedPresets = true);
    ~ConfigManager() override;

    ProfileObject *activeProfile() const { return m_activeObject; }
    QString activeProfileId() const { return m_activeId; }
    QVariantList profiles() const;
    QVariantList rules() const;
    QStringList favoriteIds() const { return m_favoriteIds; }
    void setFavoriteIds(const QStringList &ids);

    bool autoMode() const { return m_autoMode; }
    void setAutoMode(bool value);
    bool paused() const { return m_paused; }
    void setPaused(bool value);
    bool overlayEnabled() const { return m_overlayEnabled; }
    void setOverlayEnabled(bool value);
    bool hideSettingsOnGameStart() const { return m_hideSettingsOnGameStart; }
    void setHideSettingsOnGameStart(bool value);
    QString monitorName() const { return m_monitorName; }
    void setMonitorName(const QString &value);
    QString configFilePath() const;
    QString lastError() const { return m_lastError; }

    /** Full configuration as the web UI expects it (round-trip safe). */
    QJsonObject configJson() const;

    /**
     * Applies a complete web-format configuration atomically.  Returns false
     * and fills \a error when the payload is unusable (e.g. no profiles).
     */
    bool applyExternalConfig(const QJsonObject &root, QString *error = nullptr);

    const CrosshairProfileList &profileList() const { return m_profiles; }
    const QList<GameRule> &ruleList() const { return m_rules; }

    Q_INVOKABLE bool selectProfile(const QString &id);
    Q_INVOKABLE QString createProfile(const QString &name);
    Q_INVOKABLE QString duplicateProfile(const QString &id, const QString &newName = QString());
    Q_INVOKABLE bool deleteProfile(const QString &id);
    Q_INVOKABLE bool resetProfile(const QString &id);
    Q_INVOKABLE bool restorePresets();

    Q_INVOKABLE bool exportProfile(const QString &id, const QUrl &url);
    Q_INVOKABLE QString importProfile(const QUrl &url);

    Q_INVOKABLE QString profileName(const QString &id) const;
    Q_INVOKABLE QVariantMap profileById(const QString &id) const;

    Q_INVOKABLE QString addRule(const QString &gameName, const QString &pattern,
                                const QString &profileId);
    Q_INVOKABLE bool updateRule(const QString &id, const QVariantMap &values);
    Q_INVOKABLE bool removeRule(const QString &id);
    Q_INVOKABLE bool setRuleEnabled(const QString &id, bool enabled);
    Q_INVOKABLE bool setRuleProfile(const QString &id, const QString &profileId);

    Q_INVOKABLE void saveNow();

    /** Called by ProfileObject after any edit of the active profile. */
    void profileObjectEdited(ProfileObject *object, bool structural);

signals:
    void activeProfileChanged();
    void activeProfileIdChanged();
    void profilesChanged();
    void rulesChanged();
    void autoModeChanged();
    void pausedChanged();
    void overlayEnabledChanged();
    void hideSettingsOnGameStartChanged();
    void monitorNameChanged();
    void lastErrorChanged();
    void profileEdited(const QString &id);

private:
    QString defaultConfigDirectory() const;
    void load();
    void seedDefaults();
    void backupCorruptFile();
    void scheduleSave();
    void scheduleProfilesNotify();
    int indexOfProfile(const QString &id) const;
    int indexOfRule(const QString &id) const;
    void setError(const QString &message);
    void ensureRuleProfilesValid();
    void syncMissingPresets();

    QString m_directory;
    CrosshairProfileList m_profiles;
    QList<GameRule> m_rules;
    ProfileObject *m_activeObject = nullptr;
    QString m_activeId;

    bool m_autoMode = false;
    bool m_paused = false;
    bool m_overlayEnabled = false;
    bool m_hideSettingsOnGameStart = true;
    QString m_monitorName;
    QStringList m_favoriteIds;
    bool m_seedPresets = true;

    QTimer m_saveTimer;
    QTimer m_profilesNotifyTimer;
    QString m_lastError;
};
