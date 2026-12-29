"use client";

import { useId } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  BookMarked,
  Copy,
  Eye,
  EyeOff,
  Trash2,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/Button";
import { ColorField, MediaField, SwitchRow } from "@/components/editor/EditorFields";
import { NumberSliderField } from "@/components/editor/NumberSliderField";
import { db } from "@/lib/db";
import { getTheme } from "@/lib/themes";
import { BLOCK_FONT_OPTIONS } from "@/lib/themes";
import { PAGE_KIND_LABELS } from "@/lib/kinds";
import type { AssetRecord, DocumentRecord, PageRecord, PageStyle, ThemeId } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PageInspectorProps {
  page: PageRecord;
  document: DocumentRecord;
  themeId: ThemeId;
  onUpdate: (updater: (page: PageRecord) => void) => void;
  onSetCover: (isCover: boolean) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (direction: -1 | 1) => void;
}

function FontSelect({
  value,
  onChange,
  fonts,
}: {
  value?: string;
  onChange: (value: string) => void;
  fonts: AssetRecord[];
}) {
  return (
    <div>
      <label className="field-label">页面字体</label>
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
      <p className="field-hint">会同时应用到这一页的标题与正文。单个模块的字体可以在模块样式里单独修改。</p>
    </div>
  );
}

export function PageInspector({
  page,
  themeId,
  onUpdate,
  onSetCover,
  onDuplicate,
  onDelete,
  onMove,
}: PageInspectorProps) {
  const theme = getTheme(themeId);
  const fonts = useLiveQuery(() => db.assets.where("type").equals("font").toArray(), []) ?? [];
  const style = page.style ?? {};
  const titleFieldId = `page-title-${useId()}`;

  const updateStyle = (patch: Partial<PageStyle>) => {
    onUpdate((draft) => {
      draft.style = { ...draft.style, ...patch };
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="label mb-1">PAGE SETTINGS</p>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-[22px] font-semibold leading-tight text-[var(--ink)]">
              页面设置
            </h3>
            <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-[var(--faint)]">
              {PAGE_KIND_LABELS[page.kind]} · {page.isCover ? "COVER" : "INNER PAGE"}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap justify-end gap-0.5">
            <IconButton label={page.visible ? "隐藏页面" : "显示页面"} className="h-8 w-8" onClick={() => onUpdate((draft) => { draft.visible = !draft.visible; })}>
              {page.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </IconButton>
            <IconButton label="上移页面" className="h-8 w-8" onClick={() => onMove(-1)}>
              <ArrowUp className="h-3.5 w-3.5" />
            </IconButton>
            <IconButton label="下移页面" className="h-8 w-8" onClick={() => onMove(1)}>
              <ArrowDown className="h-3.5 w-3.5" />
            </IconButton>
            <IconButton label="复制页面" className="h-8 w-8" onClick={onDuplicate}>
              <Copy className="h-3.5 w-3.5" />
            </IconButton>
            <IconButton label="删除页面" className="h-8 w-8 hover:text-[var(--danger)]" onClick={onDelete}>
              <Trash2 className="h-3.5 w-3.5" />
            </IconButton>
          </div>
        </div>
      </div>

      {!page.visible && (
        <div className="rounded-[14px] border border-dashed border-[var(--line-strong)] bg-[var(--surface-2)] px-3 py-2 text-[11px] leading-relaxed text-[var(--muted)]">
          这一页目前是隐藏的。它不会被导出或显示在预览中，但仍然保留在编辑器里。
        </div>
      )}

      <div>
        <label className="field-label" htmlFor={titleFieldId}>
          页面名称
        </label>
        <input
          id={titleFieldId}
          className="input"
          value={page.title}
          onChange={(event) =>
            onUpdate((draft) => {
              draft.title = event.target.value;
            })
          }
          maxLength={80}
          placeholder="例如 ABOUT ME"
        />
        <p className="field-hint">页面名称会显示在目录页、页面底部与左侧列表中。</p>
      </div>

      <div className="rounded-[16px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[12px] font-medium">作为封面</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-[var(--muted)]">
              封面会隐藏页码与页脚，并在目录中单独处理。
            </p>
          </div>
          <Button
            size="sm"
            variant={page.isCover ? "primary" : "secondary"}
            icon={<BookMarked className="h-3.5 w-3.5" />}
            onClick={() => onSetCover(!page.isCover)}
          >
            {page.isCover ? "封面" : "设为封面"}
          </Button>
        </div>
      </div>

      <details className="inspector-details" open>
        <summary>
          <span>纸张与颜色</span>
          <span className="font-mono text-[9px] font-normal uppercase tracking-wider text-[var(--faint)]">
            paper · ink · accent
          </span>
        </summary>
        <div className="space-y-3 pt-3">
          <div>
            <label className="field-label">页面背景色</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                className="input-color"
                value={/^#[0-9a-fA-F]{6}$/.test(style.background ?? "") ? (style.background as string) : theme.palette.paper}
                onChange={(event) => updateStyle({ background: event.target.value })}
              />
              <input
                className="input input-sm min-w-0 flex-1 font-mono"
                value={style.background ?? ""}
                onChange={(event) => updateStyle({ background: event.target.value || undefined })}
                placeholder={theme.palette.paper}
              />
              {style.background && (
                <IconButton label="清除背景色" className="h-8 w-8" onClick={() => updateStyle({ background: undefined })}>
                  <span className="text-[16px] leading-none">×</span>
                </IconButton>
              )}
            </div>
            <p className="field-hint">留空时跟随当前视觉主题的纸张颜色。</p>
          </div>

          <MediaField
            kind="image"
            label="背景图片"
            assetId={style.backgroundAssetId}
            onChange={(backgroundAssetId) => updateStyle({ backgroundAssetId })}
            emptyLabel="选择一张背景图片"
          />

          <FontSelect value={style.fontFamily} onChange={(fontFamily) => updateStyle({ fontFamily })} fonts={fonts} />

          <ColorField
            label="标题颜色"
            value={style.titleColor}
            onChange={(titleColor) => updateStyle({ titleColor: titleColor || undefined })}
            fallback={theme.palette.ink}
          />
          <ColorField
            label="正文颜色"
            value={style.textColor}
            onChange={(textColor) => updateStyle({ textColor: textColor || undefined })}
            fallback={theme.palette.ink}
          />
          <ColorField
            label="强调色"
            value={style.accentColor}
            onChange={(accentColor) => updateStyle({ accentColor: accentColor || undefined })}
            fallback={theme.palette.accent}
          />
        </div>
      </details>

      <details className="inspector-details">
        <summary>
          <span>版式与尺寸</span>
          <span className="font-mono text-[9px] font-normal uppercase tracking-wider text-[var(--faint)]">
            width · spacing
          </span>
        </summary>
        <div className="space-y-3 pt-3">
          <div>
            <label className="field-label">对齐</label>
            <div className="segmented">
              {[
                { value: "left", icon: AlignLeft, label: "左对齐" },
                { value: "center", icon: AlignCenter, label: "居中" },
                { value: "right", icon: AlignRight, label: "右对齐" },
              ].map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.value}
                    type="button"
                    className={cn((style.align ?? "left") === option.value && "is-active")}
                    aria-label={option.label}
                    onClick={() => updateStyle({ align: option.value as "left" | "center" | "right" })}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
            <p className="field-hint">作为页面的默认对齐方式，单个模块仍可单独设置。</p>
          </div>
          <NumberSliderField
            label="页面宽度"
            value={style.pageWidth ?? 760}
            min={560}
            max={1000}
            step={10}
            unit="px"
            presets={[620, 680, 720, 760, 820, 900, 980]}
            onChange={(pageWidth) => updateStyle({ pageWidth: pageWidth ?? 760 })}
            hint="标准页面是 760px。加宽页面适合排版型作品，导出时会自动按比例缩放。"
          />
          <NumberSliderField
            label="内边距"
            value={style.padding ?? 64}
            min={24}
            max={140}
            step={2}
            unit="px"
            presets={[32, 48, 64, 80, 100, 120]}
            onChange={(padding) => updateStyle({ padding: padding ?? 64 })}
          />
          <NumberSliderField
            label="模块间距"
            value={style.gap ?? 22}
            min={4}
            max={60}
            step={1}
            unit="px"
            presets={[8, 12, 18, 22, 28, 36, 48]}
            onChange={(gap) => updateStyle({ gap: gap ?? 22 })}
          />
          <NumberSliderField
            label="页面圆角"
            value={style.radius ?? 6}
            min={0}
            max={48}
            step={1}
            unit="px"
            presets={[0, 4, 6, 12, 18, 24, 32, 48]}
            onChange={(radius) => updateStyle({ radius: radius ?? 6 })}
          />
          <NumberSliderField
            label="页面最小高度"
            value={style.minHeight ?? 980}
            min={600}
            max={2600}
            step={20}
            unit="px"
            presets={[800, 980, 1100, 1200, 1400, 1600, 1920, 2200]}
            onChange={(minHeight) => updateStyle({ minHeight: minHeight ?? 980 })}
            hint="自由定位的图片需要更多空间时，可以把页面调高；导出与预览会使用这个高度。"
          />
          <SwitchRow
            checked={style.shadow !== false}
            onChange={(shadow) => updateStyle({ shadow })}
            label="页面阴影"
            description="导出图片时阴影不会包含在页面中，但会保留在预览里。"
          />
          <div>
            <label className="field-label">页面边框（CSS，可选）</label>
            <input
              className="input input-sm font-mono"
              value={style.border ?? ""}
              onChange={(event) => updateStyle({ border: event.target.value || undefined })}
              placeholder="例如 1px solid #d5bf9e"
            />
          </div>
        </div>
      </details>

      <details className="inspector-details" open={page.kind === "timeline"}>
        <summary>
          <span>特殊纸张与时间线</span>
          <span className="font-mono text-[9px] font-normal uppercase tracking-wider text-[var(--faint)]">
            stationery
          </span>
        </summary>
        <div className="space-y-3 pt-3">
          <div>
            <label className="field-label">信纸样式</label>
            <select
              className="select"
              value={style.stationery ?? ""}
              onChange={(event) => updateStyle({ stationery: (event.target.value || undefined) as PageStyle["stationery"] })}
            >
              <option value="">跟随主题</option>
              <option value="solid">纯色纸</option>
              <option value="lined">横线纸</option>
              <option value="grid">方格纸</option>
              <option value="vintage">复古信纸</option>
              <option value="handwritten">手写风</option>
              <option value="stamp">邮票风格</option>
            </select>
            <p className="field-hint">最适合信件页。也可以应用在其他页面上作为装饰。</p>
          </div>
          <div>
            <label className="field-label">时间线展示形式</label>
            <select
              className="select"
              value={style.timelineMode ?? "vertical"}
              onChange={(event) => updateStyle({ timelineMode: event.target.value as PageStyle["timelineMode"] })}
            >
              <option value="vertical">垂直时间线</option>
              <option value="horizontal">横向时间线</option>
              <option value="calendar">日历形式</option>
              <option value="masonry">图片瀑布流</option>
            </select>
            <p className="field-hint">
              只要页面上有「时间线事件」模块，这个选项就会生效。切换只改变排布方式，不会丢失任何事件。
            </p>
          </div>
        </div>
      </details>

      <div className="rounded-[16px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-3 text-[10.5px] leading-relaxed text-[var(--muted)]">
        当前作品主题：<span className="font-medium text-[var(--ink)]">{theme.name}</span>。
        主题会在整本作品范围内起作用；这里的纸张、字体与颜色只覆盖这一页。
      </div>
    </div>
  );
}
