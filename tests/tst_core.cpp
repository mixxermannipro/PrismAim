// SPDX-License-Identifier: MIT
#include <QtTest>

#include <QJsonObject>
#include <QTemporaryDir>
#include <QUrl>

#include "ConfigManager.h"
#include "CrosshairPainter.h"
#include "CrosshairProfile.h"
#include "GameRule.h"
#include "GameWatcher.h"
#include "PresetLibrary.h"
#include "ProfileObject.h"

class CoreTest : public QObject
{
    Q_OBJECT

private slots:
    void profileRoundTrip();
    void profileNormalizeClamps();
    void presetsAreComplete();
    void presetsMatchResearch();
    void allzweckPresetsMatchIssue();
    void defaultRulesReferencePresets();
    void presetSyncAddsMissingPresets();
    void configRoundTrip();
    void configImportExport();
    void freshConfigStartsInactive();
    void profileObjectEmitsChanged();
    void ruleValidation();
    void watcherMatching();
    void rendererDrawsPixels();
};

void CoreTest::profileRoundTrip()
{
    const CrosshairProfile original = PresetLibrary::peterbot();
    const CrosshairProfile copy = CrosshairProfile::fromJson(original.toJson());

    QCOMPARE(copy.id, original.id);
    QCOMPARE(copy.name, original.name);
    QCOMPARE(copy.color.name(), original.color.name());
    QCOMPARE(copy.lengthX, original.lengthX);
    QCOMPARE(copy.lengthY, original.lengthY);
    QCOMPARE(copy.thickness, original.thickness);
    QCOMPARE(copy.gap, original.gap);
    QCOMPARE(copy.dotEnabled, original.dotEnabled);
    QCOMPARE(copy.outlineEnabled, original.outlineEnabled);
    QCOMPARE(copy.dotSize, original.dotSize);
    QCOMPARE(copy.opacity, original.opacity);
}

void CoreTest::profileNormalizeClamps()
{
    CrosshairProfile profile = CrosshairProfile::defaults();
    profile.rotation = 999;
    profile.thickness = -8;
    profile.opacity = 2;
    profile.gap = 900;
    profile.offsetX = -400;
    profile.offsetY = 400;
    profile.circleRadius = 1;
    profile.outlineThickness = 9;
    profile.dotShape = QStringLiteral("triangle");
    profile.normalize();

    QCOMPARE(profile.rotation, 90);
    QCOMPARE(profile.thickness, 1);
    QCOMPARE(profile.opacity, 10);
    QCOMPARE(profile.gap, 60);
    QCOMPARE(profile.offsetX, -50);
    QCOMPARE(profile.offsetY, 50);
    QCOMPARE(profile.circleRadius, 2);
    QCOMPARE(profile.outlineThickness, 4);
    QCOMPARE(profile.dotShape, QStringLiteral("round"));
    QVERIFY(profile.isValid());
}

void CoreTest::presetsAreComplete()
{
    const CrosshairProfileList presets = PresetLibrary::presets();
    QCOMPARE(presets.size(), 25);

    QSet<QString> ids;
    for (const CrosshairProfile &preset : presets) {
        QVERIFY2(preset.isValid(), qPrintable(preset.name));
        QVERIFY2(PresetLibrary::isPresetId(preset.id), qPrintable(preset.id));
        QVERIFY2(!preset.name.isEmpty(), qPrintable(preset.id));
        QVERIFY2(!ids.contains(preset.id), qPrintable(preset.id));
        ids.insert(preset.id);
        QVERIFY(!PresetLibrary::gameForPreset(preset.id).isEmpty());
    }

    for (const CrosshairProfile &preset : presets)
        QCOMPARE(PresetLibrary::presetById(preset.id).id, preset.id);
}

