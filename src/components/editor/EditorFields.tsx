"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Crop,
  Image as ImageIcon,
  Music2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/Button";
import { AssetPickerDialog } from "@/components/editor/AssetPickerDialog";
import { ImageCropDialog } from "@/components/editor/ImageCropDialog";
import { AssetPreview } from "@/components/publication/AssetImage";
import { useAsset } from "@/hooks/useAsset";
import { ensureAssetDimensions } from "@/lib/assets";
import type { AssetRecord, BlockItem, ImageCrop } from "@/lib/types";
import { cn, uid } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Color                                                                       */
/* -------------------------------------------------------------------------- */

export function ColorField({
  label,
  value,
  onChange,
  fallback = "#f5f0e6",
  hint,
}: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  fallback?: string;
  hint?: string;
}) {
  const colorValue = /^#[0-9a-fA-F]{6}$/.test(value ?? "") ? (value as string) : fallback;
  return (
    <div>
      <label className="field-label">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          className="input-color"
          value={colorValue}
          onChange={(event) => onChange(event.target.value)}
          aria-label={`${label} 颜色选择器`}
        />
        <input
          className="input input-sm min-w-0 flex-1 font-mono"
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value)}
          placeholder={fallback}
          spellCheck={false}
        />
        {value && (
          <IconButton label={`清除${label}`} className="h-8 w-8" onClick={() => onChange("")}>
            <X className="h-3.5 w-3.5" />
          </IconButton>
        )}
      </div>
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Toggle                                                                      */
/* -------------------------------------------------------------------------- */

