"use client";

import { cn } from "@/lib/utils";

interface NumberSliderFieldProps {
  label: string;
  value?: number;
  /** Used for the slider position while the field is on "auto". */
  fallback?: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  presets?: number[];
  presetLabels?: string[];
  allowAuto?: boolean;
  autoLabel?: string;
  onChange: (value: number | undefined) => void;
  hint?: string;
  formatValue?: (value: number) => string;
  formatPreset?: (value: number) => string;
}

export function NumberSliderField({
  label,
  value,
  fallback,
  min,
  max,
  step = 1,
  unit,
  presets,
  presetLabels,
  allowAuto = false,
  autoLabel = "自动",
  onChange,
  hint,
  formatValue,
  formatPreset,
}: NumberSliderFieldProps) {
  const displayValue = formatValue ?? ((current: number) => `${current}${unit ?? ""}`);
  const sliderValue = clamp(value ?? fallback ?? min, min, max);

  const commit = (raw: string) => {
    if (raw.trim() === "") {
      if (allowAuto) onChange(undefined);
      return;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    onChange(clamp(parsed, min, max));
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label className="field-label mb-0">{label}</label>
        <span className="font-mono text-[9px] text-[var(--faint)]">
          {value === undefined && allowAuto ? autoLabel : displayValue(value ?? fallback ?? min)}
        </span>
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <input
          type="range"
          className="number-slider min-w-0 flex-1"
          min={min}
          max={max}
          step={step}
          value={sliderValue}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-label={`${label}滑块`}
        />
        <div className="flex h-8 shrink-0 items-center rounded-[11px] border border-[var(--line)] bg-[var(--surface)] px-2 focus-within:border-[var(--line-strong)]">
          <input
            type="number"
            className="w-[52px] bg-transparent text-right font-mono text-[11px] text-[var(--ink)] outline-none"
            min={min}
            max={max}
            step={step}
            value={value === undefined ? "" : value}
            placeholder={allowAuto ? autoLabel : String(fallback ?? "")}
            onChange={(event) => commit(event.target.value)}
            aria-label={`${label}数值`}
          />
          {unit && <span className="ml-0.5 font-mono text-[9px] text-[var(--faint)]">{unit}</span>}
        </div>
      </div>
      {presets && presets.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {allowAuto && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              className={cn("preset-chip", value === undefined && "is-active")}
            >
              {autoLabel}
            </button>
          )}
          {presets.map((preset, index) => {
            const labelText =
              presetLabels?.[index] ?? (formatPreset ? formatPreset(preset) : `${preset}${unit ?? ""}`);
            const active = value !== undefined && Math.abs(value - preset) < 0.0001;
            return (
              <button
                key={`${preset}-${index}`}
                type="button"
                onClick={() => onChange(preset)}
                className={cn("preset-chip", active && "is-active")}
                aria-pressed={active}
              >
                {labelText}
              </button>
            );
          })}
        </div>
      )}
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
