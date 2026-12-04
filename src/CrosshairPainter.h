// SPDX-License-Identifier: MIT
#pragma once

#include "CrosshairProfile.h"

#include <QImage>
#include <QSizeF>

/**
 * Pixel exact software renderer for a crosshair.  Everything is drawn into a
 * small ARGB image at device resolution, so 1px lines stay 1px even on
 * fractional HiDPI scale factors.  The overlay only uploads this tiny texture,
 * which keeps idle GPU/CPU load at zero.
 */
namespace CrosshairPainter
{
/** Logical (Qt) size of the square canvas needed for this profile. */
QSizeF logicalSize(const CrosshairProfile &profile, qreal devicePixelRatio);

/** Renders the crosshair; the returned image has its DPR already set. */
QImage render(const CrosshairProfile &profile, qreal devicePixelRatio);

/** Half extent in logical pixels (without DPR). */
qreal extent(const CrosshairProfile &profile);

/** Renders directly into an existing painter at the given centre (logical px). */
void paintAt(QPainter &painter, const QPointF &centre, const CrosshairProfile &profile,
             qreal devicePixelRatio);
} // namespace CrosshairPainter
