cmake_minimum_required(VERSION 3.21)

project(PrismAim VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

find_package(Qt6 6.5 REQUIRED COMPONENTS
    Core
    Gui
    Qml
    Quick
    QuickControls2
    DBus
    Widgets
    Test
)
find_package(LayerShellQt REQUIRED)
find_package(KF6GlobalAccel REQUIRED)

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
target_link_libraries(prismaim_core PUBLIC Qt6::Core Qt6::Gui Qt6::Qml)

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
    qml/components/AppButton.qml
    qml/components/CaptureDialog.qml
    qml/components/ColorSwatch.qml
    qml/components/GlassSurface.qml
    qml/components/IconButton.qml
    qml/components/KeyCap.qml
    qml/components/LabeledSlider.qml
    qml/components/PageHeader.qml
    qml/components/ProfileComboBox.qml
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
    src/ControlAdaptor.cpp
    src/ControlAdaptor.h
    src/OverlayWindow.cpp
    src/OverlayWindow.h
    src/ShortcutManager.cpp
    src/ShortcutManager.h
)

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
    Qt6::DBus
    Qt6::Widgets
    LayerShellQt::Interface
    KF6::GlobalAccel
)

target_compile_options(prismaim PRIVATE -Wall -Wextra -Wpedantic)
target_compile_options(prismaim_core PRIVATE -Wall -Wextra -Wpedantic)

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

install(TARGETS prismaim RUNTIME DESTINATION ${CMAKE_INSTALL_BINDIR})
install(FILES assets/io.github.prismaim.desktop
        DESTINATION ${CMAKE_INSTALL_DATADIR}/applications)
install(FILES assets/prismaim.svg
        DESTINATION ${CMAKE_INSTALL_DATADIR}/icons/hicolor/scalable/apps)
