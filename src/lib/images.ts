import type { AssetRecord, ImageCrop } from "./types";

export interface AspectPreset {
  label: string;
  value: string;
  hint?: string;
}

/** Common photo / social-media proportions, expressed as CSS aspect-ratio values. */
export const ASPECT_PRESETS: AspectPreset[] = [
  { label: "1:1", value: "1 / 1", hint: "头像 / 方形" },
  { label: "4:5", value: "4 / 5", hint: "小红书 / 人像" },
  { label: "3:4", value: "3 / 4", hint: "竖版人像" },
  { label: "2:3", value: "2 / 3", hint: "经典照片" },
  { label: "4:3", value: "4 / 3", hint: "相机横图" },
  { label: "3:2", value: "3 / 2", hint: "胶片横图" },
  { label: "16:9", value: "16 / 9", hint: "宽屏横图" },
  { label: "9:16", value: "9 / 16", hint: "竖屏 / 手机" },
];

export const WIDTH_PRESETS = [25, 33, 50, 66, 75, 100];

export const WIDTH_PRESET_LABELS = ["1/4", "1/3", "1/2", "2/3", "3/4", "满宽"];

/** Return a CSS `aspect-ratio` value from natural pixel dimensions. */
export function aspectFromDimensions(width: number, height: number): string {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return "4 / 3";
  }
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const divisor = greatestCommonDivisor(w, h);
  return `${w / divisor} / ${h / divisor}`;
}

export function aspectFromAsset(
  asset?: Pick<AssetRecord, "width" | "height"> | null,
): string | null {
  if (!asset?.width || !asset.height) return null;
  return aspectFromDimensions(asset.width, asset.height);
}

export function aspectRatioLabel(aspect?: string): string {
  if (!aspect) return "自动";
  const [rawW, rawH] = aspect.split("/").map((part) => Number.parseFloat(part.trim()));
  if (!Number.isFinite(rawW) || !Number.isFinite(rawH) || rawW <= 0 || rawH <= 0) {
    return aspect;
  }
  const w = Math.round(rawW * 100);
  const h = Math.round(rawH * 100);
  const divisor = greatestCommonDivisor(w, h);
  const simpleW = w / divisor;
  const simpleH = h / divisor;
  if (simpleW <= 32 && simpleH <= 32) return `${simpleW}:${simpleH}`;
  return `${rawW}:${rawH}`;
}

export function aspectValueFromRatio(width: number, height: number): string {
  return `${Math.max(0.1, width)} / ${Math.max(0.1, height)}`;
}

export function parsePercent(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const match = /^\s*(-?\d+(?:\.\d+)?)\s*%\s*$/.exec(value);
  if (!match) return undefined;
  return Number(match[1]);
}

export function percentToWidth(value: number | undefined): string | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return `${Math.min(100, Math.max(5, Math.round(value)))}%`;
}

export function defaultCrop(): ImageCrop {
  return { x: 50, y: 50, zoom: 1 };
}

export function normalizeCrop(crop?: ImageCrop | null): ImageCrop {
  const source = crop ?? defaultCrop();
  return {
    x: clampNumber(source.x ?? 50, 0, 100),
    y: clampNumber(source.y ?? 50, 0, 100),
    zoom: clampNumber(source.zoom ?? 1, 1, 3),
  };
}

export function cropSummary(crop?: ImageCrop | null): string {
  const normalized = normalizeCrop(crop);
  return `${Math.round(normalized.x)}% · ${Math.round(normalized.y)}% · ${normalized.zoom.toFixed(2)}x`;
}

export function hasCustomCrop(crop?: ImageCrop | null): boolean {
  if (!crop) return false;
  const normalized = normalizeCrop(crop);
  return (
    Math.abs(normalized.x - 50) > 0.01 ||
    Math.abs(normalized.y - 50) > 0.01 ||
    normalized.zoom > 1.001
  );
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function greatestCommonDivisor(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) {
    const temp = y;
    y = x % y;
    x = temp;
  }
  return x || 1;
}
