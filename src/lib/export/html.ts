"use client";

import type { ProjectBundle } from "@/lib/types";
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

function buildReaderHtml(title: string, pagesHtml: string, css: string): string {
  const fontStack = `"DM Sans","Microsoft YaHei","PingFang SC",sans-serif`;
  const readerCss = `
html,body{margin:0!important;padding:0!important;min-height:100%;}
html{scroll-behavior:smooth;}
body.mlu-export-body{
  background:
    radial-gradient(ellipse 55% 45% at 90% 0%, rgba(217,138,155,.18), transparent 60%),
    radial-gradient(ellipse 50% 42% at 4% 4%, rgba(241,217,167,.35), transparent 62%),
    #eee5d8 !important;
  color:#2f2823 !important;
  font-family:${fontStack} !important;
  overflow-x:hidden;
}
.mlu-reader-bar{
  position:fixed;inset:0 0 auto 0;z-index:50;display:flex;align-items:center;gap:16px;
  padding:12px 20px;background:rgba(255,253,248,.9);border-bottom:1px solid rgba(67,49,34,.12);
  backdrop-filter:blur(16px) saturate(120%);-webkit-backdrop-filter:blur(16px) saturate(120%);
}
.mlu-reader-brand{min-width:0;flex:1;display:flex;align-items:center;gap:10px;}
.mlu-reader-mark{display:grid;place-items:center;width:34px;height:34px;border-radius:12px;background:#2f2823;color:#f1d9a7;font-family:"Playfair Display",serif;font-size:15px;transform:rotate(-5deg);flex:none;}
.mlu-reader-title{min-width:0;}
.mlu-reader-title strong{display:block;font-family:"Playfair Display","Songti SC",serif;font-size:16px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.mlu-reader-title span{display:block;margin-top:2px;font-family:"IBM Plex Mono",monospace;font-size:7px;letter-spacing:.18em;text-transform:uppercase;color:#8d7b69;}
.mlu-reader-controls{display:flex;align-items:center;gap:6px;flex:none;}
.mlu-reader-btn{display:inline-flex;align-items:center;justify-content:center;height:34px;min-width:34px;padding:0 11px;border-radius:999px;border:1px solid rgba(67,49,34,.16);background:#fffdf8;color:#43362b;font-size:11px;font-weight:600;cursor:pointer;transition:all .16s ease;}
.mlu-reader-btn:hover{background:#f8f1e6;}
.mlu-reader-btn:disabled{opacity:.35;cursor:default;}
.mlu-reader-counter{min-width:64px;text-align:center;font-family:"IBM Plex Mono",monospace;font-size:9px;letter-spacing:.12em;color:#7a6d61;}
.mlu-reader-stage{padding:86px 16px 76px;}
.mlu-html-page{margin:0 auto 22px;animation:mlu-page-in .35s ease both;}
.mlu-html-page.is-hidden{display:none;}
.mlu-html-page .pub-page{box-shadow:0 28px 70px -44px rgba(50,30,15,.55)!important;}
.mlu-reader-hint{position:fixed;left:0;right:0;bottom:0;z-index:40;display:flex;justify-content:center;padding:10px 16px;pointer-events:none;}
.mlu-reader-hint span{pointer-events:auto;display:inline-flex;align-items:center;gap:8px;border-radius:999px;background:rgba(47,40,35,.82);color:#fbf6ed;padding:7px 14px;font-family:"IBM Plex Mono",monospace;font-size:8px;letter-spacing:.13em;text-transform:uppercase;backdrop-filter:blur(10px);}
@keyframes mlu-page-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@media (max-width:640px){
  .mlu-reader-bar{padding:9px 12px;gap:8px;}
  .mlu-reader-title strong{font-size:14px;}
  .mlu-reader-mark{width:29px;height:29px;border-radius:10px;font-size:13px;}
  .mlu-reader-btn{padding:0 8px;height:31px;min-width:31px;font-size:10px;}
  .mlu-reader-stage{padding:74px 10px 66px;}
  .mlu-reader-hint{display:none;}
}
`;
  const safeTitle = escapeHtml(title);
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="MY LITTLE UNIVERSE">
<title>${safeTitle} — MY LITTLE UNIVERSE</title>
<style>
${css}
${readerCss}
</style>
</head>
<body class="mlu-export-body">
<header class="mlu-reader-bar">
  <div class="mlu-reader-brand">
    <span class="mlu-reader-mark">✦</span>
    <div class="mlu-reader-title">
      <strong>${safeTitle}</strong>
      <span>MY LITTLE UNIVERSE · offline edition</span>
    </div>
  </div>
  <div class="mlu-reader-controls">
    <button class="mlu-reader-btn" id="mlu-prev" aria-label="Previous page">←</button>
    <span class="mlu-reader-counter" id="mlu-counter"></span>
    <button class="mlu-reader-btn" id="mlu-next" aria-label="Next page">→</button>
    <button class="mlu-reader-btn" id="mlu-full" aria-label="Fullscreen">⛶</button>
  </div>
</header>
<main class="mlu-reader-stage" id="mlu-stage">
${pagesHtml}
</main>
<div class="mlu-reader-hint"><span>← → 翻阅 · 本文件已包含全部图片与字体，可离线阅读</span></div>
<script>
(function () {
  var pages = Array.prototype.slice.call(document.querySelectorAll('.mlu-html-page'));
  if (!pages.length) return;
  var current = 0;
  var counter = document.getElementById('mlu-counter');
  var prev = document.getElementById('mlu-prev');
  var next = document.getElementById('mlu-next');
  var full = document.getElementById('mlu-full');

  function fit(wrap) {
    if (!wrap) return;
    var page = wrap.querySelector('.pub-page');
    if (!page) return;
    page.style.transform = 'none';
    wrap.style.width = 'auto';
    wrap.style.height = 'auto';
    var widthVar = getComputedStyle(page).getPropertyValue('--pub-width');
    var pageWidth = parseFloat(widthVar) || page.offsetWidth || 760;
    var available = Math.min(window.innerWidth - 28, 1600);
    var scale = Math.min(1.12, Math.max(0.2, available / pageWidth));
    page.style.transform = 'scale(' + scale + ')';
    page.style.transformOrigin = 'top left';
    wrap.style.width = Math.round(pageWidth * scale) + 'px';
    wrap.style.height = Math.round(page.offsetHeight * scale) + 'px';
  }

  function show(index) {
    current = Math.max(0, Math.min(pages.length - 1, index));
    pages.forEach(function (wrap, i) {
      var active = i === current;
      wrap.classList.toggle('is-hidden', !active);
      if (active) fit(wrap);
    });
    if (counter) counter.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(pages.length).padStart(2, '0');
    if (prev) prev.disabled = current === 0;
    if (next) next.disabled = current === pages.length - 1;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (prev) prev.addEventListener('click', function () { show(current - 1); });
  if (next) next.addEventListener('click', function () { show(current + 1); });
  if (full) full.addEventListener('click', function () {
    if (document.fullscreenElement) { document.exitFullscreen(); }
    else if (document.documentElement.requestFullscreen) { document.documentElement.requestFullscreen().catch(function () {}); }
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); show(current - 1); }
    if (event.key === 'ArrowRight' || event.key === 'PageDown' || event.key === ' ') { event.preventDefault(); show(current + 1); }
  });
  window.addEventListener('resize', function () { fit(pages[current]); });

  Array.prototype.forEach.call(document.querySelectorAll('.blk-audio'), function (block) {
    var button = block.querySelector('.audio-play-btn');
    var audio = block.querySelector('audio');
    if (!button || !audio) return;
    button.addEventListener('click', function () {
      if (audio.paused) { audio.play().catch(function () {}); }
      else { audio.pause(); }
    });
  });

  show(0);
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
    await inlineBlobAssets(stage.container);
    const pageElements = Array.from(stage.container.querySelectorAll<HTMLElement>(".pub-page"));
    const pagesHtml = pageElements
      .map((element, index) => `<div class="mlu-html-page" data-page="${index}">${element.outerHTML}</div>`)
      .join("\n");
    const html = buildReaderHtml(bundle.project.title, pagesHtml, css);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const filename = `${safeFileName(bundle.project.title)}.html`;
    downloadBlob(blob, filename);
    return { filename, bytes: blob.size };
  } finally {
    stage.dispose();
  }
}