void CoreTest::allzweckPresetsMatchIssue()
{
    // Werte aus Issue #6, Teil 4: fünf Allzweck-Presets für Formen, die
    // In-Game-Fadenkreuze kaum abbilden können.
    const CrosshairProfile dot = PresetLibrary::praezisionsDot();
    QCOMPARE(dot.id, QStringLiteral("preset-praezisions-dot"));
    QCOMPARE(PresetLibrary::gameForPreset(dot.id), QStringLiteral("Allzweck"));
    QVERIFY(!dot.crossEnabled);
    QVERIFY(dot.dotEnabled);
    QCOMPARE(dot.dotSize, 2);
    QCOMPARE(dot.color.name(), QStringLiteral("#ffffff"));
    QVERIFY(dot.outlineEnabled);
    QCOMPARE(dot.outlineThickness, 1);
    QCOMPARE(dot.outlineOpacity, 100);

    const CrosshairProfile allwetter = PresetLibrary::allwetter();
    QCOMPARE(allwetter.id, QStringLiteral("preset-allwetter"));
    QCOMPARE(PresetLibrary::gameForPreset(allwetter.id), QStringLiteral("Allzweck"));
    QCOMPARE(allwetter.lengthX, 3);
    QCOMPARE(allwetter.lengthY, 3);
    QCOMPARE(allwetter.thickness, 2);
    QCOMPARE(allwetter.gap, 1);
    QCOMPARE(allwetter.color.name(), QStringLiteral("#00ffa5"));
    QVERIFY(allwetter.outlineEnabled);
    QCOMPARE(allwetter.outlineOpacity, 100);

    const CrosshairProfile headshot = PresetLibrary::headshotLinie();
    QCOMPARE(headshot.id, QStringLiteral("preset-headshot-linie"));
    QCOMPARE(PresetLibrary::gameForPreset(headshot.id), QStringLiteral("Allzweck"));
    QVERIFY(!headshot.showTopLine);
    QCOMPARE(headshot.lengthX, 3);
    QCOMPARE(headshot.thickness, 2);
    QCOMPARE(headshot.gap, 2);
    QCOMPARE(headshot.color.name(), QStringLiteral("#ffffff"));
    QVERIFY(headshot.outlineEnabled);
    QCOMPARE(headshot.outlineOpacity, 60);

    const CrosshairProfile spray = PresetLibrary::sprayTrainer();
    QCOMPARE(spray.id, QStringLiteral("preset-spray-trainer"));
    QCOMPARE(PresetLibrary::gameForPreset(spray.id), QStringLiteral("Allzweck"));
    QVERIFY(spray.dotEnabled);
    QCOMPARE(spray.dotSize, 2);
    QVERIFY(spray.chevronEnabled);
    QCOMPARE(spray.chevronAngle, 60);
    QCOMPARE(spray.chevronLength, 6);
    QCOMPARE(spray.chevronGap, 4);
    QCOMPARE(spray.color.name(), QStringLiteral("#ffd60a"));

    const CrosshairProfile schrot = PresetLibrary::schrotRing();
    QCOMPARE(schrot.id, QStringLiteral("preset-schrot-ring"));
    QCOMPARE(PresetLibrary::gameForPreset(schrot.id), QStringLiteral("Allzweck"));
    QVERIFY(schrot.dotEnabled);
    QCOMPARE(schrot.dotSize, 2);
    QVERIFY(schrot.circleEnabled);
    QCOMPARE(schrot.circleRadius, 14);
    QCOMPARE(schrot.circleThickness, 1);
    QCOMPARE(schrot.circleOpen, 90);
    QCOMPARE(schrot.color.name(), QStringLiteral("#ff6a5f"));
}

void CoreTest::presetsMatchResearch()
{
    // Values verified against pro settings databases (late 2025 / Sep 2026
    // match share codes).  Change these only with a fresh source.
    const CrosshairProfile tenz = PresetLibrary::tenz();
    QCOMPARE(tenz.color.name(), QStringLiteral("#00ffff"));
    QCOMPARE(tenz.lengthX, 2);
    QCOMPARE(tenz.thickness, 2);
    QCOMPARE(tenz.gap, 1);
    QVERIFY(!tenz.outlineEnabled);

    const CrosshairProfile donk = PresetLibrary::donk();
    QCOMPARE(donk.color.name(), QStringLiteral("#00ffa5"));
    QCOMPARE(donk.lengthX, 1);
    QCOMPARE(donk.gap, 0);
    QVERIFY(!donk.dotEnabled);
    QVERIFY(!donk.outlineEnabled);

    const CrosshairProfile zywoo = PresetLibrary::zywoo();
    QCOMPARE(zywoo.color.name(), QStringLiteral("#00ff00"));
    QCOMPARE(zywoo.lengthX, 2);
    QCOMPARE(zywoo.gap, 0);
    QVERIFY(!zywoo.outlineEnabled);

    const CrosshairProfile s1mple = PresetLibrary::s1mpleMonessy();
    QCOMPARE(s1mple.lengthX, 1);
    QCOMPARE(s1mple.thickness, 1);
    QCOMPARE(s1mple.gap, 0);

    const CrosshairProfile niko = PresetLibrary::niko();
    QCOMPARE(niko.color.name(), QStringLiteral("#00ff91"));
    QVERIFY(!niko.crossEnabled);
    QVERIFY(niko.dotEnabled);
}

void CoreTest::defaultRulesReferencePresets()
{
    const QList<GameRule> rules = PresetLibrary::defaultRules();
    QVERIFY(rules.size() >= 8);

    QSet<QString> presetIds;
    for (const CrosshairProfile &preset : PresetLibrary::presets())
        presetIds.insert(preset.id);

    for (const GameRule &rule : rules) {
        QVERIFY2(rule.isValid(), qPrintable(rule.gameName));
        QVERIFY2(presetIds.contains(rule.profileId), qPrintable(rule.profileId));
        QVERIFY(!rule.pattern.isEmpty());
    }
}

