// SPDX-License-Identifier: MIT
#include "ConfigManager.h"

#include "PresetLibrary.h"

#include <QDateTime>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QSaveFile>
#include <QStandardPaths>
#include <QUuid>

namespace {
constexpr int kConfigVersion = 1;
constexpr int kSaveDelayMs = 300;
constexpr int kProfilesNotifyDelayMs = 120;
} // namespace

ConfigManager::ConfigManager(QObject *parent, const QString &configDirectory, bool seedPresets)
    : QObject(parent)
    , m_directory(configDirectory.isEmpty() ? defaultConfigDirectory() : configDirectory)
    , m_seedPresets(seedPresets)
{
    m_activeObject = new ProfileObject(CrosshairProfile::defaults(), this, this);

    m_saveTimer.setSingleShot(true);
    m_saveTimer.setInterval(kSaveDelayMs);
    connect(&m_saveTimer, &QTimer::timeout, this, &ConfigManager::saveNow);

    m_profilesNotifyTimer.setSingleShot(true);
    m_profilesNotifyTimer.setInterval(kProfilesNotifyDelayMs);
    connect(&m_profilesNotifyTimer, &QTimer::timeout, this, &ConfigManager::profilesChanged);

    load();
}

ConfigManager::~ConfigManager()
{
    if (m_saveTimer.isActive())
        saveNow();
}

QString ConfigManager::defaultConfigDirectory() const
{
    // Test/development override; the shipped app uses the standard location.
    const QString envOverride = qEnvironmentVariable("PRISMAIM_CONFIG_DIR");
    if (!envOverride.isEmpty())
        return envOverride;
    return QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation)
        + QStringLiteral("/prismaim");
}

QString ConfigManager::configFilePath() const
{
    return m_directory + QStringLiteral("/config.json");
}

QVariantList ConfigManager::profiles() const
{
    QVariantList list;
    list.reserve(m_profiles.size());
    for (const CrosshairProfile &profile : m_profiles) {
        QVariantMap map = profile.toVariantMap();
        map.insert(QStringLiteral("isPreset"), PresetLibrary::isPresetId(profile.id));
        map.insert(QStringLiteral("game"),
                   PresetLibrary::isPresetId(profile.id) ? PresetLibrary::gameForPreset(profile.id)
                                                         : tr("Eigenes Profil"));
        list.append(map);
    }
    return list;
}

QVariantList ConfigManager::rules() const
{
    QVariantList list;
    list.reserve(m_rules.size());
    for (const GameRule &rule : m_rules)
        list.append(rule.toVariantMap());
    return list;
}

