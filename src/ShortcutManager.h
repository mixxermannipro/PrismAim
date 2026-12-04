// SPDX-License-Identifier: MIT
#pragma once

#include <QKeySequence>
#include <QObject>
#include <QString>

class QAction;

/** Registers the global F2 shortcut through KF6::GlobalAccel. */
class ShortcutManager : public QObject
{
    Q_OBJECT
    Q_PROPERTY(QString shortcutText READ shortcutText CONSTANT)

public:
    explicit ShortcutManager(QObject *parent = nullptr);
    ~ShortcutManager() override;

    bool registerToggleShortcut(const QKeySequence &sequence);
    QString shortcutText() const;

signals:
    void toggleRequested();

private:
    QAction *m_action = nullptr;
    QKeySequence m_sequence;
};
