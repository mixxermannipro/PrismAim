// SPDX-License-Identifier: MIT
#pragma once

#include "CrosshairProfile.h"

#include <QPointer>
#include <QQuickPaintedItem>
#include <QVariant>
#include <QtQml/qqmlregistration.h>

class ProfileObject;

/**
 * QML element that paints a crosshair.  It accepts either a plain profile map
 * (preset cards) or the live ProfileObject (designer/overlay) and repaints on
 * every change.
 */
class CrosshairItem : public QQuickPaintedItem
{
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(QVariant profile READ profile WRITE setProfile NOTIFY profileChanged)

public:
    explicit CrosshairItem(QQuickItem *parent = nullptr);

    void paint(QPainter *painter) override;

    QVariant profile() const;
    void setProfile(const QVariant &value);

signals:
    void profileChanged();

protected:
    void componentComplete() override;

private:
    void attachToObject(ProfileObject *object);
    void reloadFromObject();
    void updateCanvasSize();
    void handleWindowChanged(QQuickWindow *window);

    CrosshairProfile m_profile;
    QPointer<ProfileObject> m_object;
    QMetaObject::Connection m_objectConnection;
    QMetaObject::Connection m_screenConnection;
};
