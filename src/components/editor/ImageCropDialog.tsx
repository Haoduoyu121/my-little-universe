"use client";

import { useEffect, useRef, useState } from "react";
import { Crop, Image as ImageIcon, RotateCcw } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { AssetImage } from "@/components/publication/AssetImage";
import { NumberSliderField } from "@/components/editor/NumberSliderField";
import { useAsset } from "@/hooks/useAsset";
import { aspectRatioLabel, defaultCrop, normalizeCrop } from "@/lib/images";
import type { ImageCrop } from "@/lib/types";

interface ImageCropDialogProps {
  open: boolean;
  onClose: () => void;
  assetId?: string;
  aspect?: string;
  value?: ImageCrop;
  onApply: (crop: ImageCrop | undefined) => void;
  title?: string;
}

function aspectWidthHeight(aspect?: string): { w: number; h: number } {
  const parts = (aspect || "1 / 1").split("/").map((part) => Number.parseFloat(part.trim()));
  if (Number.isFinite(parts[0]) && Number.isFinite(parts[1]) && parts[0] > 0 && parts[1] > 0) {
    return { w: parts[0], h: parts[1] };
  }
  return { w: 1, h: 1 };
}

/** Non-destructive framing editor: pan / zoom inside the current image frame. */
export function ImageCropDialog({
  open,
  onClose,
  assetId,
  aspect,
  value,
  onApply,
  title = "裁剪与取景",
}: ImageCropDialogProps) {
  const { asset } = useAsset(open ? assetId : undefined);
  const [crop, setCrop] = useState<ImageCrop>(defaultCrop());
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    cropX: number;
    cropY: number;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (open) setCrop(normalizeCrop(value));
  }, [open, value, assetId]);

  const ratio = aspectWidthHeight(aspect);
  const ratioValue = ratio.w / ratio.h;
  const previewMaxWidth = Math.min(340 * Math.max(0.4, Math.min(2.4, ratioValue)), 520);
  const isDirty =
    Math.abs(crop.x - 50) > 0.01 ||
    Math.abs(crop.y - 50) > 0.01 ||
    Math.abs(crop.zoom - 1) > 0.001;

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const frame = event.currentTarget.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      cropX: crop.x,
      cropY: crop.y,
      width: frame.width,
      height: frame.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };

  const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = ((event.clientX - drag.startX) / Math.max(1, drag.width)) * 100;
    const dy = ((event.clientY - drag.startY) / Math.max(1, drag.height)) * 100;
    setCrop((current) => ({
      ...current,
      x: Math.min(100, Math.max(0, drag.cropX - dx)),
      y: Math.min(100, Math.max(0, drag.cropY - dy)),
    }));
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={title}
      description="这里只改变图片在相框里的取景，不会修改素材库里的原图。"
      footer={
        <>
          <Button
            variant="ghost"
            icon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={() => setCrop(defaultCrop())}
            className="mr-auto"
          >
            重置取景
          </Button>
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onApply(isDirty ? normalizeCrop(crop) : undefined);
              onClose();
            }}
          >
            应用取景
          </Button>
        </>
      }
    >
      {!assetId ? (
        <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[var(--line)] py-12 text-center text-[var(--muted)]">
          <ImageIcon className="mb-3 h-6 w-6" />
          <p className="text-[12px]">请先选择一张图片，再裁剪取景。</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col items-center">
            <div
              className="crop-preview-frame relative overflow-hidden rounded-[18px] border border-[var(--line)] bg-[var(--surface-2)] shadow-soft"
              style={{
                aspectRatio: aspect || "1 / 1",
                width: "100%",
                maxWidth: previewMaxWidth,
                touchAction: "none",
                cursor: dragging ? "grabbing" : "grab",
              }}
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <AssetImage
                assetId={assetId}
                alt={asset?.name || "裁剪预览"}
                crop={crop}
                className="h-full w-full select-none"
              />
              <div className="pointer-events-none absolute inset-0">
                <span className="absolute left-1/3 top-0 h-full w-px bg-white/45" />
                <span className="absolute left-2/3 top-0 h-full w-px bg-white/45" />
                <span className="absolute left-0 top-1/3 h-px w-full bg-white/45" />
                <span className="absolute left-0 top-2/3 h-px w-full bg-white/45" />
                <span className="absolute inset-2 rounded-[13px] border border-white/60" />
              </div>
              <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/45 px-2.5 py-1 font-mono text-[8px] uppercase tracking-wider text-white backdrop-blur">
                拖动图片 · {crop.zoom.toFixed(2)}x
              </span>
            </div>
            <p className="mt-2 text-center text-[10px] text-[var(--faint)]">
              画面比例 {aspectRatioLabel(aspect)}
              {asset?.width && asset.height ? ` · 原图 ${asset.width} × ${asset.height}` : ""}
            </p>
          </div>

          <div className="rounded-[18px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-3">
            <NumberSliderField
              label="水平位置"
              value={crop.x}
              min={0}
              max={100}
              step={1}
              unit="%"
              presets={[0, 25, 50, 75, 100]}
              onChange={(next) => setCrop((current) => ({ ...current, x: next ?? 50 }))}
            />
            <div className="mt-3">
              <NumberSliderField
                label="垂直位置"
                value={crop.y}
                min={0}
                max={100}
                step={1}
                unit="%"
                presets={[0, 25, 50, 75, 100]}
                onChange={(next) => setCrop((current) => ({ ...current, y: next ?? 50 }))}
              />
            </div>
            <div className="mt-3">
              <NumberSliderField
                label="缩放"
                value={crop.zoom}
                min={1}
                max={3}
                step={0.05}
                unit="x"
                presets={[1, 1.2, 1.5, 2, 3]}
                onChange={(next) => setCrop((current) => ({ ...current, zoom: next ?? 1 }))}
                formatValue={(current) => `${current.toFixed(2)}x`}
                formatPreset={(current) => `${current}x`}
                hint="放大后再调整水平或垂直位置，可以重新选择画面里的焦点。"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-[14px] border border-[var(--line-soft)] px-3 py-2.5 text-[10.5px] leading-relaxed text-[var(--faint)]">
            <Crop className="h-3.5 w-3.5 shrink-0" />
            裁剪结果保存在当前模块里；你以后换回原图尺寸或重新取景，都不会破坏原图文件。
          </div>
        </div>
      )}
    </Modal>
  );
}