void ConfigManager::load()
{
    if (!QDir().mkpath(m_directory)) {
        setError(tr("Konfigurationsordner konnte nicht angelegt werden: %1").arg(m_directory));
        seedDefaults();
        return;
    }

    QFile file(configFilePath());
    if (!file.exists()) {
        seedDefaults();
        saveNow();
        return;
    }

    if (!file.open(QIODevice::ReadOnly)) {
        setError(tr("Konfiguration konnte nicht gelesen werden: %1").arg(file.errorString()));
        seedDefaults();
        return;
    }

    QJsonParseError parseError{};
    const QJsonDocument document = QJsonDocument::fromJson(file.readAll(), &parseError);
    if (parseError.error != QJsonParseError::NoError || !document.isObject()) {
        backupCorruptFile();
        seedDefaults();
        setError(tr("Beschädigte Konfiguration gesichert und Standardwerte geladen."));
        saveNow();
        return;
    }

    const QJsonObject root = document.object();

    m_profiles.clear();
    const QJsonArray profileArray = root.value(QStringLiteral("profiles")).toArray();
    for (const QJsonValue &value : profileArray) {
        if (!value.isObject())
            continue;
        CrosshairProfile profile = CrosshairProfile::fromJson(value.toObject());
        if (profile.isValid())
            m_profiles.append(profile);
    }
    if (m_profiles.isEmpty() && m_seedPresets) {
        m_profiles = PresetLibrary::presets();
    }

    // Remove duplicate ids defensively.
    QSet<QString> seen;
    for (int i = m_profiles.size() - 1; i >= 0; --i) {
        if (seen.contains(m_profiles.at(i).id)) {
            m_profiles[i].id = QUuid::createUuid().toString(QUuid::WithoutBraces);
        }
        seen.insert(m_profiles.at(i).id);
    }

    // Presets added by a newer app version arrive automatically.  Existing
    // profiles – including edited presets – are never touched.
    syncMissingPresets();

    m_rules.clear();
    if (root.contains(QStringLiteral("rules"))) {
        const QJsonArray ruleArray = root.value(QStringLiteral("rules")).toArray();
        for (const QJsonValue &value : ruleArray) {
            if (!value.isObject())
                continue;
            GameRule rule = GameRule::fromJson(value.toObject());
            if (rule.isValid())
                m_rules.append(rule);
        }
    } else {
        m_rules = PresetLibrary::defaultRules();
    }

    m_autoMode = root.value(QStringLiteral("autoMode")).toBool(false);
    m_paused = root.value(QStringLiteral("paused")).toBool(false);
    m_overlayEnabled = root.value(QStringLiteral("overlayEnabled")).toBool(true);
    m_hideSettingsOnGameStart = root.value(QStringLiteral("hideSettingsOnGameStart")).toBool(true);
    m_monitorName = root.value(QStringLiteral("monitorName")).toString().trimmed();

    m_favoriteIds.clear();
    const QJsonArray favoriteArray = root.value(QStringLiteral("favoriteIds")).toArray();
    for (const QJsonValue &value : favoriteArray) {
        const QString favoriteId = value.toString().trimmed();
        if (!favoriteId.isEmpty() && !m_favoriteIds.contains(favoriteId))
            m_favoriteIds.append(favoriteId);
    }

    m_activeId = root.value(QStringLiteral("activeProfileId")).toString();
    if (m_profiles.isEmpty()) {
        m_activeId.clear();
    } else if (indexOfProfile(m_activeId) < 0) {
        m_activeId = m_profiles.first().id;
    }

    if (!m_profiles.isEmpty())
        m_activeObject->setProfile(m_profiles.at(indexOfProfile(m_activeId)), false);
    ensureRuleProfilesValid();

    // Persist migrations/normalisations quietly.
    scheduleSave();
}

void ConfigManager::seedDefaults()
{
    if (m_seedPresets) {
        m_profiles = PresetLibrary::presets();
        m_rules = PresetLibrary::defaultRules();
        m_activeId = QStringLiteral("preset-tenz");
        if (indexOfProfile(m_activeId) < 0 && !m_profiles.isEmpty())
            m_activeId = m_profiles.first().id;
        if (!m_profiles.isEmpty())
            m_activeObject->setProfile(m_profiles.at(indexOfProfile(m_activeId)), false);
    } else {
        m_profiles.clear();
        m_rules.clear();
        m_activeId.clear();
    }
    m_autoMode = false;
    m_paused = false;
    m_overlayEnabled = false;
    m_hideSettingsOnGameStart = true;
    m_monitorName.clear();
    m_favoriteIds.clear();
    ensureRuleProfilesValid();
}

void ConfigManager::backupCorruptFile()
{
    const QString backup = configFilePath() + QStringLiteral(".corrupt-")
        + QDateTime::currentDateTime().toString(QStringLiteral("yyyyMMdd-HHmmss"));
    QFile::copy(configFilePath(), backup);
}

void ConfigManager::scheduleSave()
{
    m_saveTimer.start();
}

void ConfigManager::scheduleProfilesNotify()
{
    m_profilesNotifyTimer.start();
}

int ConfigManager::indexOfProfile(const QString &id) const
{
    for (int i = 0; i < m_profiles.size(); ++i) {
        if (m_profiles.at(i).id == id)
            return i;
    }
    return -1;
}

int ConfigManager::indexOfRule(const QString &id) const
{
    for (int i = 0; i < m_rules.size(); ++i) {
        if (m_rules.at(i).id == id)
            return i;
    }
    return -1;
}

void ConfigManager::setError(const QString &message)
{
    if (m_lastError == message)
        return;
    m_lastError = message;
    emit lastErrorChanged();
}

void ConfigManager::ensureRuleProfilesValid()
{
    if (m_profiles.isEmpty())
        return;
    for (GameRule &rule : m_rules) {
        if (indexOfProfile(rule.profileId) < 0)
            rule.profileId = m_profiles.first().id;
    }
}

