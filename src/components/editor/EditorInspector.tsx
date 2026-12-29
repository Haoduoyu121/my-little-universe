"use client";

import { Boxes, FileText, Palette } from "lucide-react";
import { BlockInspector } from "@/components/editor/BlockInspector";
import { PageInspector } from "@/components/editor/PageInspector";
import { daysTogether, parseDateOnly } from "@/lib/dates";
import type { BlockItem, ContentBlock, PageRecord, ProjectBundle } from "@/lib/types";
import { cn } from "@/lib/utils";

function autoStatsFor(bundle: ProjectBundle, block: ContentBlock): BlockItem[] {
  const year = Number(bundle.document.meta.year) || new Date().getFullYear();
  const imageIds = new Set<string>();
  const imageBlocks = new Set([
    "single-image",
    "image-duo",
    "image-grid",
    "image-album",
    "polaroid",
    "image-text",
    "timeline-event",
    "pattern",
    "custom",
  ]);
  let events = 0;
  let characters = 0;
  const addText = (value: unknown) => {
    if (typeof value === "string") characters += value.replace(/\s+/g, "").length;
  };
  for (const item of bundle.blocks) {
    if (!item.visible) continue;
    if (item.type === "timeline-event") {
      const date = parseDateOnly(String(item.data.date ?? ""));
      if (date && date.getUTCFullYear() === year) events += 1;
    }
    if (imageBlocks.has(item.type) && typeof item.data.assetId === "string") {
      imageIds.add(item.data.assetId);
    }
    if (Array.isArray(item.data.items)) {
      for (const entry of item.data.items) {
        if (!entry || typeof entry !== "object") continue;
        const record = entry as Record<string, unknown>;
        if (imageBlocks.has(item.type) && typeof record.assetId === "string") {
          imageIds.add(record.assetId);
        }
        addText(record.text);
        addText(record.description);
        addText(record.caption);
        addText(record.note);
        addText(record.question);
        addText(record.answer);
        addText(record.answerA);
        addText(record.answerB);
      }
    }
    for (const key of ["text", "secondary", "caption", "description", "note", "question", "answer", "salutation", "signature"] as const) {
      addText(item.data[key]);
    }
  }
  const anniversaries = Array.isArray(bundle.document.meta.anniversaries)
    ? bundle.document.meta.anniversaries
    : [];
  const dates = anniversaries
    .map((item) => parseDateOnly(item.date))
    .filter((date): date is Date => Boolean(date))
    .sort((a, b) => a.getTime() - b.getTime());
  const earliest = dates[0];
  const days = earliest
    ? daysTogether(
        `${earliest.getUTCFullYear()}-${String(earliest.getUTCMonth() + 1).padStart(2, "0")}-${String(earliest.getUTCDate()).padStart(2, "0")}`,
      )
    : null;
  const stats = {
    days: days === null ? "—" : String(days),
    events: String(events),
    images: String(imageIds.size),
    characters: characters.toLocaleString("en-US"),
    anniversaries: String(anniversaries.length),
  };
  const existing = Array.isArray(block.data.items) ? block.data.items : [];
  return existing.map((item) => {
    const label = String(item.label ?? "");
    let value = item.value ?? "";
    if (/相伴|天数/.test(label)) value = stats.days;
    else if (/事件/.test(label)) value = stats.events;
    else if (/梦图|图片|照片/.test(label)) value = stats.images;
    else if (/文字/.test(label)) value = stats.characters;
    else if (/纪念日/.test(label)) value = stats.anniversaries;
    return { ...item, value };
  });
}

export type InspectorTab = "content" | "page";

interface EditorInspectorProps {
  bundle: ProjectBundle;
  page: PageRecord;
  selectedBlock: ContentBlock | null;
  tab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  onUpdateBlock: (blockId: string, updater: (block: ContentBlock) => void) => void;
  onDuplicateBlock: (block: ContentBlock) => void;
  onDeleteBlock: (block: ContentBlock) => void;
  onMoveBlock: (block: ContentBlock, direction: -1 | 1) => void;
  onToggleBlockVisible: (block: ContentBlock) => void;
  onUpdatePage: (pageId: string, updater: (page: PageRecord) => void) => void;
  onSetCover: (pageId: string, isCover: boolean) => void;
  onDuplicatePage: (pageId: string) => void;
  onRequestDeletePage: (pageId: string) => void;
  onMovePage: (pageId: string, direction: -1 | 1) => void;
}

export function EditorInspector({
  bundle,
  page,
  selectedBlock,
  tab,
  onTabChange,
  onUpdateBlock,
  onDuplicateBlock,
  onDeleteBlock,
  onMoveBlock,
  onToggleBlockVisible,
  onUpdatePage,
  onSetCover,
  onDuplicatePage,
  onRequestDeletePage,
  onMovePage,
}: EditorInspectorProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-1 border-b border-[var(--line-soft)] px-3 py-2">
        <button
          type="button"
          onClick={() => onTabChange("content")}
          className={cn("inspector-tab", tab === "content" && "is-active")}
        >
          <Boxes className="h-3.5 w-3.5" />
          内容模块
        </button>
        <button
          type="button"
          onClick={() => onTabChange("page")}
          className={cn("inspector-tab", tab === "page" && "is-active")}
        >
          <FileText className="h-3.5 w-3.5" />
          页面设置
        </button>
        <span className="ml-auto hidden items-center gap-1 font-mono text-[8px] uppercase tracking-wider text-[var(--faint)] xl:inline-flex">
          <Palette className="h-3 w-3" /> {bundle.project.projectKind}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3.5">
        {tab === "content" ? (
          selectedBlock ? (
            <BlockInspector
              key={selectedBlock.id}
              block={selectedBlock}
              page={page}
              document={bundle.document}
              themeId={bundle.document.themeId}
              onUpdate={(updater) => onUpdateBlock(selectedBlock.id, updater)}
              onDuplicate={() => onDuplicateBlock(selectedBlock)}
              onDelete={() => onDeleteBlock(selectedBlock)}
              onMove={(direction) => onMoveBlock(selectedBlock, direction)}
              onToggleVisible={() => onToggleBlockVisible(selectedBlock)}
              onAutoFillStats={
                selectedBlock.type === "stats"
                  ? () => {
                      const items = autoStatsFor(bundle, selectedBlock);
                      onUpdateBlock(selectedBlock.id, (draft) => {
                        draft.data.items = items;
                      });
                    }
                  : undefined
              }
            />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[var(--line-strong)] bg-[var(--surface-2)] px-5 py-10 text-center">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--accent-strong)]">
                <Boxes className="h-5 w-5" />
              </span>
              <p className="text-[12.5px] font-semibold text-[var(--ink)]">还没有选中模块</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--muted)]">
                在页面上点击任意内容，或从左侧模块列表里选择。
              </p>
              <button
                type="button"
                onClick={() => onTabChange("page")}
                className="mt-4 rounded-full bg-[var(--ink)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--surface)]"
              >
                打开页面设置
              </button>
            </div>
          )
        ) : (
          <PageInspector
            page={page}
            document={bundle.document}
            themeId={bundle.document.themeId}
            onUpdate={(updater) => onUpdatePage(page.id, updater)}
            onSetCover={(isCover) => onSetCover(page.id, isCover)}
            onDuplicate={() => onDuplicatePage(page.id)}
            onDelete={() => onRequestDeletePage(page.id)}
            onMove={(direction) => onMovePage(page.id, direction)}
          />
        )}
      </div>
    </div>
  );
}
