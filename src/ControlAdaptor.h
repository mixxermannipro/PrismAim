// SPDX-License-Identifier: MIT
#pragma once

#include <QDBusAbstractAdaptor>

class AppController;

/** D-Bus fallback for KDE shortcuts and scripts. */
class ControlAdaptor : public QDBusAbstractAdaptor
{
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "io.github.prismaim.Control")
    Q_CLASSINFO("D-Bus Introspection", ""
                "  <interface name=\"io.github.prismaim.Control\">\n"
                "    <method name=\"ToggleSettings\"/>\n"
                "    <method name=\"ShowSettings\"/>\n"
                "    <method name=\"HideSettings\"/>\n"
                "    <method name=\"ToggleOverlay\"/>\n"
                "    <method name=\"SetProfile\">\n"
                "      <arg direction=\"in\" type=\"s\" name=\"profileId\"/>\n"
                "    </method>\n"
                "  </interface>\n")

public:
    explicit ControlAdaptor(AppController *controller);

public slots:
    Q_SCRIPTABLE void ToggleSettings();
    Q_SCRIPTABLE void ShowSettings();
    Q_SCRIPTABLE void HideSettings();
    Q_SCRIPTABLE void ToggleOverlay();
    Q_SCRIPTABLE void SetProfile(const QString &profileId);

private:
    AppController *m_controller = nullptr;
};
