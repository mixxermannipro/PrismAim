// SPDX-License-Identifier: MIT
#include "ShortcutManager.h"

#include <QAction>

#include <KGlobalAccel>

ShortcutManager::ShortcutManager(QObject *parent)
    : QObject(parent)
{
    m_action = new QAction(this);
    m_action->setObjectName(QStringLiteral("toggle_settings"));
    m_action->setText(tr("PrismAim Einstellungen ein-/ausblenden"));
    connect(m_action, &QAction::triggered, this, &ShortcutManager::toggleRequested);
}

ShortcutManager::~ShortcutManager()
{
    if (m_action)
        KGlobalAccel::self()->removeAllShortcuts(m_action);
}

bool ShortcutManager::registerToggleShortcut(const QKeySequence &sequence)
{
    m_sequence = sequence;
    return KGlobalAccel::setGlobalShortcut(m_action, sequence);
}

QString ShortcutManager::shortcutText() const
{
    return m_sequence.toString(QKeySequence::NativeText);
}
