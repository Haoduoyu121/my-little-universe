"use client";

import JSZip from "jszip";
import { db } from "@/lib/db";
import { KIND_MAP } from "@/lib/kinds";
import { fileExtension, getStorageEstimate } from "@/lib/assets";
import {
  downloadBlob,
  extensionForMime,
  mimeForExtension,
  safeFileName,
  uid,
} from "@/lib/utils";
import type {
  AssetCategory,
  AssetRecord,
  BackupFileMeta,
  BlockStyle,
  ContentBlock,
  DocumentRecord,
  HistoryRecord,
  PageRecord,
  PageStyle,
  Project,
  ProjectBundle,
  TemplateRecord,
  AppSettings,
} from "@/lib/types";

const ALLOWED_TYPES: AssetCategory[] = ["image", "font", "music", "sticker", "background"];
const KNOWN_BLOCK_TYPES = [
  "heading",
  "subheading",
  "paragraph",
  "quote",
  "date",
  "number",
  "tag",
  "handwriting",
  "single-image",
  "image-duo",
  "image-grid",
  "image-album",
  "polaroid",
  "image-text",
  "profile-card",
  "stats",
  "qa",
  "tag-list",
  "timeline-event",
  "anniversary",
  "leaderboard",
  "rating",
  "divider",
  "sticker",
  "pattern",
  "stamp",
  "tape",
  "heart",
  "stars",
  "custom-svg",
  "letter",
  "index-list",
  "audio",
  "custom",
];
const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif"];
const FONT_EXTENSIONS = ["ttf", "otf", "woff", "woff2"];
const MUSIC_EXTENSIONS = ["mp3", "wav", "ogg", "m4a"];
const MAX_BACKUP_FILE = 400 * 1024 * 1024;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function safeString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function assetFolder(type: AssetCategory): "images" | "fonts" | "music" {
  if (type === "font") return "fonts";
  if (type === "music") return "music";
  return "images";
}

function allowedExtensions(type: AssetCategory): string[] {
  if (type === "font") return FONT_EXTENSIONS;
  if (type === "music") return MUSIC_EXTENSIONS;
  return IMAGE_EXTENSIONS;
}

function assetFileName(asset: AssetRecord): string {
  const ext = fileExtension(asset.name);
  const finalExt = allowedExtensions(asset.type).includes(ext)
    ? ext
    : extensionForMime(asset.mime, "bin");
  return `${asset.id}.${finalExt}`;
}

function scanForAssets(bundle: ProjectBundle): Set<string> {
  const ids = new Set<string>();
  if (bundle.project.coverAssetId) ids.add(bundle.project.coverAssetId);
  for (const page of bundle.pages) {
    if (page.style?.backgroundAssetId) ids.add(page.style.backgroundAssetId);
    if (typeof page.style?.fontFamily === "string" && page.style.fontFamily.startsWith("user:")) {
      ids.add(page.style.fontFamily.slice(5));
    }
  }
  const visit = (value: unknown, key?: string) => {
    if (typeof value === "string") {
      if (key === "assetId") ids.add(value);
      if (key === "fontFamily" && value.startsWith("user:")) ids.add(value.slice(5));
      return;
    }
    if (Array.isArray(value)) {
      if (key === "assetIds") {
        for (const item of value) if (typeof item === "string") ids.add(item);
        return;
      }
      for (const item of value) visit(item);
      return;
    }
    if (isRecord(value)) {
      for (const [entryKey, entryValue] of Object.entries(value)) visit(entryValue, entryKey);
    }
  };
  for (const block of bundle.blocks) {
    visit(block.data);
    if (typeof block.style?.fontFamily === "string" && block.style.fontFamily.startsWith("user:")) {
      ids.add(block.style.fontFamily.slice(5));
    }
  }
  return ids;
}

async function packAssets(
  zip: JSZip,
  assets: AssetRecord[],
): Promise<BackupFileMeta["assets"]> {
  const manifest: BackupFileMeta["assets"] = [];
  for (const asset of assets) {
    const path = `assets/${assetFolder(asset.type)}/${assetFileName(asset)}`;
    manifest.push({
      id: asset.id,
      name: asset.name,
      type: asset.type,
      mime: asset.mime,
      path,
      size: asset.size,
      favorite: asset.favorite,
      width: asset.width,
      height: asset.height,
    });
    zip.file(path, asset.blob);
  }
  return manifest;
}

