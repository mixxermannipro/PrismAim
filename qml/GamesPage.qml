import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import PrismAim

Item {
    id: page

    property string editingRuleId: ""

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
                title: "Spiele & Automatik"
                subtitle: "PrismAim liest alle 1,5 Sekunden die Prozessliste. Keine Injection, kein Overlay im Spielprozess."

                AppButton {
                    text: "Spiel erfassen"
                    glyph: "◎"
                    onClicked: captureDialog.open()
                }
                AppButton {
                    text: "Regel hinzufügen"
                    glyph: "+"
                    primary: true
                    onClicked: {
                        page.editingRuleId = "";
                        ruleDialog.editMode = false;
                        ruleDialog.initialGameName = "";
                        ruleDialog.initialPattern = "";
                        ruleDialog.initialProfileId = config.activeProfileId;
                        ruleDialog.open();
                    }
                }
            }

            SectionCard {
                title: "Status"
                subtitle: "Was PrismAim gerade tut."

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 14

                    Rectangle {
                        width: 46
                        height: 46
                        radius: 23
                        color: config.paused ? Theme.border
                               : (app.overlayVisible ? "#2230D158" : "#22FFD60A")
                        border.width: 1
                        border.color: config.paused ? Theme.borderStrong
                                      : (app.overlayVisible ? "#6630D158" : "#66FFD60A")

                        Rectangle {
                            anchors.centerIn: parent
                            width: 14
                            height: 14
                            radius: 7
                            color: config.paused ? Theme.textFaint
                                   : (app.overlayVisible ? Theme.success : Theme.warning)
                        }
                    }

                    ColumnLayout {
                        Layout.fillWidth: true
                        spacing: 2

                        Text {
                            text: app.statusText
                            color: Theme.text
                            font.family: Theme.fontFamily
                            font.pixelSize: 15
                            font.weight: Font.DemiBold
                        }
                        Text {
                            text: app.activeGameName.length > 0
                                  ? "Erkannt: " + app.activeGameName
                                  : (config.autoMode ? "Warte auf ein bekanntes Spiel …" : "Manueller Modus")
                            color: Theme.textDim
                            font.family: Theme.fontFamily
                            font.pixelSize: 11
                        }
                    }

                    AppButton {
                        text: app.overlayVisible ? "Overlay ausblenden" : "Overlay testen"
                        subtle: true
                        onClicked: app.toggleOverlay()
                    }
                }

                Text {
                    Layout.fillWidth: true
                    text: "Die Schalter für Overlay, Pause und Automatik findest du unter „Einstellungen“."
                    color: Theme.textFaint
                    font.family: Theme.fontFamily
                    font.pixelSize: 10
                    wrapMode: Text.WordWrap
                }
            }

            SectionCard {
                title: "Spielregeln"
                subtitle: "Prozess-Muster werden als Teilstring gesucht. Alternativen mit | trennen, reguläre Ausdrücke mit re: beginnen."

                Text {
                    visible: config.rules.length === 0
                    text: "Keine Regeln vorhanden. Erfasse ein laufendes Spiel oder lege eine Regel manuell an."
                    color: Theme.textFaint
                    font.family: Theme.fontFamily
                    font.pixelSize: 12
                    wrapMode: Text.WordWrap
                    Layout.fillWidth: true
                }

                Repeater {
                    model: config.rules

                    delegate: Rectangle {
                        id: ruleCard

                        required property var modelData

                        Layout.fillWidth: true
                        implicitHeight: ruleLayout.implicitHeight + 24
                        radius: Theme.radiusSmall
                        color: Theme.bgElevated
                        border.width: 1
                        border.color: modelData.enabled ? Theme.border : Theme.borderStrong
                        opacity: modelData.enabled ? 1.0 : 0.62

                        ColumnLayout {
                            id: ruleLayout

                            anchors.left: parent.left
                            anchors.right: parent.right
                            anchors.top: parent.top
                            anchors.margins: 12
                            spacing: 8

                            RowLayout {
                                Layout.fillWidth: true
                                spacing: 8

                                Rectangle {
                                    width: 7
                                    height: 7
                                    radius: 4
                                    color: modelData.enabled ? Theme.success : Theme.textFaint
                                }

                                Text {
                                    text: modelData.gameName
                                    color: Theme.text
                                    font.family: Theme.fontFamily
                                    font.pixelSize: 13
                                    font.weight: Font.DemiBold
                                }

                                Text {
                                    text: config.profileName(modelData.profileId)
                                    color: Theme.accent
                                    font.family: Theme.fontFamily
                                    font.pixelSize: 10
                                }

                                Item { Layout.fillWidth: true }

                                AppButton {
                                    text: "Bearbeiten"
                                    compact: true
                                    onClicked: {
                                        page.editingRuleId = modelData.id;
                                        ruleDialog.editMode = true;
                                        ruleDialog.initialGameName = modelData.gameName;
                                        ruleDialog.initialPattern = modelData.pattern;
                                        ruleDialog.initialProfileId = modelData.profileId;
                                        ruleDialog.open();
                                    }
                                }

                                IconButton {
                                    glyph: "✕"
                                    onClicked: config.removeRule(modelData.id)
                                }
                            }

                            Text {
                                text: modelData.pattern
                                color: Theme.textFaint
                                font.family: Theme.monoFamily
                                font.pixelSize: 10
                                elide: Text.ElideRight
                                Layout.fillWidth: true
                            }

                            RowLayout {
                                Layout.fillWidth: true
                                spacing: 10

                                ProfileComboBox {
                                    Layout.preferredWidth: 280
                                    profilesModel: config.profiles
                                    currentProfileId: modelData.profileId
                                    onProfileSelected: (id) => config.setRuleProfile(modelData.id, id)
                                }

                                Item { Layout.fillWidth: true }

                                ToggleRow {
                                    Layout.preferredWidth: 130
                                    label: "Aktiv"
                                    checked: modelData.enabled
                                    onToggled: (checked) => config.setRuleEnabled(modelData.id, checked)
                                }
                            }
                        }
                    }
                }
            }

            Item { Layout.preferredHeight: 8 }
        }
    }

    RuleDialog {
        id: ruleDialog
        titleText: page.editingRuleId === "" ? "Spielregel hinzufügen" : "Spielregel bearbeiten"

        onSubmitted: (gameName, pattern, profileId) => {
            if (page.editingRuleId === "") {
                config.addRule(gameName, pattern, profileId);
            } else {
                config.updateRule(page.editingRuleId, {
                    "gameName": gameName,
                    "pattern": pattern,
                    "profileId": profileId
                });
            }
            page.editingRuleId = "";
        }
    }

    CaptureDialog {
        id: captureDialog

        onProcessChosen: (pid) => {
            if (app.addRuleFromProcess(pid, captureDialog.selectedProfileId) !== "")
                captureDialog.close();
        }
    }
}
