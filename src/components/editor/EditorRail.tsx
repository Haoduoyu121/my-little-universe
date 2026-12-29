"use client";

import { EyeOff, FileText, Plus, Sparkles } from "lucide-react";
import { BLOCK_META } from "@/lib/blockCatalog";
import { PAGE_KIND_LABELS } from "@/lib/kinds";
import type { ContentBlock, PageRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PagesRailProps {
  pages: PageRecord[];
  selectedPageId: string;
  blocks: ContentBlock[];
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
}

export function PagesRail({ pages, selectedPageId, blocks, onSelectPage, onAddPage }: PagesRailProps) {
  const sorted = pages.slice().sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-2 px-3 pb-2 pt-3">
        <span className="label">PAGES · {pages.length}</span>
        <button
          type="button"
          onClick={onAddPage}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--ink)] transition hover:bg-[var(--accent-soft)]"
          aria-label="添加页面"
          title="添加页面"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        {sorted.map((page, index) => {
          const count = blocks.filter((block) => block.pageId === page.id).length;
          const active = page.id === selectedPageId;
          return (
            <button
              key={page.id}
              type="button"
              onClick={() => onSelectPage(page.id)}
              className={cn(
                "group flex w-full items-start gap-2.5 rounded-[14px] px-2.5 py-2.5 text-left transition",
                active
                  ? "bg-[var(--ink)] text-[var(--surface)]"
                  : "text-[var(--ink)] hover:bg-[var(--surface-2)]",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 w-5 shrink-0 text-center font-mono text-[9px] tracking-wider",
                  active ? "text-[var(--surface)] opacity-60" : "text-[var(--faint)]",
                )}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[12px] font-semibold">{page.title || "未命名页面"}</span>
                  {page.isCover && (
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-wider",
                        active ? "bg-[var(--surface)] text-[var(--ink)]" : "bg-[var(--accent-soft)] text-[var(--accent-strong)]",
                      )}
                    >
                      cover
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "mt-1 flex items-center gap-1.5 text-[9.5px]",
                    active ? "opacity-65" : "text-[var(--faint)]",
                  )}
                >
                  {PAGE_KIND_LABELS[page.kind]} · {count} 个模块
                  {!page.visible && <EyeOff className="h-3 w-3" />}
                </span>
              </span>
            </button>
          );
        })}
        {pages.length === 0 && (
          <p className="px-2 py-6 text-center text-[11px] text-[var(--muted)]">还没有页面。</p>
        )}
      </div>
    </div>
  );
}

interface BlocksRailProps {
  blocks: ContentBlock[];
  selectedBlockId: string | null;
  onSelectBlock: (blockId: string) => void;
  onAddBlock: () => void;
}

export function BlocksRail({ blocks, selectedBlockId, onSelectBlock, onAddBlock }: BlocksRailProps) {
  const sorted = blocks.slice().sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  return (
    <div className="flex min-h-0 flex-1 flex-col border-t border-[var(--line-soft)]">
      <div className="flex items-center justify-between gap-2 px-3 pb-2 pt-3">
        <span className="label">MODULES · {blocks.length}</span>
        <button
          type="button"
          onClick={onAddBlock}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--ink)] transition hover:bg-[var(--accent-soft)]"
          aria-label="添加内容模块"
          title="添加内容模块"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        {sorted.map((block, index) => {
          const meta = BLOCK_META[block.type];
          const active = block.id === selectedBlockId;
          return (
            <button
              key={block.id}
              type="button"
              onClick={() => onSelectBlock(block.id)}
              className={cn(
                "flex w-full items-start gap-2.5 rounded-[13px] px-2.5 py-2 text-left transition",
                active
                  ? "bg-[var(--surface-2)] text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line)]"
                  : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 font-mono text-[8px] tracking-wider",
                  active ? "text-[var(--accent-strong)]" : "text-[var(--faint)]",
                )}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11.5px] font-medium">
                  {block.title || meta?.label || "模块"}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-wider text-[var(--faint)]">
                  {meta?.label ?? block.type}
                  {!block.visible && <EyeOff className="h-3 w-3" />}
                </span>
              </span>
            </button>
          );
        })}
        {blocks.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-2 py-7 text-center">
            <FileText className="h-5 w-5 text-[var(--faint)]" />
            <p className="text-[10.5px] leading-relaxed text-[var(--muted)]">
              这一页还没有模块。
              <br />
              从添加按钮开始。
            </p>
            <button
              type="button"
              onClick={onAddBlock}
              className="mt-1 inline-flex items-center gap-1 rounded-full border border-[var(--line)] px-2.5 py-1 text-[10px] font-medium text-[var(--ink)] transition hover:bg-[var(--surface-2)]"
            >
              <Sparkles className="h-3 w-3" /> 添加第一个模块
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