void ConfigManager::saveNow()
{
    if (m_saveTimer.isActive())
        m_saveTimer.stop();
    if (m_profilesNotifyTimer.isActive()) {
        m_profilesNotifyTimer.stop();
        emit profilesChanged();
    }

    QJsonObject root;
    root.insert(QStringLiteral("version"), kConfigVersion);
    root.insert(QStringLiteral("activeProfileId"), m_activeId);
    root.insert(QStringLiteral("autoMode"), m_autoMode);
    root.insert(QStringLiteral("paused"), m_paused);
    root.insert(QStringLiteral("overlayEnabled"), m_overlayEnabled);
    root.insert(QStringLiteral("hideSettingsOnGameStart"), m_hideSettingsOnGameStart);
    root.insert(QStringLiteral("monitorName"), m_monitorName);

    QJsonArray favoriteArray;
    for (const QString &favoriteId : m_favoriteIds)
        favoriteArray.append(favoriteId);
    root.insert(QStringLiteral("favoriteIds"), favoriteArray);

    QJsonArray profileArray;
    for (const CrosshairProfile &profile : m_profiles)
        profileArray.append(profile.toJson());
    root.insert(QStringLiteral("profiles"), profileArray);

    QJsonArray ruleArray;
    for (const GameRule &rule : m_rules)
        ruleArray.append(rule.toJson());
    root.insert(QStringLiteral("rules"), ruleArray);

    QSaveFile file(configFilePath());
    if (!file.open(QIODevice::WriteOnly)) {
        setError(tr("Konfiguration konnte nicht gespeichert werden: %1").arg(file.errorString()));
        return;
    }
    file.write(QJsonDocument(root).toJson(QJsonDocument::Indented));
    if (!file.commit()) {
        setError(tr("Konfiguration konnte nicht gespeichert werden: %1").arg(file.errorString()));
        return;
    }
    if (!m_lastError.isEmpty()) {
        m_lastError.clear();
        emit lastErrorChanged();
    }
}

void ConfigManager::profileObjectEdited(ProfileObject *object, bool structural)
{
    if (!object || object != m_activeObject)
        return;

    const int index = indexOfProfile(m_activeId);
    if (index < 0)
        return;

    m_profiles[index] = object->toProfile();
    scheduleSave();
    if (structural) {
        if (m_profilesNotifyTimer.isActive())
            m_profilesNotifyTimer.stop();
        emit profilesChanged();
    } else {
        scheduleProfilesNotify();
    }
    emit profileEdited(m_activeId);
}

bool ConfigManager::selectProfile(const QString &id)
{
    const int index = indexOfProfile(id);
    if (index < 0)
        return false;
    if (m_activeId == id)
        return true;

    m_activeId = id;
    m_activeObject->setProfile(m_profiles.at(index), false);
    emit activeProfileIdChanged();
    emit activeProfileChanged();
    scheduleSave();
    return true;
}

QString ConfigManager::createProfile(const QString &name)
{
    CrosshairProfile profile = CrosshairProfile::defaults();
    profile.name = name.trimmed().isEmpty() ? tr("Neues Crosshair") : name.trimmed();
    m_profiles.append(profile);
    m_activeId = profile.id;
    m_activeObject->setProfile(profile, false);
    emit profilesChanged();
    emit activeProfileIdChanged();
    emit activeProfileChanged();
    scheduleSave();
    return profile.id;
}

QString ConfigManager::duplicateProfile(const QString &id, const QString &newName)
{
    const int index = indexOfProfile(id);
    if (index < 0)
        return QString();

    CrosshairProfile copy = m_profiles.at(index);
    copy.id = QUuid::createUuid().toString(QUuid::WithoutBraces);
    copy.name = newName.trimmed().isEmpty() ? copy.name + tr(" Kopie") : newName.trimmed();
    copy.normalize();

    m_profiles.append(copy);
    m_activeId = copy.id;
    m_activeObject->setProfile(copy, false);
    emit profilesChanged();
    emit activeProfileIdChanged();
    emit activeProfileChanged();
    scheduleSave();
    return copy.id;
}

bool ConfigManager::deleteProfile(const QString &id)
{
    const int index = indexOfProfile(id);
    if (index < 0 || m_profiles.size() <= 1)
        return false;

    m_profiles.removeAt(index);
    if (m_activeId == id) {
        m_activeId = m_profiles.first().id;
        m_activeObject->setProfile(m_profiles.first(), false);
        emit activeProfileIdChanged();
        emit activeProfileChanged();
    }
    ensureRuleProfilesValid();
    emit profilesChanged();
    emit rulesChanged();
    scheduleSave();
    return true;
}