/** Export the current project as a self-contained ZIP (project.json + assets). */
export async function exportProjectZip(bundle: ProjectBundle): Promise<string> {
  const referenced = scanForAssets(bundle);
  const allAssets = await db.assets.toArray();
  const assets = allAssets.filter((asset) => referenced.has(asset.id));
  const zip = new JSZip();
  const manifest = await packAssets(zip, assets);
  const filename = `${safeFileName(bundle.project.title)}-backup.zip`;
  zip.file(
    "project.json",
    JSON.stringify(
      {
        format: "mlu-project-backup",
        version: 1,
        exportedAt: new Date().toISOString(),
        projectTitle: bundle.project.title,
        project: bundle.project,
        document: bundle.document,
        pages: bundle.pages,
        blocks: bundle.blocks,
        assets: manifest,
      },
      null,
      2,
    ),
  );
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
  downloadBlob(blob, filename);
  return filename;
}

export async function exportProjectJson(bundle: ProjectBundle): Promise<string> {
  const payload = {
    format: "mlu-project-json",
    version: 1,
    exportedAt: new Date().toISOString(),
    project: bundle.project,
    document: bundle.document,
    pages: bundle.pages,
    blocks: bundle.blocks,
    note: "This JSON contains project content only. Use the ZIP backup to include assets.",
  };
  const filename = `${safeFileName(bundle.project.title)}.json`;
  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }),
    filename,
  );
  return filename;
}

function validateZipPaths(zip: JSZip): void {
  const names = Object.keys(zip.files);
  if (names.length > 3000) throw new Error("压缩包里的文件数量过多，无法安全导入。");
  for (const name of names) {
    if (name.includes("\\") || name.startsWith("/") || /(^|\/)\.\.(\/|$)/.test(name) || name.includes("\0")) {
      throw new Error("压缩包包含不安全的文件路径，已拒绝导入。");
    }
  }
}

