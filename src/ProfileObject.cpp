// SPDX-License-Identifier: MIT
#include "ProfileObject.h"

#include "ConfigManager.h"

#include <algorithm>

ProfileObject::ProfileObject(const CrosshairProfile &profile, ConfigManager *owner, QObject *parent)
    : QObject(parent)
    , m_profile(profile)
    , m_owner(owner)
{
}

void ProfileObject::setProfile(const CrosshairProfile &profile, bool notify)
{
    const bool idChanged = m_profile.id != profile.id;
    m_profile = profile;
    m_profile.normalize();
    if (notify || idChanged)
        emit changed();
}

void ProfileObject::touch(bool structural)
{
    emit changed();
    if (m_owner)
        m_owner->profileObjectEdited(this, structural);
}

void ProfileObject::setInt(int &field, int value, int low, int high)
{
    value = std::clamp(value, low, high);
    if (field == value)
        return;
    field = value;
    touch();
}

void ProfileObject::setBool(bool &field, bool value)
{
    if (field == value)
        return;
    field = value;
    touch();
}

void ProfileObject::setName(const QString &value)
{
    const QString trimmed = value.trimmed();
    if (trimmed.isEmpty() || m_profile.name == trimmed)
        return;
    m_profile.name = trimmed;
    touch(true);
}

void ProfileObject::setCrossEnabled(bool value) { setBool(m_profile.crossEnabled, value); }
void ProfileObject::setShowTopLine(bool value) { setBool(m_profile.showTopLine, value); }
void ProfileObject::setXForm(bool value)
{
    setBool(m_profile.xForm, value);
    if (value && m_profile.rotation == 0) {
        m_profile.rotation = 45;
        touch();
    }
}
void ProfileObject::setRotation(int value) { setInt(m_profile.rotation, value, 0, 90); }
void ProfileObject::setLengthX(int value) { setInt(m_profile.lengthX, value, 0, 60); }
void ProfileObject::setLengthY(int value) { setInt(m_profile.lengthY, value, 0, 60); }
void ProfileObject::setLinkedLength(bool value) { setBool(m_profile.linkedLength, value); }
void ProfileObject::setThickness(int value) { setInt(m_profile.thickness, value, 1, 12); }
void ProfileObject::setGap(int value) { setInt(m_profile.gap, value, 0, 60); }

void ProfileObject::setColor(const QColor &value)
{
    if (!value.isValid() || m_profile.color == value)
        return;
    m_profile.color = value;
    touch();
}

void ProfileObject::setOpacity(int value) { setInt(m_profile.opacity, value, 10, 100); }

void ProfileObject::setDotEnabled(bool value) { setBool(m_profile.dotEnabled, value); }
void ProfileObject::setDotShape(const QString &value)
{
    if ((value != QLatin1String("round") && value != QLatin1String("square"))
        || m_profile.dotShape == value)
        return;
    m_profile.dotShape = value;
    touch();
}
void ProfileObject::setDotSize(int value) { setInt(m_profile.dotSize, value, 1, 12); }

QString ProfileObject::dotColor() const
{
    return m_profile.dotColor.isValid() ? m_profile.dotColor.name(QColor::HexRgb) : QString();
}

void ProfileObject::setDotColor(const QString &value)
{
    const QString text = value.trimmed();
    if (text.isEmpty()) {
        if (!m_profile.dotColor.isValid())
            return;
        m_profile.dotColor = QColor();
        touch();
        return;
    }
    const QColor color(text);
    if (!color.isValid() || m_profile.dotColor == color)
        return;
    m_profile.dotColor = color;
    touch();
}

void ProfileObject::setCircleEnabled(bool value) { setBool(m_profile.circleEnabled, value); }
void ProfileObject::setCircleRadius(int value) { setInt(m_profile.circleRadius, value, 2, 60); }
void ProfileObject::setCircleThickness(int value) { setInt(m_profile.circleThickness, value, 1, 12); }
void ProfileObject::setCircleDashed(bool value) { setBool(m_profile.circleDashed, value); }
void ProfileObject::setCircleOpen(int value) { setInt(m_profile.circleOpen, value, 0, 180); }
void ProfileObject::setCircleOpacity(int value) { setInt(m_profile.circleOpacity, value, 0, 100); }

QString ProfileObject::circleColor() const
{
    return m_profile.circleColor.isValid() ? m_profile.circleColor.name(QColor::HexRgb) : QString();
}

void ProfileObject::setCircleColor(const QString &value)
{
    const QString text = value.trimmed();
    if (text.isEmpty()) {
        if (!m_profile.circleColor.isValid())
            return;
        m_profile.circleColor = QColor();
        touch();
        return;
    }
    const QColor color(text);
    if (!color.isValid() || m_profile.circleColor == color)
        return;
    m_profile.circleColor = color;
    touch();
}

void ProfileObject::setChevronEnabled(bool value) { setBool(m_profile.chevronEnabled, value); }
void ProfileObject::setChevronAngle(int value) { setInt(m_profile.chevronAngle, value, 20, 120); }
void ProfileObject::setChevronLength(int value) { setInt(m_profile.chevronLength, value, 2, 30); }
void ProfileObject::setChevronGap(int value) { setInt(m_profile.chevronGap, value, 0, 40); }

void ProfileObject::setOuterEnabled(bool value) { setBool(m_profile.outerEnabled, value); }
void ProfileObject::setOuterLength(int value) { setInt(m_profile.outerLength, value, 1, 40); }
void ProfileObject::setOuterThickness(int value) { setInt(m_profile.outerThickness, value, 1, 12); }
void ProfileObject::setOuterGap(int value) { setInt(m_profile.outerGap, value, 0, 60); }
void ProfileObject::setOuterOpacity(int value) { setInt(m_profile.outerOpacity, value, 0, 100); }

void ProfileObject::setOutlineEnabled(bool value) { setBool(m_profile.outlineEnabled, value); }
void ProfileObject::setOutlineThickness(int value) { setInt(m_profile.outlineThickness, value, 1, 4); }

void ProfileObject::setOutlineColor(const QColor &value)
{
    if (!value.isValid() || m_profile.outlineColor == value)
        return;
    m_profile.outlineColor = value;
    touch();
}

void ProfileObject::setOutlineOpacity(int value) { setInt(m_profile.outlineOpacity, value, 0, 100); }

void ProfileObject::setOffsetX(int value) { setInt(m_profile.offsetX, value, -50, 50); }
void ProfileObject::setOffsetY(int value) { setInt(m_profile.offsetY, value, -50, 50); }

void ProfileObject::setMonitor(const QString &value)
{
    const QString text = value.trimmed();
    if (m_profile.monitor == text)
        return;
    m_profile.monitor = text;
    touch();
}
