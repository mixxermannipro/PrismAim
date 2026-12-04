// SPDX-License-Identifier: MIT
#pragma once

#include "CrosshairProfile.h"

#include <QColor>
#include <QObject>
#include <QString>

class ConfigManager;

/**
 * QObject facade for the active crosshair profile.  Every setter writes
 * straight through to the owning ConfigManager, which persists the change and
 * notifies the overlay, giving true live editing.
 */
class ProfileObject : public QObject
{
    Q_OBJECT
    Q_PROPERTY(QString id READ id NOTIFY changed)
    Q_PROPERTY(QString name READ name WRITE setName NOTIFY changed)

    Q_PROPERTY(bool crossEnabled READ crossEnabled WRITE setCrossEnabled NOTIFY changed)
    Q_PROPERTY(bool showTopLine READ showTopLine WRITE setShowTopLine NOTIFY changed)
    Q_PROPERTY(bool xForm READ xForm WRITE setXForm NOTIFY changed)
    Q_PROPERTY(int rotation READ rotation WRITE setRotation NOTIFY changed)
    Q_PROPERTY(int lengthX READ lengthX WRITE setLengthX NOTIFY changed)
    Q_PROPERTY(int lengthY READ lengthY WRITE setLengthY NOTIFY changed)
    Q_PROPERTY(bool linkedLength READ linkedLength WRITE setLinkedLength NOTIFY changed)
    Q_PROPERTY(int thickness READ thickness WRITE setThickness NOTIFY changed)
    Q_PROPERTY(int gap READ gap WRITE setGap NOTIFY changed)

    Q_PROPERTY(QColor color READ color WRITE setColor NOTIFY changed)
    Q_PROPERTY(int opacity READ opacity WRITE setOpacity NOTIFY changed)

    Q_PROPERTY(bool dotEnabled READ dotEnabled WRITE setDotEnabled NOTIFY changed)
    Q_PROPERTY(QString dotShape READ dotShape WRITE setDotShape NOTIFY changed)
    Q_PROPERTY(int dotSize READ dotSize WRITE setDotSize NOTIFY changed)
    Q_PROPERTY(QString dotColor READ dotColor WRITE setDotColor NOTIFY changed)

    Q_PROPERTY(bool circleEnabled READ circleEnabled WRITE setCircleEnabled NOTIFY changed)
    Q_PROPERTY(int circleRadius READ circleRadius WRITE setCircleRadius NOTIFY changed)
    Q_PROPERTY(int circleThickness READ circleThickness WRITE setCircleThickness NOTIFY changed)
    Q_PROPERTY(bool circleDashed READ circleDashed WRITE setCircleDashed NOTIFY changed)
    Q_PROPERTY(int circleOpen READ circleOpen WRITE setCircleOpen NOTIFY changed)
    Q_PROPERTY(int circleOpacity READ circleOpacity WRITE setCircleOpacity NOTIFY changed)
    Q_PROPERTY(QString circleColor READ circleColor WRITE setCircleColor NOTIFY changed)

    Q_PROPERTY(bool chevronEnabled READ chevronEnabled WRITE setChevronEnabled NOTIFY changed)
    Q_PROPERTY(int chevronAngle READ chevronAngle WRITE setChevronAngle NOTIFY changed)
    Q_PROPERTY(int chevronLength READ chevronLength WRITE setChevronLength NOTIFY changed)
    Q_PROPERTY(int chevronGap READ chevronGap WRITE setChevronGap NOTIFY changed)

    Q_PROPERTY(bool outerEnabled READ outerEnabled WRITE setOuterEnabled NOTIFY changed)
    Q_PROPERTY(int outerLength READ outerLength WRITE setOuterLength NOTIFY changed)
    Q_PROPERTY(int outerThickness READ outerThickness WRITE setOuterThickness NOTIFY changed)
    Q_PROPERTY(int outerGap READ outerGap WRITE setOuterGap NOTIFY changed)
    Q_PROPERTY(int outerOpacity READ outerOpacity WRITE setOuterOpacity NOTIFY changed)

    Q_PROPERTY(bool outlineEnabled READ outlineEnabled WRITE setOutlineEnabled NOTIFY changed)
    Q_PROPERTY(int outlineThickness READ outlineThickness WRITE setOutlineThickness NOTIFY changed)
    Q_PROPERTY(QColor outlineColor READ outlineColor WRITE setOutlineColor NOTIFY changed)
    Q_PROPERTY(int outlineOpacity READ outlineOpacity WRITE setOutlineOpacity NOTIFY changed)