function sanitizeColor(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  if (typeof CSS !== "undefined" && CSS.supports) {
    try {
      if (!CSS.supports("color", value)) return undefined;
    } catch {
      return undefined;
    }
  }
  if (/(url\s*\(|expression\s*\(|javascript:)/i.test(value)) return undefined;
  return value.slice(0, 80);
}

function sanitizePageStyle(raw: unknown): PageStyle {
  if (!isRecord(raw)) return {};
  const source = raw as Record<string, unknown>;
  const out: PageStyle = {};
  out.background = sanitizeColor(source.background);
  out.backgroundAssetId = typeof source.backgroundAssetId === "string" ? source.backgroundAssetId : undefined;
  out.fontFamily = typeof source.fontFamily === "string" ? source.fontFamily.slice(0, 120) : undefined;
  out.titleColor = sanitizeColor(source.titleColor);
  out.textColor = sanitizeColor(source.textColor);
  out.accentColor = sanitizeColor(source.accentColor);
  const pageWidth = Number(source.pageWidth);
  if (Number.isFinite(pageWidth)) out.pageWidth = Math.min(1100, Math.max(480, pageWidth));
  const minHeight = Number(source.minHeight);
  if (Number.isFinite(minHeight)) out.minHeight = Math.min(2600, Math.max(600, minHeight));
  for (const key of ["padding", "radius", "gap"] as const) {
    const value = Number(source[key]);
    if (Number.isFinite(value)) out[key] = Math.max(0, Math.min(200, value));
  }
  out.shadow = typeof source.shadow === "boolean" ? source.shadow : undefined;
  out.border = typeof source.border === "string" ? source.border.replace(/url\s*\([^)]*\)/gi, "").slice(0, 160) : undefined;
  if (["left", "center", "right"].includes(String(source.align))) {
    out.align = source.align as PageStyle["align"];
  }
  if (["vertical", "horizontal", "calendar", "masonry"].includes(String(source.timelineMode))) {
    out.timelineMode = source.timelineMode as PageStyle["timelineMode"];
  }
  if (["vintage", "lined", "grid", "solid", "handwritten", "stamp"].includes(String(source.stationery))) {
    out.stationery = source.stationery as PageStyle["stationery"];
  }
  if (typeof source.pattern === "string") out.pattern = source.pattern.slice(0, 200);
  return out;
}

function sanitizeBlockStyle(raw: unknown): BlockStyle {
  if (!isRecord(raw)) return {};
  const source = raw as Record<string, unknown>;
  const out: BlockStyle = {};
  if (["left", "center", "right"].includes(String(source.align))) {
    out.align = source.align as BlockStyle["align"];
  }
  if (typeof source.fontFamily === "string") out.fontFamily = source.fontFamily.slice(0, 120);
  for (const key of [
    "fontSize",
    "qaQuestionFontSize",
    "qaAnswerFontSize",
    "borderRadius",
    "rotate",
    "padding",
    "opacity",
    "columns",
  ] as const) {
    const value = Number(source[key]);
    if (Number.isFinite(value)) {
      const limits: Record<string, [number, number]> = {
        fontSize: [6, 200],
        qaQuestionFontSize: [6, 200],
        qaAnswerFontSize: [6, 200],
        borderRadius: [0, 999],
        rotate: [-180, 180],
        padding: [0, 300],
        opacity: [0, 1],
        columns: [1, 6],
      };
      const [min, max] = limits[key] ?? [0, 200];
      (out as Record<string, unknown>)[key] = Math.max(min, Math.min(max, value));
    }
  }
  out.color = sanitizeColor(source.color);
  out.background = sanitizeColor(source.background);
  out.accent = sanitizeColor(source.accent);
  out.width = typeof source.width === "string" ? source.width.replace(/url\s*\([^)]*\)/gi, "").slice(0, 80) : undefined;
  out.aspect = typeof source.aspect === "string" ? source.aspect.slice(0, 40) : undefined;
  out.italic = typeof source.italic === "boolean" ? source.italic : undefined;
  out.uppercase = typeof source.uppercase === "boolean" ? source.uppercase : undefined;
  if (source.positionMode === "free" || source.positionMode === "flow") {
    out.positionMode = source.positionMode;
  }
  for (const key of ["freeX", "freeY", "zIndex"] as const) {
    const value = Number(source[key]);
    if (!Number.isFinite(value)) continue;
    const [min, max] = key === "zIndex" ? [1, 30] : [-20, 120];
    out[key] = Math.max(min, Math.min(max, value));
  }
  return out;
}

function remapAssetIds(value: unknown, map: Map<string, string>, key?: string): unknown {
  if (typeof value === "string") {
    if (key === "assetId") return map.get(value) ?? value;
    if (key === "fontFamily" && value.startsWith("user:")) {
      const id = value.slice(5);
      return `user:${map.get(id) ?? id}`;
    }
    return value;
  }
  if (Array.isArray(value)) {
    if (key === "assetIds") {
      return value.map((item) => (typeof item === "string" ? map.get(item) ?? item : item));
    }
    return value.map((item) => remapAssetIds(item, map));
  }
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const [entryKey, entryValue] of Object.entries(value)) {
      out[entryKey] = remapAssetIds(entryValue, map, entryKey);
    }
    return out;
  }
  return value;
}

