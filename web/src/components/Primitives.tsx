import React, { useEffect, useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Minus, Plus } from 'lucide-react';
import { APPLE_EASE, APPLE_SPRING, DISCLOSURE_TRANSITION } from './motion';

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <header className="flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-[#F5F5F7] [text-wrap:balance]">
        {title}
      </h1>
      {subtitle && <p className="mt-1 text-[13px] text-[#8E8E93]">{subtitle}</p>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </header>
);

interface AppButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: React.ReactNode;
  variant?: 'default' | 'primary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  active?: boolean;
}

export const AppButton: React.FC<AppButtonProps> = ({
  icon,
  variant = 'default',
  size = 'md',
  active = false,
  className = '',
  children,
  ...rest
}) => {
  const sizeCls =
    size === 'sm' ? 'h-[30px] px-3 text-[12px] rounded-[8px]' : 'h-[34px] px-3.5 text-[12.5px] rounded-[9px]';

  let variantCls =
    'bg-[#262629] hover:bg-[#303034] text-[#F5F5F7] border border-white/[0.08]';

  if (variant === 'primary') {
    variantCls = 'bg-[#0A84FF] hover:bg-[#1E90FF] text-white border border-transparent';
  } else if (variant === 'danger') {
    variantCls =
      'bg-[#FF453A]/12 hover:bg-[#FF453A]/20 text-[#FF6961] border border-[#FF453A]/25';
  } else if (variant === 'ghost') {
    variantCls =
      'bg-transparent hover:bg-white/[0.07] text-[#AEAEB2] hover:text-[#F5F5F7] border border-transparent';
  }

  if (active && variant !== 'primary') {
    variantCls = 'bg-[#0A84FF]/18 text-[#5AC8FA] border border-[#0A84FF]/40';
  }

  return (
    <button
      type="button"
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap font-medium transition-all duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A84FF] disabled:cursor-not-allowed disabled:opacity-35 ${sizeCls} ${variantCls} ${className}`}
      {...rest}
    >
      {icon && <span className="flex shrink-0 items-center">{icon}</span>}
      <span>{children}</span>
    </button>
  );
};

export const IconButton: React.FC<{
  icon: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  title?: string;
  disabled?: boolean;
  danger?: boolean;
  active?: boolean;
  className?: string;
}> = ({ icon, onClick, title, disabled = false, danger = false, active = false, className = '' }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    disabled={disabled}
    onClick={onClick}
    className={`flex h-[30px] w-[30px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A84FF] disabled:cursor-not-allowed disabled:opacity-30 ${
      danger
        ? 'text-[#8E8E93] hover:bg-[#FF453A]/15 hover:text-[#FF6961]'
        : active
          ? 'bg-[#0A84FF]/15 text-[#0A84FF]'
          : 'text-[#8E8E93] hover:bg-white/[0.08] hover:text-[#F5F5F7]'
    } ${className}`}
  >
    {icon}
  </button>
);

export const KeyCap: React.FC<{ label: string }> = ({ label }) => (
  <kbd className="inline-flex h-[20px] min-w-[24px] items-center justify-center rounded-[5px] border border-white/[0.12] bg-[#1C1C1F] px-1.5 font-mono text-[10px] font-medium text-[#AEAEB2]">
    {label}
  </kbd>
);

/**
 * Authentic macOS System Settings Grouped Inset Surface.
 * Single elevation, clean 1px border, internal hairline dividers — no nested cards.
 */
export const GroupedSection: React.FC<{
  title?: string;
  description?: string;
  action?: React.ReactNode;
  collapsible?: boolean;
  defaultExpanded?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({
  title,
  description,
  action,
  collapsible = false,
  defaultExpanded = true,
  className = '',
  children,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <section className={`flex flex-col gap-2 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 px-1">
          {collapsible ? (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="group flex flex-1 cursor-pointer items-center justify-between gap-2 text-left focus-visible:outline-none"
            >
              <div>
                <h2 className="text-[13px] font-semibold text-[#F5F5F7]">{title}</h2>
                {description && <p className="text-[11.5px] text-[#8E8E93]">{description}</p>}
              </div>
              <motion.span
                animate={{ rotate: expanded ? 180 : 0 }}
                transition={{ duration: 0.2, ease: APPLE_EASE }}
                className="flex h-6 w-6 items-center justify-center rounded-md text-[#8E8E93] transition-colors group-hover:bg-white/[0.06] group-hover:text-[#F5F5F7]"
              >
                <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
              </motion.span>
            </button>
          ) : (
            <>
              <div className="min-w-0">
                {title && <h2 className="text-[13px] font-semibold text-[#F5F5F7]">{title}</h2>}
                {description && <p className="text-[11.5px] text-[#8E8E93]">{description}</p>}
              </div>
              {action}
            </>
          )}
        </div>
      )}

      <AnimatePresence initial={false}>
        {(!collapsible || expanded) && (
          <motion.div
            initial={collapsible ? { height: 0, opacity: 0 } : false}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={DISCLOSURE_TRANSITION}
            className="overflow-hidden"
          >
            <div className="overflow-hidden rounded-[14px] border border-white/[0.075] bg-[#161619]">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export const LabeledSlider: React.FC<{
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  suffix?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}> = ({ label, min, max, step = 1, value, suffix = 'px', disabled = false, onChange }) => {
  const percent = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;

  const stepDown = () => {
    if (disabled || value <= min) return;
    onChange(Math.max(min, value - step));
  };

  const stepUp = () => {
    if (disabled || value >= max) return;
    onChange(Math.min(max, value + step));
  };

  return (
    <div className={`flex w-full flex-col gap-1.5 transition-opacity duration-150 ${disabled ? 'opacity-40' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] text-[#D1D1D6]">{label}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={disabled || value <= min}
            onClick={stepDown}
            aria-label={`${label} verringern`}
            className="flex h-[18px] w-[18px] cursor-pointer items-center justify-center rounded-[5px] text-[#636366] transition-colors hover:bg-white/[0.08] hover:text-[#F5F5F7] disabled:cursor-not-allowed disabled:opacity-25"
          >
            <Minus className="h-2.5 w-2.5" strokeWidth={2} />
          </button>
          <span className="min-w-[40px] text-center font-mono text-[11.5px] tabular-nums text-[#AEAEB2]">
            {value}
            {suffix ? ` ${suffix}` : ''}
          </span>
          <button
            type="button"
            disabled={disabled || value >= max}
            onClick={stepUp}
            aria-label={`${label} erhöhen`}
            className="flex h-[18px] w-[18px] cursor-pointer items-center justify-center rounded-[5px] text-[#636366] transition-colors hover:bg-white/[0.08] hover:text-[#F5F5F7] disabled:cursor-not-allowed disabled:opacity-25"
          >
            <Plus className="h-2.5 w-2.5" strokeWidth={2} />
          </button>
        </div>
      </div>
      <div className="relative flex h-[22px] items-center">
        <div className="pointer-events-none absolute inset-x-0 h-[4px] overflow-hidden rounded-full bg-white/[0.11]">
          <div
            className="h-full rounded-full bg-[#0A84FF] transition-[width] duration-75 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Math.round(Number(e.target.value)))}
          className="apple-slider relative z-10"
        />
      </div>
    </div>
  );
};

export const ToggleRow: React.FC<{
  label?: string;
  description?: string;
  ariaLabel?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}> = ({ label, description, ariaLabel, checked, disabled = false, onChange, className = '' }) => (
  <div
    className={`flex items-center justify-between ${label || description ? 'gap-4' : ''} transition-opacity duration-150 ${disabled ? 'opacity-40' : ''} ${className}`}
  >
    {(label || description) && (
      <div className="min-w-0">
        {label && <div className="text-[13px] font-medium text-[#F5F5F7]">{label}</div>}
        {description && <div className="mt-0.5 text-[11.5px] text-[#8E8E93]">{description}</div>}
      </div>
    )}
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel || label || 'Umschalter'}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative flex h-[24px] w-[42px] shrink-0 cursor-pointer items-center rounded-full p-[2px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A84FF] disabled:cursor-not-allowed ${
        checked ? 'justify-end bg-[#30D158]' : 'justify-start bg-white/[0.14] hover:bg-white/[0.18]'
      }`}
    >
      <motion.span
        layout
        transition={APPLE_SPRING}
        className="h-[20px] w-[20px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.38)]"
      />
    </button>
  </div>
);

export const SegmentedControl: React.FC<{
  options: { value: string; label: string }[];
  value: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  onChange: (value: string) => void;
}> = ({ options, value, disabled = false, size = 'md', onChange }) => {
  const layoutGroupId = useId();
  const hCls = size === 'sm' ? 'h-[26px] px-2.5 text-[11.5px]' : 'h-[30px] px-3 text-[12px]';

  return (
    <div
      className={`inline-flex items-center rounded-[10px] border border-white/[0.07] bg-[#1C1C1F] p-[3px] ${
        disabled ? 'pointer-events-none opacity-45' : ''
      }`}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`relative cursor-pointer whitespace-nowrap rounded-[7px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#0A84FF] ${hCls} ${
              selected ? 'text-[#F5F5F7]' : 'text-[#8E8E93] hover:text-[#D1D1D6]'
            }`}
          >
            {selected && (
              <motion.span
                layoutId={layoutGroupId}
                transition={APPLE_SPRING}
                className="absolute inset-0 rounded-[7px] bg-[#323237] shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export const ColorSwatch: React.FC<{
  color: string;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}> = ({ color, selected, disabled = false, onClick }) => (
  <motion.button
    type="button"
    disabled={disabled}
    onClick={onClick}
    whileHover={disabled ? undefined : { scale: 1.12 }}
    whileTap={disabled ? undefined : { scale: 0.92 }}
    transition={APPLE_SPRING}
    title={color}
    aria-label={`Farbe ${color}`}
    className={`relative h-[22px] w-[22px] shrink-0 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A84FF] disabled:cursor-not-allowed ${
      selected
        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#161619]'
        : 'ring-1 ring-white/20'
    }`}
    style={{ backgroundColor: color }}
  />
);

export const SelectField: React.FC<{
  options: { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
  className?: string;
}> = ({ options, value, onChange, ariaLabel, className = '' }) => (
  <div className={`relative ${className}`}>
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-[34px] w-full cursor-pointer appearance-none rounded-[9px] border border-white/[0.09] bg-[#1E1E22] pr-8 pl-3 text-[12.5px] font-medium text-[#F5F5F7] outline-none transition-colors hover:bg-[#25252A] focus-visible:border-[#0A84FF]"
    >
      {options.map((opt) => (
        <option key={opt.id} value={opt.id} className="bg-[#1C1C1F] text-[#F5F5F7]">
          {opt.name}
        </option>
      ))}
    </select>
    <ChevronDown
      className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8E93]"
      strokeWidth={1.75}
    />
  </div>
);

export const ModalShell: React.FC<{
  open: boolean;
  onClose: () => void;
  widthClass?: string;
  children: React.ReactNode;
}> = ({ open, onClose, widthClass = 'max-w-[440px]', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: APPLE_EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[6px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 4 }}
            transition={{ duration: 0.2, ease: APPLE_EASE }}
            className={`w-full rounded-[16px] border border-white/[0.11] bg-[#1C1C1F] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.65)] ${widthClass}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