bool ConfigManager::resetProfile(const QString &id)
{
    const int index = indexOfProfile(id);
    if (index < 0)
        return false;

    CrosshairProfile reset = PresetLibrary::presetById(id);
    if (!reset.isValid()) {
        const QString name = m_profiles.at(index).name;
        reset = CrosshairProfile::defaults();
        reset.id = id;
        reset.name = name;
    }
    reset.normalize();
    m_profiles[index] = reset;
    if (m_activeId == id) {
        m_activeObject->setProfile(reset, false);
        emit activeProfileChanged();
    }
    emit profilesChanged();
    scheduleSave();
    return true;
}

bool ConfigManager::restorePresets()
{
    bool changed = false;
    for (const CrosshairProfile &preset : PresetLibrary::presets()) {
        const int index = indexOfProfile(preset.id);
        if (index >= 0) {
            m_profiles[index] = preset;
        } else {
            m_profiles.append(preset);
        }
        changed = true;
    }
    if (indexOfProfile(m_activeId) < 0 && !m_profiles.isEmpty()) {
        m_activeId = m_profiles.first().id;
        m_activeObject->setProfile(m_profiles.first(), false);
        emit activeProfileIdChanged();
        emit activeProfileChanged();
    } else if (m_activeId.startsWith(QLatin1String("preset-"))) {
        m_activeObject->setProfile(m_profiles.at(indexOfProfile(m_activeId)), false);
        emit activeProfileChanged();
    }
    ensureRuleProfilesValid();
    if (changed) {
        emit profilesChanged();
        emit rulesChanged();
        scheduleSave();
    }
    return changed;
}

void ConfigManager::syncMissingPresets()
{
    // The headless overlay service does not own a preset library; the web UI
    // is the single source of truth and pushes the full configuration.
    if (!m_seedPresets)
        return;

    // Adds presets introduced by a newer app version.  Existing profiles are
    // left exactly as they are, so user edits are never overwritten.
    bool added = false;
    for (const CrosshairProfile &preset : PresetLibrary::presets()) {
        if (indexOfProfile(preset.id) < 0) {
            m_profiles.append(preset);
            added = true;
        }
    }
    if (added) {
        emit profilesChanged();
        scheduleSave();
    }
}

bool ConfigManager::exportProfile(const QString &id, const QUrl &url)
{
    const int index = indexOfProfile(id);
    if (index < 0) {
        setError(tr("Profil nicht gefunden."));
        return false;
    }
    const QString path = url.isLocalFile() ? url.toLocalFile() : url.toString();
    if (path.isEmpty()) {
        setError(tr("Ungültiger Speicherort."));
        return false;
    }

    QJsonObject root;
    root.insert(QStringLiteral("schema"), QStringLiteral("prismaim.profile"));
    root.insert(QStringLiteral("version"), kConfigVersion);
    root.insert(QStringLiteral("profile"), m_profiles.at(index).toJson());

    QSaveFile file(path);
    if (!file.open(QIODevice::WriteOnly)) {
        setError(tr("Export fehlgeschlagen: %1").arg(file.errorString()));
        return false;
    }
    file.write(QJsonDocument(root).toJson(QJsonDocument::Indented));
    if (!file.commit()) {
        setError(tr("Export fehlgeschlagen: %1").arg(file.errorString()));
        return false;
    }
    return true;
}

QString ConfigManager::importProfile(const QUrl &url)
{
    const QString path = url.isLocalFile() ? url.toLocalFile() : url.toString();
    QFile file(path);
    if (!file.open(QIODevice::ReadOnly)) {
        setError(tr("Import fehlgeschlagen: %1").arg(file.errorString()));
        return QString();
    }

    QJsonParseError parseError{};
    const QJsonDocument document = QJsonDocument::fromJson(file.readAll(), &parseError);
    if (parseError.error != QJsonParseError::NoError || !document.isObject()) {
        setError(tr("Import fehlgeschlagen: ungültiges JSON."));
        return QString();
    }

    QJsonObject root = document.object();
    if (root.value(QStringLiteral("profile")).isObject())
        root = root.value(QStringLiteral("profile")).toObject();

    CrosshairProfile profile = CrosshairProfile::fromJson(root);
    if (!profile.isValid() || profile.name.isEmpty()) {
        setError(tr("Import fehlgeschlagen: kein gültiges PrismAim-Profil."));
        return QString();
    }

    profile.id = QUuid::createUuid().toString(QUuid::WithoutBraces);
    profile.normalize();
    m_profiles.append(profile);
    m_activeId = profile.id;
    m_activeObject->setProfile(profile, false);
    emit profilesChanged();
    emit activeProfileIdChanged();
    emit activeProfileChanged();
    scheduleSave();
    return profile.id;
}