async function parseAssetsFromZip(
  zip: JSZip,
  manifest: unknown[],
  options: { remap: boolean } = { remap: true },
): Promise<{ assets: AssetRecord[]; idMap: Map<string, string> }> {
  const assets: AssetRecord[] = [];
  const idMap = new Map<string, string>();
  let totalSize = 0;
  for (const raw of manifest) {
    if (!isRecord(raw)) throw new Error("备份中的素材清单格式不正确。");
    const type = safeString(raw.type) as AssetCategory;
    if (!ALLOWED_TYPES.includes(type)) throw new Error("备份中包含不支持的素材类型。");
    const path = safeString(raw.path);
    const folder = assetFolder(type);
    const ext = fileExtension(path);
    if (
      !path.startsWith(`assets/${folder}/`) ||
      !allowedExtensions(type).includes(ext) ||
      !/^assets\/(images|fonts|music)\/[A-Za-z0-9._-]+$/.test(path)
    ) {
      throw new Error("备份中的素材路径或文件类型不合法，已拒绝导入。");
    }
    const entry = zip.file(path);
    if (!entry) throw new Error(`备份缺少素材文件：${path}`);
    const buffer = await entry.async("arraybuffer");
    totalSize += buffer.byteLength;
    if (buffer.byteLength > 100 * 1024 * 1024 || totalSize > 600 * 1024 * 1024) {
      throw new Error("备份文件过大，无法导入到当前浏览器。");
    }
    const oldId = safeString(raw.id);
    if (!oldId) throw new Error("备份中的素材缺少 ID。");
    const newId = options.remap ? uid("ast") : oldId;
    const mime = mimeForExtension(ext) || safeString(raw.mime, "application/octet-stream");
    const blob = new Blob([buffer], { type: mime });
    const now = Date.now();
    const rawWidth = Number(raw.width);
    const rawHeight = Number(raw.height);
    assets.push({
      id: newId,
      name: safeString(raw.name, "asset").slice(0, 120),
      type,
      mime,
      size: blob.size,
      blob,
      width: Number.isFinite(rawWidth) && rawWidth > 0 ? Math.round(rawWidth) : undefined,
      height: Number.isFinite(rawHeight) && rawHeight > 0 ? Math.round(rawHeight) : undefined,
      favorite: Boolean(raw.favorite),
      createdAt: now,
      updatedAt: now,
    });
    if (idMap.has(oldId)) throw new Error("备份中的素材 ID 重复。");
    idMap.set(oldId, newId);
  }
  return { assets, idMap };
}

export interface ImportProjectResult {
  projectId: string;
  title: string;
  importedAssets: number;
}