export function SwitchRow({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-[15px] border border-[var(--line-soft)] bg-[var(--surface-2)] px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-[12px] font-medium text-[var(--ink)]">{label}</p>
        {description && <p className="mt-0.5 text-[10.5px] leading-relaxed text-[var(--muted)]">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn("switch", checked && "is-on")}
      >
        <span />
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Single asset (image or music)                                              */
/* -------------------------------------------------------------------------- */

export function MediaField({
  kind,
  label,
  assetId,
  onChange,
  emptyLabel,
  previewAspect,
  crop,
}: {
  kind: "image" | "music" | "font";
  label: string;
  assetId?: string;
  onChange: (assetId: string | undefined, asset?: AssetRecord) => void;
  emptyLabel: string;
  previewAspect?: string;
  crop?: ImageCrop;
}) {
  const [open, setOpen] = useState(false);
  const { asset, loading } = useAsset(assetId);
  const isImage = kind === "image";
  const missing = Boolean(assetId) && !loading && !asset;

  return (
    <div>
      <label className="field-label">{label}</label>
      <div className="flex items-center gap-3 rounded-[16px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-2">
        <div
          className="flex h-[58px] w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-[var(--surface)] text-[var(--muted)]"
          style={isImage ? { aspectRatio: previewAspect } : undefined}
        >
          {isImage && assetId ? (
            <AssetPreview assetId={assetId} className="h-full w-full object-cover" crop={crop} />
          ) : kind === "music" ? (
            <Music2 className="h-5 w-5" />
          ) : (
            <ImageIcon className="h-5 w-5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-medium text-[var(--ink)]">
            {assetId ? (missing ? "素材已丢失，请重新选择" : asset?.name ?? "正在读取素材…") : emptyLabel}
          </p>
          <p className="mt-0.5 text-[10px] text-[var(--faint)]">
            {asset
              ? `${asset.mime} · ${Math.round(asset.size / 1024)} KB`
              : missing
                ? "原素材已从素材库删除"
                : loading
                  ? "正在读取…"
                  : "尚未选择"}
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-1">
          <Button size="sm" variant="secondary" className="h-7 px-2.5 text-[10px]" onClick={() => setOpen(true)}>
            {assetId ? "更换" : "选择"}
          </Button>
          {assetId && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              className="h-7 rounded-full px-2.5 text-[10px] text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--danger)]"
            >
              移除
            </button>
          )}
        </div>
      </div>
      <AssetPickerDialog
        open={open}
        onClose={() => setOpen(false)}
        kind={kind}
        onSelect={(picked) => {
          if (kind === "image") {
            void ensureAssetDimensions(picked).then((ready) => onChange(ready.id, ready));
          } else {
            onChange(picked.id, picked);
          }
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Multiple images with captions                                              */
/* -------------------------------------------------------------------------- */

export function ImageItemsField({
  items,
  onChange,
  addLabel = "添加图片",
  aspect,
  onAssetPicked,
}: {
  items: BlockItem[];
  onChange: (items: BlockItem[]) => void;
  addLabel?: string;
  aspect?: string;
  onAssetPicked?: (asset: AssetRecord, index: number | "new") => void;
}) {
  const [pickerFor, setPickerFor] = useState<number | "new" | null>(null);
  const [cropTarget, setCropTarget] = useState<number | null>(null);

  const pick = async (asset: AssetRecord) => {
    const target = pickerFor;
    if (target === null) return;
    const ready = await ensureAssetDimensions(asset);
    const next = items.map((item) => ({ ...item }));
    if (target === "new") {
      next.push({ id: uid("img"), assetId: ready.id, caption: "" });
    } else if (typeof target === "number") {
      next[target] = { ...next[target], assetId: ready.id, crop: undefined };
    }
    onChange(next);
    onAssetPicked?.(ready, target);
    setPickerFor(null);
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = items.map((item) => ({ ...item }));
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label className="field-label mb-0">图片列表</label>
        <button
          type="button"
          onClick={() => setPickerFor("new")}
          className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[10.5px] font-medium text-[var(--ink)] transition hover:bg-[var(--accent-soft)]"
        >
          <Plus className="h-3 w-3" /> {addLabel}
        </button>
      </div>
      {items.length === 0 ? (
        <button
          type="button"
          onClick={() => setPickerFor("new")}
          className="mt-2 flex w-full flex-col items-center justify-center gap-1.5 rounded-[16px] border border-dashed border-[var(--line-strong)] bg-[var(--surface-2)] px-4 py-7 text-[11px] text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--ink)]"
        >
          <ImageIcon className="h-5 w-5" />
          还没有图片，点击添加
        </button>
      ) : (
        <div className="mt-2 space-y-2">
          {items.map((item, index) => (
            <div
              key={item.id ?? index}
              className="rounded-[16px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-2"
            >
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  onClick={() => setPickerFor(index)}
                  className="h-[58px] w-[58px] shrink-0 overflow-hidden rounded-[11px] border border-[var(--line)] bg-[var(--surface)]"
                  title="更换图片"
                >
                  {item.assetId ? (
                    <AssetPreview
                      assetId={item.assetId}
                      className="h-full w-full object-cover"
                      crop={item.crop}
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-[var(--faint)]">
                      <ImageIcon className="h-5 w-5" />
                    </span>
                  )}
                </button>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <input
                    className="input input-sm"
                    value={item.caption ?? ""}
                    onChange={(event) => {
                      const next = items.map((entry, entryIndex) =>
                        entryIndex === index ? { ...entry, caption: event.target.value } : entry,
                      );
                      onChange(next);
                    }}
                    placeholder="图片说明"
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPickerFor(index)}
                      className="rounded-full px-2 py-0.5 text-[10px] text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
                    >
                      {item.assetId ? "更换图片" : "选择图片"}
                    </button>
                    <IconButton
                      label="裁剪取景"
                      className="h-6 w-6"
                      disabled={!item.assetId}
                      onClick={() => setCropTarget(index)}
                    >
                      <Crop className="h-3 w-3" />
                    </IconButton>
                    <IconButton
                      label="上移"
                      className="ml-auto h-6 w-6"
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUp className="h-3 w-3" />
                    </IconButton>
                    <IconButton
                      label="下移"
                      className="h-6 w-6"
                      disabled={index === items.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown className="h-3 w-3" />
                    </IconButton>
                    <IconButton
                      label="删除图片"
                      className="h-6 w-6 hover:text-[var(--danger)]"
                      onClick={() => onChange(items.filter((_, entryIndex) => entryIndex !== index))}
                    >
                      <Trash2 className="h-3 w-3" />
                    </IconButton>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <AssetPickerDialog
        open={pickerFor !== null}
        onClose={() => setPickerFor(null)}
        kind="image"
        onSelect={(asset) => void pick(asset)}
      />
      <ImageCropDialog
        open={cropTarget !== null}
        onClose={() => setCropTarget(null)}
        assetId={cropTarget !== null ? items[cropTarget]?.assetId : undefined}
        aspect={aspect || "1 / 1"}
        value={cropTarget !== null ? items[cropTarget]?.crop : undefined}
        onApply={(crop) => {
          if (cropTarget === null) return;
          onChange(
            items.map((item, itemIndex) =>
              itemIndex === cropTarget ? { ...item, crop } : item,
            ),
          );
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Label / value item list (profile cards, stats, leaderboard)                */
/* -------------------------------------------------------------------------- */

export function LabelValueItemsField({
  items,
  onChange,
  labelPlaceholder = "标签",
  valuePlaceholder = "内容",
  addLabel = "添加一行",
  minRows = 0,
  multiline = false,
}: {
  items: BlockItem[];
  onChange: (items: BlockItem[]) => void;
  labelPlaceholder?: string;
  valuePlaceholder?: string;
  addLabel?: string;
  minRows?: number;
  multiline?: boolean;
}) {
  const updateItem = (index: number, patch: Partial<BlockItem>) => {
    onChange(items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  };
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = items.map((item) => ({ ...item }));
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label className="field-label mb-0">条目</label>
        <button
          type="button"
          onClick={() => onChange([...items, { id: uid("it"), label: "", value: "" }])}
          className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[10.5px] font-medium text-[var(--ink)] transition hover:bg-[var(--accent-soft)]"
        >
          <Plus className="h-3 w-3" /> {addLabel}
        </button>
      </div>
      <div className="mt-2 space-y-1.5">
        {items.map((item, index) => (
          <div
            key={item.id ?? index}
            className="rounded-[14px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-2"
          >
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 space-y-1.5">
                <input
                  className="input input-sm"
                  value={item.label ?? ""}
                  onChange={(event) => updateItem(index, { label: event.target.value })}
                  placeholder={labelPlaceholder}
                  aria-label={`第 ${index + 1} 项的标签`}
                />
                {multiline ? (
                  <textarea
                    className="textarea min-h-[62px] !py-1.5 text-[12px]"
                    value={item.value ?? ""}
                    onChange={(event) => updateItem(index, { value: event.target.value })}
                    placeholder={valuePlaceholder}
                    aria-label={`第 ${index + 1} 项的内容`}
                  />
                ) : (
                  <input
                    className="input input-sm"
                    value={item.value ?? ""}
                    onChange={(event) => updateItem(index, { value: event.target.value })}
                    placeholder={valuePlaceholder}
                    aria-label={`第 ${index + 1} 项的内容`}
                  />
                )}
              </div>
              <div className="flex shrink-0 flex-col gap-0.5">
                <IconButton
                  label="上移"
                  className="h-6 w-6"
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp className="h-3 w-3" />
                </IconButton>
                <IconButton
                  label="下移"
                  className="h-6 w-6"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown className="h-3 w-3" />
                </IconButton>
                <IconButton
                  label="删除条目"
                  className="h-6 w-6 hover:text-[var(--danger)]"
                  onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <Trash2 className="h-3 w-3" />
                </IconButton>
              </div>
            </div>
          </div>
        ))}
        {items.length < minRows && (
          <p className="px-1 text-[10.5px] text-[var(--faint)]">至少添加 {minRows} 项。</p>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Q&A                                                                         */
/* -------------------------------------------------------------------------- */

export function QaItemsField({
  items,
  onChange,
  dual,
}: {
  items: BlockItem[];
  onChange: (items: BlockItem[]) => void;
  dual: boolean;
}) {
  const updateItem = (index: number, patch: Partial<BlockItem>) => {
    onChange(items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  };
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = items.map((item) => ({ ...item }));
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label className="field-label mb-0">问答</label>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...items,
              { id: uid("qa"), question: "", answer: "", answerA: "", answerB: "" },
            ])
          }
          className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[10.5px] font-medium text-[var(--ink)] transition hover:bg-[var(--accent-soft)]"
        >
          <Plus className="h-3 w-3" /> 添加问题
        </button>
      </div>
      <div className="mt-2 space-y-2">
        {items.map((item, index) => (
          <div
            key={item.id ?? index}
            className="rounded-[14px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-2"
          >
            <div className="flex items-start gap-2">
              <span className="mt-2 w-4 shrink-0 text-center font-mono text-[9px] text-[var(--faint)]">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <input
                  className="input input-sm font-medium"
                  value={item.question ?? ""}
                  onChange={(event) => updateItem(index, { question: event.target.value })}
                  placeholder="问题"
                />
                {dual ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    <textarea
                      className="textarea min-h-[58px] !py-1.5 text-[11.5px]"
                      value={item.answerA ?? ""}
                      onChange={(event) => updateItem(index, { answerA: event.target.value })}
                      placeholder="我的回答"
                    />
                    <textarea
                      className="textarea min-h-[58px] !py-1.5 text-[11.5px]"
                      value={item.answerB ?? ""}
                      onChange={(event) => updateItem(index, { answerB: event.target.value })}
                      placeholder="TA 的回答"
                    />
                  </div>
                ) : (
                  <textarea
                    className="textarea min-h-[58px] !py-1.5 text-[11.5px]"
                    value={item.answer ?? ""}
                    onChange={(event) => updateItem(index, { answer: event.target.value })}
                    placeholder="回答"
                  />
                )}
              </div>
              <div className="flex shrink-0 flex-col gap-0.5">
                <IconButton label="上移" className="h-6 w-6" disabled={index === 0} onClick={() => move(index, -1)}>
                  <ArrowUp className="h-3 w-3" />
                </IconButton>
                <IconButton
                  label="下移"
                  className="h-6 w-6"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown className="h-3 w-3" />
                </IconButton>
                <IconButton
                  label="删除问题"
                  className="h-6 w-6 hover:text-[var(--danger)]"
                  onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <Trash2 className="h-3 w-3" />
                </IconButton>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Tags                                                                        */
/* -------------------------------------------------------------------------- */

export function TagsField({
  tags,
  onChange,
  placeholder = "输入标签后按回车",
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
}) {
  const [value, setValue] = useState("");
  const add = () => {
    const trimmed = value.trim().replace(/^#/, "");
    if (!trimmed) return;
    if (tags.includes(trimmed)) {
      setValue("");
      return;
    }
    onChange([...tags, trimmed]);
    setValue("");
  };
  return (
    <div>
      <label className="field-label">标签</label>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-[11px]"
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(tags.filter((item) => item !== tag))}
              className="text-[var(--faint)] hover:text-[var(--danger)]"
              aria-label={`移除标签 ${tag}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5">
        <input
          className="input input-sm"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
        />
        <Button size="sm" variant="secondary" onClick={add} className="h-8 shrink-0 px-3 text-[11px]">
          添加
        </Button>
      </div>
    </div>
  );
}
