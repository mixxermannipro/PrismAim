// SPDX-License-Identifier: MIT
#include "CrosshairPainter.h"

#include <QPainter>
#include <QPainterPath>
#include <QPen>
#include <QtMath>

#include <algorithm>
#include <cmath>

namespace {

struct Metrics
{
    int lengthX = 0;
    int lengthY = 0;
    int thickness = 1;
    int gap = 0;
    int rotation = 0;
    int dotSize = 1;
    bool dotRound = true;
    int circleRadius = 1;
    int circleThickness = 1;
    int circleOpen = 0;
    int chevronAngle = 60;
    int chevronLength = 1;
    int chevronGap = 0;
    int outerLength = 1;
    int outerThickness = 1;
    int outerGap = 0;
};

int scaled(int logical, qreal dpr)
{
    return qRound(logical * dpr);
}

int scaledThickness(int logical, qreal dpr)
{
    return std::max(1, qRound(logical * dpr));
}

QColor withOpacity(QColor color, int layerOpacity, int globalOpacity)
{
    const qreal alpha = color.alphaF() * (layerOpacity / 100.0) * (globalOpacity / 100.0);
    color.setAlphaF(std::clamp(alpha, 0.0, 1.0));
    return color;
}

Metrics metricsFor(const CrosshairProfile &p, qreal dpr)
{
    Metrics m;
    m.lengthX = scaled(p.lengthX, dpr);
    m.lengthY = scaled(p.lengthY, dpr);
    m.thickness = scaledThickness(p.thickness, dpr);
    m.gap = scaled(p.gap, dpr);
    m.rotation = p.rotation;
    m.dotSize = scaledThickness(p.dotSize, dpr);
    m.dotRound = p.dotShape == QLatin1String("round");
    m.circleRadius = scaledThickness(p.circleRadius, dpr);
    m.circleThickness = scaledThickness(p.circleThickness, dpr);
    m.circleOpen = p.circleOpen;
    m.chevronAngle = p.chevronAngle;
    m.chevronLength = scaledThickness(p.chevronLength, dpr);
    m.chevronGap = scaled(p.chevronGap, dpr);
    m.outerLength = scaledThickness(p.outerLength, dpr);
    m.outerThickness = scaledThickness(p.outerThickness, dpr);
    m.outerGap = scaled(p.outerGap, dpr);
    return m;
}

void drawCross(QPainter &painter, const CrosshairProfile &p, const Metrics &m, int ox, int oy,
               int expand, const QColor &color)
{
    if (!p.crossEnabled || (m.lengthX <= 0 && m.lengthY <= 0))
        return;

    const int t = m.thickness + 2 * expand;
    const int lx = m.lengthX + 2 * expand;
    const int ly = m.lengthY + 2 * expand;
    const int gap = m.gap;

    painter.save();
    painter.setRenderHint(QPainter::Antialiasing, p.rotation != 0 || p.roundedCaps);
    painter.setPen(Qt::NoPen);
    painter.setBrush(color);

    if (p.rotation != 0) {
        painter.translate(ox + 0.5, oy + 0.5);
        painter.rotate(p.rotation);
        painter.translate(-(ox + 0.5), -(oy + 0.5));
    }

    const int horizontalTop = oy - t / 2;
    const int verticalLeft = ox - t / 2;

    // Rounded line ends (web parity): drawRoundedRect clamps the radius to
    // half of the rect's width/height automatically.
    const qreal capRadius = p.roundedCaps ? t / 2.0 : 0.0;
    auto fillLine = [&painter, capRadius](const QRect &rect) {
        if (capRadius > 0.5) {
            const qreal r = qMin(capRadius, qMin(rect.width() / 2.0, rect.height() / 2.0));
            if (r > 0.5) {
                painter.drawRoundedRect(QRectF(rect), r, r);
                return;
            }
        }
        painter.drawRect(rect);
    };

    if (m.lengthX > 0) {
        fillLine(QRect(ox - gap - m.lengthX - expand, horizontalTop, lx, t));
        fillLine(QRect(ox + gap - expand, horizontalTop, lx, t));
    }
    if (m.lengthY > 0) {
        if (p.showTopLine)
            fillLine(QRect(verticalLeft, oy - gap - m.lengthY - expand, t, ly));
        fillLine(QRect(verticalLeft, oy + gap - expand, t, ly));
    }

    painter.restore();
}

void drawDot(QPainter &painter, const CrosshairProfile &p, const Metrics &m, int ox, int oy,
             int expand, const QColor &color)
{
    if (!p.dotEnabled)
        return;

    const int diameter = m.dotSize + 2 * expand;
    const QPointF centre(ox + 0.5, oy + 0.5);
    painter.save();
    painter.setPen(Qt::NoPen);
    painter.setBrush(color);

    if (m.dotRound) {
        painter.setRenderHint(QPainter::Antialiasing, true);
        painter.drawEllipse(centre, diameter / 2.0, diameter / 2.0);
    } else {
        painter.setRenderHint(QPainter::Antialiasing, false);
        const int left = ox - diameter / 2;
        const int top = oy - diameter / 2;
        painter.drawRect(QRect(left, top, diameter, diameter));
    }
    painter.restore();
}

void drawCircle(QPainter &painter, const CrosshairProfile &p, const Metrics &m, int ox, int oy,
                int expand, const QColor &color)
{
    if (!p.circleEnabled)
        return;

    const int width = m.circleThickness + 2 * expand;
    const qreal radius = m.circleRadius;
    QPen pen(color);
    pen.setWidth(width);
    pen.setCapStyle(p.roundedCaps ? Qt::RoundCap : Qt::FlatCap);
    pen.setJoinStyle(Qt::RoundJoin);
    if (p.circleDashed) {
        pen.setStyle(Qt::CustomDashLine);
        pen.setDashPattern({2.0, 2.0});
    }

    painter.save();
    painter.setRenderHint(QPainter::Antialiasing, true);
    painter.setPen(pen);
    painter.setBrush(Qt::NoBrush);

    const QRectF rect(ox + 0.5 - radius, oy + 0.5 - radius, radius * 2.0, radius * 2.0);
    if (m.circleOpen > 0) {
        const int span = -(360 - m.circleOpen) * 16;
        const int start = (90 + m.circleOpen / 2) * 16;
        painter.drawArc(rect, start, span);
    } else {
        painter.drawEllipse(rect);
    }
    painter.restore();
}

void drawChevron(QPainter &painter, const CrosshairProfile &p, const Metrics &m, int ox, int oy,
                 int expand, const QColor &color)
{
    if (!p.chevronEnabled)
        return;

    const qreal halfAngle = qDegreesToRadians(m.chevronAngle / 2.0);
    const qreal length = m.chevronLength;
    const QPointF apex(ox + 0.5, oy + 0.5 - m.chevronGap - length);
    const QPointF left = apex + QPointF(-std::sin(halfAngle) * length, std::cos(halfAngle) * length);
    const QPointF right = apex + QPointF(std::sin(halfAngle) * length, std::cos(halfAngle) * length);

    QPen pen(color);
    pen.setWidth(m.thickness + 2 * expand);
    pen.setCapStyle(Qt::SquareCap);
    pen.setJoinStyle(Qt::MiterJoin);

    painter.save();
    painter.setRenderHint(QPainter::Antialiasing, true);
    painter.setPen(pen);
    painter.setBrush(Qt::NoBrush);
    painter.drawLine(apex, left);
    painter.drawLine(apex, right);
    painter.restore();
}

void drawOuter(QPainter &painter, const CrosshairProfile &p, const Metrics &m, int ox, int oy,
               int expand, const QColor &color)
{
    if (!p.outerEnabled)
        return;

    const int t = m.outerThickness + 2 * expand;
    const int length = m.outerLength + 2 * expand;
    const int gap = m.outerGap;
    const int left = ox - t / 2;

    painter.save();
    painter.setRenderHint(QPainter::Antialiasing, p.roundedCaps);
    painter.setPen(Qt::NoPen);
    painter.setBrush(color);

    const qreal capRadius = p.roundedCaps ? t / 2.0 : 0.0;
    auto fillLine = [&painter, capRadius](const QRect &rect) {
        if (capRadius > 0.5) {
            const qreal r = qMin(capRadius, qMin(rect.width() / 2.0, rect.height() / 2.0));
            if (r > 0.5) {
                painter.drawRoundedRect(QRectF(rect), r, r);
                return;
            }
        }
        painter.drawRect(rect);
    };

    fillLine(QRect(ox - gap - m.outerLength - expand, left, length, t));
    fillLine(QRect(ox + gap - expand, left, length, t));
    fillLine(QRect(left, oy - gap - m.outerLength - expand, t, length));
    fillLine(QRect(left, oy + gap - expand, t, length));
    painter.restore();
}

void drawLayer(QPainter &painter, const CrosshairProfile &p, const Metrics &m, int ox, int oy,
               int outlinePx, const QColor &outlineColor, const QColor &mainColor,
               const QColor &dotColor, const QColor &circleColor, const QColor &outerColor)
{
    // Outline pass first, then the actual layers on top.
    if (p.outlineEnabled && outlinePx > 0) {
        drawOuter(painter, p, m, ox, oy, outlinePx, outlineColor);
        drawCross(painter, p, m, ox, oy, outlinePx, outlineColor);
        drawChevron(painter, p, m, ox, oy, outlinePx, outlineColor);
        drawCircle(painter, p, m, ox, oy, outlinePx, outlineColor);
        drawDot(painter, p, m, ox, oy, outlinePx, outlineColor);
    }

    drawOuter(painter, p, m, ox, oy, 0, outerColor);
    drawCross(painter, p, m, ox, oy, 0, mainColor);
    drawChevron(painter, p, m, ox, oy, 0, mainColor);
    drawCircle(painter, p, m, ox, oy, 0, circleColor);
    drawDot(painter, p, m, ox, oy, 0, dotColor);
}

} // namespace