QString ConfigManager::profileName(const QString &id) const
{
    const int index = indexOfProfile(id);
    return index >= 0 ? m_profiles.at(index).name : QString();
}

QVariantMap ConfigManager::profileById(const QString &id) const
{
    const int index = indexOfProfile(id);
    return index >= 0 ? m_profiles.at(index).toVariantMap() : QVariantMap();
}

QString ConfigManager::addRule(const QString &gameName, const QString &pattern,
                               const QString &profileId)
{
    if (pattern.trimmed().size() < 2) {
        setError(tr("Ein Spielmuster braucht mindestens 2 Zeichen."));
        return QString();
    }

    GameRule rule;
    rule.id = QUuid::createUuid().toString(QUuid::WithoutBraces);
    rule.gameName = gameName.trimmed().isEmpty() ? tr("Unbekanntes Spiel") : gameName.trimmed();
    rule.pattern = pattern.trimmed();
    rule.profileId = indexOfProfile(profileId) >= 0 ? profileId : m_profiles.first().id;
    rule.enabled = true;

    m_rules.append(rule);
    emit rulesChanged();
    scheduleSave();
    return rule.id;
}

bool ConfigManager::updateRule(const QString &id, const QVariantMap &values)
{
    const int index = indexOfRule(id);
    if (index < 0)
        return false;

    GameRule &rule = m_rules[index];
    if (values.contains(QStringLiteral("gameName"))) {
        const QString name = values.value(QStringLiteral("gameName")).toString().trimmed();
        if (!name.isEmpty())
            rule.gameName = name;
    }
    if (values.contains(QStringLiteral("pattern"))) {
        const QString pattern = values.value(QStringLiteral("pattern")).toString().trimmed();
        if (pattern.size() < 2) {
            setError(tr("Ein Spielmuster braucht mindestens 2 Zeichen."));
            return false;
        }
        rule.pattern = pattern;
    }
    if (values.contains(QStringLiteral("profileId"))) {
        const QString profileId = values.value(QStringLiteral("profileId")).toString();
        if (indexOfProfile(profileId) >= 0)
            rule.profileId = profileId;
    }
    if (values.contains(QStringLiteral("enabled")))
        rule.enabled = values.value(QStringLiteral("enabled")).toBool();

    rule.normalize();
    emit rulesChanged();
    scheduleSave();
    return true;
}

bool ConfigManager::removeRule(const QString &id)
{
    const int index = indexOfRule(id);
    if (index < 0)
        return false;
    m_rules.removeAt(index);
    emit rulesChanged();
    scheduleSave();
    return true;
}

bool ConfigManager::setRuleEnabled(const QString &id, bool enabled)
{
    const int index = indexOfRule(id);
    if (index < 0)
        return false;
    if (m_rules[index].enabled == enabled)
        return true;
    m_rules[index].enabled = enabled;
    emit rulesChanged();
    scheduleSave();
    return true;
}

bool ConfigManager::setRuleProfile(const QString &id, const QString &profileId)
{
    const int index = indexOfRule(id);
    if (index < 0 || indexOfProfile(profileId) < 0)
        return false;
    if (m_rules[index].profileId == profileId)
        return true;
    m_rules[index].profileId = profileId;
    emit rulesChanged();
    scheduleSave();
    return true;
}

void ConfigManager::setAutoMode(bool value)
{
    if (m_autoMode == value)
        return;
    m_autoMode = value;
    emit autoModeChanged();
    scheduleSave();
}

void ConfigManager::setPaused(bool value)
{
    if (m_paused == value)
        return;
    m_paused = value;
    emit pausedChanged();
    scheduleSave();
}

void ConfigManager::setOverlayEnabled(bool value)
{
    if (m_overlayEnabled == value)
        return;
    m_overlayEnabled = value;
    emit overlayEnabledChanged();
    scheduleSave();
}

void ConfigManager::setHideSettingsOnGameStart(bool value)
{
    if (m_hideSettingsOnGameStart == value)
        return;
    m_hideSettingsOnGameStart = value;
    emit hideSettingsOnGameStartChanged();
    scheduleSave();
}

