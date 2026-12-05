// SPDX-License-Identifier: MIT
#include "AppController.h"
#include "ConfigManager.h"

#include <QApplication>
#include <QCommandLineOption>
#include <QCommandLineParser>
#include <QDir>
#include <QGuiApplication>
#include <QIcon>
#include <QLockFile>
#include <QPainter>
#include <QPixmap>
#include <QStandardPaths>
#include <QTemporaryDir>
#include <QTimer>

#ifdef PRISMAIM_HAVE_DBUS
#include <QDBusConnection>
#include <QDBusMessage>
#endif

#include <cstdio>
#include <memory>

namespace {

constexpr const char *kVersion = "1.2.0";
#ifdef PRISMAIM_HAVE_DBUS
constexpr const char *kServiceName = "io.github.prismaim.Control";
constexpr const char *kObjectPath = "/io/github/prismaim/Control";
constexpr const char *kInterface = "io.github.prismaim.Control";
#endif

void printUsage()
{
    std::printf(
        "PrismAim %s – präzises Crosshair-Overlay für KDE Plasma (Wayland),\n"
        "andere Linux-Systeme und Windows.\n\n"
        "Aufruf: prismaim [Optionen]\n\n"
        "Optionen:\n"
        "  --settings            Einstellungen beim Start anzeigen (Standard)\n"
        "  --background          Nur Watcher und Tray starten (kein Fenster)\n"
        "  --profile <id>        Crosshair-Profil beim Start auswählen\n"
        "  --config <ordner>     Alternativer Konfigurationsordner\n"
        "  --no-tray             Kein System-Tray-Icon anlegen\n"
        "  --smoke-test          QML, Konfiguration und Start prüfen, dann beenden\n"
        "  --screenshot <datei>  Fenster als PNG speichern, dann beenden\n"
        "  --version             Version anzeigen\n"
        "  -h, --help            Diese Hilfe anzeigen\n\n"
        "Globaler Kurzbefehl: F2 (Einstellungen ein-/ausblenden)\n",
        kVersion);
#ifdef PRISMAIM_HAVE_DBUS
    std::printf("D-Bus-Steuerung: %s auf %s\n", kInterface, kObjectPath);
#endif
}

bool hasArgument(int argc, char **argv, const char *name)
{
    for (int i = 1; i < argc; ++i) {
        if (qstrcmp(argv[i], name) == 0)
            return true;
    }
    return false;
}

QIcon applicationIcon()
{
    QIcon icon = QIcon::fromTheme(QStringLiteral("prismaim"));
    if (!icon.isNull())
        return icon;

    QPixmap pixmap(128, 128);
    pixmap.fill(Qt::transparent);
    QPainter painter(&pixmap);
    painter.setRenderHint(QPainter::Antialiasing, true);
    painter.setPen(QPen(QColor(0x16, 0x16, 0x18), 18, Qt::SolidLine, Qt::SquareCap));
    painter.drawLine(64, 14, 64, 46);
    painter.drawLine(64, 82, 64, 114);
    painter.drawLine(14, 64, 46, 64);
    painter.drawLine(82, 64, 114, 64);
    painter.setPen(QPen(QColor(0xF2, 0xF2, 0xF4), 12, Qt::SolidLine, Qt::SquareCap));
    painter.drawLine(64, 14, 64, 46);
    painter.drawLine(64, 82, 64, 114);
    painter.drawLine(14, 64, 46, 64);
    painter.drawLine(82, 64, 114, 64);
    painter.setPen(Qt::NoPen);
    painter.setBrush(QColor(0x0A, 0x84, 0xFF));
    painter.drawEllipse(QPointF(64, 64), 9.0, 9.0);
    painter.end();
    return QIcon(pixmap);
}

void notifyRunningInstance()
{
#ifdef PRISMAIM_HAVE_DBUS
    QDBusMessage message = QDBusMessage::createMethodCall(
        QString::fromLatin1(kServiceName), QString::fromLatin1(kObjectPath),
        QString::fromLatin1(kInterface), QStringLiteral("ShowSettings"));
    const QDBusMessage reply =
        QDBusConnection::sessionBus().call(message, QDBus::Block, 800);
    if (reply.type() == QDBusMessage::ErrorMessage) {
        std::fprintf(stderr,
                     "PrismAim läuft bereits, konnte das Fenster aber nicht aktivieren: %s\n",
                     qPrintable(reply.errorMessage()));
    }
#else
    std::fprintf(stderr, "PrismAim läuft bereits.\n");
#endif
}

} // namespace

