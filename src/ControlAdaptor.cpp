// SPDX-License-Identifier: MIT
#include "ControlAdaptor.h"

#include "AppController.h"

ControlAdaptor::ControlAdaptor(AppController *controller)
    : QDBusAbstractAdaptor(controller)
    , m_controller(controller)
{
}

void ControlAdaptor::ToggleSettings()
{
    m_controller->toggleSettings();
}

void ControlAdaptor::ShowSettings()
{
    m_controller->showSettings();
}

void ControlAdaptor::HideSettings()
{
    m_controller->hideSettings();
}

void ControlAdaptor::ToggleOverlay()
{
    m_controller->toggleOverlay();
}

void ControlAdaptor::SetProfile(const QString &profileId)
{
    m_controller->setProfile(profileId);
}