namespace CrosshairPainter {

qreal extent(const CrosshairProfile &p)
{
    qreal e = 0.0;
    if (p.crossEnabled) {
        e = std::max(e, p.gap + std::max(p.lengthX, p.lengthY) + p.thickness / 2.0);
    }
    if (p.dotEnabled)
        e = std::max(e, p.dotSize / 2.0);
    if (p.circleEnabled)
        e = std::max(e, p.circleRadius + p.circleThickness / 2.0);
    if (p.chevronEnabled)
        e = std::max(e, qreal(p.chevronGap + p.chevronLength + p.thickness / 2.0));
    if (p.outerEnabled)
        e = std::max(e, qreal(p.outerGap + p.outerLength + p.outerThickness / 2.0));
    if (p.outlineEnabled)
        e += p.outlineThickness;
    return e + 2.0;
}

QSizeF logicalSize(const CrosshairProfile &p, qreal dpr)
{
    const qreal ratio = std::clamp(dpr, 1.0, 4.0);
    const int half = int(std::ceil(extent(p) * ratio)) + 2;
    const int deviceSize = half * 2 + 1;
    return QSizeF(deviceSize / ratio, deviceSize / ratio);
}

QImage render(const CrosshairProfile &p, qreal dpr)
{
    const qreal ratio = std::clamp(dpr, 1.0, 4.0);
    const int half = int(std::ceil(extent(p) * ratio)) + 2;
    const int deviceSize = half * 2 + 1;

    QImage image(deviceSize, deviceSize, QImage::Format_ARGB32_Premultiplied);
    image.fill(Qt::transparent);

    QPainter painter(&image);
    const Metrics m = metricsFor(p, ratio);

    const QColor mainColor = withOpacity(p.color, 100, p.opacity);
    const QColor dotColor = withOpacity(p.dotColor.isValid() ? p.dotColor : p.color, 100, p.opacity);
    const QColor circleColor =
        withOpacity(p.circleColor.isValid() ? p.circleColor : p.color, p.circleOpacity, p.opacity);
    const QColor outerColor = withOpacity(p.color, p.outerOpacity, p.opacity);
    const QColor outlineColor = withOpacity(p.outlineColor, p.outlineOpacity, p.opacity);

    drawLayer(painter, p, m, half, half, scaledThickness(p.outlineThickness, ratio), outlineColor,
              mainColor, dotColor, circleColor, outerColor);
    painter.end();

    image.setDevicePixelRatio(ratio);
    return image;
}

void paintAt(QPainter &painter, const QPointF &centre, const CrosshairProfile &p, qreal dpr)
{
    const QImage image = render(p, dpr);
    painter.save();
    painter.setRenderHint(QPainter::SmoothPixmapTransform, false);
    painter.drawImage(centre - QPointF(image.width() / (2.0 * dpr), image.height() / (2.0 * dpr)),
                      image);
    painter.restore();
}

} // namespace CrosshairPainter
