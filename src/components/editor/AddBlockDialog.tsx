"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import {
  AlignLeft,
  BarChart2,
  Calendar,
  Camera,
  Columns2,
  GalleryVertical,
  GitCommit,
  Grid2x2,
  Hash,
  Heading2,
  Heart,
  IdCard,
  Image as ImageIcon,
  LayoutGrid,
  ListOrdered,
  Mail,
  MessageCircle,
  Minus,
  Music2,
  PanelLeft,
  PenLine,
  Plus,
  Quote,
  Ribbon,
  Shapes,
  Sparkles,
  Stamp,
  Star,
  Sticker,
  Tag,
  Tags,
  Trophy,
  Type,
  type LucideProps,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { BLOCK_CATEGORIES, BLOCK_TYPES, type BlockCategory, type BlockTypeMeta } from "@/lib/blockCatalog";
import type { BlockType } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<string, ComponentType<LucideProps>> = {
  Type,
  Heading2,
  AlignLeft,
  Quote,
  Calendar,
  Hash,
  Tag,
  PenLine,
  Image: ImageIcon,
  Columns2,
  LayoutGrid,
  GalleryVertical,
  Camera,
  PanelLeft,
  IdCard,
  BarChart2,
  MessageCircle,
  Tags,
  GitCommit,
  Heart,
  Trophy,
  Star,
  Minus,
  Sticker,
  Grid2x2,
  Stamp,
  Ribbon,
  Sparkles,
  Shapes,
  Mail,
  ListOrdered,
  Music2,
  Plus,
};

interface AddBlockDialogProps {
  open: boolean;
  onClose: () => void;
  onAdd: (type: BlockType) => void;
}

export function AddBlockDialog({ open, onClose, onAdd }: AddBlockDialogProps) {
  const [category, setCategory] = useState<BlockCategory>("文字");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (open) {
      setSearch("");
      setCategory("文字");
    }
  }, [open]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (query) {
      return BLOCK_TYPES.filter((meta) =>
        [meta.label, meta.en, meta.description, meta.category]
          .join(" ")
          .toLowerCase()
          .includes(query),
      );
    }
    return BLOCK_TYPES.filter((meta) => meta.category === category);
  }, [category, search]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="添加内容模块"
      description="每个模块都可以随时修改、隐藏、复制和删除。"
    >
      <div className="flex flex-col gap-3">
        <div className="relative">
          <input
            className="input pl-9"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="搜索模块，例如：图片、问答、时间线…"
            data-autofocus
          />
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--faint)]">
            ⌕
          </span>
        </div>
        {!search.trim() && (
          <div className="flex flex-wrap gap-1.5">
            {BLOCK_CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCategory(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11.5px] font-medium transition",
                  category === item.id
                    ? "bg-[var(--ink)] text-[var(--surface)]"
                    : "bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]",
                )}
              >
                {item.label}
                <span className="font-mono text-[8px] opacity-60">{item.en}</span>
              </button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-[var(--line)] px-4 py-10 text-center text-[12px] text-[var(--muted)]">
            没有找到名为「{search}」的模块。
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {filtered.map((meta) => (
              <BlockOption key={meta.type} meta={meta} onAdd={onAdd} />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

function BlockOption({ meta, onAdd }: { meta: BlockTypeMeta; onAdd: (type: BlockType) => void }) {
  const Icon = ICONS[meta.icon] ?? Sparkles;
  return (
    <button
      type="button"
      onClick={() => onAdd(meta.type)}
      className="group flex flex-col items-start gap-2 rounded-[18px] border border-[var(--line-soft)] bg-[var(--surface)] p-3.5 text-left transition hover:-translate-y-0.5 hover:border-[var(--line-strong)] hover:bg-[var(--surface-2)] hover:shadow-soft"
    >
      <span className="flex w-full items-center justify-between">
        <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[var(--surface-2)] text-[var(--ink)] transition group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent-strong)]">
          <Icon className="h-4 w-4" />
        </span>
        <span className="font-mono text-[8px] uppercase tracking-wider text-[var(--faint)]">{meta.category}</span>
      </span>
      <span className="block">
        <span className="block text-[12.5px] font-semibold text-[var(--ink)]">{meta.label}</span>
        <span className="mt-0.5 block text-[10.5px] leading-relaxed text-[var(--muted)]">{meta.description}</span>
      </span>
    </button>
  );
}
