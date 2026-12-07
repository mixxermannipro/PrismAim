cmake_minimum_required(VERSION 3.21)

project(PrismAim VERSION 1.3.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

find_package(Qt6 6.5 REQUIRED COMPONENTS
    Core
    Gui
    Qml
    Quick
    QuickControls2
    Widgets
    Test
)

# Optional platform integrations.  Everything is auto-detected: on KDE/Wayland
# the full stack is used, elsewhere PrismAim degrades gracefully (generic
# topmost overlay, no global shortcut, no D-Bus control interface).
find_package(Qt6 6.5 QUIET COMPONENTS DBus)
find_package(LayerShellQt QUIET)
find_package(KF6GlobalAccel QUIET)

qt_standard_project_setup()

# Embed the QML module under /qt/qml so the installed binary works without
# the build tree's generated PrismAim/ directory next to it.
qt_policy(SET QTP0001 NEW)
qt_policy(SET QTP0004 NEW)

# ---------------------------------------------------------------------------
# Testable, UI-free core
# ---------------------------------------------------------------------------
add_library(prismaim_core STATIC
    src/CrosshairProfile.cpp
    src/CrosshairProfile.h
    src/GameRule.cpp
    src/GameRule.h
    src/PresetLibrary.cpp
    src/PresetLibrary.h
    src/CrosshairPainter.cpp
    src/CrosshairPainter.h
    src/ProfileObject.cpp
    src/ProfileObject.h
    src/ConfigManager.cpp
    src/ConfigManager.h
    src/GameWatcher.cpp
    src/GameWatcher.h
)

target_include_directories(prismaim_core PUBLIC ${CMAKE_CURRENT_SOURCE_DIR}/src)
# Core stays free of Qml/Quick so the slim overlay sidecar can link only
# Qt6::Core + Qt6::Gui.
target_link_libraries(prismaim_core PUBLIC Qt6::Core Qt6::Gui)

# ---------------------------------------------------------------------------
# QML resources
# ---------------------------------------------------------------------------
set(PRISMAIM_QML_FILES
    qml/Main.qml
    qml/Overlay.qml
    qml/Theme.qml
    qml/DesignerPage.qml
    qml/PresetsPage.qml
    qml/GamesPage.qml
    qml/SettingsPage.qml
    qml/components/AppButton.qml
    qml/components/CaptureDialog.qml
    qml/components/ColorSwatch.qml
    qml/components/GlassSurface.qml
    qml/components/IconButton.qml
    qml/components/KeyCap.qml
    qml/components/LabeledSlider.qml
    qml/components/PageHeader.qml
    qml/components/ProfileComboBox.qml
    qml/components/ProShapesCard.qml
    qml/components/RuleDialog.qml
    qml/components/SectionCard.qml
    qml/components/SegmentedControl.qml
    qml/components/TextPromptDialog.qml
    qml/components/ToggleRow.qml
)

foreach(qml_file IN LISTS PRISMAIM_QML_FILES)
    # Flatten resource aliases: component sources stay in qml/components/ for
    # readability, but the QML module itself is a single directory.
    get_filename_component(qml_alias "${qml_file}" NAME)
    set_source_files_properties("${qml_file}" PROPERTIES QT_RESOURCE_ALIAS "${qml_alias}")
endforeach()

set_source_files_properties(qml/Theme.qml PROPERTIES QT_QML_SINGLETON_TYPE TRUE)

# ---------------------------------------------------------------------------
# Application
# ---------------------------------------------------------------------------
qt_add_executable(prismaim
    src/main.cpp
    src/AppController.cpp
    src/AppController.h
    src/OverlayWindow.cpp
    src/OverlayWindow.h
    src/ShortcutManager.cpp
    src/ShortcutManager.h
)

if(TARGET Qt6::DBus)
    target_sources(prismaim PRIVATE
        src/ControlAdaptor.cpp
        src/ControlAdaptor.h
    )
    target_compile_definitions(prismaim PRIVATE PRISMAIM_HAVE_DBUS)
endif()

qt_add_qml_module(prismaim
    URI PrismAim
    VERSION 1.0
    QML_FILES ${PRISMAIM_QML_FILES}
    SOURCES
        src/CrosshairItem.cpp
        src/CrosshairItem.h
)

target_link_libraries(prismaim PRIVATE
    prismaim_core
    Qt6::Quick
    Qt6::QuickControls2
    Qt6::Widgets
)

if(TARGET Qt6::DBus)
    target_link_libraries(prismaim PRIVATE Qt6::DBus)
endif()
if(LayerShellQt_FOUND)
    target_compile_definitions(prismaim PRIVATE PRISMAIM_HAVE_LAYER_SHELL)
    target_link_libraries(prismaim PRIVATE LayerShellQt::Interface)
endif()
if(KF6GlobalAccel_FOUND)
    target_compile_definitions(prismaim PRIVATE PRISMAIM_HAVE_KGLOBALACCEL)
    target_link_libraries(prismaim PRIVATE KF6::GlobalAccel)
endif()

# Warning flags are compiler-specific: -W* exists on GCC/Clang, MSVC uses /W4.
if(MSVC)
    target_compile_options(prismaim PRIVATE /W4)
    target_compile_options(prismaim_core PRIVATE /W4)
else()
    target_compile_options(prismaim PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(prismaim_core PRIVATE -Wall -Wextra -Wpedantic)
endif()

# ---------------------------------------------------------------------------
# Slim headless overlay sidecar (controlled by the PrismAim Studio app)
# ---------------------------------------------------------------------------
qt_add_executable(prismaim-overlay
    src/overlay_main.cpp
    src/OverlaySurface.cpp
    src/OverlaySurface.h
    src/ShortcutManager.cpp
    src/ShortcutManager.h
)

target_link_libraries(prismaim-overlay PRIVATE prismaim_core)
target_compile_definitions(prismaim-overlay PRIVATE
    PRISMAIM_VERSION_STRING="${PROJECT_VERSION}")

if(LayerShellQt_FOUND)
    target_compile_definitions(prismaim-overlay PRIVATE PRISMAIM_HAVE_LAYER_SHELL)
    target_link_libraries(prismaim-overlay PRIVATE LayerShellQt::Interface)
endif()
if(KF6GlobalAccel_FOUND)
    target_compile_definitions(prismaim-overlay PRIVATE PRISMAIM_HAVE_KGLOBALACCEL)
    target_link_libraries(prismaim-overlay PRIVATE KF6::GlobalAccel)
endif()

if(MSVC)
    target_compile_options(prismaim-overlay PRIVATE /W4)
else()
    target_compile_options(prismaim-overlay PRIVATE -Wall -Wextra -Wpedantic)
endif()

# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------
enable_testing()

qt_add_executable(tst_core tests/tst_core.cpp)
target_link_libraries(tst_core PRIVATE prismaim_core Qt6::Test)
add_test(NAME tst_core COMMAND tst_core)

# ---------------------------------------------------------------------------
# Install
# ---------------------------------------------------------------------------
include(GNUInstallDirs)

install(TARGETS prismaim prismaim-overlay RUNTIME DESTINATION ${CMAKE_INSTALL_BINDIR})
install(FILES assets/io.github.prismaim.desktop
        DESTINATION ${CMAKE_INSTALL_DATADIR}/applications)
install(FILES assets/prismaim.svg
        DESTINATION ${CMAKE_INSTALL_DATADIR}/icons/hicolor/scalable/apps)
