cmake_minimum_required(VERSION 3.21)

project(PrismAim VERSION 1.3.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

find_package(Qt6 6.5 REQUIRED COMPONENTS
    Core
    Gui
    Test
)

# Optional platform integrations.  Everything is auto-detected: on KDE/Wayland
# the full stack is used, elsewhere PrismAim degrades gracefully (generic
# topmost overlay, no global shortcut).
find_package(LayerShellQt QUIET)
find_package(KF6GlobalAccel QUIET)

qt_standard_project_setup()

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

# Warning flags are compiler-specific: -W* exists on GCC/Clang, MSVC uses /W4.
if(MSVC)
    target_compile_options(prismaim_core PRIVATE /W4)
else()
    target_compile_options(prismaim_core PRIVATE -Wall -Wextra -Wpedantic)
endif()

# ---------------------------------------------------------------------------
# Slim headless overlay sidecar (controlled by the PrismAim Studio app).
# Linux-only: the overlay relies on Wayland layer-shell and KF6, and the
# sidecar sources use POSIX headers (unistd.h). Windows and macOS builds of
# the Tauri app run without the sidecar (graceful degradation).
# ---------------------------------------------------------------------------
if(LINUX)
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

    target_compile_options(prismaim-overlay PRIVATE -Wall -Wextra -Wpedantic)
endif()

# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------
enable_testing()

qt_add_executable(tst_core tests/tst_core.cpp)
target_link_libraries(tst_core PRIVATE prismaim_core Qt6::Test)
add_test(NAME tst_core COMMAND tst_core)
