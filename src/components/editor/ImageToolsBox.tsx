"use client";

import { Crop, Image as ImageIcon, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SwitchRow } from "@/components/editor/EditorFields";
import {
  ASPECT_PRESETS,
  aspectRatioLabel,
  cropSummary,
  hasCustomCrop,
} from "@/lib/images";
import type { ImageCrop } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ImageToolsBoxProps {
  aspectApplicable?: boolean;
  aspect?: string;
  aspectAuto?: boolean;
  naturalWidth?: number;
  naturalHeight?: number;
  hasImage: boolean;
  crop?: ImageCrop;
  showCropAction?: boolean;
  onUseOriginal: () => void;
  onToggleAuto: (checked: boolean) => void;
  onSelectAspect: (value: string) => void;
  onOpenCrop: () => void;
  onResetCrop?: () => void;
}

function sameAspect(left?: string, right?: string): boolean {
  const parse = (value?: string) => {
    const parts = (value ?? "").split("/").map((part) => Number.parseFloat(part.trim()));
    return parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1]) && parts[0] > 0 && parts[1] > 0
      ? parts[0] / parts[1]
      : null;
  };
  const a = parse(left);
  const b = parse(right);
  return a !== null && b !== null && Math.abs(a - b) < 0.008;
}

export function ImageToolsBox({
  aspectApplicable = true,
  aspect,
  aspectAuto = false,
  naturalWidth,
  naturalHeight,
  hasImage,
  crop,
  showCropAction = true,
  onUseOriginal,
  onToggleAuto,
  onSelectAspect,
  onOpenCrop,
  onResetCrop,
}: ImageToolsBoxProps) {
  const naturalAspect =
    naturalWidth && naturalHeight ? `${naturalWidth} / ${naturalHeight}` : undefined;
  return (
    <div className="rounded-[17px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-3">
      <div className="flex items-start gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-[var(--surface)] text-[var(--accent-strong)]">
          <ImageIcon className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            IMAGE SIZE & FRAMING
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--muted)]">
            {hasImage
              ? naturalWidth && naturalHeight
                ? `原图 ${naturalWidth} × ${naturalHeight}px · 原始比例 ${aspectRatioLabel(naturalAspect)}`
                : "图片比例已按当前画框自动裁切。"
              : "选择图片后，会自动读取原图比例与尺寸。"}
          </p>
        </div>
      </div>

      {aspectApplicable && (
        <>
          <div className="mt-3">
            <SwitchRow
              checked={aspectAuto}
              onChange={onToggleAuto}
              label="主图自动适配原图比例"
              description="选择主图或首张图片时自动调整画框比例；手动选择下方比例后会关闭。多图组合共用同一画框比例。"
            />
          </div>
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="field-label mb-0">常用尺寸 / 画面比例</label>
              <span className="font-mono text-[8px] uppercase tracking-wider text-[var(--faint)]">
                {aspectAuto ? "原图" : aspectRatioLabel(aspect)}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={onUseOriginal}
                disabled={!hasImage}
                className={cn("preset-chip", aspectAuto && "is-active", !hasImage && "cursor-not-allowed opacity-40")}
                title={hasImage ? "使用图片原始比例，并跟随以后更换的新图" : "请先选择一张图片"}
              >
                原图
              </button>
              {ASPECT_PRESETS.map((preset) => {
                const active = !aspectAuto && sameAspect(aspect, preset.value);
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => onSelectAspect(preset.value)}
                    className={cn("preset-chip", active && "is-active")}
                    title={preset.hint}
                    aria-pressed={active}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {showCropAction && (
        <div className="mt-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<Crop className="h-3.5 w-3.5" />}
              onClick={onOpenCrop}
              disabled={!hasImage}
            >
              裁剪 / 取景
            </Button>
            {hasCustomCrop(crop) && onResetCrop && (
              <button
                type="button"
                onClick={onResetCrop}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10.5px] font-medium text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--ink)]"
              >
                <RotateCcw className="h-3 w-3" /> 重置取景
              </button>
            )}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-[var(--faint)]">
            {hasCustomCrop(crop)
              ? `当前取景：${cropSummary(crop)}。裁剪不会修改素材库里的原图。`
              : "在相框里拖动、缩放取景；不会修改素材库里的原图。"}
            {!hasImage && " 先选择图片才能裁剪。"}
          </p>
        </div>
      )}
    </div>
  );
}
