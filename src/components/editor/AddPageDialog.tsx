"use client";

import type { ComponentType } from "react";
import {
  BookOpen,
  GalleryVertical,
  GitCommitVertical,
  ListOrdered,
  Mail,
  Sparkles,
  type LucideProps,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import type { PageKind } from "@/lib/types";

interface Option {
  type: PageKind;
  label: string;
  en: string;
  description: string;
  icon: ComponentType<LucideProps>;
}

const OPTIONS: Option[] = [
  {
    type: "content",
    label: "空白内容页",
    en: "Blank page",
    description: "从空白开始，添加标题和正文。",
    icon: BookOpen,
  },
  {
    type: "cover",
    label: "封面页",
    en: "Cover",
    description: "带主视觉与封面排版的新封面。",
    icon: Sparkles,
  },
  {
    type: "letter",
    label: "信件页",
    en: "Letter",
    description: "称呼、正文、落款与日期，使用横线信纸。",
    icon: Mail,
  },
  {
    type: "timeline",
    label: "时间线页",
    en: "Timeline",
    description: "包含一个新事件的垂直时间线页面。",
    icon: GitCommitVertical,
  },
  {
    type: "gallery",
    label: "相册页",
    en: "Gallery",
    description: "图片网格，适合收集照片与梦图。",
    icon: GalleryVertical,
  },
  {
    type: "index",
    label: "目录页",
    en: "Contents",
    description: "自动生成这本作品的页面目录。",
    icon: ListOrdered,
  },
  {
    type: "closing",
    label: "结尾页",
    en: "Closing",
    description: "写给结尾的话，与未完待续的星屑。",
    icon: BookOpen,
  },
];

interface AddPageDialogProps {
  open: boolean;
  onClose: () => void;
  onAdd: (pageType: PageKind) => void;
}

export function AddPageDialog({ open, onClose, onAdd }: AddPageDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="添加新页面"
      description="页面会插入到当前页面之后。之后可以重命名、排序、隐藏或删除。"
    >
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          return (
            <button
              key={option.type}
              type="button"
              onClick={() => onAdd(option.type)}
              className="group flex flex-col items-start gap-2 rounded-[19px] border border-[var(--line-soft)] bg-[var(--surface)] p-4 text-left transition hover:-translate-y-0.5 hover:border-[var(--line-strong)] hover:bg-[var(--surface-2)] hover:shadow-soft"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-[var(--surface-2)] text-[var(--ink)] transition group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent-strong)]">
                <Icon className="h-4 w-4" />
              </span>
              <span className="block">
                <span className="block text-[13px] font-semibold text-[var(--ink)]">{option.label}</span>
                <span className="mt-0.5 block font-mono text-[8px] uppercase tracking-wider text-[var(--faint)]">
                  {option.en}
                </span>
                <span className="mt-1.5 block text-[10.5px] leading-relaxed text-[var(--muted)]">
                  {option.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
