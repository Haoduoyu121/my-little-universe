"use client";

import Link from "next/link";
import { Copy, Pencil, Trash2 } from "lucide-react";
import { ProjectThumb } from "./ProjectThumb";
import { IconButton } from "./ui/Button";
import { getKind } from "@/lib/kinds";
import { getTheme } from "@/lib/themes";
import type { Project } from "@/lib/types";
import { studioHref } from "@/lib/routes";
import { formatRelativeTime } from "@/lib/utils";

interface ProjectCardProps {
  project: Project;
  showActions?: boolean;
  height?: number;
  onEdit?: (project: Project) => void;
  onDuplicate?: (project: Project) => void;
  onDelete?: (project: Project) => void;
}

export function ProjectCard({
  project,
  showActions = false,
  height = 320,
  onEdit,
  onDuplicate,
  onDelete,
}: ProjectCardProps) {
  const kind = getKind(project.projectKind);
  const theme = getTheme(project.themeId);
  const description = project.description?.trim() || kind.short;

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-[26px] border border-[var(--line)] bg-[var(--surface)] shadow-[0_20px_55px_-42px_var(--shadow-color)] transition duration-300 hover:-translate-y-1 hover:shadow-soft">
      <div className="p-2.5 pb-0">
        <Link
          href={studioHref(project.id)}
          className="block overflow-hidden rounded-[20px] focus-visible:outline-offset-4"
          aria-label={`打开作品：${project.title}`}
        >
          <ProjectThumb
            project={project}
            height={height}
            showCoverBadge={Boolean(project.coverAssetId)}
            className="transition duration-500 group-hover:scale-[1.015]"
          />
        </Link>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 px-4 pb-4 pt-4 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="chip py-1 text-[10px]">{kind.name}</span>
          <span className="truncate font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--faint)]">
            {theme.nameEn}
          </span>
          <span className="ml-auto shrink-0 text-[10.5px] text-[var(--faint)]">
            {formatRelativeTime(project.updatedAt)}
          </span>
        </div>
        <Link href={studioHref(project.id)} className="focus-visible:outline-offset-2">
          <h3 className="line-clamp-2 font-display text-[22px] font-semibold leading-[1.16] tracking-tight text-[var(--ink)] decoration-[var(--accent)] decoration-2 underline-offset-4 group-hover:underline">
            {project.title}
          </h3>
        </Link>
        <p className="line-clamp-2 text-[12px] leading-relaxed text-[var(--muted)]">{description}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <Link
            href={studioHref(project.id)}
            className="text-[12px] font-semibold text-[var(--ink)] underline decoration-[var(--line-strong)] underline-offset-4 transition hover:decoration-[var(--ink)]"
          >
            继续创作 <span className="ml-0.5">→</span>
          </Link>
          {showActions && (
            <div className="flex items-center gap-0.5">
              <IconButton
                label="编辑作品资料"
                onClick={() => onEdit?.(project)}
                className="h-8 w-8"
              >
                <Pencil className="h-3.5 w-3.5" />
              </IconButton>
              <IconButton
                label="复制作品"
                onClick={() => onDuplicate?.(project)}
                className="h-8 w-8"
              >
                <Copy className="h-3.5 w-3.5" />
              </IconButton>
              <IconButton
                label="删除作品"
                onClick={() => onDelete?.(project)}
                className="h-8 w-8 hover:text-[var(--danger)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </IconButton>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
