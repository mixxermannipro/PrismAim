// SPDX-License-Identifier: MIT
#include "OverlayWindow.h"

#include "ConfigManager.h"

#include <QGuiApplication>
#include <QQmlContext>
#include <QQmlEngine>
#include <QQuickItem>
#include <QScreen>

#include <LayerShellQt/Window>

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
    const bool wayland = QGuiApplication::platformName().contains(QLatin1String("wayland"));
    if (wayland) {
        setFlags(Qt::FramelessWindowHint | Qt::WindowTransparentForInput
                 | Qt::WindowDoesNotAcceptFocus | Qt::NoDropShadowWindowHint);
        applyLayerShell();
        return;
    }

    // X11 fallback.  An empty mask plus WindowTransparentForInput makes the
    // window completely click-through.
    setFlags(Qt::FramelessWindowHint | Qt::WindowTransparentForInput
             | Qt::WindowDoesNotAcceptFocus | Qt::NoDropShadowWindowHint | Qt::Tool
             | Qt::WindowStaysOnTopHint);
    setMask(QRegion());
}

void OverlayWindow::applyLayerShell()
{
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
        if (m_layer)
            m_layer->setScreen(m_screen);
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
