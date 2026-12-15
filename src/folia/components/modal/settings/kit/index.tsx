import React, { useState } from "react";
import { translateFolia } from "@folia/shims/react-i18next";

export interface SettingsGroupDef {
  id: string;
  titleKey?: string;
  title?: React.ReactNode;
  noteKey?: string;
  note?: React.ReactNode;
}

export type PictureState = Record<string, unknown>;

export const FIELD_CLASS =
  "w-full rounded-lg border border-white/15 bg-white/8 px-2.5 py-1.5 text-xs text-white placeholder-white/40 outline-none focus:border-white/35";

export const Group: React.FC<{
  def?: SettingsGroupDef;
  title?: React.ReactNode;
  note?: React.ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
  children?: React.ReactNode;
}> = ({ def, title, note, collapsible = false, defaultOpen = true, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  const resolvedTitle = title ?? (def?.titleKey ? translateFolia(def.titleKey) : def?.title);
  const resolvedNote = note ?? (def?.noteKey ? translateFolia(def.noteKey) : def?.note);

  return (
    <section className="mb-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
      {resolvedTitle && (
        <div
          className={`mb-2 flex items-center justify-between gap-2 ${collapsible ? "cursor-pointer select-none" : ""}`}
          onClick={collapsible ? () => setOpen((v) => !v) : undefined}
        >
          <div className="text-[12px] font-semibold tracking-wide text-white/90">
            {resolvedTitle}
          </div>
          {collapsible && <span className="text-[11px] text-white/45">{open ? "▾" : "▸"}</span>}
        </div>
      )}
      {resolvedNote && (
        <p className="mb-2 text-[11px] leading-relaxed text-white/50">{resolvedNote}</p>
      )}
      {(!collapsible || open) && <div className="space-y-2.5">{children}</div>}
    </section>
  );
};

export const Reveal: React.FC<{ open?: boolean; show?: boolean; children?: React.ReactNode }> = ({
  open,
  show,
  children,
}) => {
  const visible = open ?? show ?? true;
  if (!visible) return null;
  return <div className="space-y-2.5">{children}</div>;
};

export const Row: React.FC<{
  label?: React.ReactNode;
  note?: React.ReactNode;
  sub?: boolean;
  disabled?: boolean;
  children?: React.ReactNode;
}> = ({ label, note, sub, disabled, children }) => (
  <div
    className={`flex flex-col gap-1.5 ${sub ? "pl-3 border-l border-white/10" : ""} ${
      disabled ? "opacity-45 pointer-events-none" : ""
    }`}
  >
    <div className="flex items-center justify-between gap-2">
      {label && <div className="text-xs font-medium text-white/85 leading-snug">{label}</div>}
      {!React.isValidElement(children) ||
      (children.props as Record<string, unknown>)?.stacked ? null : (
        <div className="shrink-0">{children}</div>
      )}
    </div>
    {note && <div className="text-[11px] leading-snug text-white/45">{note}</div>}
    {(!React.isValidElement(children) || (children.props as Record<string, unknown>)?.stacked) && (
      <div className="w-full">{children}</div>
    )}
  </div>
);

export const Slider: React.FC<{
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
  marks?: ReadonlyArray<{ value: number; label?: string }>;
  stacked?: boolean;
  disabled?: boolean;
}> = ({ value, min, max, step = 0.05, format, onChange, marks, disabled }) => {
  const safeVal = Number.isFinite(value) ? value : min;
  const formatted = format ? format(safeVal) : String(Math.round(safeVal * 100) / 100);
  return (
    <div className="w-full space-y-1">
      <div className="flex items-center gap-2">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={safeVal}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
        />
        <span className="min-w-[3.2rem] text-right font-mono text-[11px] text-white/75 tabular-nums">
          {formatted}
        </span>
      </div>
      {marks && marks.length > 0 && (
        <div className="flex items-center justify-between gap-1 pt-0.5">
          {marks.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => onChange(m.value)}
              className="cursor-pointer appearance-none rounded border-0 bg-transparent px-1 py-0.5 text-[10px] text-white/55 transition-colors hover:bg-white/10 hover:text-white/90"
            >
              {m.label ?? String(m.value)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const Toggle: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}> = ({ checked, onChange, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 ${
      checked ? "border-white/30 bg-white/85" : "border-white/15 bg-white/12 hover:bg-white/18"
    }`}
  >
    <span
      className={`inline-block h-3.5 w-3.5 rounded-full transition-transform duration-200 ${
        checked ? "translate-x-4.5 bg-neutral-900" : "translate-x-0.5 bg-white/80"
      }`}
    />
  </button>
);

export const Segmented: React.FC<{
  value: string;
  options: ReadonlyArray<{ value: string; label: React.ReactNode; disabled?: boolean }>;
  onChange: (value: string) => void;
  disabled?: boolean;
}> = ({ value, options, onChange, disabled }) => (
  <div className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-black/25 p-0.5">
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={opt.value}
          type="button"
          disabled={disabled || opt.disabled}
          onClick={() => onChange(opt.value)}
          className={`flex-1 cursor-pointer appearance-none whitespace-nowrap rounded-md border-0 px-2 py-1 text-[11px] font-medium transition-colors ${
            active
              ? "bg-white/22 text-white shadow-sm"
              : "bg-transparent text-white/65 hover:bg-white/10 hover:text-white/95"
          }`}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

export const Select: React.FC<{
  value: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  onChange: (value: string) => void;
  disabled?: boolean;
}> = ({ value, options, onChange, disabled }) => (
  <select
    value={value}
    disabled={disabled}
    onChange={(e) => onChange(e.target.value)}
    className="w-full rounded-lg border border-white/15 bg-neutral-900/90 px-2.5 py-1.5 text-xs text-white outline-none focus:border-white/35"
  >
    {options.map((opt) => (
      <option key={opt.value} value={opt.value} className="bg-neutral-900 text-white">
        {opt.label}
      </option>
    ))}
  </select>
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string }
> = ({ children, className = "", ...rest }) => (
  <button
    type="button"
    {...rest}
    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white/90 hover:bg-white/18 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-40 ${className}`}
  >
    {children}
  </button>
);

export const Value: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <span className="font-mono text-[11px] text-white/75 tabular-nums">{children}</span>
);

export const Status: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <div className="text-[11px] text-white/60">{children}</div>
);

export const TextField: React.FC<
  Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
    onChange?: (val: string) => void;
  }
> = ({ onChange, className = "", ...rest }) => (
  <input
    {...rest}
    onChange={(e) => onChange?.(e.target.value)}
    className={`${FIELD_CLASS} ${className}`}
  />
);

export const TextArea: React.FC<
  Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange"> & {
    onChange?: (val: string) => void;
  }
> = ({ onChange, className = "", ...rest }) => (
  <textarea
    {...rest}
    onChange={(e) => onChange?.(e.target.value)}
    className={`${FIELD_CLASS} min-h-[64px] ${className}`}
  />
);

export const Tooltip: React.FC<{ children?: React.ReactNode }> = ({ children }) => <>{children}</>;
export const Tabs: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <div>{children}</div>
);
export const Popover: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <div>{children}</div>
);
export const PictureGrid: React.FC<Record<string, unknown>> = () => null;
export const PictureChecks: React.FC<Record<string, unknown>> = () => null;
export const SettingSlider = Slider;
export const SettingSwitch = Toggle;
export const SettingSelect = Select;
