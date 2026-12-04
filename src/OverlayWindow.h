// SPDX-License-Identifier: MIT
#pragma once

#include <QQuickView>

class ConfigManager;
class QScreen;

namespace LayerShellQt
{
class Window;
}

/**
 * Full-screen, click-through crosshair surface.  On Wayland it becomes a
 * wlr-layer-shell overlay (LayerOverlay, no exclusive zone, no keyboard
 * interactivity, empty input region).  On X11 it falls back to a frameless
 * always-on-top tool window.
 */
class OverlayWindow : public QQuickView
{
    Q_OBJECT

public:
    explicit OverlayWindow(ConfigManager *config, QWindow *parent = nullptr);
    ~OverlayWindow() override;

    bool loadOverlay();
    bool overlayReady() const;

    void showOnScreen(QScreen *screen);
    void hideOverlay();

    QScreen *targetScreen() const { return m_screen; }

private:
    void configurePlatformWindow();
    void applyLayerShell();

    ConfigManager *m_config = nullptr;
    QScreen *m_screen = nullptr;
    LayerShellQt::Window *m_layer = nullptr;
    bool m_ready = false;
};
