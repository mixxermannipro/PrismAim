import React from 'react';
import { usePrismAim } from '../core/store';
import {
  AppButton,
  ColorSwatch,
  GroupedSection,
  LabeledSlider,
  SegmentedControl,
  ToggleRow,
} from './Primitives';

export const ProShapesCard: React.FC = () => {
  const { activeProfile: p, updateActiveProfile } = usePrismAim();

  return (
    <GroupedSection
      title="Profi-Formen"
      description="Center-Punkt, Ring, Chevron und äußere Linien"
      collapsible
      defaultExpanded={false}
    >
      <div className="divide-y divide-white/[0.06]">
        {/* Center Dot */}
        <div className="flex flex-col gap-3.5 p-4">
          <ToggleRow
            label="Center-Punkt"
            description="Rund oder quadratisch, 1–12 px"
            checked={p.dotEnabled}
            onChange={(dotEnabled) => updateActiveProfile({ dotEnabled })}
          />

          {p.dotEnabled && (
            <div className="flex flex-col gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <SegmentedControl
                  size="sm"
                  options={[
                    { value: 'round', label: 'Rund' },
                    { value: 'square', label: 'Eckig' },
                  ]}
                  value={p.dotShape}
                  onChange={(v) => updateActiveProfile({ dotShape: v === 'square' ? 'square' : 'round' })}
                />
                <div className="min-w-[160px] flex-1">
                  <LabeledSlider
                    label="Durchmesser"
                    min={1}
                    max={12}
                    value={p.dotSize}
                    onChange={(dotSize) => updateActiveProfile({ dotSize })}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <AppButton
                  size="sm"
                  active={p.dotColor === ''}
                  onClick={() => updateActiveProfile({ dotColor: '' })}
                >
                  Auto
                </AppButton>
                {['#FFFFFF', '#00FF00', '#00FFFF', '#FF2A2A'].map((hex) => (
                  <ColorSwatch
                    key={hex}
                    color={hex}
                    selected={p.dotColor.toLowerCase() === hex.toLowerCase()}
                    onClick={() => updateActiveProfile({ dotColor: hex })}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Circle / Ring */}
        <div className="flex flex-col gap-3.5 p-4">
          <ToggleRow
            label="Kreis & Ring"
            description="Ideal für Shotgun-Spread oder Tracking"
            checked={p.circleEnabled}
            onChange={(circleEnabled) => updateActiveProfile({ circleEnabled })}
          />

          {p.circleEnabled && (
            <div className="flex flex-col gap-3 pt-1">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <LabeledSlider
                  label="Radius"
                  min={2}
                  max={60}
                  value={p.circleRadius}
                  onChange={(circleRadius) => updateActiveProfile({ circleRadius })}
                />
                <LabeledSlider
                  label="Stärke"
                  min={1}
                  max={12}
                  value={p.circleThickness}
                  onChange={(circleThickness) => updateActiveProfile({ circleThickness })}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <LabeledSlider
                  label="Deckkraft"
                  min={0}
                  max={100}
                  value={p.circleOpacity}
                  suffix="%"
                  onChange={(circleOpacity) => updateActiveProfile({ circleOpacity })}
                />
                <LabeledSlider
                  label="Offener Bogen"
                  min={0}
                  max={180}
                  value={p.circleOpen}
                  suffix="°"
                  onChange={(circleOpen) => updateActiveProfile({ circleOpen })}
                />
              </div>

              <ToggleRow
                label="Gestrichelt"
                checked={p.circleDashed}
                onChange={(circleDashed) => updateActiveProfile({ circleDashed })}
              />

              <div className="flex items-center gap-2.5">
                <AppButton
                  size="sm"
                  active={p.circleColor === ''}
                  onClick={() => updateActiveProfile({ circleColor: '' })}
                >
                  Auto
                </AppButton>
                {['#FFFFFF', '#00FFFF', '#FF2A2A'].map((hex) => (
                  <ColorSwatch
                    key={hex}
                    color={hex}
                    selected={p.circleColor.toLowerCase() === hex.toLowerCase()}
                    onClick={() => updateActiveProfile({ circleColor: hex })}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Chevron */}
        <div className="flex flex-col gap-3.5 p-4">
          <ToggleRow
            label="Chevron"
            description="Pfeilspitze nach oben für Headshots"
            checked={p.chevronEnabled}
            onChange={(chevronEnabled) => updateActiveProfile({ chevronEnabled })}
          />

          {p.chevronEnabled && (
            <div className="flex flex-col gap-3 pt-1">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <LabeledSlider
                  label="Winkel"
                  min={20}
                  max={120}
                  value={p.chevronAngle}
                  suffix="°"
                  onChange={(chevronAngle) => updateActiveProfile({ chevronAngle })}
                />
                <LabeledSlider
                  label="Schenkel"
                  min={2}
                  max={30}
                  value={p.chevronLength}
                  onChange={(chevronLength) => updateActiveProfile({ chevronLength })}
                />
              </div>
              <LabeledSlider
                label="Abstand"
                min={0}
                max={40}
                value={p.chevronGap}
                onChange={(chevronGap) => updateActiveProfile({ chevronGap })}
              />
            </div>
          )}
        </div>

        {/* Outer Lines */}
        <div className="flex flex-col gap-3.5 p-4">
          <ToggleRow
            label="Äußere Linien"
            description="Vier zusätzliche Arme außerhalb des Kreuzes"
            checked={p.outerEnabled}
            onChange={(outerEnabled) => updateActiveProfile({ outerEnabled })}
          />

          {p.outerEnabled && (
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <LabeledSlider
                label="Länge"
                min={1}
                max={40}
                value={p.outerLength}
                onChange={(outerLength) => updateActiveProfile({ outerLength })}
              />
              <LabeledSlider
                label="Stärke"
                min={1}
                max={12}
                value={p.outerThickness}
                onChange={(outerThickness) => updateActiveProfile({ outerThickness })}
              />
              <LabeledSlider
                label="Abstand"
                min={0}
                max={60}
                value={p.outerGap}
                onChange={(outerGap) => updateActiveProfile({ outerGap })}
              />
              <LabeledSlider
                label="Deckkraft"
                min={0}
                max={100}
                value={p.outerOpacity}
                suffix="%"
                onChange={(outerOpacity) => updateActiveProfile({ outerOpacity })}
              />
            </div>
          )}
        </div>
      </div>
    </GroupedSection>
  );
};
