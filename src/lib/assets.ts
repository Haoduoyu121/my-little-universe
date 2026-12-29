import { db } from "./db";
import type { AssetCategory, AssetRecord } from "./types";
import { mimeForExtension, uid } from "./utils";

export const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif"];
export const FONT_EXTENSIONS = ["ttf", "otf", "woff", "woff2"];
export const MUSIC_EXTENSIONS = ["mp3", "wav", "ogg", "m4a"];

export const ASSET_CATEGORY_LABELS: Record<AssetCategory, string> = {
  image: "图片",
  font: "字体",
  music: "音乐",
  sticker: "贴纸",
  background: "背景",
};

export const ASSET_ACCEPT: Record<AssetCategory, string> = {
  image: ".png,.jpg,.jpeg,.webp,.gif",
  sticker: ".png,.jpg,.jpeg,.webp,.gif",
  background: ".png,.jpg,.jpeg,.webp,.gif",
  font: ".ttf,.otf,.woff,.woff2",
  music: ".mp3,.wav,.ogg,.m4a",
};

export const MAX_ASSET_BYTES: Record<AssetCategory, number> = {
  image: 25 * 1024 * 1024,
  sticker: 25 * 1024 * 1024,
  background: 25 * 1024 * 1024,
  font: 20 * 1024 * 1024,
  music: 60 * 1024 * 1024,
};

export function fileExtension(name: string): string {
  const index = name.lastIndexOf(".");
  return index >= 0 ? name.slice(index + 1).toLowerCase() : "";
}

export function detectAssetCategory(file: File): AssetCategory | null {
  const ext = fileExtension(file.name);
  if (IMAGE_EXTENSIONS.includes(ext)) return "image";
  if (FONT_EXTENSIONS.includes(ext)) return "font";
  if (MUSIC_EXTENSIONS.includes(ext)) return "music";
  return null;
}

export function validateAssetFile(file: File, category: AssetCategory): string | null {
  const ext = fileExtension(file.name);
  if (category === "image" || category === "sticker" || category === "background") {
    if (!IMAGE_EXTENSIONS.includes(ext)) {
      return "图片仅支持 PNG、JPG、JPEG、WEBP 与 GIF。";
    }
  } else if (category === "font") {
    if (!FONT_EXTENSIONS.includes(ext)) return "字体仅支持 TTF、OTF、WOFF 与 WOFF2。";
  } else if (category === "music") {
    if (!MUSIC_EXTENSIONS.includes(ext)) return "音乐仅支持 MP3、WAV、OGG 与 M4A。";
  }
  if (file.size === 0) return "这个文件是空的。";
  if (file.size > MAX_ASSET_BYTES[category]) {
    const limit = Math.round(MAX_ASSET_BYTES[category] / 1024 / 1024);
    return `文件太大，${ASSET_CATEGORY_LABELS[category]}最多支持 ${limit}MB。`;
  }
  return null;
}