/** Validate and import a `.zip` project backup. All IDs are regenerated safely. */
export async function importProjectZip(file: File): Promise<ImportProjectResult> {
  if (file.size > MAX_BACKUP_FILE) throw new Error("备份文件过大，当前浏览器无法安全导入。");
  const zip = await JSZip.loadAsync(file);
  validateZipPaths(zip);
  const jsonEntry = zip.file("project.json");
  if (!jsonEntry) throw new Error("这不是有效的 MY LITTLE UNIVERSE 备份：找不到 project.json。");
  const parsed = JSON.parse(await jsonEntry.async("string")) as Record<string, unknown>;
  if (parsed.format !== "mlu-project-backup" || Number(parsed.version) !== 1) {
    throw new Error("备份格式不受支持，或者来自更新的版本。");
  }
  if (!isRecord(parsed.project) || !isRecord(parsed.document)) {
    throw new Error("备份中的项目资料不完整。");
  }
  const manifest = Array.isArray(parsed.assets) ? parsed.assets : [];
  if (manifest.length > 500) throw new Error("一个项目备份包含的素材数量过多。");
  const { assets, idMap } = await parseAssetsFromZip(zip, manifest, { remap: true });

  const rawProject = parsed.project;
  const rawKind = safeString(rawProject.projectKind);
  const projectKind = rawKind in KIND_MAP ? (rawKind as Project["projectKind"]) : "dream-profile";
  const theme = ["scrapbook", "editorial", "kawaii", "archive", "romantic"].includes(
    safeString(rawProject.themeId),
  )
    ? (rawProject.themeId as Project["themeId"])
    : "scrapbook";
  const now = Date.now();
  const projectId = uid("prj");
  const project: Project = {
    id: projectId,
    title: safeString(rawProject.title, "Imported project").slice(0, 120) || "Imported project",
    description: safeString(rawProject.description).slice(0, 400),
    projectKind,
    category: safeString(rawProject.category, KIND_MAP[projectKind]?.nameEn ?? "Other").slice(0, 80),
    coverAssetId: typeof rawProject.coverAssetId === "string" ? idMap.get(rawProject.coverAssetId) : undefined,
    themeId: theme,
    variant: safeString(rawProject.variant) || undefined,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
    favorite: Boolean(rawProject.favorite),
  };

  const documentId = uid("doc");
  const rawDocument = parsed.document;
  const document: DocumentRecord = {
    id: documentId,
    projectId,
    title: project.title,
    themeId: theme,
    meta: isRecord(rawDocument.meta) ? (remapAssetIds(structuredClone(rawDocument.meta), idMap) as DocumentRecord["meta"]) : {},
    createdAt: now,
    updatedAt: now,
  };

  const rawPages = Array.isArray(parsed.pages) ? parsed.pages.filter(isRecord) : [];
  const rawBlocks = Array.isArray(parsed.blocks) ? parsed.blocks.filter(isRecord) : [];
  if (!rawPages.length) throw new Error("备份中的作品没有任何页面。");
  const pageIdMap = new Map<string, string>();
  const pages: PageRecord[] = rawPages.map((raw, index) => {
    const oldId = safeString(raw.id);
    const id = uid("pg");
    if (oldId) pageIdMap.set(oldId, id);
    return {
      id,
      documentId,
      projectId,
      title: safeString(raw.title, `PAGE ${index + 1}`).slice(0, 120),
      kind: ["content", "cover", "timeline", "letter", "index", "gallery", "closing"].includes(
        safeString(raw.kind),
      )
        ? (raw.kind as PageRecord["kind"])
        : "content",
      order: index,
      visible: raw.visible !== false,
      isCover: Boolean(raw.isCover),
      style: sanitizePageStyle(remapAssetIds(raw.style, idMap)),
      createdAt: now + index,
      updatedAt: now + index,
    };
  });

  const blocks: ContentBlock[] = rawBlocks
    .map((raw) => {
      const oldPageId = safeString(raw.pageId);
      const pageId = pageIdMap.get(oldPageId);
      return {
        raw,
        pageId,
      };
    })
    .filter((entry) => Boolean(entry.pageId))
    .map(({ raw, pageId }) => {
      const type = safeString(raw.type);
      return {
        id: uid("blk"),
        documentId,
        pageId: pageId as string,
        projectId,
        type: (KNOWN_BLOCK_TYPES.includes(type) ? type : "paragraph") as ContentBlock["type"],
        title: safeString(raw.title, "Module").slice(0, 140),
        data: isRecord(raw.data)
          ? (remapAssetIds(structuredClone(raw.data), idMap) as ContentBlock["data"])
          : {},
        style: sanitizeBlockStyle(remapAssetIds(raw.style, idMap)),
        order: Number.isFinite(Number(raw.order)) ? Number(raw.order) : 0,
        visible: raw.visible !== false,
        createdAt: now,
        updatedAt: now,
      };
    });
  blocks.forEach((block, index) => {
    block.order = Number.isFinite(Number(block.order)) ? Number(block.order) + index / 1000 : index;
  });
  blocks.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  blocks.forEach((block, index) => {
    block.order = index;
  });

  const totalBytes = assets.reduce((sum, asset) => sum + asset.size, 0);
  const estimate = await getStorageEstimate();
  if (estimate.quota > 0 && estimate.usage + totalBytes > estimate.quota - 8 * 1024 * 1024) {
    throw new Error("浏览器本地存储空间不足，无法导入这个备份。请先清理一些数据。");
  }

  const bundle: ProjectBundle = { project, document, pages, blocks };
  await db.transaction(
    "rw",
    [db.assets, db.projects, db.documents, db.pages, db.contentBlocks],
    async () => {
      if (assets.length) await db.assets.bulkAdd(assets);
      await db.projects.add(project);
      await db.documents.add(document);
      await db.pages.bulkAdd(pages);
      if (blocks.length) await db.contentBlocks.bulkAdd(blocks);
    },
  );
  void bundle;
  return { projectId, title: project.title, importedAssets: assets.length };
}

export async function exportFullBackup(): Promise<string> {
  const [projects, documents, pages, blocks, assets, templates, settings, history] = await Promise.all([
    db.projects.toArray(),
    db.documents.toArray(),
    db.pages.toArray(),
    db.contentBlocks.toArray(),
    db.assets.toArray(),
    db.templates.toArray(),
    db.settings.toArray(),
    db.history.toArray(),
  ]);
  const zip = new JSZip();
  const manifest = await packAssets(zip, assets);
  zip.file(
    "backup.json",
    JSON.stringify(
      {
        format: "mlu-full-backup",
        version: 1,
        exportedAt: new Date().toISOString(),
        data: { projects, documents, pages, blocks, templates, settings, history },
        assets: manifest,
      },
      null,
      2,
    ),
  );
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
  const filename = `my-little-universe-full-backup-${new Date().toISOString().slice(0, 10)}.zip`;
  downloadBlob(blob, filename);
  return filename;
}

