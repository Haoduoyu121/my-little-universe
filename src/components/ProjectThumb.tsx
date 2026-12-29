"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { getTheme } from "@/lib/themes";
import type { ContentBlock, DocumentRecord, PageRecord, Project, ProjectKind, ThemeId } from "@/lib/types";
import { PublicationPage } from "@/components/publication/PublicationPage";
import { AssetImage } from "@/components/publication/AssetImage";
import { cn } from "@/lib/utils";

interface ProjectThumbProps {
  project: Pick<Project, "id" | "projectKind" | "themeId" | "coverAssetId" | "variant" | "title" | "description">;
  height?: number;
  className?: string;
  showCoverBadge?: boolean;
}

interface ThumbData {
  document: DocumentRecord;
  pages: PageRecord[];
  page: PageRecord;
  blocks: ContentBlock[];
}

/**
 * Live miniature of a project's first visible page. This is real IndexedDB
 * content, scaled to fit the card, not a static mock.
 */
export function ProjectThumb({
  project,
  height = 330,
  className,
  showCoverBadge = false,
}: ProjectThumbProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  const data = useLiveQuery<ThumbData | null>(async () => {
    const document = await db.documents.where("projectId").equals(project.id).first();
    if (!document) return null;
    const pages = await db.pages.where("documentId").equals(document.id).toArray();
    pages.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
    const page = pages.find((item) => item.visible) ?? pages[0];
    if (!page) return null;
    const blocks = await db.contentBlocks.where("pageId").equals(page.id).toArray();
    blocks.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
    return { document, pages, page, blocks };
  }, [project.id]);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const update = () => setWidth(node.clientWidth);
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const pageWidth = data?.page.style?.pageWidth ?? 760;
  const scale = width > 0 ? width / pageWidth : 0;
  const theme = getTheme(project.themeId);
  const backgroundColor = data?.page.style?.background || theme.palette.paper;

  const fallback = useMemo(
    () => (
      <div
        className="flex h-full w-full flex-col items-center justify-center gap-3 px-5 text-center"
        style={{
          background: theme.previewCss || theme.palette.paper,
          color: theme.palette.ink,
        }}
      >
        <span className="font-display text-3xl" style={{ color: theme.palette.accent }}>
          ✦
        </span>
        <span className="font-display text-lg leading-tight">{project.title}</span>
        <span className="text-[10px] uppercase tracking-[0.2em]" style={{ color: theme.palette.muted }}>
          {theme.nameEn}
        </span>
      </div>
    ),
    [project.title, theme],
  );

  return (
    <div
      ref={containerRef}
      className={cn("group/thumb relative w-full overflow-hidden rounded-[20px]", className)}
      style={{ height, backgroundColor, boxShadow: "inset 0 0 0 1px rgba(60,40,20,.08)" }}
    >
      {!data || !scale || !data.page ? (
        fallback
      ) : (
        <div
          style={{
            width: pageWidth,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            pointerEvents: "none",
            userSelect: "none",
          }}
          aria-hidden="true"
        >
          <PublicationPage
            page={data.page}
            blocks={data.blocks}
            allPages={data.pages}
            document={data.document}
            theme={getTheme(project.themeId)}
            showPageNumbers={false}
            style={{ pointerEvents: "none" }}
          />
        </div>
      )}
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(30,20,10,0) 60%, rgba(30,20,10,.24) 100%)",
          pointerEvents: "none",
        }}
      />
      {showCoverBadge && project.coverAssetId && (
        <div className="absolute bottom-3 right-3 h-[78px] w-[64px] -rotate-3 overflow-hidden rounded-[12px] border-[3px] border-white bg-white shadow-[0_14px_28px_-14px_rgba(30,18,8,.65)]">
          <AssetImage assetId={project.coverAssetId} className="h-full w-full object-cover" />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-1.5 pb-1 pt-4 font-mono text-[6px] uppercase tracking-[0.14em] text-white">
            cover
          </span>
        </div>
      )}
    </div>
  );
}

export function projectKindPreview(kind: ProjectKind, variant?: string): { pageIndex: number } {
  switch (kind) {
    case "dream-profile":
      return { pageIndex: variant && variant !== "simple" ? 1 : 0 };
    case "relationship-archive":
      return { pageIndex: 0 };
    case "timeline":
      return { pageIndex: 1 };
    case "year-recap":
      return { pageIndex: 1 };
    case "my-year":
      return { pageIndex: 1 };
    case "letters-memories":
      return { pageIndex: 2 };
    default:
      return { pageIndex: 0 };
  }
}

export function getProjectTheme(themeId: ThemeId) {
  return getTheme(themeId);
}
