"use client";

import type { ProjectBundle } from "@/lib/types";
import { getTheme, type ThemeDefinition } from "@/lib/themes";
import { blobToDataUrl, downloadBlob, safeFileName } from "@/lib/utils";
import { buildEmbeddedFontCss } from "./fonts";
import { createExportStage, getVisiblePages } from "./stage";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function collectCss(): string {
  const chunks: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      for (const rule of Array.from(rules)) {
        if (rule.type === CSSRule.FONT_FACE_RULE || rule.type === CSSRule.IMPORT_RULE) continue;
        chunks.push(rule.cssText);
      }
    } catch {
      // Cross-origin stylesheets can't be read; user-uploaded fonts are embedded separately.
    }
  }
  return chunks.join("\n");
}

async function inlineBlobAssets(root: HTMLElement): Promise<void> {
  const blobUrls = new Set<string>();
  const collectFromUrl = (url: string | null) => {
    if (url && url.startsWith("blob:")) blobUrls.add(url);
  };
  root.querySelectorAll<HTMLImageElement>("img").forEach((img) => collectFromUrl(img.getAttribute("src")));
  root.querySelectorAll<HTMLAudioElement>("audio").forEach((audio) => collectFromUrl(audio.getAttribute("src")));
  root.querySelectorAll<HTMLElement>("[style]").forEach((element) => {
    const style = element.getAttribute("style") ?? "";
    for (const match of style.matchAll(/blob:[^\s"')]+/g)) blobUrls.add(match[0]);
  });
  if (!blobUrls.size) return;

  const replacements = new Map<string, string>();
  await Promise.all(
    Array.from(blobUrls).map(async (url) => {
      try {
        const response = await fetch(url);
        const blob = await response.blob();
        replacements.set(url, await blobToDataUrl(blob));
      } catch {
        // A missing asset simply stays as-is.
      }
    }),
  );

  root.querySelectorAll<HTMLImageElement>("img").forEach((img) => {
    const src = img.getAttribute("src");
    if (src && replacements.has(src)) img.setAttribute("src", replacements.get(src) as string);
  });
  root.querySelectorAll<HTMLAudioElement>("audio").forEach((audio) => {
    const src = audio.getAttribute("src");
    if (src && replacements.has(src)) audio.setAttribute("src", replacements.get(src) as string);
  });
  root.querySelectorAll<HTMLElement>("[style]").forEach((element) => {
    let style = element.getAttribute("style") ?? "";
    for (const [url, dataUrl] of replacements) style = style.replaceAll(url, dataUrl);
    element.setAttribute("style", style);
  });
}

function buildReaderHtml(
  title: string,
  pagesHtml: string,
  css: string,
  theme: ThemeDefinition,
): string {
  const fontStack = `"DM Sans","Microsoft YaHei","PingFang SC",sans-serif`;
  const readerCss = `
html{
  height:auto!important;
  min-height:100%!important;
  margin:0!important;
  padding:0!important;
  overflow-x:hidden!important;
  overflow-y:auto!important;
  scroll-behavior:smooth;
}
body.mlu-export-body{
  height:auto!important;
  min-height:100vh!important;
  margin:0!important;
  padding:0!important;
  overflow:visible!important;
  background:${theme.previewCss} !important;
  color:${theme.palette.ink} !important;
  font-family:${fontStack} !important;
}
.mlu-reader-stage{width:100%;}
.mlu-html-page{
  margin:0;
  padding:0;
  overflow:hidden;
  background:${theme.palette.paper};
}
.mlu-html-page .pub-page{
  margin:0!important;
  border-radius:0!important;
  box-shadow:none!important;
  transform-origin:top left;
}
.mlu-reader-fullscreen{
  position:fixed;
  right:max(14px, env(safe-area-inset-right, 0px));
  bottom:max(14px, env(safe-area-inset-bottom, 0px));
  z-index:80;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  width:44px;
  height:44px;
  padding:0;
  border:1px solid rgba(255,255,255,.42);
  border-radius:999px;
  background:rgba(36,28,22,.72);
  color:#fffaf5;
  box-shadow:0 12px 30px -12px rgba(28,17,9,.65);
  cursor:pointer;
  opacity:.82;
  transition:transform .16s ease, background .16s ease, opacity .16s ease;
  backdrop-filter:blur(12px) saturate(120%);
  -webkit-backdrop-filter:blur(12px) saturate(120%);
}
.mlu-reader-fullscreen:hover{transform:translateY(-1px);background:rgba(28,21,16,.92);opacity:1;}
.mlu-reader-fullscreen:focus-visible{outline:2px solid #fffaf5;outline-offset:3px;}
.mlu-reader-fullscreen svg{display:block;width:19px;height:19px;}
@media (max-width:640px){
  .mlu-reader-fullscreen{right:max(10px, env(safe-area-inset-right, 0px));bottom:max(10px, env(safe-area-inset-bottom, 0px));}
}
@media print{
  .mlu-reader-fullscreen{display:none!important;}
}
`;
  const safeTitle = escapeHtml(title);
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="generator" content="MY LITTLE UNIVERSE">
<meta name="theme-color" content="${theme.palette.paper}">
<title>${safeTitle} — MY LITTLE UNIVERSE</title>
<style>
${css}
${readerCss}
</style>
</head>
<body class="mlu-export-body">
<main class="mlu-reader-stage" id="mlu-stage">
${pagesHtml}
</main>
<button class="mlu-reader-fullscreen" id="mlu-full" type="button" aria-label="全屏阅读" title="全屏阅读（F）">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>
</button>
<script>
(function () {
  var pages = Array.prototype.slice.call(document.querySelectorAll('.mlu-html-page'));
  if (!pages.length) return;
  var full = document.getElementById('mlu-full');
  var raf = 0;

  if (full && !document.documentElement.requestFullscreen) {
    full.style.display = 'none';
  }

  function fitAll() {
    var available = document.documentElement.clientWidth || window.innerWidth;
    pages.forEach(function (wrap) {
      var page = wrap.querySelector('.pub-page');
      if (!page) return;
      page.style.transform = 'none';
      wrap.style.width = 'auto';
      wrap.style.height = 'auto';
      var widthVar = getComputedStyle(page).getPropertyValue('--pub-width');
      var pageWidth = parseFloat(widthVar) || page.offsetWidth || 760;
      var scale = Math.max(0.2, available / pageWidth);
      page.style.transform = 'scale(' + scale + ')';
      page.style.transformOrigin = 'top left';
      wrap.style.width = Math.round(pageWidth * scale) + 'px';
      wrap.style.height = Math.round(page.offsetHeight * scale) + 'px';
    });
  }

  function scheduleFit() {
    if (raf) return;
    raf = window.requestAnimationFrame(function () {
      raf = 0;
      fitAll();
    });
  }

  window.addEventListener('resize', scheduleFit);
  window.addEventListener('orientationchange', scheduleFit);
  window.addEventListener('load', scheduleFit);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleFit).catch(function () {});
  }

  function toggleFull() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(function () {});
    }
  }

  if (full) full.addEventListener('click', toggleFull);
  document.addEventListener('fullscreenchange', function () {
    scheduleFit();
    if (full) {
      var label = document.fullscreenElement ? '退出全屏' : '全屏阅读';
      full.setAttribute('aria-label', label);
      full.setAttribute('title', label + '（F）');
    }
  });
  document.addEventListener('keydown', function (event) {
    if (event.defaultPrevented) return;
    if (event.key !== 'f' && event.key !== 'F') return;
    var target = event.target;
    var tag = target && target.tagName ? target.tagName : '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
    event.preventDefault();
    toggleFull();
  });

  Array.prototype.forEach.call(document.querySelectorAll('.blk-audio'), function (block) {
    var button = block.querySelector('.audio-play-btn');
    var audio = block.querySelector('audio');
    if (!button || !audio) return;
    button.addEventListener('click', function () {
      if (audio.paused) { audio.play().catch(function () {}); }
      else { audio.pause(); }
    });
  });

  scheduleFit();
})();
</script>
</body>
</html>`;
}

/** Build and download a self-contained HTML website with all resources inline. */
export async function exportProjectHtml(bundle: ProjectBundle): Promise<{ filename: string; bytes: number }> {
  const pages = getVisiblePages(bundle);
  if (!pages.length) throw new Error("这本作品没有可见页面，无法导出 HTML。");
  const stage = await createExportStage(bundle, pages);
  try {
    const fontCss = await buildEmbeddedFontCss();
    const css = `${collectCss()}\n${fontCss}`;
    const theme = getTheme(bundle.document.themeId);
    await inlineBlobAssets(stage.container);
    const pageElements = Array.from(stage.container.querySelectorAll<HTMLElement>(".pub-page"));
    const pagesHtml = pageElements
      .map((element, index) => `<div class="mlu-html-page" data-page="${index}">${element.outerHTML}</div>`)
      .join("\n");
    const html = buildReaderHtml(bundle.project.title, pagesHtml, css, theme);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const filename = `${safeFileName(bundle.project.title)}.html`;
    downloadBlob(blob, filename);
    return { filename, bytes: blob.size };
  } finally {
    stage.dispose();
  }
}
