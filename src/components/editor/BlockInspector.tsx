"use client";

import { useId, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Trash2,
  Upload,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/Button";
import {
  ColorField,
  ImageItemsField,
  LabelValueItemsField,
  MediaField,
  QaItemsField,
  SwitchRow,
  TagsField,
} from "@/components/editor/EditorFields";
import { ImageCropDialog } from "@/components/editor/ImageCropDialog";
import { ImageToolsBox } from "@/components/editor/ImageToolsBox";
import { NumberSliderField } from "@/components/editor/NumberSliderField";
import { useAsset } from "@/hooks/useAsset";
import { useToast } from "@/components/providers/AppProviders";
import { ensureAssetDimensions } from "@/lib/assets";
import { BLOCK_META } from "@/lib/blockCatalog";
import { db } from "@/lib/db";
import {
  aspectFromAsset,
  parsePercent,
  percentToWidth,
  WIDTH_PRESET_LABELS,
  WIDTH_PRESETS,
} from "@/lib/images";
import { sanitizeSvg } from "@/lib/svg";
import { BLOCK_FONT_OPTIONS, fontChoiceLabel, getTheme } from "@/lib/themes";
import type {
  AssetRecord,
  BlockData,
  BlockItem,
  BlockStyle,
  ContentBlock,
  DocumentRecord,
  ImageCrop,
  PageRecord,
  ThemeId,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface BlockInspectorProps {
  block: ContentBlock;
  page: PageRecord;
  document: DocumentRecord;
  themeId: ThemeId;
  onUpdate: (updater: (block: ContentBlock) => void) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (direction: -1 | 1) => void;
  onToggleVisible: () => void;
  onAutoFillStats?: () => void;
}

const TEXT_BLOCKS = new Set([
  "heading",
  "subheading",
  "paragraph",
  "quote",
  "handwriting",
]);

const SHORT_TEXT_BLOCKS = new Set(["tag", "sticker", "stamp", "tape", "divider", "heart", "stars"]);

const SINGLE_IMAGE_FRAME_BLOCKS = new Set([
  "single-image",
  "polaroid",
  "image-text",
  "custom",
  "pattern",
]);
const MULTI_IMAGE_BLOCKS = new Set(["image-duo", "image-grid", "image-album"]);
const IMAGE_BLOCK_TYPES = new Set([...SINGLE_IMAGE_FRAME_BLOCKS, ...MULTI_IMAGE_BLOCKS, "timeline-event"]);
const IMAGE_ASPECT_BLOCKS = new Set([...SINGLE_IMAGE_FRAME_BLOCKS, ...MULTI_IMAGE_BLOCKS]);
const IMAGE_CROP_BLOCKS = new Set([...SINGLE_IMAGE_FRAME_BLOCKS, "timeline-event"]);
/** Image frames adapt to the main image's natural ratio unless the user locked a ratio. */
const AUTO_ASPECT_BY_DEFAULT = new Set(IMAGE_ASPECT_BLOCKS);
const FONT_SIZE_PRESETS = [10, 12, 14, 16, 20, 24, 32, 44, 64, 96];
const ROTATION_PRESETS = [-90, -30, -10, 0, 10, 30, 90, 180];

const EVENT_CATEGORIES = [
  "FIRST MEETING",
  "FIRST LOVE",
  "ANNIVERSARY",
  "DAILY LIFE",
  "SPECIAL MOMENT",
  "DREAM RECORD",
  "COMMISSION",
  "MEMORY",
  "OTHER",
];

function itemsOf(data: BlockData): BlockItem[] {
  return Array.isArray(data.items) ? data.items : [];
}

function tagsOf(data: BlockData): string[] {
  return Array.isArray(data.tags) ? data.tags : [];
}

function FontSelect({
  value,
  onChange,
  fonts,
  label = "字体",
}: {
  value?: string;
  onChange: (value: string) => void;
  fonts: AssetRecord[];
  label?: string;
}) {
  return (
    <div>
      <label className="field-label">{label}</label>
      <select className="select" value={value || "theme"} onChange={(event) => onChange(event.target.value)}>
        {BLOCK_FONT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        {fonts.length > 0 && (
          <optgroup label="我的字体">
            {fonts.map((font) => (
              <option key={font.id} value={`user:${font.id}`}>
                {font.name}
              </option>
            ))}
          </optgroup>
        )}
      </select>
      {value && value !== "theme" && value.startsWith("user:") && (
        <p className="field-hint">正在使用：{fontChoiceLabel(value, fonts.map((font) => ({ id: font.id, name: font.name })))}</p>
      )}
    </div>
  );
}

export function BlockInspector({
  block,
  page,
  themeId,
  onUpdate,
  onDuplicate,
  onDelete,
  onMove,
  onToggleVisible,
  onAutoFillStats,
}: BlockInspectorProps) {
  const theme = getTheme(themeId);
  const meta = BLOCK_META[block.type];
  const { toast } = useToast();
  const fonts = useLiveQuery(() => db.assets.where("type").equals("font").toArray(), []) ?? [];
  const isImageBlock = IMAGE_BLOCK_TYPES.has(block.type);
  const primaryItems = itemsOf(block.data ?? {});
  const primaryAssetId = block.data?.assetId || primaryItems.find((item) => item.assetId)?.assetId;
  const primaryAssetState = useAsset(primaryAssetId);
  const primaryAsset = primaryAssetState.asset;
  const aspectAuto =
    block.data?.aspectAuto === true ||
    (block.data?.aspectAuto === undefined && AUTO_ASPECT_BY_DEFAULT.has(block.type));
  const [openStyle, setOpenStyle] = useState(
    () => isImageBlock || block.style?.positionMode === "free",
  );
  const [cropOpen, setCropOpen] = useState(false);
  const fieldId = useId();
  const titleFieldId = `block-title-${fieldId}`;
  const textFieldId = `block-text-${fieldId}`;
  const categoriesId = `timeline-categories-${fieldId}`;
  const hasImage = Boolean(primaryAssetId);

  const updateData = (patch: Partial<BlockData>) => {
    onUpdate((draft) => {
      draft.data = { ...draft.data, ...patch };
    });
  };
  const updateStyle = (patch: Partial<BlockStyle>) => {
    onUpdate((draft) => {
      draft.style = { ...draft.style, ...patch };
    });
  };
  const setItems = (items: BlockItem[]) => updateData({ items });

  const applySelectedImage = async (asset: AssetRecord) => {
    const ready = await ensureAssetDimensions(asset);
    updateData({ assetId: ready.id, crop: undefined });
    if (aspectAuto) {
      const aspect = aspectFromAsset(ready);
      if (aspect) updateStyle({ aspect });
    }
  };

  const handleImageFieldChange = (assetId?: string, asset?: AssetRecord) => {
    if (!assetId || !asset) {
      updateData({ assetId: undefined, crop: undefined });
      return;
    }
    void applySelectedImage(asset);
  };

  const applyOriginalAspect = async () => {
    updateData({ aspectAuto: true });
    let asset: AssetRecord | undefined = primaryAsset ?? undefined;
    if (!asset && primaryAssetId) {
      asset = await db.assets.get(primaryAssetId);
    }
    if (!asset) return;
    const ready = await ensureAssetDimensions(asset);
    const aspect = aspectFromAsset(ready);
    if (aspect) updateStyle({ aspect });
  };

  const handleAspectAutoChange = (checked: boolean) => {
    if (checked) void applyOriginalAspect();
    else updateData({ aspectAuto: false });
  };

  const handleAspectPreset = (aspect: string) => {
    updateData({ aspectAuto: false });
    updateStyle({ aspect });
  };

  const handleMultiAssetPicked = (asset: AssetRecord, index: number | "new") => {
    if (!aspectAuto) return;
    // A grid / album shares one frame ratio. Only the first image (or a
    // replacement of the first image) defines that ratio.
    const isFirstImage = primaryItems.length === 0 || index === 0;
    if (!isFirstImage) return;
    const aspect = aspectFromAsset(asset);
    if (aspect) updateStyle({ aspect });
  };

  const setCrop = (crop: ImageCrop | undefined) => {
    updateData({ crop });
  };

  const renderImageTools = (options?: { aspectApplicable?: boolean; showCropAction?: boolean }) => (
    <ImageToolsBox
      aspectApplicable={options?.aspectApplicable ?? IMAGE_ASPECT_BLOCKS.has(block.type)}
      aspect={imageAspect}
      aspectAuto={aspectAuto}
      naturalWidth={primaryAsset?.width}
      naturalHeight={primaryAsset?.height}
      hasImage={hasImage}
      crop={data.crop}
      showCropAction={options?.showCropAction ?? IMAGE_CROP_BLOCKS.has(block.type)}
      onUseOriginal={() => void applyOriginalAspect()}
      onToggleAuto={handleAspectAutoChange}
      onSelectAspect={handleAspectPreset}
      onOpenCrop={() => setCropOpen(true)}
      onResetCrop={() => setCrop(undefined)}
    />
  );
  const data = block.data ?? {};
  const style = block.style ?? {};
  const imageAspectFallback =
    block.type === "image-album"
      ? "16 / 10"
      : block.type === "image-grid" || block.type === "image-duo"
        ? "1 / 1"
        : block.type === "custom"
          ? "16 / 9"
          : block.type === "pattern"
            ? "16 / 7"
            : "4 / 3";
  const imageNaturalAspect = aspectFromAsset(primaryAsset);
  const imageAspect = style.aspect || imageNaturalAspect || imageAspectFallback;
  const imageCropAspect = block.type === "timeline-event" ? "16 / 9" : imageAspect;
  const titleMode = meta?.titleMode ?? "internal";
  const titleLabel =
    titleMode === "internal"
      ? "模块名称（仅编辑器显示）"
      : titleMode === "none"
        ? "模块名称（仅编辑器显示）"
        : titleMode === "event"
          ? "事件标题（页面会显示）"
          : titleMode === "custom"
            ? "自定义模块标题"
            : "模块标题（页面会显示）";

  const toggleFreePosition = (free: boolean) => {
    if (free) {
      updateStyle({
        positionMode: "free",
        freeX: style.freeX ?? 8,
        freeY: style.freeY ?? 12,
        width: style.width ?? (isImageBlock ? "60%" : "100%"),
        zIndex: style.zIndex ?? 4,
      });
    } else {
      updateStyle({ positionMode: "flow" });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="label mb-1">SELECTED MODULE</p>
          <h3 className="font-display text-[22px] font-semibold leading-tight text-[var(--ink)]">
            {meta?.label ?? block.type}
          </h3>
          <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-[var(--faint)]">
            {page.title} · {meta?.en ?? block.type}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-0.5">
          <IconButton label={block.visible ? "隐藏模块" : "显示模块"} className="h-8 w-8" onClick={onToggleVisible}>
            {block.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          </IconButton>
          <IconButton label="上移模块" className="h-8 w-8" onClick={() => onMove(-1)}>
            <ArrowUp className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="下移模块" className="h-8 w-8" onClick={() => onMove(1)}>
            <ArrowDown className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="复制模块" className="h-8 w-8" onClick={onDuplicate}>
            <Copy className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="删除模块" className="h-8 w-8 hover:text-[var(--danger)]" onClick={onDelete}>
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>

      {!block.visible && (
        <div className="rounded-[14px] border border-dashed border-[var(--line-strong)] bg-[var(--surface-2)] px-3 py-2 text-[11px] leading-relaxed text-[var(--muted)]">
          这个模块目前是隐藏的。它不会出现在预览和导出中，但仍然保留在这里。
        </div>
      )}

      <div>
        <label className="field-label" htmlFor={titleFieldId}>
          {titleLabel}
        </label>
        <input
          id={titleFieldId}
          className="input"
          value={block.title}
          onChange={(event) => {
            const value = event.target.value;
            onUpdate((draft) => {
              draft.title = value;
            });
          }}
          maxLength={120}
        />
        {titleMode === "none" && (
          <p className="field-hint">这个模块在页面上不显示模块标题，这里的名称只用于左侧模块列表。</p>
        )}
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Text                                                               */}
      {/* ------------------------------------------------------------------ */}
      {TEXT_BLOCKS.has(block.type) && (
        <div>
          <label className="field-label" htmlFor={textFieldId}>
            {block.type === "paragraph" || block.type === "quote" || block.type === "handwriting"
              ? "内容"
              : "标题文字"}
          </label>
          <textarea
            id={textFieldId}
            className="textarea"
            rows={block.type === "heading" ? 2 : block.type === "paragraph" ? 8 : 4}
            value={data.text ?? ""}
            onChange={(event) => updateData({ text: event.target.value })}
            placeholder="写下内容…"
          />
          <p className="field-hint">按 Enter 可以换行，换行会原样保留在作品中。</p>
        </div>
      )}

      {SHORT_TEXT_BLOCKS.has(block.type) && (
        <div>
          <label className="field-label">文字</label>
          <input
            className="input"
            value={data.text ?? ""}
            onChange={(event) => updateData({ text: event.target.value })}
            maxLength={120}
          />
        </div>
      )}

      {block.type === "date" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="field-label">日期</label>
            <input
              type="date"
              className="input"
              value={data.date ?? ""}
              onChange={(event) => updateData({ date: event.target.value })}
            />
          </div>
          <div>
            <label className="field-label">显示文字（可选）</label>
            <input
              className="input"
              value={data.text ?? ""}
              onChange={(event) => updateData({ text: event.target.value })}
              placeholder="留空则显示日期"
            />
          </div>
        </div>
      )}

      {block.type === "number" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="field-label">数字 / 文字</label>
            <input
              className="input"
              value={data.value ?? ""}
              onChange={(event) => updateData({ value: event.target.value, text: event.target.value })}
              placeholder="例如 100"
            />
          </div>
          <div>
            <label className="field-label">说明</label>
            <input
              className="input"
              value={data.label ?? ""}
              onChange={(event) => updateData({ label: event.target.value })}
              placeholder="例如 相伴天数"
            />
          </div>
        </div>
      )}

      {block.type === "letter" && (
        <div className="space-y-3">
          <div>
            <label className="field-label">称呼</label>
            <input
              className="input"
              value={data.salutation ?? ""}
              onChange={(event) => updateData({ salutation: event.target.value })}
              placeholder="亲爱的你："
            />
          </div>
          <div>
            <label className="field-label">信件正文</label>
            <textarea
              className="textarea"
              rows={10}
              value={data.text ?? ""}
              onChange={(event) => updateData({ text: event.target.value })}
              placeholder="见字如面……"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">落款</label>
              <input
                className="input"
                value={data.signature ?? ""}
                onChange={(event) => updateData({ signature: event.target.value })}
                placeholder="—— 爱你的我"
              />
            </div>
            <div>
              <label className="field-label">日期</label>
              <input
                type="date"
                className="input"
                value={data.date ?? ""}
                onChange={(event) => updateData({ date: event.target.value })}
              />
            </div>
          </div>
        </div>
      )}

      {block.type === "audio" && (
        <div className="space-y-3">
          <MediaField
            kind="music"
            label="选择音乐"
            assetId={data.assetId}
            onChange={(assetId) => updateData({ assetId })}
            emptyLabel="从素材库选择一首音乐"
          />
          <div>
            <label className="field-label">显示名称（可选）</label>
            <input
              className="input"
              value={data.label ?? ""}
              onChange={(event) => updateData({ label: event.target.value })}
              placeholder="留空则使用素材文件名"
            />
            <p className="field-hint">浏览器禁止自动播放，读者需要点击播放按钮。导出的作品会保留音频文件。</p>
          </div>
        </div>
      )}

      {block.type === "custom" && (
        <div className="space-y-3">
          <div>
            <label className="field-label">正文</label>
            <textarea
              className="textarea"
              rows={6}
              value={data.text ?? ""}
              onChange={(event) => updateData({ text: event.target.value })}
              placeholder="写下这个模块的内容…"
            />
          </div>
          <div>
            <label className="field-label">第二段（可选）</label>
            <textarea
              className="textarea"
              rows={3}
              value={data.secondary ?? ""}
              onChange={(event) => updateData({ secondary: event.target.value })}
              placeholder="补充说明或另一段文字…"
            />
          </div>
          <MediaField
            kind="image"
            label="配图（可选）"
            assetId={data.assetId}
            crop={data.crop}
            previewAspect={imageAspect}
            onChange={handleImageFieldChange}
            emptyLabel="为这个自定义模块添加图片"
          />
          {renderImageTools()}
        </div>
      )}

      {block.type === "custom-svg" && (
        <div className="space-y-2">
          <label className="field-label">SVG 代码</label>
          <textarea
            className="textarea font-mono text-[11px]"
            rows={9}
            value={data.svg ?? ""}
            onChange={(event) => updateData({ svg: event.target.value })}
            placeholder="<svg viewBox='0 0 100 100'>…</svg>"
          />
          <div className="flex items-center justify-between gap-2">
            <label className="btn btn-secondary btn-sm cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              上传 SVG
              <input
                type="file"
                accept=".svg,image/svg+xml"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  if (file.size > 200_000) {
                    toast("SVG 文件过大，请控制在 200KB 以内。", "error");
                    return;
                  }
                  file
                    .text()
                    .then((text) => {
                      const cleaned = sanitizeSvg(text);
                      if (!cleaned) {
                        toast("这个 SVG 无法解析，或者包含不安全的结构。", "error");
                        return;
                      }
                      updateData({ svg: cleaned });
                      toast("SVG 已安全过滤并加入页面。");
                    })
                    .catch(() => toast("读取 SVG 失败。", "error"));
                  event.target.value = "";
                }}
              />
            </label>
            <span className="text-right text-[10px] leading-relaxed text-[var(--faint)]">
              script、事件属性与外部引用会被自动移除。
            </span>
          </div>
          <p className="field-hint">修改后会实时预览。只支持 SVG 图形本身，不支持嵌入 HTML。</p>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Images                                                             */}
      {/* ------------------------------------------------------------------ */}
      {(block.type === "single-image" || block.type === "polaroid") && (
        <div className="space-y-3">
          <MediaField
            kind="image"
            label="图片"
            assetId={data.assetId}
            crop={data.crop}
            onChange={handleImageFieldChange}
            emptyLabel="选择一张图片"
            previewAspect={imageAspect}
          />
          {renderImageTools()}
          <div>
            <label className="field-label">{block.type === "polaroid" ? "手写说明" : "图片说明"}</label>
            <textarea
              className="textarea min-h-[72px]"
              rows={2}
              value={data.caption ?? ""}
              onChange={(event) => updateData({ caption: event.target.value })}
              placeholder="写一句图片说明…"
            />
          </div>
          <SwitchRow
            checked={Boolean(data.isAvatar)}
            onChange={(isAvatar) => updateData({ isAvatar })}
            label="圆形头像"
            description="把图片裁成圆形，适合头像与个人档案。"
          />
        </div>
      )}

      {block.type === "image-text" && (
        <div className="space-y-3">
          <MediaField
            kind="image"
            label="图片"
            assetId={data.assetId}
            crop={data.crop}
            onChange={handleImageFieldChange}
            emptyLabel="选择一张图片"
            previewAspect={imageAspect}
          />
          {renderImageTools()}
          <div>
            <label className="field-label">文字</label>
            <textarea
              className="textarea"
              rows={5}
              value={data.text ?? ""}
              onChange={(event) => updateData({ text: event.target.value })}
              placeholder="写一段与图片有关的文字…"
            />
          </div>
          <div>
            <label className="field-label">图片说明（可选）</label>
            <input
              className="input"
              value={data.caption ?? ""}
              onChange={(event) => updateData({ caption: event.target.value })}
              placeholder="图片下方的小字"
            />
          </div>
        </div>
      )}

      {(block.type === "image-grid" || block.type === "image-duo" || block.type === "image-album") && (
        <div className="space-y-3">
          <ImageItemsField
            items={itemsOf(data)}
            onChange={setItems}
            addLabel={block.type === "image-duo" ? "添加图片" : "添加图片"}
            aspect={imageAspect}
            onAssetPicked={handleMultiAssetPicked}
          />
          {renderImageTools({ showCropAction: false })}
          {block.type === "image-grid" && (
            <div>
              <label className="field-label">每行图片数</label>
              <select
                className="select"
                value={style.columns ?? 2}
                onChange={(event) => updateStyle({ columns: Number(event.target.value) })}
              >
                <option value={2}>2 列</option>
                <option value={3}>3 列</option>
                <option value={4}>4 列</option>
              </select>
            </div>
          )}
          <div>
            <label className="field-label">整体说明（可选）</label>
            <textarea
              className="textarea min-h-[62px]"
              rows={2}
              value={data.caption ?? ""}
              onChange={(event) => updateData({ caption: event.target.value })}
              placeholder="写一句图片组说明…"
            />
          </div>
        </div>
      )}

      {block.type === "pattern" && (
        <div className="space-y-3">
          <MediaField
            kind="image"
            label="图案图片（可选）"
            assetId={data.assetId}
            crop={data.crop}
            onChange={handleImageFieldChange}
            emptyLabel="不上传则使用主题默认图案"
            previewAspect={imageAspect}
          />
          {renderImageTools()}
          <p className="field-hint">不选择图片时，会使用当前视觉主题的默认装饰图案。</p>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Info                                                               */}
      {/* ------------------------------------------------------------------ */}
      {block.type === "profile-card" && (
        <LabelValueItemsField
          items={itemsOf(data)}
          onChange={setItems}
          labelPlaceholder="字段名"
          valuePlaceholder="内容"
          addLabel="添加资料"
          multiline
        />
      )}

      {block.type === "stats" && (
        <div className="space-y-2.5">
          <LabelValueItemsField
            items={itemsOf(data)}
            onChange={setItems}
            labelPlaceholder="统计项"
            valuePlaceholder="数字"
            addLabel="添加统计"
          />
          {onAutoFillStats && (
            <div className="rounded-[15px] border border-dashed border-[var(--line)] bg-[var(--surface-2)] p-3">
              <button
                type="button"
                onClick={() => {
                  onAutoFillStats();
                  toast("已根据当前作品自动填入可计算的统计数字。");
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink)] px-3 py-1.5 text-[10.5px] font-semibold text-[var(--surface)] transition hover:-translate-y-0.5"
              >
                自动统计当前作品
              </button>
              <p className="mt-2 text-[10px] leading-relaxed text-[var(--faint)]">
                会按关键词计算相伴天数、事件数量、图片数量、写下文字数与纪念日数量。
                匹配不到的条目会保留你手动填写的内容。
              </p>
            </div>
          )}
        </div>
      )}

      {block.type === "leaderboard" && (
        <LabelValueItemsField
          items={itemsOf(data)}
          onChange={setItems}
          labelPlaceholder="奖项 / 排名项"
          valuePlaceholder="获奖的是……"
          addLabel="添加奖项"
          multiline
        />
      )}

      {block.type === "rating" && (
        <LabelValueItemsField
          items={itemsOf(data)}
          onChange={setItems}
          labelPlaceholder="评分项"
          valuePlaceholder="分数（0-5）"
          addLabel="添加评分项"
        />
      )}

      {block.type === "tag-list" && (
        <TagsField tags={tagsOf(data)} onChange={(tags) => updateData({ tags })} />
      )}

      {block.type === "qa" && (
        <div className="space-y-3">
          <SwitchRow
            checked={Boolean(data.dual)}
            onChange={(dual) => updateData({ dual })}
            label="双人回答模式"
            description="开启后，每个问题都会显示两个人的回答，并用两种颜色区分。"
          />
          {data.dual && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="field-label">我的称呼</label>
                <input
                  className="input input-sm"
                  value={data.personA ?? ""}
                  onChange={(event) => updateData({ personA: event.target.value })}
                  placeholder="ME"
                />
              </div>
              <div>
                <label className="field-label">TA 的称呼</label>
                <input
                  className="input input-sm"
                  value={data.personB ?? ""}
                  onChange={(event) => updateData({ personB: event.target.value })}
                  placeholder="TA"
                />
              </div>
            </div>
          )}
          <QaItemsField items={itemsOf(data)} onChange={setItems} dual={Boolean(data.dual)} />
        </div>
      )}

      {block.type === "timeline-event" && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">现实世界日期</label>
              <input
                type="date"
                className="input"
                value={data.date ?? ""}
                onChange={(event) => updateData({ date: event.target.value })}
              />
            </div>
            <div>
              <label className="field-label">故事世界日期</label>
              <input
                className="input"
                value={data.storyDate ?? ""}
                onChange={(event) => updateData({ storyDate: event.target.value })}
                placeholder="例如：某个初夏"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">分类</label>
              <input
                className="input"
                list={categoriesId}
                value={data.category ?? ""}
                onChange={(event) => updateData({ category: event.target.value })}
                placeholder="例如 ANNIVERSARY"
              />
              <datalist id={categoriesId}>
                {EVENT_CATEGORIES.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="field-label">重要程度 · {data.importance ?? 3} / 5</label>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={data.importance ?? 3}
                onChange={(event) => updateData({ importance: Number(event.target.value) })}
                className="w-full accent-[var(--accent-strong)]"
              />
            </div>
          </div>
          <div>
            <label className="field-label">事件描述</label>
            <textarea
              className="textarea"
              rows={4}
              value={data.description ?? ""}
              onChange={(event) => updateData({ description: event.target.value })}
              placeholder="写下这个事件…"
            />
          </div>
          <div>
            <label className="field-label">备注（可选）</label>
            <textarea
              className="textarea min-h-[62px]"
              rows={2}
              value={data.note ?? ""}
              onChange={(event) => updateData({ note: event.target.value })}
              placeholder="一句悄悄话，或需要记住的细节。"
            />
          </div>
          <TagsField tags={tagsOf(data)} onChange={(tags) => updateData({ tags })} />
          <MediaField
            kind="image"
            label="事件图片（可选）"
            assetId={data.assetId}
            crop={data.crop}
            previewAspect="16 / 9"
            onChange={handleImageFieldChange}
            emptyLabel="为这个事件添加一张图片"
          />
          {renderImageTools()}
        </div>
      )}

      {block.type === "anniversary" && (
        <div className="space-y-3">
          <SwitchRow
            checked={data.showAll !== false}
            onChange={(showAll) =>
              updateData({
                showAll,
                ...(showAll ? { anniversaryId: undefined, date: undefined, label: undefined } : { anniversaryId: undefined }),
              })
            }
            label="显示全部纪念日"
            description="自动读取「时间线工具」中设置的所有纪念日，并计算相伴天数。"
          />
          {data.showAll === false ? (
            <>
              <div>
                <label className="field-label">纪念日名称</label>
                <input
                  className="input"
                  value={data.label ?? ""}
                  onChange={(event) => updateData({ label: event.target.value })}
                  placeholder="例如：我们的纪念日"
                />
              </div>
              <div>
                <label className="field-label">日期</label>
                <input
                  type="date"
                  className="input"
                  value={data.date ?? ""}
                  onChange={(event) => updateData({ date: event.target.value })}
                />
              </div>
              <p className="field-hint">填写日期后，页面会自动计算已经相伴的天数与下一个纪念日。</p>
            </>
          ) : (
            <p className="field-hint">
              想添加或修改纪念日？打开左侧的「时间线 / 纪念日」工具，所有纪念日卡片都会自动更新。
            </p>
          )}
        </div>
      )}

      {block.type === "index-list" && (
        <div className="rounded-[16px] border border-dashed border-[var(--line)] bg-[var(--surface-2)] px-3 py-3 text-[11.5px] leading-relaxed text-[var(--muted)]">
          这是自动目录。它会列出这本作品中所有可见页面（当前页与封面除外），并自动显示页码。
          添加、删除或隐藏页面后，目录会随之更新。
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Style                                                              */}
      {/* ------------------------------------------------------------------ */}
      <details
        className="inspector-details"
        open={openStyle}
        onToggle={(event) => setOpenStyle((event.target as HTMLDetailsElement).open)}
      >
        <summary>
          <span>样式与排版</span>
          <span className="font-mono text-[9px] font-normal uppercase tracking-wider text-[var(--faint)]">
            尺寸 · 定位 · 字体
          </span>
        </summary>
        <div className="space-y-3 pt-3">
          <p className="text-[10px] leading-relaxed text-[var(--faint)]">
            这些样式仅作用于当前模块；文字字号只改变模块里的主要文字，不会自动添加或修改底色。
          </p>
          <SwitchRow
            checked={style.positionMode === "free"}
            onChange={toggleFreePosition}
            label="自由定位（可在画布上拖动）"
            description="开启后模块会脱离排版流，按页面百分比自由摆放；左上角会出现拖动柄。关闭即回到正常排版。"
          />
          {style.positionMode === "free" && (
            <div className="space-y-3 rounded-[15px] border border-dashed border-[var(--line)] bg-[var(--surface)] p-3">
              <NumberSliderField
                label="横向位置 X"
                value={style.freeX ?? 0}
                min={-20}
                max={120}
                step={0.5}
                unit="%"
                presets={[0, 25, 50, 75, 100]}
                onChange={(next) => updateStyle({ freeX: next ?? 0 })}
              />
              <NumberSliderField
                label="纵向位置 Y"
                value={style.freeY ?? 0}
                min={-20}
                max={120}
                step={0.5}
                unit="%"
                presets={[0, 25, 50, 75, 100]}
                onChange={(next) => updateStyle({ freeY: next ?? 0 })}
              />
              <NumberSliderField
                label="图层顺序"
                value={style.zIndex ?? 4}
                min={1}
                max={20}
                step={1}
                unit="层"
                presets={[1, 2, 3, 4, 6, 10]}
                onChange={(next) => updateStyle({ zIndex: next ?? 4 })}
                hint="数字越大，越靠近阅读者。"
              />
              <p className="text-[10px] leading-relaxed text-[var(--faint)]">
                页面高度不够时，可以在「页面设置」里调高页面最小高度。
              </p>
            </div>
          )}
          <div>
            <label className="field-label">对齐</label>
            <div className="segmented">
              {[
                { value: "left", icon: AlignLeft, label: "左对齐" },
                { value: "center", icon: AlignCenter, label: "居中" },
                { value: "right", icon: AlignRight, label: "右对齐" },
              ].map((option) => {
                const Icon = option.icon;
                const active = (style.align ?? "left") === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    className={cn(active && "is-active")}
                    aria-label={option.label}
                    onClick={() => updateStyle({ align: option.value as "left" | "center" | "right" })}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          <FontSelect value={style.fontFamily} onChange={(fontFamily) => updateStyle({ fontFamily })} fonts={fonts} />

          <div className="space-y-3">
            <NumberSliderField
              label="字号"
              value={style.fontSize}
              fallback={16}
              min={8}
              max={160}
              step={1}
              unit="px"
              presets={FONT_SIZE_PRESETS}
              allowAuto
              autoLabel="跟随主题"
              onChange={(fontSize) => updateStyle({ fontSize })}
              hint="作用于当前模块的主要文字，不会添加模块底色。"
            />
            {block.type === "qa" && (
              <div className="space-y-3 border-l-2 border-[var(--line)] pl-3">
                <div>
                  <p className="field-label mb-0">问答文字</p>
                  <p className="field-hint">
                    问题和回答可分别调整；留空时跟随上方字号。只改变文字，不改变模块或页面背景。
                  </p>
                </div>
                <NumberSliderField
                  label="问题字号"
                  value={style.qaQuestionFontSize}
                  fallback={style.fontSize ?? 18}
                  min={8}
                  max={160}
                  step={1}
                  unit="px"
                  presets={FONT_SIZE_PRESETS}
                  allowAuto
                  autoLabel={style.fontSize ? "跟随字号" : "默认"}
                  onChange={(qaQuestionFontSize) => updateStyle({ qaQuestionFontSize })}
                />
                <NumberSliderField
                  label="回答字号"
                  value={style.qaAnswerFontSize}
                  fallback={style.fontSize ?? 13}
                  min={8}
                  max={160}
                  step={1}
                  unit="px"
                  presets={FONT_SIZE_PRESETS}
                  allowAuto
                  autoLabel={style.fontSize ? "跟随字号" : "默认"}
                  onChange={(qaAnswerFontSize) => updateStyle({ qaAnswerFontSize })}
                />
              </div>
            )}
            <NumberSliderField
              label="旋转"
              value={style.rotate}
              fallback={0}
              min={-180}
              max={180}
              step={0.5}
              unit="°"
              presets={ROTATION_PRESETS}
              allowAuto
              autoLabel="默认"
              onChange={(rotate) => updateStyle({ rotate })}
              hint="也可以直接输入角度；自由定位时旋转会围绕模块中心进行。"
            />
          </div>

          <ColorField
            label="文字颜色"
            value={style.color}
            onChange={(color) => updateStyle({ color: color || undefined })}
            fallback={theme.palette.ink}
          />
          <ColorField
            label="模块背景"
            value={style.background}
            onChange={(background) => updateStyle({ background: background || undefined })}
            fallback={theme.palette.soft}
            hint="留空则透明。适合给正文或模块做一张小小的底色卡片。"
          />

          <div className="space-y-3">
            <NumberSliderField
              label="模块宽度"
              value={parsePercent(style.width)}
              fallback={100}
              min={5}
              max={100}
              step={1}
              unit="%"
              presets={WIDTH_PRESETS}
              presetLabels={WIDTH_PRESET_LABELS}
              allowAuto
              autoLabel="自动"
              onChange={(next) => updateStyle({ width: percentToWidth(next) })}
              hint="宽度按页面内容区计算。图片、卡片与普通文字模块都可以使用这些常用宽度。"
            />
            <NumberSliderField
              label="不透明度"
              value={style.opacity === undefined ? undefined : Math.round(style.opacity * 100)}
              fallback={100}
              min={10}
              max={100}
              step={5}
              unit="%"
              presets={[30, 50, 70, 85, 100]}
              allowAuto
              autoLabel="默认"
              onChange={(next) => updateStyle({ opacity: next === undefined ? undefined : next / 100 })}
            />
          </div>

          <div className="space-y-3">
            <NumberSliderField
              label="内边距"
              value={style.padding}
              fallback={0}
              min={0}
              max={80}
              step={1}
              unit="px"
              presets={[0, 8, 12, 16, 24, 32, 48, 64]}
              allowAuto
              autoLabel="无"
              onChange={(padding) => updateStyle({ padding })}
            />
            <NumberSliderField
              label="圆角"
              value={style.borderRadius}
              fallback={8}
              min={0}
              max={999}
              step={1}
              unit="px"
              presets={[0, 4, 8, 12, 16, 24, 32, 999]}
              allowAuto
              autoLabel="跟随主题"
              onChange={(borderRadius) => updateStyle({ borderRadius })}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-[11px] text-[var(--muted)]">
              <input
                type="checkbox"
                checked={Boolean(style.italic)}
                onChange={(event) => updateStyle({ italic: event.target.checked })}
                className="accent-[var(--accent-strong)]"
              />
              斜体
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-[11px] text-[var(--muted)]">
              <input
                type="checkbox"
                checked={Boolean(style.uppercase)}
                onChange={(event) => updateStyle({ uppercase: event.target.checked })}
                className="accent-[var(--accent-strong)]"
              />
              大写
            </label>
          </div>

          {(block.type === "image-grid" || block.type === "stats") && (
            <div>
              <label className="field-label">列数</label>
              <select
                className="select"
                value={style.columns ?? (block.type === "stats" ? 3 : 2)}
                onChange={(event) => updateStyle({ columns: Number(event.target.value) })}
              >
                {[1, 2, 3, 4].map((columns) => (
                  <option key={columns} value={columns}>
                    {columns} 列
                  </option>
                ))}
              </select>
            </div>
          )}

          {isImageBlock && (
            <p className="text-[10px] leading-relaxed text-[var(--faint)]">
              图片比例可以在上方的「图片尺寸与取景」里选择；更换主题时，图片、裁剪与位置都会保留。
            </p>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onUpdate((draft) => {
                draft.style = {};
              });
              setOpenStyle(false);
            }}
          >
            重置模块样式
          </Button>
        </div>
      </details>

      {IMAGE_CROP_BLOCKS.has(block.type) && (
        <ImageCropDialog
          open={cropOpen}
          onClose={() => setCropOpen(false)}
          assetId={primaryAssetId}
          aspect={imageCropAspect}
          value={data.crop}
          onApply={setCrop}
          title={`裁剪 / 取景 — ${block.title || meta?.label || "图片"}`}
        />
      )}
    </div>
  );
}
