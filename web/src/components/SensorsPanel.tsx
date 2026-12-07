import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePrismAim } from '../core/store';
import { countActiveSensors, type AdsBehavior } from '../core/types';
import { DISCLOSURE_TRANSITION } from './motion';
import {
  ColorSwatch,
  GroupedSection,
  LabeledSlider,
  SegmentedControl,
  ToggleRow,
} from './Primitives';

const TARGET_LOCK_SWATCHES = ['#FF453A', '#FF9F0A', '#30D158', '#00FFFF', '#BF5AF2'];

const DisclosureBlock: React.FC<{ open: boolean; children: React.ReactNode }> = ({
  open,
  children,
}) => (
  <AnimatePresence initial={false}>
    {open && (
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={DISCLOSURE_TRANSITION}
        className="overflow-hidden"
      >
        <div className="mt-3.5 flex flex-col gap-3 border-t border-white/[0.06] pt-3.5">
          {children}
        </div>
      </motion.div>
    )}
  </AnimatePresence>
);

export const SensorsPanel: React.FC = () => {
  const { activeProfile: p, updateActiveSensors, showToast } = usePrismAim();
  const s = p.sensors;
  const activeCount = countActiveSensors(s);

  const applySensorBundle = (mode: 'off' | 'tactical' | 'pro') => {
    if (mode === 'off') {
      updateActiveSensors({
        firingBloomEnabled: false,
        movementSensorEnabled: false,
        velocitySensorEnabled: false,
        adsSensorEnabled: false,
        adaptiveContrastEnabled: false,
        targetLockEnabled: false,
      });
      showToast('Alle Sensoren deaktiviert');
      return;
    }

    if (mode === 'tactical') {
      updateActiveSensors({
        firingBloomEnabled: true,
        firingBloomStrength: 9,
        firingRecoverySpeed: 7,
        movementSensorEnabled: true,
        movementSpread: 7,
        velocitySensorEnabled: false,
        adsSensorEnabled: true,
        adsBehavior: 'tighten',
        adaptiveContrastEnabled: true,
        targetLockEnabled: false,
        hitmarkerEnabled: true,
      });
      showToast('Taktik-Sensoren aktiviert');
      return;
    }

    updateActiveSensors({
      firingBloomEnabled: true,
      firingBloomStrength: 10,
      firingRecoverySpeed: 7,
      movementSensorEnabled: true,
      movementSpread: 6,
      velocitySensorEnabled: true,
      velocitySensitivity: 5,
      adsSensorEnabled: true,
      adsBehavior: 'dot-only',
      adaptiveContrastEnabled: true,
      targetLockEnabled: true,
      targetLockColor: '#FF453A',
      hitmarkerEnabled: true,
    });
    showToast('Pro-Sensorpaket aktiviert');
  };

  return (
    <GroupedSection
      title="Sensoren & Dynamik"
      description={
        activeCount > 0
          ? `${activeCount} ${activeCount === 1 ? 'Sensor' : 'Sensoren'} aktiv · Direkt in Vorschau & Arena testbar`
          : 'Reaktive Echtzeit-Sensoren für Schuss, Bewegung, ADS & Kontrast'
      }
      collapsible
      defaultExpanded
    >
      <div className="divide-y divide-white/[0.06]">
        {/* Quick Sensor Bundles */}
        <div className="flex items-center justify-between gap-2 bg-[#141417] px-4 py-2.5">
          <span className="text-[11.5px] font-medium text-[#8E8E93]">Schnellwahl</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => applySensorBundle('pro')}
              className="cursor-pointer rounded-[6px] px-2 py-1 text-[11.5px] font-medium text-[#0A84FF] transition-colors hover:bg-[#0A84FF]/12"
            >
              Pro-Paket
            </button>
            <button
              type="button"
              onClick={() => applySensorBundle('tactical')}
              className="cursor-pointer rounded-[6px] px-2 py-1 text-[11.5px] font-medium text-[#D1D1D6] transition-colors hover:bg-white/[0.07]"
            >
              Taktisch
            </button>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={() => applySensorBundle('off')}
                className="cursor-pointer rounded-[6px] px-2 py-1 text-[11.5px] font-medium text-[#8E8E93] transition-colors hover:bg-white/[0.07] hover:text-[#F5F5F7]"
              >
                Aus
              </button>
            )}
          </div>
        </div>

        {/* 1. Firing / Recoil Bloom */}
        <div className="p-4">
          <ToggleRow
            label="Rückstoß-Bloom"
            description="Spreizt das Crosshair bei Linksklick oder Leertaste"
            checked={s.firingBloomEnabled}
            onChange={(firingBloomEnabled) => updateActiveSensors({ firingBloomEnabled })}
          />
          <DisclosureBlock open={s.firingBloomEnabled}>
            <LabeledSlider
              label="Bloom-Stärke"
              min={1}
              max={24}
              value={s.firingBloomStrength}
              onChange={(firingBloomStrength) => updateActiveSensors({ firingBloomStrength })}
            />
            <LabeledSlider
              label="Erholung"
              min={1}
              max={10}
              value={s.firingRecoverySpeed}
              suffix=""
              onChange={(firingRecoverySpeed) => updateActiveSensors({ firingRecoverySpeed })}
            />
          </DisclosureBlock>
        </div>

        {/* 2. Movement Error / Counter-Strafe */}
        <div className="p-4">
          <ToggleRow
            label="Bewegungs-Sensor (WASD)"
            description="Zeigt Streuung beim Laufen für perfektes Counter-Strafing"
            checked={s.movementSensorEnabled}
            onChange={(movementSensorEnabled) => updateActiveSensors({ movementSensorEnabled })}
          />
          <DisclosureBlock open={s.movementSensorEnabled}>
            <LabeledSlider
              label="Bewegungs-Streuung"
              min={1}
              max={20}
              value={s.movementSpread}
              onChange={(movementSpread) => updateActiveSensors({ movementSpread })}
            />
          </DisclosureBlock>
        </div>

        {/* 3. Mouse Velocity / Flick Sensor */}
        <div className="p-4">
          <ToggleRow
            label="Maus-Geschwindigkeit"
            description="Reagiert fließend auf schnelle Flicks und Kameraschwenks"
            checked={s.velocitySensorEnabled}
            onChange={(velocitySensorEnabled) => updateActiveSensors({ velocitySensorEnabled })}
          />
          <DisclosureBlock open={s.velocitySensorEnabled}>
            <LabeledSlider
              label="Empfindlichkeit"
              min={1}
              max={10}
              value={s.velocitySensitivity}
              suffix=""
              onChange={(velocitySensitivity) => updateActiveSensors({ velocitySensitivity })}
            />
          </DisclosureBlock>
        </div>

        {/* 4. ADS / Scope Morph */}
        <div className="p-4">
          <ToggleRow
            label="ADS / Visier-Sensor"
            description="Transformiert das Crosshair bei Rechtsklick oder Shift"
            checked={s.adsSensorEnabled}
            onChange={(adsSensorEnabled) => updateActiveSensors({ adsSensorEnabled })}
          />
          <DisclosureBlock open={s.adsSensorEnabled}>
            <div className="flex flex-col gap-2">
              <span className="text-[12px] text-[#AEAEB2]">Verhalten im ADS</span>
              <SegmentedControl
                size="sm"
                options={[
                  { value: 'dot-only', label: 'Punkt' },
                  { value: 'tighten', label: 'Enger' },
                  { value: 'fade', label: 'Dimmen' },
                  { value: 'hide', label: 'Aus' },
                ]}
                value={s.adsBehavior}
                onChange={(val) => updateActiveSensors({ adsBehavior: val as AdsBehavior })}
              />
            </div>
          </DisclosureBlock>
        </div>

        {/* 5. Adaptive Background Contrast */}
        <div className="p-4">
          <ToggleRow
            label="Adaptiver Kontrast"
            description="Erkennt helle oder dunkle Flächen und verstärkt die Kontur live"
            checked={s.adaptiveContrastEnabled}
            onChange={(adaptiveContrastEnabled) =>
              updateActiveSensors({ adaptiveContrastEnabled })
            }
          />
        </div>

        {/* 6. Target-Lock Color & Hitmarker */}
        <div className="flex flex-col gap-3.5 p-4">
          <ToggleRow
            label="Ziel-Erkennung"
            description="Wechselt die Farbe beim Zielen auf Ziele in der Arena"
            checked={s.targetLockEnabled}
            onChange={(targetLockEnabled) => updateActiveSensors({ targetLockEnabled })}
          />
          <DisclosureBlock open={s.targetLockEnabled}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] text-[#AEAEB2]">Ziel-Farbe</span>
              <div className="flex items-center gap-2">
                {TARGET_LOCK_SWATCHES.map((hex) => (
                  <ColorSwatch
                    key={hex}
                    color={hex}
                    selected={s.targetLockColor.toLowerCase() === hex.toLowerCase()}
                    onClick={() => updateActiveSensors({ targetLockColor: hex })}
                  />
                ))}
              </div>
            </div>
          </DisclosureBlock>

          <div className="border-t border-white/[0.06] pt-3.5">
            <ToggleRow
              label="Hitmarker-Impuls"
              description="Kurzer Treffer-Indikator beim Schießen in Vorschau & Arena"
              checked={s.hitmarkerEnabled}
              onChange={(hitmarkerEnabled) => updateActiveSensors({ hitmarkerEnabled })}
            />
          </div>
        </div>
      </div>
    </GroupedSection>
  );
};
