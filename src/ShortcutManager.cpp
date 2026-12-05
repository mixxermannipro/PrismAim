// SPDX-License-Identifier: MIT
#include "ShortcutManager.h"

#include <QAction>

#ifdef PRISMAIM_HAVE_KGLOBALACCEL
#include <KGlobalAccel>
#endif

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
#ifdef PRISMAIM_HAVE_KGLOBALACCEL
    if (m_action)
        KGlobalAccel::self()->removeAllShortcuts(m_action);
#endif
}

bool ShortcutManager::registerToggleShortcut(const QKeySequence &sequence)
{
    m_sequence = sequence;
#ifdef PRISMAIM_HAVE_KGLOBALACCEL
    return KGlobalAccel::setGlobalShortcut(m_action, sequence);
#else
    // Without KF6 GlobalAccel there is no global shortcut API on this
    // platform.  F2 still works while the settings window has focus; the
    // tray remains the reliable way to reach the app.
    return false;
#endif
}

QString ShortcutManager::shortcutText() const
{
    return m_sequence.toString(QKeySequence::NativeText);
}