/** Read natural pixel dimensions from an image blob without uploading it anywhere. */
export async function detectImageDimensions(
  blob: Blob,
): Promise<{ width: number; height: number } | null> {
  try {
    if (typeof createImageBitmap === "function") {
      const bitmap = await createImageBitmap(blob);
      const size = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return size.width > 0 && size.height > 0 ? size : null;
    }
    if (typeof document !== "undefined") {
      const url = URL.createObjectURL(blob);
      try {
        const image = await new Promise<HTMLImageElement>((resolve, reject) => {
          const element = new Image();
          element.onload = () => resolve(element);
          element.onerror = () => reject(new Error("Unable to read image"));
          element.src = url;
        });
        return image.naturalWidth > 0 && image.naturalHeight > 0
          ? { width: image.naturalWidth, height: image.naturalHeight }
          : null;
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  } catch {
    // Some formats or browsers cannot decode dimensions; the editor falls back to 4:3.
  }
  return null;
}

/**
 * Returns an image asset with natural dimensions, reading the Blob and storing
 * metadata back into IndexedDB if an older record (or an imported record) does
 * not have it yet.
 */
export async function ensureAssetDimensions(asset: AssetRecord): Promise<AssetRecord> {
  if (asset.width && asset.height) return asset;
  if (!["image", "sticker", "background"].includes(asset.type)) return asset;
  const dimensions = await detectImageDimensions(asset.blob);
  if (!dimensions) return asset;
  const updated: AssetRecord = { ...asset, ...dimensions };
  try {
    await db.assets.update(asset.id, { width: dimensions.width, height: dimensions.height, updatedAt: Date.now() });
  } catch {
    // The caller can still use the detected dimensions even if persisting fails.
  }
  return updated;
}

export async function getStorageEstimate(): Promise<{
  usage: number;
  quota: number;
  persisted: boolean;
}> {
  let usage = 0;
  let quota = 0;
  try {
    if (navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      usage = estimate.usage ?? 0;
      quota = estimate.quota ?? 0;
    }
  } catch {
    // Storage manager can be unavailable in private windows.
  }
  let persisted = false;
  try {
    if (navigator.storage?.persisted) {
      persisted = await navigator.storage.persisted();
    }
  } catch {
    persisted = false;
  }
  return { usage, quota, persisted };
}

export async function ensureStorageCapacity(fileSize: number): Promise<string | null> {
  const { usage, quota } = await getStorageEstimate();
  if (!quota) return null;
  const headroom = quota - usage;
  const safetyMargin = 8 * 1024 * 1024;
  if (fileSize + safetyMargin > headroom) {
    return "浏览器本地存储空间不足。请先导出备份，再删除一些作品或素材后重试。";
  }
  return null;
}

export async function uploadAssetFile(
  file: File,
  category?: AssetCategory,
): Promise<AssetRecord> {
  const detected = category ?? detectAssetCategory(file);
  if (!detected) {
    throw new Error("不支持的文件类型。请上传图片、字体或音乐文件。");
  }
  const validationError = validateAssetFile(file, detected);
  if (validationError) throw new Error(validationError);
  const capacityError = await ensureStorageCapacity(file.size);
  if (capacityError) throw new Error(capacityError);

  const ext = fileExtension(file.name);
  const mime = file.type || mimeForExtension(ext);
  const normalizedBlob =
    file.type === mime ? file : new Blob([await file.arrayBuffer()], { type: mime });
  const dimensions =
    detected === "image" || detected === "sticker" || detected === "background"
      ? await detectImageDimensions(normalizedBlob)
      : null;
  const now = Date.now();
  const asset: AssetRecord = {
    id: uid("ast"),
    name: file.name.replace(/\.[^.]+$/, "") || "untitled",
    type: detected,
    mime,
    size: file.size,
    blob: normalizedBlob,
    width: dimensions?.width,
    height: dimensions?.height,
    favorite: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.assets.add(asset);
  return asset;
}

export async function updateAsset(
  assetId: string,
  patch: Partial<Pick<AssetRecord, "name" | "type" | "favorite">>,
): Promise<void> {
  await db.assets.update(assetId, { ...patch, updatedAt: Date.now() });
}

export async function deleteAssetFromLibrary(assetId: string): Promise<void> {
  await db.assets.delete(assetId);
}

export async function duplicateAsset(assetId: string): Promise<AssetRecord | null> {
  const asset = await db.assets.get(assetId);
  if (!asset) return null;
  const now = Date.now();
  const copy: AssetRecord = {
    ...asset,
    id: uid("ast"),
    name: `${asset.name} 副本`,
    createdAt: now,
    updatedAt: now,
  };
  await db.assets.add(copy);
  return copy;
}

export async function countAssetsByType(): Promise<Record<AssetCategory, number>> {
  const counts: Record<AssetCategory, number> = {
    image: 0,
    font: 0,
    music: 0,
    sticker: 0,
    background: 0,
  };
  const assets = await db.assets.toArray();
  for (const asset of assets) {
    counts[asset.type] = (counts[asset.type] ?? 0) + 1;
  }
  return counts;
}

export function isAssetCategory(value: string): value is AssetCategory {
  return ["image", "font", "music", "sticker", "background"].includes(value);
}

/** Turn an image file into a small data URL preview, useful for picker UIs. */
export async function generateImagePreview(file: File, maxSize = 320): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(maxSize / bitmap.width, maxSize / bitmap.height, 1);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext("2d");
    if (!context) return "";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.8);
  } finally {
    bitmap.close();
  }
}
