"use client";

import JSZip from "jszip";
import { toJpeg, toPng } from "html-to-image";
import type { PageRecord, ProjectBundle } from "@/lib/types";
import { dataUrlToBlob, downloadBlob, safeFileName } from "@/lib/utils";
import { buildEmbeddedFontCss } from "./fonts";
import { createExportStage, getVisiblePages } from "./stage";

export interface ImageExportOptions {
  format: "png" | "jpeg";
  scale: number;
  pageIds: string[];
  quality?: number;
  onProgress?: (done: number, total: number, label: string) => void;
}

function pageNumber(bundle: ProjectBundle, page: PageRecord): number {
  const visible = getVisiblePages(bundle);
  const index = visible.findIndex((item) => item.id === page.id);
  return index >= 0 ? index + 1 : page.order + 1;
}

/** Export one or more pages as high-resolution PNG/JPG files. */
export async function exportPageImages(
  bundle: ProjectBundle,
  options: ImageExportOptions,
): Promise<{ files: number; zipped: boolean; filename: string }> {
  const pages = bundle.pages
    .filter((page) => options.pageIds.includes(page.id))
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  if (!pages.length) throw new Error("没有可以导出的页面。");

  options.onProgress?.(0, pages.length, "正在准备页面…");
  const stage = await createExportStage(bundle, pages);
  let fontEmbedCSS: string | undefined;
  try {
    fontEmbedCSS = await buildEmbeddedFontCss();
  } catch {
    fontEmbedCSS = undefined;
  }

  try {
    const outputs: Array<{ name: string; blob: Blob }> = [];
    for (let index = 0; index < stage.pageElements.length; index += 1) {
      const element = stage.pageElements[index];
      const page = pages[index];
      let dataUrl: string;
      const baseOptions = {
        pixelRatio: options.scale,
        width: element.offsetWidth,
        height: element.offsetHeight,
        backgroundColor: getComputedStyle(element).backgroundColor || "#fffdf8",
        fontEmbedCSS,
        style: {
          boxShadow: "none",
          transform: "none",
          margin: "0",
        },
      };
      if (options.format === "jpeg") {
        dataUrl = await toJpeg(element, {
          ...baseOptions,
          quality: options.quality ?? 0.95,
        });
      } else {
        dataUrl = await toPng(element, baseOptions);
      }
      const extension = options.format === "jpeg" ? "jpg" : "png";
      const number = String(pageNumber(bundle, page)).padStart(2, "0");
      const pageName = safeFileName(page.title || `page-${number}`);
      outputs.push({
        name: `${String(number).padStart(2, "0")}-${pageName}.${extension}`,
        blob: dataUrlToBlob(dataUrl),
      });
      options.onProgress?.(index + 1, pages.length, `已渲染 ${index + 1} / ${pages.length}`);
    }

    const title = safeFileName(bundle.project.title);
    if (outputs.length === 1) {
      const file = outputs[0];
      downloadBlob(file.blob, `${title}-${file.name}`);
      return { files: 1, zipped: false, filename: `${title}-${file.name}` };
    }

    options.onProgress?.(pages.length, pages.length, "正在打包图片…");
    const zip = new JSZip();
    for (const file of outputs) zip.file(file.name, file.blob);
    const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
    const filename = `${title}-images.zip`;
    downloadBlob(blob, filename);
    return { files: outputs.length, zipped: true, filename };
  } finally {
    stage.dispose();
  }
}
