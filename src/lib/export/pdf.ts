"use client";

import { jsPDF } from "jspdf";
import { toJpeg } from "html-to-image";
import type { ProjectBundle } from "@/lib/types";
import { downloadBlob, safeFileName } from "@/lib/utils";
import { buildEmbeddedFontCss } from "./fonts";
import { createExportStage, getVisiblePages } from "./stage";

export async function exportProjectPdf(
  bundle: ProjectBundle,
  options: {
    scale?: number;
    quality?: number;
    onProgress?: (done: number, total: number, label: string) => void;
  } = {},
): Promise<{ filename: string; pages: number }> {
  const pages = getVisiblePages(bundle);
  if (!pages.length) throw new Error("这本作品没有可见页面，无法导出 PDF。");
  const scale = options.scale ?? 2;
  const quality = options.quality ?? 0.93;
  options.onProgress?.(0, pages.length, "正在准备页面…");

  const stage = await createExportStage(bundle, pages);
  let fontEmbedCSS: string | undefined;
  try {
    fontEmbedCSS = await buildEmbeddedFontCss();
  } catch {
    fontEmbedCSS = undefined;
  }

  try {
    let pdf: jsPDF | null = null;
    for (let index = 0; index < stage.pageElements.length; index += 1) {
      const element = stage.pageElements[index];
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      const dataUrl = await toJpeg(element, {
        pixelRatio: scale,
        width,
        height,
        quality,
        backgroundColor: getComputedStyle(element).backgroundColor || "#fffdf8",
        fontEmbedCSS,
        style: { boxShadow: "none", transform: "none", margin: "0" },
      });
      const orientation = width > height ? "landscape" : "portrait";
      if (!pdf) {
        pdf = new jsPDF({
          orientation,
          unit: "px",
          format: [width, height],
          compress: true,
        });
        pdf.setProperties({
          title: bundle.project.title,
          subject: "MY LITTLE UNIVERSE — private publication",
          creator: "MY LITTLE UNIVERSE",
        });
      } else {
        pdf.addPage([width, height], orientation);
      }
      pdf.addImage(dataUrl, "JPEG", 0, 0, width, height, undefined, "FAST");
      options.onProgress?.(index + 1, pages.length, `已排版 ${index + 1} / ${pages.length}`);
    }
    if (!pdf) throw new Error("PDF 生成失败。");
    const filename = `${safeFileName(bundle.project.title)}.pdf`;
    downloadBlob(pdf.output("blob"), filename);
    return { filename, pages: pages.length };
  } finally {
    stage.dispose();
  }
}
