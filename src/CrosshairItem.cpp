// SPDX-License-Identifier: MIT
#include "CrosshairItem.h"

#include "CrosshairPainter.h"
#include "ProfileObject.h"

#include <QPainter>
#include <QQuickWindow>
#include <QScreen>

CrosshairItem::CrosshairItem(QQuickItem *parent)
    : QQuickPaintedItem(parent)
{
    setAntialiasing(false);
    setOpaquePainting(false);
    setPerformanceHint(QQuickPaintedItem::FastFBOResizing, true);
    connect(this, &QQuickItem::windowChanged, this, &CrosshairItem::handleWindowChanged);
    updateCanvasSize();
}

QVariant CrosshairItem::profile() const
{
    if (m_object)
        return QVariant::fromValue<QObject *>(m_object.data());
    return m_profile.toVariantMap();
}

void CrosshairItem::setProfile(const QVariant &value)
{
    if (m_objectConnection)
        disconnect(m_objectConnection);

    if (value.canConvert<QObject *>()) {
        if (auto *object = qobject_cast<ProfileObject *>(value.value<QObject *>())) {
            attachToObject(object);
            emit profileChanged();
            return;
        }
    }

    m_object = nullptr;
    if (value.canConvert<QVariantMap>())
        m_profile = CrosshairProfile::fromVariantMap(value.toMap());
    else
        m_profile = CrosshairProfile::defaults();

    updateCanvasSize();
    update();
    emit profileChanged();
}

void CrosshairItem::attachToObject(ProfileObject *object)
{
    m_object = object;
    m_objectConnection = connect(object, &ProfileObject::changed, this, &CrosshairItem::reloadFromObject);
    reloadFromObject();
}

void CrosshairItem::reloadFromObject()
{
    if (!m_object)
        return;
    m_profile = m_object->toProfile();
    updateCanvasSize();
    update();
}

void CrosshairItem::componentComplete()
{
    QQuickPaintedItem::componentComplete();
    updateCanvasSize();
}

void CrosshairItem::handleWindowChanged(QQuickWindow *window)
{
    if (m_screenConnection)
        disconnect(m_screenConnection);
    if (window) {
        m_screenConnection = connect(window, &QWindow::screenChanged, this,
                                     [this](QScreen *) { updateCanvasSize(); });
    }
    updateCanvasSize();
}

void CrosshairItem::updateCanvasSize()
{
    const qreal dpr = window() ? window()->devicePixelRatio() : 1.0;
    const QSizeF size = CrosshairPainter::logicalSize(m_profile, dpr);
    if (!qFuzzyCompare(implicitWidth(), size.width()) || !qFuzzyCompare(implicitHeight(), size.height())) {
        setImplicitSize(size.width(), size.height());
        setWidth(size.width());
        setHeight(size.height());
    }
}

void CrosshairItem::paint(QPainter *painter)
{
    const qreal dpr = window() ? window()->devicePixelRatio() : 1.0;
    const QImage image = CrosshairPainter::render(m_profile, dpr);
    painter->save();
    painter->setRenderHint(QPainter::SmoothPixmapTransform, false);
    painter->setRenderHint(QPainter::Antialiasing, false);
    painter->drawImage(QPointF(0, 0), image);
    painter->restore();
}
