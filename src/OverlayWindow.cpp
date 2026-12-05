// SPDX-License-Identifier: MIT
#include "OverlayWindow.h"

#include "ConfigManager.h"

#include <QGuiApplication>
#include <QQmlContext>
#include <QQmlEngine>
#include <QQuickItem>
#include <QScreen>

#ifdef PRISMAIM_HAVE_LAYER_SHELL
#include <LayerShellQt/Window>
#endif

OverlayWindow::OverlayWindow(ConfigManager *config, QWindow *parent)
    : QQuickView(parent)
    , m_config(config)
{
    setTitle(QStringLiteral("PrismAim Overlay"));
    setColor(Qt::transparent);
    setResizeMode(QQuickView::SizeRootObjectToView);
    setPersistentGraphics(false);
    setPersistentSceneGraph(false);

    setFlags(Qt::FramelessWindowHint | Qt::WindowTransparentForInput
             | Qt::WindowDoesNotAcceptFocus | Qt::NoDropShadowWindowHint);

    engine()->rootContext()->setContextProperty(QStringLiteral("config"), m_config);
    loadOverlay();
}

OverlayWindow::~OverlayWindow() = default;

bool OverlayWindow::loadOverlay()
{
    loadFromModule(QStringLiteral("PrismAim"), QStringLiteral("Overlay"));
    m_ready = (status() == QQuickView::Ready) && rootObject() != nullptr;
    return m_ready;
}

bool OverlayWindow::overlayReady() const
{
    return m_ready;
}

void OverlayWindow::configurePlatformWindow()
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

    // Generic fallback for X11, Windows and Wayland compositors without
    // layer-shell support (e.g. GNOME).  An empty mask plus
    // WindowTransparentForInput makes the window click-through where the
    // platform supports it; stacking stays best-effort elsewhere.
    setFlags(Qt::FramelessWindowHint | Qt::WindowTransparentForInput
             | Qt::WindowDoesNotAcceptFocus | Qt::NoDropShadowWindowHint | Qt::Tool
             | Qt::WindowStaysOnTopHint);
    setMask(QRegion());
}

void OverlayWindow::applyLayerShell()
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

void OverlayWindow::showOnScreen(QScreen *screen)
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
    }
}

void OverlayWindow::hideOverlay()
{
    if (isVisible())
        hide();
}
