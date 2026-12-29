"use client";

import { useMemo } from "react";
import { createScaffold } from "@/lib/scaffolds";
import { getTheme } from "@/lib/themes";
import type {
  ContentBlock,
  DocumentRecord,
  PageRecord,
  ProjectKind,
  ThemeId,
} from "@/lib/types";
import { PublicationPage } from "@/components/publication/PublicationPage";

const PREVIEW_DATE = new Date("2026-06-18T12:00:00.000Z");

interface ScaffoldPreviewProps {
  kind: ProjectKind;
  variant?: string;
  themeId?: ThemeId;
  pageIndex?: number;
  width?: number;
  cropHeight?: number;
  title?: string;
  className?: string;
}

/**
 * Renders an actual scaffold page as a faithful miniature preview. This is
 * deterministic (fixed preview clock), so server and client HTML match.
 */
export function ScaffoldPreview({
  kind,
  variant,
  themeId,
  pageIndex = 0,
  width = 260,
  cropHeight = 340,
  title = "My Little Universe",
  className,
}: ScaffoldPreviewProps) {
  const preview = useMemo(() => {
    const draft = createScaffold({
      kind,
      variant,
      title,
      themeId,
      now: PREVIEW_DATE,
    });
    const documentId = "preview-doc";
    const now = PREVIEW_DATE.getTime();
    const document: DocumentRecord = {
      id: documentId,
      projectId: "preview-project",
      title,
      themeId: themeId ?? "scrapbook",
      meta: draft.meta ?? {},
      createdAt: now,
      updatedAt: now,
    };
    const pages: PageRecord[] = draft.pages.map((pageDraft, pageOrder) => ({
      id: `preview-page-${pageOrder}`,
      documentId,
      projectId: "preview-project",
      title: pageDraft.title,
      kind: pageDraft.kind,
      order: pageOrder,
      visible: true,
      isCover: Boolean(pageDraft.isCover),
      style: {
        fontFamily: "theme",
        pageWidth: 760,
        padding: 64,
        gap: 22,
        radius: pageDraft.kind === "cover" ? 6 : 6,
        shadow: true,
        ...(pageDraft.style ?? {}),
      },
      createdAt: now + pageOrder,
      updatedAt: now + pageOrder,
    }));
    const blocks: ContentBlock[] = [];
    draft.pages.forEach((pageDraft, pageOrder) => {
      pageDraft.blocks.forEach((blockDraft, blockOrder) => {
        blocks.push({
          id: `preview-block-${pageOrder}-${blockOrder}`,
          documentId,
          pageId: `preview-page-${pageOrder}`,
          projectId: "preview-project",
          type: blockDraft.type,
          title: blockDraft.title,
          data: blockDraft.data,
          style: blockDraft.style,
          order: blockOrder,
          visible: blockDraft.visible !== false,
          createdAt: now + pageOrder * 100 + blockOrder,
          updatedAt: now + pageOrder * 100 + blockOrder,
        });
      });
    });
    return { document, pages, blocks };
  }, [kind, variant, themeId, title]);

  const page = preview.pages[pageIndex] ?? preview.pages[0];
  const theme = getTheme(themeId ?? preview.document.themeId);
  if (!page) return null;

  return (
    <div
      className={className}
      style={{ width, height: cropHeight, position: "relative", overflow: "hidden" }}
      aria-hidden="true"
    >
      <div
        style={{
          width: 760,
          transform: `scale(${width / 760})`,
          transformOrigin: "top left",
          pointerEvents: "none",
          userSelect: "none",
        }}
      >
        <PublicationPage
          page={page}
          blocks={preview.blocks}
          allPages={preview.pages}
          document={preview.document}
          theme={theme}
          showPageNumbers={false}
        />
      </div>
    </div>
  );
}