int main(int argc, char **argv)
{
    if (hasArgument(argc, argv, "--help") || hasArgument(argc, argv, "-h")) {
        printUsage();
        return 0;
    }
    if (hasArgument(argc, argv, "--version") || hasArgument(argc, argv, "-v")) {
        std::printf("PrismAim %s\n", kVersion);
        return 0;
    }

    const bool smokeTest = hasArgument(argc, argv, "--smoke-test");
    if (smokeTest && qEnvironmentVariableIsEmpty("QT_QUICK_BACKEND"))
        qputenv("QT_QUICK_BACKEND", "software");

    QGuiApplication::setHighDpiScaleFactorRoundingPolicy(
        Qt::HighDpiScaleFactorRoundingPolicy::PassThrough);

    QApplication app(argc, argv);
    QApplication::setQuitOnLastWindowClosed(false);
    QCoreApplication::setApplicationName(QStringLiteral("prismaim"));
    QCoreApplication::setApplicationVersion(QString::fromLatin1(kVersion));
    QCoreApplication::setOrganizationName(QStringLiteral("PrismAim"));
    QCoreApplication::setOrganizationDomain(QStringLiteral("github.io"));
    QGuiApplication::setApplicationDisplayName(QStringLiteral("PrismAim"));
    QGuiApplication::setDesktopFileName(QStringLiteral("io.github.prismaim"));
    QApplication::setWindowIcon(applicationIcon());

    QCommandLineParser parser;
    parser.setApplicationDescription(QStringLiteral("Präzises Crosshair-Overlay für KDE Plasma"));
    parser.addHelpOption();
    parser.addVersionOption();
    const QCommandLineOption settingsOption(QStringLiteral("settings"),
                                            QStringLiteral("Einstellungen beim Start anzeigen."));
    const QCommandLineOption backgroundOption(QStringLiteral("background"),
                                              QStringLiteral("Nur Watcher und Tray starten."));
    const QCommandLineOption profileOption(QStringLiteral("profile"),
                                           QStringLiteral("Profil-ID beim Start auswählen."),
                                           QStringLiteral("id"));
    const QCommandLineOption configOption(QStringLiteral("config"),
                                          QStringLiteral("Alternativer Konfigurationsordner."),
                                          QStringLiteral("ordner"));
    const QCommandLineOption noTrayOption(QStringLiteral("no-tray"),
                                          QStringLiteral("Kein System-Tray-Icon anlegen."));
    const QCommandLineOption smokeOption(QStringLiteral("smoke-test"),
                                         QStringLiteral("Start prüfen und beenden."));
    const QCommandLineOption screenshotOption(
        QStringLiteral("screenshot"),
        QStringLiteral("Einstellungen-Fenster als PNG speichern und beenden."),
        QStringLiteral("datei"));
    const QCommandLineOption screenshotPageOption(
        QStringLiteral("screenshot-page"),
        QStringLiteral("Seite für --screenshot: crosshairs | designer | spiele | einstellungen."),
        QStringLiteral("seite"));
    parser.addOption(settingsOption);
    parser.addOption(backgroundOption);
    parser.addOption(profileOption);
    parser.addOption(configOption);
    parser.addOption(noTrayOption);
    parser.addOption(smokeOption);
    parser.addOption(screenshotOption);
    parser.addOption(screenshotPageOption);
    parser.process(app);

    QTemporaryDir smokeDirectory;
    QString configDirectory = parser.value(configOption);
    const bool screenshotMode = parser.isSet(screenshotOption);
    if (configDirectory.isEmpty()) {
        if (smokeTest || screenshotMode) {
            if (!smokeDirectory.isValid()) {
                std::fprintf(stderr, "PrismAim: temporärer Ordner konnte nicht angelegt werden.\n");
                return 1;
            }
            configDirectory = smokeDirectory.path();
        } else {
            configDirectory =
                QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation)
                + QStringLiteral("/prismaim");
        }
    }
    QDir().mkpath(configDirectory);

    std::unique_ptr<QLockFile> lockFile;
    if (!smokeTest && !screenshotMode) {
        lockFile = std::make_unique<QLockFile>(configDirectory + QStringLiteral("/prismaim.lock"));
        lockFile->setStaleLockTime(30000);
        if (!lockFile->tryLock(250)) {
            notifyRunningInstance();
            return 0;
        }
    }

    ConfigManager config(nullptr, configDirectory);
    AppController controller(&config, !parser.isSet(noTrayOption) && !smokeTest && !screenshotMode);

    if (!controller.initialize()) {
        std::fprintf(stderr, "PrismAim: QML-Komponenten konnten nicht geladen werden.\n");
        return 1;
    }

    // Crosshair-X style: a normal start never shows the overlay on its own.
    // The user activates it explicitly; --background keeps the saved state.
    if (!smokeTest && !screenshotMode && !parser.isSet(backgroundOption))
        config.setOverlayEnabled(false);

    if (parser.isSet(profileOption))
        controller.setProfile(parser.value(profileOption));

    if (smokeTest) {
        std::printf("PrismAim %s – Smoke-Test\n", kVersion);
        std::printf("  Konfiguration: %s\n", qPrintable(config.configFilePath()));
        std::printf("  Einstellungen: %s\n", controller.settingsReady() ? "OK" : "FEHLER");
        std::printf("  Overlay:       %s\n", controller.overlayReady() ? "OK" : "FEHLER");
        QTimer::singleShot(600, &app, [&app] {
            std::printf("SMOKE_OK\n");
            app.quit();
        });
        return app.exec();
    }

    if (screenshotMode) {
        const QString target = parser.value(screenshotOption);
        const QString page = parser.value(screenshotPageOption);
        if (page == QLatin1String("designer"))
            controller.setInitialPage(1);
        else if (page == QLatin1String("spiele"))
            controller.setInitialPage(2);
        else if (page == QLatin1String("einstellungen"))
            controller.setInitialPage(3);
        controller.showSettings();
        QTimer::singleShot(1500, &app, [&app, &controller, target] {
            if (controller.grabScreenshot(target)) {
                std::printf("SCREENSHOT_OK %s\n", qPrintable(target));
                app.quit();
            } else {
                std::fprintf(stderr,
                             "PrismAim: Fenster konnte nicht erfasst werden "
                             "(Plattform unterstützt kein grabWindow?).\n");
                app.quit();
                std::exit(1);
            }
        });
        return app.exec();
    }

    if (!parser.isSet(backgroundOption))
        QTimer::singleShot(0, &controller, &AppController::showSettings);

    return app.exec();
}
