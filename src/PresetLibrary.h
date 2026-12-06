// SPDX-License-Identifier: MIT
#pragma once

#include "CrosshairProfile.h"
#include "GameRule.h"

#include <QString>

/** Built-in, fully editable e-sports inspired profiles and starter game rules. */
class PresetLibrary
{
public:
    static CrosshairProfileList presets();
    static CrosshairProfile presetById(const QString &id);
    static bool isPresetId(const QString &id);

    static QList<GameRule> defaultRules();

    /** Human readable game name derived from a preset id (used for cards). */
    static QString gameForPreset(const QString &id);

    static CrosshairProfile tenz();
    static CrosshairProfile demon1();
    static CrosshairProfile aspas();
    static CrosshairProfile donk();
    static CrosshairProfile zywoo();
    static CrosshairProfile s1mpleMonessy();
    static CrosshairProfile niko();
    static CrosshairProfile peterbot();
    static CrosshairProfile bugha();
    static CrosshairProfile clix();
    static CrosshairProfile tShape();
    static CrosshairProfile shotgunRing();

    // Game-specific and house presets (Minecraft / Fortnite / Valorant / allround).
    static CrosshairProfile minecraftPvp();
    static CrosshairProfile minecraftBuild();
    static CrosshairProfile fortniteTurbo();
    static CrosshairProfile fortniteClean();
    static CrosshairProfile valorantClean();
    static CrosshairProfile valorantDot();
    static CrosshairProfile neonBlitz();
    static CrosshairProfile haloRing();

    // Allzweck-Presets für Formen, die In-Game-Fadenkreuze kaum abbilden
    // (Issue #6): Dot mit Kontur, Kontrast-Kreuz, T-Linie, Spray-Chevron,
    // offener Schrot-Ring.
    static CrosshairProfile praezisionsDot();
    static CrosshairProfile allwetter();
    static CrosshairProfile headshotLinie();
    static CrosshairProfile sprayTrainer();
    static CrosshairProfile schrotRing();
};
