"use client";

import { createRoot, type Root } from "react-dom/client";
import { PublicationPage } from "@/components/publication/PublicationPage";
import type { PageRecord, ProjectBundle } from "@/lib/types";

export interface ExportStageSession {
  container: HTMLDivElement;
  root: Root;
  pages: PageRecord[];
  pageElements: HTMLElement[];
  dispose: () => void;
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export async function waitForStageReady(container: HTMLElement, timeoutMs = 15_000): Promise<void> {
  const started = performance.now();
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
  while (performance.now() - started < timeoutMs) {
    await document.fonts.ready.catch(() => undefined);
    const skeletons = container.querySelectorAll(".asset-skeleton").length;
    const images = Array.from(container.querySelectorAll<HTMLImageElement>("img[data-mlu-image]"));
    const imagesReady = images.every((image) => image.complete);
    if (skeletons === 0 && imagesReady) {
      await sleep(240);
      return;
    }
    await sleep(120);
  }
  // Never hang forever on a broken asset; capture whatever is there.
  await sleep(300);
}

export async function createExportStage(
  bundle: ProjectBundle,
  pagesToRender: PageRecord[],
): Promise<ExportStageSession> {
  const container = document.createElement("div");
  container.className = "mlu-export-stage";
  container.setAttribute("aria-hidden", "true");
  container.style.position = "fixed";
  container.style.left = "-30000px";
  container.style.top = "0";
  container.style.width = "1700px";
  container.style.zIndex = "-1";
  container.style.pointerEvents = "none";
  container.style.background = "transparent";
  document.body.appendChild(container);

  const root = createRoot(container);
  root.render(
    <div style={{ display: "flex", flexDirection: "column", gap: 32, padding: 24 }}>
      {pagesToRender.map((page) => (
        <PublicationPage
          key={page.id}
          page={page}
          blocks={bundle.blocks}
          allPages={bundle.pages}
          document={bundle.document}
          showPageNumbers
        />
      ))}
    </div>,
  );

  await waitForStageReady(container);
  const pageElements = Array.from(container.querySelectorAll<HTMLElement>(".pub-page"));
  const dispose = () => {
    try {
      root.unmount();
    } catch {
      // The root may already be gone if a previous export failed.
    }
    container.remove();
  };
  return { container, root, pages: pagesToRender, pageElements, dispose };
}

export function getVisiblePages(bundle: ProjectBundle): PageRecord[] {
  return bundle.pages
    .filter((page) => page.visible)
    .slice()
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}

export async function waitForNodeImages(node: HTMLElement): Promise<void> {
  const images = Array.from(node.querySelectorAll<HTMLImageElement>("img"));
  await Promise.all(
    images.map((image) => {
      if (image.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        image.addEventListener("load", () => resolve(), { once: true });
        image.addEventListener("error", () => resolve(), { once: true });
      });
    }),
  );
}
