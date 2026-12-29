"use client";

import { useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { ContentBlock, DocumentRecord, PageRecord } from "@/lib/types";
import type { ThemeDefinition } from "@/lib/themes";
import { getTheme, resolveFont } from "@/lib/themes";
import { useAsset } from "@/hooks/useAsset";
import { cn } from "@/lib/utils";
import { BlockRenderer } from "./BlockRenderer";
import { TimelineEvents } from "./TimelineEvents";

type CSSVars = CSSProperties & Record<`--${string}`, string | number>;

export interface PublicationPageProps {
  page: PageRecord;
  blocks: ContentBlock[];
  allPages: PageRecord[];
  document: DocumentRecord;
  theme?: ThemeDefinition;
  editing?: boolean;
  selectedBlockId?: string | null;
  onSelectBlock?: (blockId: string | null, options?: { openMobile?: boolean }) => void;
  onFreeBlockMove?: (blockId: string, x: number, y: number) => void;
  showPageNumbers?: boolean;
  className?: string;
  style?: CSSProperties;
}

interface TimelineGroup {
  type: "timeline";
  blocks: ContentBlock[];
}

interface BlocksGroup {
  type: "blocks";
  block: ContentBlock;
}

function groupPageBlocks(blocks: ContentBlock[]): Array<TimelineGroup | BlocksGroup> {
  const groups: Array<TimelineGroup | BlocksGroup> = [];
  let timelineGroup: TimelineGroup | null = null;
  for (const block of blocks) {
    if (block.type === "timeline-event") {
      if (!timelineGroup) {
        timelineGroup = { type: "timeline", blocks: [] };
        groups.push(timelineGroup);
      }
      timelineGroup.blocks.push(block);
    } else {
      timelineGroup = null;
      groups.push({ type: "blocks", block });
    }
  }
  return groups;
}

export function PublicationPage({
  page,
  blocks,
  allPages,
  document,
  theme,
  editing = false,
  selectedBlockId,
  onSelectBlock,
  onFreeBlockMove,
  showPageNumbers = true,
  className,
  style,
}: PublicationPageProps) {
  const freeLayerRef = useRef<HTMLDivElement>(null);
  const resolvedTheme = theme ?? getTheme(document.themeId);
  const pageStyle = page.style ?? {};
  const visiblePages = allPages
    .filter((item) => item.visible)
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  const visibleIndex = visiblePages.findIndex((item) => item.id === page.id);
  const pageNumber = visibleIndex >= 0 ? visibleIndex + 1 : allPages.findIndex((item) => item.id === page.id) + 1;
  const background = useAsset(pageStyle.backgroundAssetId);

  const visibleBlocks = blocks
    .filter((block) => block.pageId === page.id && block.visible)
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  const freeBlocks = visibleBlocks.filter((block) => block.style?.positionMode === "free");
  const flowBlocks = visibleBlocks.filter((block) => block.style?.positionMode !== "free");

  const width = Math.min(1100, Math.max(480, Math.round(pageStyle.pageWidth ?? 760)));
  const minHeight = Math.min(2600, Math.max(600, Math.round(pageStyle.minHeight ?? 980)));
  const padding = Math.min(140, Math.max(24, Math.round(pageStyle.padding ?? 64)));
  const gap = Math.min(60, Math.max(4, Math.round(pageStyle.gap ?? 22)));
  const radius = Math.min(48, Math.max(0, Math.round(pageStyle.radius ?? 6)));

  const pageFont = pageStyle.fontFamily && pageStyle.fontFamily !== "theme"
    ? resolveFont(pageStyle.fontFamily, resolvedTheme)
    : null;

  const articleVars: CSSVars = {
    "--pub-width": `${width}px`,
    "--pub-pad": `${padding}px`,
    "--pub-gap": `${gap}px`,
    "--pub-radius": `${radius}px`,
    "--pub-paper": pageStyle.background || resolvedTheme.palette.paper,
    "--pub-paper-alt": resolvedTheme.palette.paperAlt,
    "--pub-ink": pageStyle.textColor || resolvedTheme.palette.ink,
    "--pub-heading": pageStyle.titleColor || pageStyle.textColor || resolvedTheme.palette.ink,
    "--pub-muted": resolvedTheme.palette.muted,
    "--pub-accent": pageStyle.accentColor || resolvedTheme.palette.accent,
    "--pub-accent2": resolvedTheme.palette.accent2,
    "--pub-soft": resolvedTheme.palette.soft,
    "--pub-border": resolvedTheme.palette.border,
    "--pub-highlight": resolvedTheme.palette.highlight,
    "--pub-display": pageFont || resolvedTheme.fonts.display,
    "--pub-body": pageFont || resolvedTheme.fonts.body,
    "--pub-hand": resolvedTheme.fonts.hand,
    "--pub-mono": resolvedTheme.fonts.mono,
    "--pub-shadow": pageStyle.shadow === false ? "none" : "0 34px 90px -54px rgba(48, 30, 15, 0.55)",
  };

  const isCover = page.isCover || page.kind === "cover";
  const stationery = pageStyle.stationery;
  const groups = groupPageBlocks(flowBlocks);
  const year = document.meta?.year;
  const themeLabel = resolvedTheme.label;

  const beginFreeDrag = (event: ReactPointerEvent<HTMLElement>, block: ContentBlock) => {
    if (!editing || !onFreeBlockMove || event.button !== 0) return;
    const handle = event.currentTarget;
    const blockElement = handle.closest<HTMLElement>("[data-block-id]");
    const layer = freeLayerRef.current;
    if (!blockElement || !layer) return;
    event.stopPropagation();
    const layerRect = layer.getBoundingClientRect();
    const startClientX = event.clientX;
    const startClientY = event.clientY;
    const startX = block.style?.freeX ?? 0;
    const startY = block.style?.freeY ?? 0;
    let finalX = startX;
    let finalY = startY;
    let moved = false;

    const clampFree = (value: number) => Math.min(120, Math.max(-20, value));
    const onMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== event.pointerId) return;
      const dx = ((moveEvent.clientX - startClientX) / Math.max(1, layerRect.width)) * 100;
      const dy = ((moveEvent.clientY - startClientY) / Math.max(1, layerRect.height)) * 100;
      if (!moved) {
        if (Math.abs(dx) < 0.4 && Math.abs(dy) < 0.4) return;
        moved = true;
      }
      moveEvent.preventDefault();
      finalX = clampFree(startX + dx);
      finalY = clampFree(startY + dy);
      blockElement.style.left = `${finalX}%`;
      blockElement.style.top = `${finalY}%`;
    };
    const finish = (endEvent: PointerEvent, cancelled: boolean) => {
      if (endEvent.pointerId !== event.pointerId) return;
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onUp);
      handle.removeEventListener("pointercancel", onCancel);
      try {
        handle.releasePointerCapture(event.pointerId);
      } catch {
        // Pointer capture may already be released by the browser.
      }
      if (!cancelled && moved) {
        onFreeBlockMove(block.id, Math.round(finalX * 100) / 100, Math.round(finalY * 100) / 100);
        // Swallow the synthetic click that follows the drag. It should select
        // the moved block without immediately covering the canvas with the
        // mobile editor sheet.
        const swallowClick = (clickEvent: MouseEvent) => {
          clickEvent.preventDefault();
          clickEvent.stopPropagation();
        };
        blockElement.addEventListener("click", swallowClick, true);
        window.setTimeout(
          () => blockElement.removeEventListener("click", swallowClick, true),
          80,
        );
        onSelectBlock?.(block.id, { openMobile: false });
      }
    };
    const onUp = (endEvent: PointerEvent) => finish(endEvent, false);
    const onCancel = (endEvent: PointerEvent) => finish(endEvent, true);
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onUp);
    handle.addEventListener("pointercancel", onCancel);
    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      // Old browsers may not support pointer capture; listeners still work.
    }
  };

  return (
    <div className="pub-page-outer" style={style}>
      <article
        className={cn(
          "pub-page",
          `pub-theme-${resolvedTheme.id}`,
          `pub-kind-${page.kind}`,
          isCover && "is-cover",
          editing && "is-editing",
          className,
        )}
        style={{
          ...articleVars,
          minHeight: `${minHeight}px`,
          textAlign: pageStyle.align || undefined,
          border: pageStyle.border || undefined,
        }}
        data-page-id={page.id}
        data-page-number={pageNumber}
        data-stationery={stationery || undefined}
        onClick={() => {
          if (editing) onSelectBlock?.(null);
        }}
      >
        {background.url && (
          <div
            className="pub-bg-layer"
            style={{
              backgroundImage: `linear-gradient(rgba(255, 252, 245, 0.24), rgba(255, 252, 245, 0.24)), url("${background.url}")`,
            }}
          />
        )}
        {pageStyle.backgroundAssetId && background.loading && (
          <div className="pub-bg-layer asset-skeleton" style={{ opacity: 0.45 }} />
        )}

        <div className="pub-decor" aria-hidden="true">
          <span className="deco-tape-tl">FILE · {year ?? themeLabel}</span>
          <span className="deco-tape-br" />
          <span className="deco-stamp">
            <strong>{year ?? "✦"}</strong>
            <span>{themeLabel}</span>
          </span>
          <span className="deco-star">✦</span>
          <span className="deco-heart">♡</span>
          <span className="deco-line" />
          <span className="deco-flower deco-flower-tl">✿</span>
          <span className="deco-flower deco-flower-br">✿</span>
        </div>

        <div className="pub-inner">
          {groups.length === 0 && freeBlocks.length === 0 && (
            <div className="pub-empty">
              <span className="pub-empty-star">✦</span>
              <span>{editing ? "这一页还是空的 · 从右侧添加内容模块" : "A page waiting for its story."}</span>
            </div>
          )}

          {groups.map((group) => {
            if (group.type === "timeline") {
              return (
                <TimelineEvents
                  key={group.blocks[0]?.id ?? "timeline"}
                  events={group.blocks}
                  mode={pageStyle.timelineMode || "vertical"}
                  theme={resolvedTheme}
                  editing={editing}
                  selectedBlockId={selectedBlockId}
                  onSelectBlock={(id) => onSelectBlock?.(id)}
                />
              );
            }
            const block = group.block;
            return (
              <BlockRenderer
                key={block.id}
                block={block}
                theme={resolvedTheme}
                meta={document.meta ?? {}}
                allPages={allPages}
                page={page}
                editing={editing}
                showPageNumbers={showPageNumbers}
                selected={selectedBlockId === block.id}
                onSelect={() => onSelectBlock?.(block.id)}
              />
            );
          })}
        </div>

        {freeBlocks.length > 0 && (
          <div className="pub-free-layer" ref={freeLayerRef}>
            {freeBlocks.map((block) => (
              <BlockRenderer
                key={block.id}
                block={block}
                theme={resolvedTheme}
                meta={document.meta ?? {}}
                allPages={allPages}
                page={page}
                editing={editing}
                showPageNumbers={showPageNumbers}
                selected={selectedBlockId === block.id}
                onSelect={() => onSelectBlock?.(block.id)}
                free
                onFreePointerDown={(event) => beginFreeDrag(event, block)}
              />
            ))}
          </div>
        )}

        <div className="pub-folio">
          <span className="pub-folio-title">
            {resolvedTheme.label} · {page.title}
          </span>
          <span>{showPageNumbers ? String(pageNumber).padStart(2, "0") : ""}</span>
        </div>
      </article>
    </div>
  );
}
