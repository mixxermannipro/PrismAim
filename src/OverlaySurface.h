// SPDX-License-Identifier: MIT
#pragma once

#include "CrosshairProfile.h"

#include <QWindow>

class QBackingStore;
class QScreen;

namespace LayerShellQt
{
class Window;
}

/**
 * Slim, headless crosshair overlay surface.
 *
 * Unlike the classic QML overlay this is a plain QWindow rendered with a
 * software QBackingStore and QPainter – no QML engine, no scene graph, no
 * GPU context.  It repaints only when the profile, visibility or geometry
 * changes, so idle CPU/GPU load is zero.  On Wayland it becomes a
 * wlr-layer-shell overlay (LayerOverlay, click-through, transparent); on X11
 * it falls back to a frameless always-on-top tool window.
 */
class OverlaySurface : public QWindow
{
    Q_OBJECT

public:
    explicit OverlaySurface();
    ~OverlaySurface() override;

    void setProfile(const CrosshairProfile &profile);
    CrosshairProfile profile() const { return m_profile; }

    /** Show the overlay centred on \\a screen (or the primary screen). */
    void showOnScreen(QScreen *screen);
    void hideOverlay();

    /** Force a repaint (no-op while the window is not exposed). */
    void refresh();

protected:
    void exposeEvent(QExposeEvent *event) override;
    void resizeEvent(QResizeEvent *event) override;

private:
    void render();
    void configurePlatformWindow();
    void applyLayerShell();

    QScopedPointer<QBackingStore> m_backingStore;
    CrosshairProfile m_profile;
    QScreen *m_screen = nullptr;
    LayerShellQt::Window *m_layer = nullptr;
};