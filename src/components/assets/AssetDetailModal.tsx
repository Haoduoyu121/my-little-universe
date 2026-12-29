"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Heart, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { AssetPreview } from "@/components/publication/AssetImage";
import { useAsset } from "@/hooks/useAsset";
import { ASSET_CATEGORY_LABELS } from "@/lib/assets";
import { userFontFamily } from "@/lib/themes";
import { studioHref } from "@/lib/routes";
import type { AssetCategory, AssetRecord } from "@/lib/types";
import { formatBytes, formatDateTime } from "@/lib/utils";

interface AssetDetailModalProps {
  asset: AssetRecord | null;
  usage: Array<{ projectId: string; projectTitle: string; where: string }>;
  onClose: () => void;
  onSave: (patch: { name: string; type: AssetCategory }) => Promise<void>;
  onToggleFavorite: () => void;
  onRequestDelete: () => void;
}

function isImageFamily(type: AssetCategory): boolean {
  return type === "image" || type === "sticker" || type === "background";
}

export function AssetDetailModal({
  asset,
  usage,
  onClose,
  onSave,
  onToggleFavorite,
  onRequestDelete,
}: AssetDetailModalProps) {
  const { url } = useAsset(asset?.id);
  const [name, setName] = useState("");
  const [type, setType] = useState<AssetCategory>("image");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!asset) return;
    setName(asset.name);
    setType(asset.type);
    setSaving(false);
    // Deliberately keyed by id so toggling favorite does not wipe edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asset?.id]);

  if (!asset) return null;
  const imageFamily = isImageFamily(asset.type);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave({ name: name.trim(), type });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(asset)}
      onClose={onClose}
      size="lg"
      title={asset.name}
      description={`${ASSET_CATEGORY_LABELS[asset.type]} · ${formatBytes(asset.size)} · ${formatDateTime(asset.createdAt)}`}
      footer={
        <>
          <Button
            variant="ghost"
            icon={<Trash2 className="h-4 w-4" />}
            onClick={onRequestDelete}
            className="mr-auto text-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
          >
            删除素材
          </Button>
          <Button variant="ghost" onClick={onClose}>
            关闭
          </Button>
          <Button variant="primary" onClick={() => void handleSave()} loading={saving} disabled={!name.trim()}>
            保存修改
          </Button>
        </>
      }
    >
      <div className="grid gap-6 md:grid-cols-[1.02fr_0.98fr]">
        <div>
          <div
            className="flex min-h-[280px] items-center justify-center overflow-hidden rounded-[22px] border border-[var(--line)] p-3"
            style={{
              background:
                asset.type === "music" || asset.type === "font"
                  ? "var(--surface-2)"
                  : "repeating-conic-gradient(var(--surface-2) 0% 25%, var(--surface) 0% 50%) 50% / 22px 22px",
            }}
          >
            {imageFamily ? (
              <AssetPreview assetId={asset.id} className="max-h-[360px] w-full rounded-[14px] object-contain" />
            ) : asset.type === "font" ? (
              <div className="w-full px-4 text-center text-[var(--ink)]">
                <div
                  className="text-[76px] leading-none"
                  style={{ fontFamily: `"${userFontFamily(asset.id)}", "DM Sans", sans-serif` }}
                >
                  Aa
                </div>
                <div
                  className="mt-4 text-[25px] leading-snug"
                  style={{ fontFamily: `"${userFontFamily(asset.id)}", "DM Sans", sans-serif` }}
                >
                  Your story, your world.
                </div>
                <div className="mt-2 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--muted)]">
                  {asset.name}
                </div>
              </div>
            ) : (
              <div className="w-full px-4 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                  ♫
                </div>
                <div className="font-display text-[24px]">{asset.name}</div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--muted)]">
                  audio · {formatBytes(asset.size)}
                </div>
                {url && <audio controls src={url} className="mt-5 w-full" preload="metadata" />}
              </div>
            )}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--faint)]">
            文件保存在本地 IndexedDB 的 Blob 中。作品只引用它的 ID，因此可以在不同作品里反复使用，不会重复占用空间。
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="field-label" htmlFor="asset-name">
              素材名称
            </label>
            <input
              id="asset-name"
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
            />
          </div>

          {imageFamily && (
            <div>
              <label className="field-label" htmlFor="asset-type">
                分类
              </label>
              <select
                id="asset-type"
                className="select"
                value={type}
                onChange={(event) => setType(event.target.value as AssetCategory)}
              >
                {(["image", "sticker", "background"] as AssetCategory[]).map((item) => (
                  <option key={item} value={item}>
                    {ASSET_CATEGORY_LABELS[item]}
                  </option>
                ))}
              </select>
              <p className="field-hint">图片、贴纸和背景都可以在作品里使用，只是筛选时更方便。</p>
            </div>
          )}

          <div className="flex items-center justify-between rounded-[16px] border border-[var(--line-soft)] bg-[var(--surface-2)] px-4 py-3">
            <div>
              <p className="text-[12px] font-medium">收藏这个素材</p>
              <p className="mt-0.5 text-[10.5px] text-[var(--muted)]">收藏后可以在素材库里快速筛选。</p>
            </div>
            <button
              type="button"
              onClick={onToggleFavorite}
              className={
                asset.favorite
                  ? "flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent)] text-white"
                  : "flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] text-[var(--muted)] hover:text-[var(--accent-strong)]"
              }
              aria-label={asset.favorite ? "取消收藏" : "收藏素材"}
            >
              <Heart className="h-4 w-4" fill={asset.favorite ? "currentColor" : "none"} />
            </button>
          </div>

          <div>
            <p className="field-label">文件信息</p>
            <dl className="grid grid-cols-2 gap-2 text-[11.5px]">
              <div className="rounded-[14px] bg-[var(--surface-2)] p-3">
                <dt className="font-mono text-[8px] uppercase tracking-wider text-[var(--faint)]">Format</dt>
                <dd className="mt-1 truncate font-medium">{asset.mime}</dd>
              </div>
              <div className="rounded-[14px] bg-[var(--surface-2)] p-3">
                <dt className="font-mono text-[8px] uppercase tracking-wider text-[var(--faint)]">Size</dt>
                <dd className="mt-1 font-medium">{formatBytes(asset.size)}</dd>
              </div>
              {asset.width && asset.height && (
                <div className="col-span-2 rounded-[14px] bg-[var(--surface-2)] p-3">
                  <dt className="font-mono text-[8px] uppercase tracking-wider text-[var(--faint)]">
                    Image dimensions
                  </dt>
                  <dd className="mt-1 font-medium">
                    {asset.width} × {asset.height} px
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div>
            <p className="field-label">使用情况</p>
            {usage.length === 0 ? (
              <p className="rounded-[16px] border border-dashed border-[var(--line)] px-4 py-3 text-[11.5px] leading-relaxed text-[var(--muted)]">
                还没有作品使用它。之后在编辑器里选择素材时，它会出现在素材选择器中。
              </p>
            ) : (
              <div className="space-y-1.5">
                {usage.slice(0, 5).map((item, index) => (
                  <Link
                    key={`${item.projectId}-${index}`}
                    href={studioHref(item.projectId)}
                    className="flex items-center justify-between gap-3 rounded-[14px] border border-[var(--line-soft)] px-3 py-2 text-[11.5px] transition hover:border-[var(--line)] hover:bg-[var(--surface-2)]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{item.projectTitle}</span>
                      <span className="block truncate text-[10px] text-[var(--muted)]">{item.where}</span>
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[var(--faint)]" />
                  </Link>
                ))}
                {usage.length > 5 && (
                  <p className="px-1 text-[10.5px] text-[var(--faint)]">
                    还有 {usage.length - 5} 处使用…
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