void ConfigManager::setMonitorName(const QString &value)
{
    const QString trimmed = value.trimmed();
    if (m_monitorName == trimmed)
        return;
    m_monitorName = trimmed;
    emit monitorNameChanged();
    scheduleSave();
}

void ConfigManager::setFavoriteIds(const QStringList &ids)
{
    QStringList cleaned;
    for (const QString &raw : ids) {
        const QString id = raw.trimmed();
        if (!id.isEmpty() && !cleaned.contains(id))
            cleaned.append(id);
    }
    if (m_favoriteIds == cleaned)
        return;
    m_favoriteIds = cleaned;
    scheduleSave();
}

QJsonObject ConfigManager::configJson() const
{
    QJsonObject root;
    root.insert(QStringLiteral("activeProfileId"), m_activeId);
    root.insert(QStringLiteral("autoMode"), m_autoMode);
    root.insert(QStringLiteral("paused"), m_paused);
    root.insert(QStringLiteral("overlayEnabled"), m_overlayEnabled);
    root.insert(QStringLiteral("hideSettingsOnGameStart"), m_hideSettingsOnGameStart);
    root.insert(QStringLiteral("monitorName"), m_monitorName);

    QJsonArray favoriteArray;
    for (const QString &favoriteId : m_favoriteIds)
        favoriteArray.append(favoriteId);
    root.insert(QStringLiteral("favoriteIds"), favoriteArray);

    QJsonArray profileArray;
    for (const CrosshairProfile &profile : m_profiles)
        profileArray.append(QJsonValue::fromVariant(profile.toVariantMap()).toObject());
    root.insert(QStringLiteral("profiles"), profileArray);

    QJsonArray ruleArray;
    for (const GameRule &rule : m_rules)
        ruleArray.append(rule.toJson());
    root.insert(QStringLiteral("rules"), ruleArray);

    return root;
}

bool ConfigManager::applyExternalConfig(const QJsonObject &root, QString *error)
{
    CrosshairProfileList newProfiles;
    const QJsonArray profileArray = root.value(QStringLiteral("profiles")).toArray();
    for (const QJsonValue &value : profileArray) {
        if (!value.isObject())
            continue;
        CrosshairProfile profile = CrosshairProfile::fromJson(value.toObject());
        if (profile.isValid())
            newProfiles.append(profile);
    }
    if (newProfiles.isEmpty()) {
        if (error)
            *error = tr("Keine gültigen Profile in der Konfiguration.");
        return false;
    }

    // Remove duplicate ids defensively.
    QSet<QString> seen;
    for (int i = newProfiles.size() - 1; i >= 0; --i) {
        if (seen.contains(newProfiles.at(i).id))
            newProfiles[i].id = QUuid::createUuid().toString(QUuid::WithoutBraces);
        seen.insert(newProfiles.at(i).id);
    }

    m_profiles = newProfiles;

    m_rules.clear();
    const QJsonArray ruleArray = root.value(QStringLiteral("rules")).toArray();
    for (const QJsonValue &value : ruleArray) {
        if (!value.isObject())
            continue;
        GameRule rule = GameRule::fromJson(value.toObject());
        if (rule.isValid())
            m_rules.append(rule);
    }

    m_favoriteIds.clear();
    const QJsonArray favoriteArray = root.value(QStringLiteral("favoriteIds")).toArray();
    for (const QJsonValue &value : favoriteArray) {
        const QString favoriteId = value.toString().trimmed();
        if (!favoriteId.isEmpty() && !m_favoriteIds.contains(favoriteId))
            m_favoriteIds.append(favoriteId);
    }

    m_autoMode = root.value(QStringLiteral("autoMode")).toBool(m_autoMode);
    m_paused = root.value(QStringLiteral("paused")).toBool(m_paused);
    m_overlayEnabled = root.value(QStringLiteral("overlayEnabled")).toBool(m_overlayEnabled);
    m_hideSettingsOnGameStart =
        root.value(QStringLiteral("hideSettingsOnGameStart")).toBool(m_hideSettingsOnGameStart);
    m_monitorName = root.value(QStringLiteral("monitorName")).toString().trimmed();

    m_activeId = root.value(QStringLiteral("activeProfileId")).toString();
    if (indexOfProfile(m_activeId) < 0)
        m_activeId = m_profiles.first().id;
    m_activeObject->setProfile(m_profiles.at(indexOfProfile(m_activeId)), false);

    ensureRuleProfilesValid();
    emit profilesChanged();
    emit rulesChanged();
    scheduleSave();
    return true;
}
