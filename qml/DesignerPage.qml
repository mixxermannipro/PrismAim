import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import QtQuick.Dialogs
import PrismAim

Item {
    id: page

    signal openPresets()

    property int stageMode: 0
    property int previewZoom: 1

    function normalizedHex(value) {
        let text = String(value).trim();
        if (text.length > 0 && text.charAt(0) !== "#")
            text = "#" + text;
        return /^#[0-9a-fA-F]{6}$/.test(text) ? text : "";
    }

    Flickable {
        id: flick

        anchors.fill: parent
        contentWidth: width
        contentHeight: contentColumn.implicitHeight + 56
        clip: true
        boundsBehavior: Flickable.StopAtBounds
        ScrollBar.vertical: ScrollBar { policy: ScrollBar.AsNeeded }

        ColumnLayout {
            id: contentColumn

            x: 28
            y: 24
            width: flick.width - 56
            spacing: 16

            PageHeader {
                title: "Designer"
                subtitle: "Form, Farbe und Position in Echtzeit. Alle Änderungen erscheinen sofort im Overlay."

                AppButton {
                    text: "Neues Crosshair"
                    glyph: "+"
                    primary: true
                    onClicked: newProfileDialog.open()
                }
                AppButton {
                    text: "Importieren"
                    onClicked: importDialog.open()
                }
                AppButton {
                    text: "Exportieren"
                    onClicked: exportDialog.open()
                }
            }

            Rectangle {
                Layout.fillWidth: true
                implicitHeight: 62
                radius: Theme.radiusSmall
                color: Qt.rgba(1, 1, 1, 0.045)
                border.width: 1
                border.color: Theme.glassBorder

                RowLayout {
                    anchors.fill: parent
                    anchors.margins: 12
                    spacing: 10

                    Text {
                        text: "Profil"
                        color: Theme.textFaint
                        font.family: Theme.fontFamily
                        font.pixelSize: 11
                    }

                    ProfileComboBox {
                        Layout.preferredWidth: 320
                        profilesModel: config.profiles
                        currentProfileId: config.activeProfileId
                        onProfileSelected: (id) => config.selectProfile(id)
                    }

                    Rectangle {
                        visible: config.activeProfileId.startsWith("preset-")
                        implicitWidth: presetLabel.implicitWidth + 14
                        implicitHeight: 20
                        radius: 6
                        color: Theme.accentSoft

                        Text {
                            id: presetLabel
                            anchors.centerIn: parent
                            text: "PRESET"
                            color: Theme.accent
                            font.family: Theme.monoFamily
                            font.pixelSize: 9
                            font.weight: Font.DemiBold
                        }
                    }

                    Item { Layout.fillWidth: true }

                    AppButton {
                        text: "Duplizieren"
                        onClicked: config.duplicateProfile(config.activeProfileId)
                    }
                    AppButton {
                        text: "Umbenennen"
                        onClicked: renameDialog.open()
                    }
                    AppButton {
                        text: "Löschen"
                        danger: true
                        enabled: config.profiles.length > 1
                        onClicked: deleteDialog.open()
                    }
                }
            }

            Rectangle {
                id: stage

                Layout.fillWidth: true
                Layout.preferredHeight: 300
                radius: Theme.radius
                border.width: 1
                border.color: Theme.border
                clip: true

                Rectangle {
                    anchors.fill: parent
                    visible: page.stageMode === 0
                    gradient: Gradient {
                        GradientStop { position: 0.0; color: "#17171C" }
                        GradientStop { position: 1.0; color: "#0A0A0D" }
                    }
                }

                Rectangle {
                    anchors.fill: parent
                    visible: page.stageMode === 1
                    color: "#E8E8ED"
                }

                Canvas {
                    id: sceneCanvas

                    anchors.fill: parent
                    visible: page.stageMode === 2

                    onPaint: {
                        const ctx = getContext("2d");
                        const w = width;
                        const h = height;
                        ctx.clearRect(0, 0, w, h);

                        ctx.fillStyle = "#6E9FC9";
                        ctx.fillRect(0, 0, w / 2, h / 2);
                        ctx.fillStyle = "#C8AE86";
                        ctx.fillRect(w / 2, 0, w / 2, h / 2);
                        ctx.fillStyle = "#1D2A1B";
                        ctx.fillRect(0, h / 2, w / 2, h / 2);
                        ctx.fillStyle = "#E9E9EC";
                        ctx.fillRect(w / 2, h / 2, w / 2, h / 2);

                        ctx.lineWidth = 1;
                        ctx.strokeStyle = "rgba(255,255,255,0.16)";
                        for (let x = 0; x < w; x += 40) {
                            ctx.beginPath();
                            ctx.moveTo(x, 0);
                            ctx.lineTo(x, h);
                            ctx.stroke();
                        }
                        for (let y = 0; y < h; y += 40) {
                            ctx.beginPath();
                            ctx.moveTo(0, y);
                            ctx.lineTo(w, y);
                            ctx.stroke();
                        }

                        ctx.strokeStyle = "rgba(0,0,0,0.20)";
                        for (let x = 20; x < w; x += 40) {
                            ctx.beginPath();
                            ctx.moveTo(x, 0);
                            ctx.lineTo(x, h);
                            ctx.stroke();
                        }
                        for (let y = 20; y < h; y += 40) {
                            ctx.beginPath();
                            ctx.moveTo(0, y);
                            ctx.lineTo(w, y);
                            ctx.stroke();
                        }
                    }

                    onWidthChanged: requestPaint()
                    onHeightChanged: requestPaint()
                    onVisibleChanged: if (visible) requestPaint()
                }

                CrosshairItem {
                    id: previewItem

                    profile: config.activeProfile
                    x: Math.round((stage.width - width) / 2 + config.activeProfile.offsetX)
                    y: Math.round((stage.height - height) / 2 + config.activeProfile.offsetY)
                    scale: page.previewZoom
                }

                Rectangle {
                    anchors.left: parent.left
                    anchors.top: parent.top
                    anchors.margins: 14
                    implicitWidth: liveRow.implicitWidth + 18
                    implicitHeight: 24
                    radius: 12
                    color: "#99000000"
                    border.width: 1
                    border.color: "#33FFFFFF"

                    RowLayout {
                        id: liveRow
                        anchors.centerIn: parent
                        spacing: 6

                        Rectangle {
                            width: 6
                            height: 6
                            radius: 3
                            color: Theme.success
                        }
                        Text {
                            text: "LIVE-VORSCHAU"
                            color: "#FFFFFF"
                            font.family: Theme.monoFamily
                            font.pixelSize: 9
                            font.weight: Font.DemiBold
                        }
                    }
                }

                Text {
                    anchors.right: parent.right
                    anchors.top: parent.top
                    anchors.margins: 16
                    text: config.monitorName === "" ? "Primärmonitor" : config.monitorName
                    color: page.stageMode === 1 ? "#606068" : "#B8B8C0"
                    font.family: Theme.fontFamily
                    font.pixelSize: 10
                }

                RowLayout {
                    anchors.left: parent.left
                    anchors.bottom: parent.bottom
                    anchors.margins: 14
                    spacing: 10

                    SegmentedControl {
                        model: ["1×", "2×", "3×"]
                        currentIndex: page.previewZoom - 1
                        onActivated: (index) => page.previewZoom = index + 1
                    }

                    Text {
                        text: app.overlayVisible ? "Overlay aktiv" : "Overlay im Hintergrund"
                        color: page.stageMode === 1 ? "#606068" : "#9A9AA2"
                        font.family: Theme.fontFamily
                        font.pixelSize: 10
                    }
                }

                SegmentedControl {
                    anchors.right: parent.right
                    anchors.bottom: parent.bottom
                    anchors.margins: 14
                    model: ["Dunkel", "Hell", "Kontrast"]
                    currentIndex: page.stageMode
                    onActivated: (index) => page.stageMode = index
                }
            }

            RowLayout {
                Layout.fillWidth: true
                spacing: 16

                ColumnLayout {
                    Layout.fillWidth: true
                    Layout.preferredWidth: 1
                    spacing: 16

                    SectionCard {
                        title: "Form"
                        subtitle: "Layer lassen sich frei kombinieren."

                        ToggleRow {
                            label: "Kreuz"
                            description: "Vier klassische Linien"
                            checked: config.activeProfile.crossEnabled
                            onToggled: (checked) => config.activeProfile.crossEnabled = checked
                        }
                        ToggleRow {
                            label: "Obere Linie"
                            description: "Aus = T-Form für Headshots"
                            checked: config.activeProfile.showTopLine
                            enabled: config.activeProfile.crossEnabled
                            onToggled: (checked) => config.activeProfile.showTopLine = checked
                        }
                        ToggleRow {
                            label: "X-Form"
                            description: "Kreuz frei rotieren (0–90°)"
                            checked: config.activeProfile.xForm
                            onToggled: (checked) => config.activeProfile.xForm = checked
                        }
                        LabeledSlider {
                            label: "Rotation"
                            from: 0
                            to: 90
                            value: config.activeProfile.rotation
                            suffix: "°"
                            enabled: config.activeProfile.xForm
                            onMoved: (value) => config.activeProfile.rotation = Math.round(value)
                        }
                    }

                    SectionCard {
                        title: "Größe & Abstand"
                        subtitle: "Pixelgenau, HiDPI-korrekt."

                        LabeledSlider {
                            label: "Linienlänge X"
                            from: 0
                            to: 40
                            value: config.activeProfile.lengthX
                            onMoved: (value) => {
                                const rounded = Math.round(value);
                                config.activeProfile.lengthX = rounded;
                                if (config.activeProfile.linkedLength)
                                    config.activeProfile.lengthY = rounded;
                            }
                        }
                        LabeledSlider {
                            label: "Linienlänge Y"
                            from: 0
                            to: 40
                            value: config.activeProfile.lengthY
                            enabled: !config.activeProfile.linkedLength
                            onMoved: (value) => config.activeProfile.lengthY = Math.round(value)
                        }
                        ToggleRow {
                            label: "X/Y verknüpfen"
                            checked: config.activeProfile.linkedLength
                            onToggled: (checked) => {
                                config.activeProfile.linkedLength = checked;
                                if (checked)
                                    config.activeProfile.lengthY = config.activeProfile.lengthX;
                            }
                        }
                        LabeledSlider {
                            label: "Linienstärke"
                            from: 1
                            to: 12
                            value: config.activeProfile.thickness
                            onMoved: (value) => config.activeProfile.thickness = Math.round(value)
                        }
                        LabeledSlider {
                            label: "Abstand (Gap)"
                            from: 0
                            to: 40
                            value: config.activeProfile.gap
                            onMoved: (value) => config.activeProfile.gap = Math.round(value)
                        }
                    }
                }

                ColumnLayout {
                    Layout.fillWidth: true
                    Layout.preferredWidth: 1
                    spacing: 16

                    SectionCard {
                        title: "Farbe & Deckkraft"
                        subtitle: "Schnellfarben oder eigener Hex-Wert."

                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 10

                            Repeater {
                                model: ["#00FFFF", "#FFFFFF", "#00FF00", "#FFFF00", "#FF2A2A", "#FF00FF"]

                                ColorSwatch {
                                    swatchColor: modelData
                                    selected: config.activeProfile.color.toString().toLowerCase()
                                              === modelData.toLowerCase()
                                    onClicked: config.activeProfile.color = modelData
                                }
                            }

                            Item { Layout.fillWidth: true }

                            TextField {
                                id: hexField

                                Layout.preferredWidth: 96
                                implicitHeight: 28
                                text: config.activeProfile.color.toString()
                                color: Theme.text
                                selectionColor: Theme.accent
                                selectedTextColor: "#FFFFFF"
                                font.family: Theme.monoFamily
                                font.pixelSize: 11
                                horizontalAlignment: Text.AlignHCenter
                                leftPadding: 8
                                rightPadding: 8
                                background: Rectangle {
                                    radius: Theme.radiusSmall
                                    color: Qt.rgba(1, 1, 1, 0.05)
                                    border.width: 1
                                    border.color: hexField.activeFocus ? Theme.accent : Theme.glassBorder
                                    Behavior on border.color {
                                        ColorAnimation {
                                            duration: Theme.animFast
                                            easing.type: Easing.OutCubic
                                        }
                                    }
                                }
                                onEditingFinished: {
                                    const parsed = page.normalizedHex(text);
                                    if (parsed !== "")
                                        config.activeProfile.color = parsed;
                                    else
                                        text = config.activeProfile.color.toString();
                                }
                            }
                        }

                        LabeledSlider {
                            label: "Gesamt-Deckkraft"
                            from: 10
                            to: 100
                            value: config.activeProfile.opacity
                            suffix: "%"
                            onMoved: (value) => config.activeProfile.opacity = Math.round(value)
                        }
                    }

                    SectionCard {
                        title: "Kontur"
                        subtitle: "Wichtig vor hellem Himmel und hellen Wänden."

                        ToggleRow {
                            label: "Outline aktiv"
                            checked: config.activeProfile.outlineEnabled
                            onToggled: (checked) => config.activeProfile.outlineEnabled = checked
                        }
                        LabeledSlider {
                            label: "Konturstärke"
                            from: 1
                            to: 4
                            value: config.activeProfile.outlineThickness
                            enabled: config.activeProfile.outlineEnabled
                            onMoved: (value) => config.activeProfile.outlineThickness = Math.round(value)
                        }
                        LabeledSlider {
                            label: "Kontur-Deckkraft"
                            from: 0
                            to: 100
                            value: config.activeProfile.outlineOpacity
                            suffix: "%"
                            enabled: config.activeProfile.outlineEnabled
                            onMoved: (value) => config.activeProfile.outlineOpacity = Math.round(value)
                        }
                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 10
                            enabled: config.activeProfile.outlineEnabled

                            Repeater {
                                model: ["#000000", "#FFFFFF", "#101014"]

                                ColorSwatch {
                                    swatchColor: modelData
                                    selected: config.activeProfile.outlineColor.toString().toLowerCase()
                                              === modelData.toLowerCase()
                                    onClicked: config.activeProfile.outlineColor = modelData
                                }
                            }

                            Item { Layout.fillWidth: true }

                            TextField {
                                id: outlineHexField

                                Layout.preferredWidth: 96
                                implicitHeight: 28
                                text: config.activeProfile.outlineColor.toString()
                                color: Theme.text
                                selectionColor: Theme.accent
                                selectedTextColor: "#FFFFFF"
                                font.family: Theme.monoFamily
                                font.pixelSize: 11
                                horizontalAlignment: Text.AlignHCenter
                                leftPadding: 8
                                rightPadding: 8
                                background: Rectangle {
                                    radius: Theme.radiusSmall
                                    color: Qt.rgba(1, 1, 1, 0.05)
                                    border.width: 1
                                    border.color: outlineHexField.activeFocus ? Theme.accent : Theme.glassBorder
                                    Behavior on border.color {
                                        ColorAnimation {
                                            duration: Theme.animFast
                                            easing.type: Easing.OutCubic
                                        }
                                    }
                                }
                                onEditingFinished: {
                                    const parsed = page.normalizedHex(text);
                                    if (parsed !== "")
                                        config.activeProfile.outlineColor = parsed;
                                    else
                                        text = config.activeProfile.outlineColor.toString();
                                }
                            }
                        }
                    }

                    SectionCard {
                        title: "Position"
                        subtitle: "Feinjustierung und Zielmonitor."

                        LabeledSlider {
                            label: "Offset X"
                            from: -50
                            to: 50
                            value: config.activeProfile.offsetX
                            onMoved: (value) => config.activeProfile.offsetX = Math.round(value)
                        }
                        LabeledSlider {
                            label: "Offset Y"
                            from: -50
                            to: 50
                            value: config.activeProfile.offsetY
                            onMoved: (value) => config.activeProfile.offsetY = Math.round(value)
                        }

                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 10

                            Text {
                                text: "Monitor"
                                color: Theme.textDim
                                font.family: Theme.fontFamily
                                font.pixelSize: 12
                            }

                            ProfileComboBox {
                                Layout.fillWidth: true
                                profilesModel: {
                                    const list = [{ name: "Primärmonitor (automatisch)", id: "" }];
                                    for (let i = 0; i < app.monitors.length; ++i)
                                        list.push({ name: app.monitors[i], id: app.monitors[i] });
                                    return list;
                                }
                                currentProfileId: config.monitorName
                                onProfileSelected: (id) => config.monitorName = id
                            }
                        }

                        AppButton {
                            text: "Position zurücksetzen"
                            subtle: true
                            onClicked: {
                                config.activeProfile.offsetX = 0;
                                config.activeProfile.offsetY = 0;
                            }
                        }
                    }
                }
            }

            SectionCard {
                title: "Profi-Formen"
                subtitle: "Center-Punkt, Ring, Chevron und äußere Linien."
                collapsible: true
                expanded: false

                ToggleRow {
                    label: "Center-Punkt"
                    description: "Rund oder quadratisch, 1–12 px"
                    checked: config.activeProfile.dotEnabled
                    onToggled: (checked) => config.activeProfile.dotEnabled = checked
                }
                RowLayout {
                    Layout.fillWidth: true
                    spacing: 12
                    enabled: config.activeProfile.dotEnabled

                    SegmentedControl {
                        model: ["Rund", "Eckig"]
                        currentIndex: config.activeProfile.dotShape === "round" ? 0 : 1
                        onActivated: (index) => config.activeProfile.dotShape = index === 0 ? "round" : "square"
                    }
                    LabeledSlider {
                        label: "Durchmesser"
                        from: 1
                        to: 12
                        value: config.activeProfile.dotSize
                        onMoved: (value) => config.activeProfile.dotSize = Math.round(value)
                    }
                }
                RowLayout {
                    Layout.fillWidth: true
                    spacing: 10
                    enabled: config.activeProfile.dotEnabled

                    AppButton {
                        text: "Auto"
                        compact: true
                        active: config.activeProfile.dotColor === ""
                        onClicked: config.activeProfile.dotColor = ""
                    }
                    Repeater {
                        model: ["#FFFFFF", "#00FF00", "#00FFFF", "#FF2A2A"]
                        ColorSwatch {
                            swatchColor: modelData
                            selected: config.activeProfile.dotColor.toLowerCase() === modelData.toLowerCase()
                            onClicked: config.activeProfile.dotColor = modelData
                        }
                    }
                    Item { Layout.fillWidth: true }
                }

                Rectangle { Layout.fillWidth: true; height: 1; color: Theme.border }

                ToggleRow {
                    label: "Kreis / Ring"
                    description: "Perfekt für Shotgun-Spread"
                    checked: config.activeProfile.circleEnabled
                    onToggled: (checked) => config.activeProfile.circleEnabled = checked
                }
                RowLayout {
                    Layout.fillWidth: true
                    spacing: 12
                    enabled: config.activeProfile.circleEnabled

                    LabeledSlider {
                        label: "Radius"
                        from: 2
                        to: 60
                        value: config.activeProfile.circleRadius
                        onMoved: (value) => config.activeProfile.circleRadius = Math.round(value)
                    }
                    LabeledSlider {
                        label: "Stärke"
                        from: 1
                        to: 12
                        value: config.activeProfile.circleThickness
                        onMoved: (value) => config.activeProfile.circleThickness = Math.round(value)
                    }
                }
                LabeledSlider {
                    label: "Ring-Deckkraft"
                    from: 0
                    to: 100
                    value: config.activeProfile.circleOpacity
                    suffix: "%"
                    enabled: config.activeProfile.circleEnabled
                    onMoved: (value) => config.activeProfile.circleOpacity = Math.round(value)
                }
                LabeledSlider {
                    label: "Offener Bogen"
                    from: 0
                    to: 180
                    value: config.activeProfile.circleOpen
                    suffix: "°"
                    enabled: config.activeProfile.circleEnabled
                    onMoved: (value) => config.activeProfile.circleOpen = Math.round(value)
                }
                RowLayout {
                    Layout.fillWidth: true
                    enabled: config.activeProfile.circleEnabled

                    ToggleRow {
                        label: "Gestrichelt"
                        checked: config.activeProfile.circleDashed
                        onToggled: (checked) => config.activeProfile.circleDashed = checked
                    }
                    AppButton {
                        text: "Auto"
                        compact: true
                        active: config.activeProfile.circleColor === ""
                        onClicked: config.activeProfile.circleColor = ""
                    }
                    Repeater {
                        model: ["#FFFFFF", "#00FFFF", "#FF2A2A"]
                        ColorSwatch {
                            swatchColor: modelData
                            selected: config.activeProfile.circleColor.toLowerCase() === modelData.toLowerCase()
                            onClicked: config.activeProfile.circleColor = modelData
                        }
                    }
                }

                Rectangle { Layout.fillWidth: true; height: 1; color: Theme.border }

                ToggleRow {
                    label: "Chevron / Pfeilspitze"
                    description: "Zeigt nach oben, ideal für Headshots"
                    checked: config.activeProfile.chevronEnabled
                    onToggled: (checked) => config.activeProfile.chevronEnabled = checked
                }
                RowLayout {
                    Layout.fillWidth: true
                    spacing: 12
                    enabled: config.activeProfile.chevronEnabled

                    LabeledSlider {
                        label: "Winkel"
                        from: 20
                        to: 120
                        value: config.activeProfile.chevronAngle
                        suffix: "°"
                        onMoved: (value) => config.activeProfile.chevronAngle = Math.round(value)
                    }
                    LabeledSlider {
                        label: "Schenkel"
                        from: 2
                        to: 30
                        value: config.activeProfile.chevronLength
                        onMoved: (value) => config.activeProfile.chevronLength = Math.round(value)
                    }
                }
                LabeledSlider {
                    label: "Chevron-Abstand"
                    from: 0
                    to: 40
                    value: config.activeProfile.chevronGap
                    enabled: config.activeProfile.chevronEnabled
                    onMoved: (value) => config.activeProfile.chevronGap = Math.round(value)
                }

                Rectangle { Layout.fillWidth: true; height: 1; color: Theme.border }

                ToggleRow {
                    label: "Äußere Linien"
                    description: "Vier zusätzliche Arme außerhalb des Kreuzes"
                    checked: config.activeProfile.outerEnabled
                    onToggled: (checked) => config.activeProfile.outerEnabled = checked
                }
                RowLayout {
                    Layout.fillWidth: true
                    spacing: 12
                    enabled: config.activeProfile.outerEnabled

                    LabeledSlider {
                        label: "Länge"
                        from: 1
                        to: 40
                        value: config.activeProfile.outerLength
                        onMoved: (value) => config.activeProfile.outerLength = Math.round(value)
                    }
                    LabeledSlider {
                        label: "Stärke"
                        from: 1
                        to: 12
                        value: config.activeProfile.outerThickness
                        onMoved: (value) => config.activeProfile.outerThickness = Math.round(value)
                    }
                }
                RowLayout {
                    Layout.fillWidth: true
                    spacing: 12
                    enabled: config.activeProfile.outerEnabled

                    LabeledSlider {
                        label: "Abstand"
                        from: 0
                        to: 60
                        value: config.activeProfile.outerGap
                        onMoved: (value) => config.activeProfile.outerGap = Math.round(value)
                    }
                    LabeledSlider {
                        label: "Deckkraft"
                        from: 0
                        to: 100
                        value: config.activeProfile.outerOpacity
                        suffix: "%"
                        onMoved: (value) => config.activeProfile.outerOpacity = Math.round(value)
                    }
                }
            }

            Item { Layout.preferredHeight: 8 }
        }
    }

    Connections {
        target: config.activeProfile
        function onChanged() {
            if (!hexField.activeFocus)
                hexField.text = config.activeProfile.color.toString();
            if (!outlineHexField.activeFocus)
                outlineHexField.text = config.activeProfile.outlineColor.toString();
        }
    }

    TextPromptDialog {
        id: newProfileDialog
        titleText: "Neues Crosshair"
        label: "Gib dem Profil einen Namen."
        placeholder: "Mein Crosshair"
        onSubmitted: (text) => config.createProfile(text)
    }

    TextPromptDialog {
        id: renameDialog
        titleText: "Profil umbenennen"
        label: "Neuer Name"
        initialText: config.activeProfile.name
        onSubmitted: (text) => config.activeProfile.name = text
    }

    Dialog {
        id: deleteDialog

        modal: true
        width: 420
        padding: 20
        anchors.centerIn: Overlay.overlay
        closePolicy: Popup.CloseOnEscape

        enter: Transition {
            ParallelAnimation {
                NumberAnimation {
                    property: "opacity"
                    from: 0
                    to: 1
                    duration: Theme.animFast
                    easing.type: Easing.OutCubic
                }
                NumberAnimation {
                    property: "scale"
                    from: 0.96
                    to: 1
                    duration: Theme.animMedium
                    easing.type: Easing.OutCubic
                }
            }
        }
        exit: Transition {
            ParallelAnimation {
                NumberAnimation {
                    property: "opacity"
                    from: 1
                    to: 0
                    duration: Theme.animFast
                    easing.type: Easing.OutCubic
                }
                NumberAnimation {
                    property: "scale"
                    from: 1
                    to: 0.96
                    duration: Theme.animFast
                    easing.type: Easing.OutCubic
                }
            }
        }

        background: GlassSurface {
            glassColor: "#F01C1C22"
            sheenRatio: 0.22
        }

        contentItem: ColumnLayout {
            spacing: 10
            Text {
                text: "Profil löschen?"
                color: Theme.text
                font.family: Theme.fontFamily
                font.pixelSize: 17
                font.weight: Font.DemiBold
            }
            Text {
                text: "\"" + config.activeProfile.name + "\" wird dauerhaft entfernt. Regeln werden dem ersten verbleibenden Profil zugeordnet."
                color: Theme.textDim
                font.family: Theme.fontFamily
                font.pixelSize: 12
                wrapMode: Text.WordWrap
                Layout.fillWidth: true
            }
        }

        footer: RowLayout {
            spacing: 8
            Item { Layout.fillWidth: true }
            AppButton {
                text: "Abbrechen"
                onClicked: deleteDialog.reject()
            }
            AppButton {
                text: "Löschen"
                danger: true
                onClicked: {
                    config.deleteProfile(config.activeProfileId);
                    deleteDialog.accept();
                }
            }
        }
    }

    FileDialog {
        id: importDialog
        title: "Crosshair-Profil importieren"
        nameFilters: ["PrismAim-Profil (*.json)", "Alle Dateien (*)"]
        onAccepted: config.importProfile(selectedFile)
    }

    FileDialog {
        id: exportDialog
        title: "Crosshair-Profil exportieren"
        fileMode: FileDialog.SaveFile
        defaultSuffix: "json"
        nameFilters: ["PrismAim-Profil (*.json)"]
        onAccepted: config.exportProfile(config.activeProfileId, selectedFile)
    }
}