    Q_PROPERTY(int offsetX READ offsetX WRITE setOffsetX NOTIFY changed)
    Q_PROPERTY(int offsetY READ offsetY WRITE setOffsetY NOTIFY changed)
    Q_PROPERTY(QString monitor READ monitor WRITE setMonitor NOTIFY changed)

public:
    explicit ProfileObject(const CrosshairProfile &profile, ConfigManager *owner,
                           QObject *parent = nullptr);

    const CrosshairProfile &profile() const { return m_profile; }
    CrosshairProfile toProfile() const { return m_profile; }

    /** Replaces the whole profile (profile switch / reset / preset apply). */
    void setProfile(const CrosshairProfile &profile, bool notify = true);

    QString id() const { return m_profile.id; }
    QString name() const { return m_profile.name; }
    void setName(const QString &value);

    bool crossEnabled() const { return m_profile.crossEnabled; }
    void setCrossEnabled(bool value);
    bool showTopLine() const { return m_profile.showTopLine; }
    void setShowTopLine(bool value);
    bool xForm() const { return m_profile.xForm; }
    void setXForm(bool value);
    int rotation() const { return m_profile.rotation; }
    void setRotation(int value);
    int lengthX() const { return m_profile.lengthX; }
    void setLengthX(int value);
    int lengthY() const { return m_profile.lengthY; }
    void setLengthY(int value);
    bool linkedLength() const { return m_profile.linkedLength; }
    void setLinkedLength(bool value);
    int thickness() const { return m_profile.thickness; }
    void setThickness(int value);
    int gap() const { return m_profile.gap; }
    void setGap(int value);

    QColor color() const { return m_profile.color; }
    void setColor(const QColor &value);
    int opacity() const { return m_profile.opacity; }
    void setOpacity(int value);

    bool dotEnabled() const { return m_profile.dotEnabled; }
    void setDotEnabled(bool value);
    QString dotShape() const { return m_profile.dotShape; }
    void setDotShape(const QString &value);
    int dotSize() const { return m_profile.dotSize; }
    void setDotSize(int value);
    QString dotColor() const;
    void setDotColor(const QString &value);

    bool circleEnabled() const { return m_profile.circleEnabled; }
    void setCircleEnabled(bool value);
    int circleRadius() const { return m_profile.circleRadius; }
    void setCircleRadius(int value);
    int circleThickness() const { return m_profile.circleThickness; }
    void setCircleThickness(int value);
    bool circleDashed() const { return m_profile.circleDashed; }
    void setCircleDashed(bool value);
    int circleOpen() const { return m_profile.circleOpen; }
    void setCircleOpen(int value);
    int circleOpacity() const { return m_profile.circleOpacity; }
    void setCircleOpacity(int value);
    QString circleColor() const;
    void setCircleColor(const QString &value);

    bool chevronEnabled() const { return m_profile.chevronEnabled; }
    void setChevronEnabled(bool value);
    int chevronAngle() const { return m_profile.chevronAngle; }
    void setChevronAngle(int value);
    int chevronLength() const { return m_profile.chevronLength; }
    void setChevronLength(int value);
    int chevronGap() const { return m_profile.chevronGap; }
    void setChevronGap(int value);

    bool outerEnabled() const { return m_profile.outerEnabled; }
    void setOuterEnabled(bool value);
    int outerLength() const { return m_profile.outerLength; }
    void setOuterLength(int value);
    int outerThickness() const { return m_profile.outerThickness; }
    void setOuterThickness(int value);
    int outerGap() const { return m_profile.outerGap; }
    void setOuterGap(int value);
    int outerOpacity() const { return m_profile.outerOpacity; }
    void setOuterOpacity(int value);

    bool outlineEnabled() const { return m_profile.outlineEnabled; }
    void setOutlineEnabled(bool value);
    int outlineThickness() const { return m_profile.outlineThickness; }
    void setOutlineThickness(int value);
    QColor outlineColor() const { return m_profile.outlineColor; }
    void setOutlineColor(const QColor &value);
    int outlineOpacity() const { return m_profile.outlineOpacity; }
    void setOutlineOpacity(int value);

    int offsetX() const { return m_profile.offsetX; }
    void setOffsetX(int value);
    int offsetY() const { return m_profile.offsetY; }
    void setOffsetY(int value);
    QString monitor() const { return m_profile.monitor; }
    void setMonitor(const QString &value);

signals:
    void changed();

private:
    void setInt(int &field, int value, int low, int high);
    void setBool(bool &field, bool value);
    void touch(bool structural = false);

    CrosshairProfile m_profile;
    ConfigManager *m_owner = nullptr;
};