export async function importFullBackup(file: File): Promise<{ projects: number; assets: number }> {
  if (file.size > MAX_BACKUP_FILE) throw new Error("备份文件过大，无法导入。");
  const zip = await JSZip.loadAsync(file);
  validateZipPaths(zip);
  const entry = zip.file("backup.json");
  if (!entry) throw new Error("这不是有效的完整备份：找不到 backup.json。");
  const parsed = JSON.parse(await entry.async("string")) as Record<string, unknown>;
  if (parsed.format !== "mlu-full-backup" || Number(parsed.version) !== 1) {
    throw new Error("完整备份格式不受支持，或者来自更新的版本。");
  }
  const data = parsed.data;
  if (!isRecord(data)) throw new Error("备份数据不完整。");
  const manifest = Array.isArray(parsed.assets) ? parsed.assets : [];
  const { assets } = await parseAssetsFromZip(zip, manifest, { remap: false });
  const projects = Array.isArray(data.projects) ? data.projects.filter(isRecord) : [];
  const documents = Array.isArray(data.documents) ? data.documents.filter(isRecord) : [];
  const pages = Array.isArray(data.pages) ? data.pages.filter(isRecord) : [];
  const blocks = Array.isArray(data.blocks) ? data.blocks.filter(isRecord) : [];
  const templates = Array.isArray(data.templates) ? data.templates.filter(isRecord) : [];
  const history = Array.isArray(data.history) ? data.history.filter(isRecord) : [];
  const settings = Array.isArray(data.settings) ? data.settings.filter(isRecord) : [];

  const now = Date.now();
  await db.transaction(
    "rw",
    [db.projects, db.documents, db.pages, db.contentBlocks, db.assets, db.templates, db.settings, db.history],
    async () => {
      await Promise.all([
        db.projects.clear(),
        db.documents.clear(),
        db.pages.clear(),
        db.contentBlocks.clear(),
        db.assets.clear(),
        db.templates.clear(),
        db.settings.clear(),
        db.history.clear(),
      ]);
      if (assets.length) await db.assets.bulkPut(assets);
      if (projects.length) {
        await db.projects.bulkPut(
          projects.map((project) => ({
            ...(project as unknown as Project),
            id: safeString(project.id, uid("prj")),
            title: safeString(project.title, "Imported project"),
            updatedAt: Number(project.updatedAt) || now,
            createdAt: Number(project.createdAt) || now,
            lastOpenedAt: Number(project.lastOpenedAt) || now,
          })),
        );
      }
      if (documents.length) await db.documents.bulkPut(documents as unknown as DocumentRecord[]);
      if (pages.length) {
        await db.pages.bulkPut(
          pages.map((raw) => {
            const page = raw as unknown as PageRecord;
            const kind = ["content", "cover", "timeline", "letter", "index", "gallery", "closing"].includes(
              String(page.kind),
            )
              ? page.kind
              : "content";
            return {
              ...page,
              title: safeString(page.title, "Page").slice(0, 120),
              kind,
              style: sanitizePageStyle(page.style),
              order: Number.isFinite(Number(page.order)) ? Number(page.order) : 0,
            } as PageRecord;
          }),
        );
      }
      if (blocks.length) {
        await db.contentBlocks.bulkPut(
          blocks.map((raw) => {
            const block = raw as unknown as ContentBlock;
            const type = KNOWN_BLOCK_TYPES.includes(String(block.type)) ? block.type : "paragraph";
            return {
              ...block,
              type,
              title: safeString(block.title, "Module").slice(0, 140),
              data: isRecord(block.data) ? block.data : {},
              style: sanitizeBlockStyle(block.style),
              order: Number.isFinite(Number(block.order)) ? Number(block.order) : 0,
            } as ContentBlock;
          }),
        );
      }
      if (templates.length) await db.templates.bulkPut(templates as unknown as TemplateRecord[]);
      if (settings.length) await db.settings.bulkPut(settings as unknown as AppSettings[]);
      if (history.length) await db.history.bulkPut(history as unknown as HistoryRecord[]);
    },
  );
  return { projects: projects.length, assets: assets.length };
}

export function backupFormatHelper(): string {
  return `ZIP (project.json + assets) · max ${MAX_BACKUP_FILE / 1024 / 1024}MB`;
}
