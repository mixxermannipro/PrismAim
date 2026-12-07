// SPDX-License-Identifier: MIT
#include "OverlaySurface.h"

#include "CrosshairPainter.h"

#include <QBackingStore>
#include <QGuiApplication>
#include <QPainter>
#include <QPaintDevice>
#include <QRegion>
#include <QScreen>
#include <QSurfaceFormat>

#ifdef PRISMAIM_HAVE_LAYER_SHELL
#include <LayerShellQt/Window>
#endif

OverlaySurface::OverlaySurface()
    : QWindow()
    , m_backingStore(new QBackingStore(this))
{
    setSurfaceType(QWindow::RasterSurface);
    // Alpha anfordern, damit der Compositor die Fläche als transparent
    // behandelt und nur das Crosshair sichtbar bleibt.
    QSurfaceFormat format = QSurfaceFormat::defaultFormat();
    format.setAlphaBufferSize(8);
    setFormat(format);
}

OverlaySurface::~OverlaySurface() = default;

void OverlaySurface::setProfile(const CrosshairProfile &profile)
{
    if (m_profile == profile)
        return;
    m_profile = profile;
    refresh();
}

void OverlaySurface::showOnScreen(QScreen *screen)
{
    QScreen *target = screen ? screen : QGuiApplication::primaryScreen();
    if (!target)
        return;

    const bool screenChanged = m_screen != target;
    const bool wasVisible = isVisible();

    if (screenChanged) {
        if (wasVisible)
            hide();
        m_screen = target;
        setScreen(m_screen);
        setGeometry(m_screen->geometry());
#ifdef PRISMAIM_HAVE_LAYER_SHELL
        if (m_layer)
            m_layer->setScreen(m_screen);
#endif
    }

    if (!wasVisible || screenChanged) {
        configurePlatformWindow();
        setGeometry(m_screen->geometry());
        show();
        refresh();
    }
}

void OverlaySurface::hideOverlay()
{
    if (isVisible())
        hide();
}

void OverlaySurface::refresh()
{
    render();
}

void OverlaySurface::exposeEvent(QExposeEvent *)
{
    // Event-driven rendering: repaint only when the compositor asks for it.
    render();
}

void OverlaySurface::resizeEvent(QResizeEvent *)
{
    render();
}

void OverlaySurface::render()
{
    if (!isExposed())
        return;

    const QSize logicalSize = size();
    if (logicalSize.isEmpty())
        return;

    // resize() takes the logical size; the platform backing store allocates
    // size * devicePixelRatio internally.
    m_backingStore->resize(logicalSize);
    const QRegion fullRegion(QRect(QPoint(0, 0), logicalSize));
    m_backingStore->beginPaint(fullRegion);

    {
        QPaintDevice *device = m_backingStore->paintDevice();
        QPainter painter(device);
        // The paint device is in device pixels; scale so painter coordinates
        // are logical pixels, then let the painter render at native DPR.
        const qreal dpr = device->devicePixelRatio();
        if (!qFuzzyCompare(dpr, 1.0))
            painter.scale(dpr, dpr);
        // QBackingStore liefert uninitialisierten Speicher: erst die ganze
        // Fläche auf transparent setzen, damit nur das Crosshair sichtbar ist.
        painter.setCompositionMode(QPainter::CompositionMode_Source);
        painter.fillRect(QRectF(0, 0, logicalSize.width(), logicalSize.height()), Qt::transparent);
        painter.setCompositionMode(QPainter::CompositionMode_SourceOver);
        painter.setRenderHint(QPainter::SmoothPixmapTransform, false);
        CrosshairPainter::paintAt(painter,
                                  QPointF(logicalSize.width() / 2.0, logicalSize.height() / 2.0),
                                  m_profile, dpr);
        painter.end();
    }

    m_backingStore->endPaint();
    m_backingStore->flush(fullRegion, this);
}

void OverlaySurface::configurePlatformWindow()
{
#ifdef PRISMAIM_HAVE_LAYER_SHELL
    const bool wayland = QGuiApplication::platformName().contains(QLatin1String("wayland"));
    if (wayland) {
        setFlags(Qt::FramelessWindowHint | Qt::WindowTransparentForInput
                 | Qt::WindowDoesNotAcceptFocus | Qt::NoDropShadowWindowHint);
        applyLayerShell();
        return;
    }
#endif

    // Generic fallback for X11 and Wayland compositors without layer-shell
    // support (e.g. GNOME).  Click-through where the platform supports it;
    // stacking stays best-effort elsewhere.
    setFlags(Qt::FramelessWindowHint | Qt::WindowTransparentForInput
             | Qt::WindowDoesNotAcceptFocus | Qt::NoDropShadowWindowHint | Qt::Tool
             | Qt::WindowStaysOnTopHint);
    setMask(QRegion());
}

void OverlaySurface::applyLayerShell()
{
#ifdef PRISMAIM_HAVE_LAYER_SHELL
    if (!m_layer)
        m_layer = LayerShellQt::Window::get(this);
    if (!m_layer)
        return;

    m_layer->setLayer(LayerShellQt::Window::LayerOverlay);
    m_layer->setAnchors(LayerShellQt::Window::Anchors(
        LayerShellQt::Window::AnchorTop | LayerShellQt::Window::AnchorBottom
        | LayerShellQt::Window::AnchorLeft | LayerShellQt::Window::AnchorRight));
    m_layer->setExclusiveZone(-1);
    m_layer->setKeyboardInteractivity(LayerShellQt::Window::KeyboardInteractivityNone);
    m_layer->setScope(QStringLiteral("prismaim-overlay"));
    m_layer->setWantsToBeOnActiveScreen(false);
    if (m_screen) {
        m_layer->setScreen(m_screen);
        m_layer->setDesiredSize(m_screen->size());
    }
#endif
}