void CoreTest::presetSyncAddsMissingPresets()
{
    // A config that lost a preset (e.g. deleted by the user) gets it back
    // automatically on the next start, without touching other profiles.
    QTemporaryDir directory;
    QVERIFY(directory.isValid());

    {
        ConfigManager config(nullptr, directory.path());
        QCOMPARE(config.profiles().size(), 25);
        QVERIFY(config.deleteProfile(QStringLiteral("preset-tenz")));
        QCOMPARE(config.profiles().size(), 24);
        config.saveNow();
    }
    {
        ConfigManager config(nullptr, directory.path());
        QCOMPARE(config.profiles().size(), 25);

        bool tenzBack = false;
        const QVariantList profiles = config.profiles();
        for (const QVariant &value : profiles) {
            if (value.toMap().value(QStringLiteral("id")).toString()
                == QStringLiteral("preset-tenz")) {
                tenzBack = true;
                break;
            }
        }
        QVERIFY(tenzBack);
    }
}

void CoreTest::configRoundTrip()
{
    QTemporaryDir directory;
    QVERIFY(directory.isValid());

    QString activeId;
    {
        ConfigManager config(nullptr, directory.path());
        activeId = config.activeProfileId();
        QVERIFY(!activeId.isEmpty());
        QCOMPARE(config.profiles().size(), 25);

        config.activeProfile()->setName(QStringLiteral("Testprofil"));
        config.activeProfile()->setThickness(7);
        config.setPaused(true);
        config.saveNow();
    }

    {
        ConfigManager config(nullptr, directory.path());
        QCOMPARE(config.activeProfileId(), activeId);
        QCOMPARE(config.profileName(activeId), QStringLiteral("Testprofil"));
        QCOMPARE(config.activeProfile()->thickness(), 7);
        QCOMPARE(config.paused(), true);
        QCOMPARE(config.profiles().size(), 25);
    }
}

void CoreTest::freshConfigStartsInactive()
{
    // Crosshair-X style: a fresh configuration never activates the overlay on
    // its own.  The user has to enable it explicitly.
    QTemporaryDir directory;
    QVERIFY(directory.isValid());

    ConfigManager config(nullptr, directory.path());
    QCOMPARE(config.autoMode(), false);
    QCOMPARE(config.overlayEnabled(), false);
    QCOMPARE(config.paused(), false);
}

void CoreTest::configImportExport()
{
    QTemporaryDir directory;
    QVERIFY(directory.isValid());

    ConfigManager config(nullptr, directory.path());
    const QString sourceId = PresetLibrary::aspas().id;
    QVERIFY(config.selectProfile(sourceId));
    const QString exportedName = config.profileName(sourceId);

    const QString path = directory.path() + QStringLiteral("/export.json");
    QVERIFY(config.exportProfile(sourceId, QUrl::fromLocalFile(path)));

    const QString importedId = config.importProfile(QUrl::fromLocalFile(path));
    QVERIFY(!importedId.isEmpty());
    QVERIFY(importedId != sourceId);
    QCOMPARE(config.profileName(importedId), exportedName);
    QCOMPARE(config.activeProfileId(), importedId);
}

void CoreTest::profileObjectEmitsChanged()
{
    QTemporaryDir directory;
    QVERIFY(directory.isValid());

    ConfigManager config(nullptr, directory.path());
    ProfileObject *object = config.activeProfile();
    QVERIFY(object);

    QSignalSpy spy(object, &ProfileObject::changed);
    QVERIFY(spy.isValid());

    const int oldThickness = object->thickness();
    object->setThickness(oldThickness == 5 ? 6 : 5);
    QCOMPARE(spy.count(), 1);
    QVERIFY(object->thickness() != oldThickness);

    // The owning ConfigManager must persist the same value.
    QCOMPARE(config.profileById(config.activeProfileId())
                 .value(QStringLiteral("thickness")).toInt(),
             object->thickness());

    QSignalSpy nameSpy(object, &ProfileObject::changed);
    object->setName(QStringLiteral("Regressionstest"));
    QCOMPARE(nameSpy.count(), 1);
    QCOMPARE(config.profileName(config.activeProfileId()),
             QStringLiteral("Regressionstest"));

    // Switching profiles must notify observers even though the ProfileObject
    // instance is reused.
    QSignalSpy switchSpy(object, &ProfileObject::changed);
    QVERIFY(config.selectProfile(QStringLiteral("preset-donk")));
    QCOMPARE(switchSpy.count(), 1);
    QCOMPARE(object->id(), QStringLiteral("preset-donk"));
}

void CoreTest::ruleValidation()
{
    GameRule rule;
    rule.id = QStringLiteral("x");
    rule.gameName = QStringLiteral("Test");
    rule.pattern = QStringLiteral("a");
    QVERIFY(!rule.isValid());
    rule.pattern = QStringLiteral("ab");
    QVERIFY(rule.isValid());

    QTemporaryDir directory;
    QVERIFY(directory.isValid());
    ConfigManager config(nullptr, directory.path());
    const int before = config.rules().size();

    QVERIFY(config.addRule(QStringLiteral("Test"), QStringLiteral("a"),
                           config.activeProfileId()).isEmpty());
    QVERIFY(!config.lastError().isEmpty());
    QCOMPARE(config.rules().size(), before);

    const QString ruleId = config.addRule(QStringLiteral("Test"), QStringLiteral("ab"),
                                          config.activeProfileId());
    QVERIFY(!ruleId.isEmpty());
    QCOMPARE(config.rules().size(), before + 1);

    QVERIFY(!config.updateRule(ruleId, {{QStringLiteral("pattern"), QStringLiteral("c")}}));
    QVERIFY(config.updateRule(ruleId, {{QStringLiteral("pattern"), QStringLiteral("abc")}}));

    // Empty or too-short regex alternatives must never match everything.
    QVERIFY(!GameWatcher::matchesProcess(QStringLiteral("anything"), QString(),
                                         QStringLiteral("re:")));
    QVERIFY(!GameWatcher::matchesProcess(QStringLiteral("anything"), QString(),
                                         QStringLiteral("re:[")));
}

void CoreTest::watcherMatching()
{
    QVERIFY(GameWatcher::matchesProcess(
        QStringLiteral("FortniteClient-Win64-Shipping.exe"),
        QStringLiteral("Z:/Fortnite/FortniteClient-Win64-Shipping.exe"),
        QStringLiteral("FortniteClient-Win64-Shipping")));

    QVERIFY(GameWatcher::matchesProcess(QStringLiteral("cs2"), QString(),
                                       QStringLiteral("CS2")));
    QVERIFY(GameWatcher::matchesProcess(QStringLiteral("r5apex.exe"), QString(),
                                       QStringLiteral("r5apex|Apex")));
    QVERIFY(GameWatcher::matchesProcess(QStringLiteral("VALORANT-Win64-Shipping"), QString(),
                                       QStringLiteral("re:^VALORANT")));
    QVERIFY(!GameWatcher::matchesProcess(QStringLiteral("dolphin"), QString(),
                                        QStringLiteral("cs2|VALORANT")));
    QVERIFY(!GameWatcher::matchesProcess(QStringLiteral("cs2"), QString(),
                                        QStringLiteral("a")));

    // Arguments must not trigger a rule: an editor or grep with a game name in
    // its arguments is not a running game.
    QVERIFY(!GameWatcher::matchesProcess(
        QStringLiteral("kate"),
        QStringLiteral("kate /home/user/Fortnite/notes.txt"),
        QStringLiteral("Fortnite")));
    QVERIFY(!GameWatcher::matchesProcess(
        QStringLiteral("bash"),
        QStringLiteral("bash -c 'grep VALORANT log.txt'"),
        QStringLiteral("VALORANT")));

    // The full executable name must still match even when comm is truncated to
    // 15 characters by the kernel.
    QVERIFY(GameWatcher::matchesProcess(
        QStringLiteral("FortniteClient-"),
        QStringLiteral("/games/FortniteClient-Win64-Shipping.exe"),
        QStringLiteral("FortniteClient-Win64-Shipping")));
}

void CoreTest::rendererDrawsPixels()
{
    const CrosshairProfile profile = PresetLibrary::tenz();
    const QImage image = CrosshairPainter::render(profile, 1.0);

    QVERIFY(!image.isNull());
    QVERIFY(image.width() > 0);
    QVERIFY(image.height() > 0);

    int opaque = 0;
    for (int y = 0; y < image.height(); ++y) {
        for (int x = 0; x < image.width(); ++x) {
            if (image.pixelColor(x, y).alpha() > 0)
                ++opaque;
        }
    }
    QVERIFY2(opaque > 0, "renderer produced a fully transparent image");

    const QSizeF smallSize = CrosshairPainter::logicalSize(profile, 1.0);
    CrosshairProfile longer = profile;
    longer.lengthX = longer.lengthY = 20;
    const QSizeF largeSize = CrosshairPainter::logicalSize(longer, 1.0);
    QVERIFY(largeSize.width() > smallSize.width());
    QVERIFY(largeSize.height() > smallSize.height());
}

QTEST_GUILESS_MAIN(CoreTest)
#include "tst_core.moc"
