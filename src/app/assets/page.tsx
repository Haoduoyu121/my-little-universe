"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  CloudUpload,
  FileAudio,
  Heart,
  Image as ImageIcon,
  LoaderCircle,
  Music2,
  Search,
  Sparkles,
  Star,
  Type,
  X,
} from "lucide-react";
import { AssetDetailModal } from "@/components/assets/AssetDetailModal";
import { AssetPreview } from "@/components/publication/AssetImage";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState, LoadingBlock } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/providers/AppProviders";
import { db } from "@/lib/db";
import {
  ASSET_ACCEPT,
  ASSET_CATEGORY_LABELS,
  deleteAssetFromLibrary,
  getStorageEstimate,
  uploadAssetFile,
  updateAsset,
} from "@/lib/assets";
import { findAssetUsage } from "@/lib/repository";
import { userFontFamily } from "@/lib/themes";
import type { AssetCategory, AssetRecord } from "@/lib/types";
import { cn, formatBytes, formatRelativeTime } from "@/lib/utils";

type Filter = "all" | AssetCategory;
type UploadCategory = "auto" | AssetCategory;

const FILTERS: Array<{ value: Filter; label: string; icon: typeof ImageIcon }> = [
  { value: "all", label: "All", icon: Sparkles },
  { value: "image", label: "Images", icon: ImageIcon },
  { value: "sticker", label: "Stickers", icon: Star },
  { value: "background", label: "Backgrounds", icon: Sparkles },
  { value: "font", label: "Fonts", icon: Type },
  { value: "music", label: "Music", icon: Music2 },
];

const UPLOAD_ACCEPT = [
  ASSET_ACCEPT.image,
  ASSET_ACCEPT.sticker,
  ASSET_ACCEPT.background,
  ASSET_ACCEPT.font,
  ASSET_ACCEPT.music,
].join(",");

function isImageFamily(type: AssetCategory): boolean {
  return type === "image" || type === "sticker" || type === "background";
}

function AssetCard({
  asset,
  onOpen,
  onToggleFavorite,
}: {
  asset: AssetRecord;
  onOpen: () => void;
  onToggleFavorite: () => void;
}) {
  const imageFamily = isImageFamily(asset.type);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[24px] border border-[var(--line-soft)] bg-[var(--surface)] transition duration-300 hover:-translate-y-1 hover:border-[var(--line)] hover:shadow-soft">
      <button type="button" onClick={onOpen} className="block w-full text-left" aria-label={`打开素材 ${asset.name}`}>
        <div
          className="relative flex h-[188px] items-center justify-center overflow-hidden"
          style={{
            background: imageFamily
              ? "repeating-conic-gradient(var(--surface-2) 0% 25%, var(--surface-soft) 0% 50%) 50% / 20px 20px"
              : "var(--surface-2)",
          }}
        >
          {imageFamily ? (
            <AssetPreview assetId={asset.id} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
          ) : asset.type === "font" ? (
            <div className="px-5 text-center">
              <div
                className="text-[68px] leading-none text-[var(--ink)]"
                style={{ fontFamily: `"${userFontFamily(asset.id)}", "DM Sans", sans-serif` }}
              >
                Aa
              </div>
              <div className="mt-2 text-[11px] text-[var(--muted)]">点击查看字体样张</div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 px-5 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                <FileAudio className="h-6 w-6" />
              </div>
              <div className="flex h-8 items-end gap-1" aria-hidden>
                {[9, 18, 12, 26, 16, 22, 10, 20, 14, 25, 11].map((height, index) => (
                  <span
                    key={index}
                    className="w-1 rounded-full transition-all duration-500 group-hover:animate-pulse"
                    style={{
                      height,
                      animationDelay: `${index * 70}ms`,
                      background: "color-mix(in srgb, var(--accent) 55%, transparent)",
                    }}
                  />
                ))}
              </div>
              <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-[var(--faint)]">
                {asset.mime}
              </span>
            </div>
          )}
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/35 to-transparent opacity-70" />
          <span className="absolute bottom-2.5 left-3 rounded-full bg-black/35 px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider text-white backdrop-blur">
            {ASSET_CATEGORY_LABELS[asset.type]}
          </span>
        </div>
      </button>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onToggleFavorite();
        }}
        className={cn(
          "absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur transition",
          asset.favorite
            ? "bg-[var(--accent)] text-white"
            : "bg-black/25 text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
        )}
        aria-label={asset.favorite ? "取消收藏" : "收藏素材"}
        title={asset.favorite ? "取消收藏" : "收藏"}
      >
        <Heart className="h-3.5 w-3.5" fill={asset.favorite ? "currentColor" : "none"} />
      </button>

      <button type="button" onClick={onOpen} className="flex items-start justify-between gap-2 px-3.5 pb-3.5 pt-3 text-left">
        <span className="min-w-0">
          <span className="block truncate text-[12.5px] font-semibold text-[var(--ink)]">{asset.name}</span>
          <span className="mt-0.5 block text-[10px] text-[var(--faint)]">
            {formatBytes(asset.size)} · {formatRelativeTime(asset.createdAt)}
          </span>
        </span>
        <span className="mt-0.5 shrink-0 font-mono text-[8px] uppercase tracking-wider text-[var(--faint)]">
          {asset.mime.split("/").pop()}
        </span>
      </button>
    </article>
  );
}

export default function AssetsPage() {
  const { toast } = useToast();
  const assets = useLiveQuery(() => db.assets.orderBy("createdAt").reverse().toArray(), []);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [usage, setUsage] = useState<Array<{ projectId: string; projectTitle: string; where: string }>>([]);
  const [deleteTarget, setDeleteTarget] = useState<AssetRecord | null>(null);
  const [deleteUsage, setDeleteUsage] = useState<Array<{ projectId: string; projectTitle: string; where: string }>>([]);
  const [deleting, setDeleting] = useState(false);
  const [uploadCategory, setUploadCategory] = useState<UploadCategory>("auto");
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [storage, setStorage] = useState({ usage: 0, quota: 0, persisted: false });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshStorage = useCallback(async () => {
    setStorage(await getStorageEstimate());
  }, []);

  useEffect(() => {
    void refreshStorage();
  }, [refreshStorage]);

  const selectedAsset = useMemo(
    () => (assets ?? []).find((asset) => asset.id === selectedId) ?? null,
    [assets, selectedId],
  );

  useEffect(() => {
    let cancelled = false;
    if (!selectedId) {
      setUsage([]);
      return;
    }
    findAssetUsage(selectedId)
      .then((items) => {
        if (!cancelled) setUsage(items);
      })
      .catch(() => {
        if (!cancelled) setUsage([]);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const counts = useMemo(() => {
    const base: Record<Filter, number> = {
      all: 0,
      image: 0,
      sticker: 0,
      background: 0,
      font: 0,
      music: 0,
    };
    for (const asset of assets ?? []) {
      base.all += 1;
      base[asset.type] += 1;
    }
    return base;
  }, [assets]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (assets ?? []).filter((asset) => {
      if (filter !== "all" && asset.type !== filter) return false;
      if (favoritesOnly && !asset.favorite) return false;
      if (query && !asset.name.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [assets, filter, favoritesOnly, search]);

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (!list.length) return;
      setUploading(true);
      let success = 0;
      const errors: string[] = [];
      for (const file of list) {
        try {
          await uploadAssetFile(file, uploadCategory === "auto" ? undefined : uploadCategory);
          success += 1;
        } catch (error) {
          errors.push(error instanceof Error ? error.message : `${file.name} 上传失败`);
        }
      }
      setUploading(false);
      await refreshStorage();
      if (success > 0) {
        toast(`已添加 ${success} 个素材到你的素材库。`);
      }
      if (errors.length > 0) {
        toast(errors[0], "error");
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    [refreshStorage, toast, uploadCategory],
  );

  const handleToggleFavorite = async (asset: AssetRecord) => {
    await updateAsset(asset.id, { favorite: !asset.favorite });
  };

  const handleSaveAsset = async (patch: { name: string; type: AssetCategory }) => {
    if (!selectedAsset) return;
    await updateAsset(selectedAsset.id, patch);
    toast("素材信息已更新。");
  };

  const requestDelete = (asset: AssetRecord) => {
    setDeleteUsage(usage);
    setSelectedId(null);
    setDeleteTarget(asset);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAssetFromLibrary(deleteTarget.id);
      await refreshStorage();
      toast(`素材「${deleteTarget.name}」已删除。`);
      setDeleteTarget(null);
      setDeleteUsage([]);
    } catch (error) {
      toast(error instanceof Error ? error.message : "删除失败，请重试。", "error");
    } finally {
      setDeleting(false);
    }
  };

  const storagePercent = storage.quota > 0 ? Math.min(100, (storage.usage / storage.quota) * 100) : 0;
  const uploadCategoryLabel =
    uploadCategory === "auto" ? "自动识别类型" : `导入为${ASSET_CATEGORY_LABELS[uploadCategory]}`;

  return (
    <>
      <div
        className="mx-auto w-full max-w-[1420px] px-5 py-10 md:px-8 lg:py-14"
        onDragOver={(event) => {
          event.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={(event) => {
          if (event.currentTarget === event.target) setDragActive(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragActive(false);
          if (event.dataTransfer.files?.length) void handleFiles(event.dataTransfer.files);
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={UPLOAD_ACCEPT}
          className="sr-only"
          onChange={(event) => {
            if (event.target.files?.length) void handleFiles(event.target.files);
          }}
        />

        {dragActive && (
          <div className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center bg-[#20160e]/55 p-6 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-3 rounded-[30px] border-2 border-dashed border-white/70 bg-[var(--surface)] px-10 py-12 text-center text-[var(--ink)] shadow-2xl">
              <CloudUpload className="h-10 w-10 text-[var(--accent-strong)]" />
              <p className="font-display text-3xl">把它们放进你的素材库</p>
              <p className="text-[12px] text-[var(--muted)]">
                {uploadCategoryLabel} · 松开鼠标即可上传
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow mb-3">
              <ImageIcon className="h-3 w-3" /> YOUR ASSET LIBRARY
            </p>
            <h1 className="font-display text-[46px] font-medium leading-none tracking-[-0.03em] sm:text-[58px]">
              Assets
            </h1>
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-[var(--muted)]">
              图片、字体、音乐、贴纸与背景，都收在这个只属于你的素材库。上传一次，就能在不同作品里反复使用。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="select h-[42px] w-auto min-w-[144px] rounded-full bg-[var(--surface)]"
              value={uploadCategory}
              onChange={(event) => setUploadCategory(event.target.value as UploadCategory)}
              aria-label="上传分类"
            >
              <option value="auto">自动识别类型</option>
              <option value="image">导入为图片</option>
              <option value="sticker">导入为贴纸</option>
              <option value="background">导入为背景</option>
              <option value="font">导入为字体</option>
              <option value="music">导入为音乐</option>
            </select>
            <Button
              variant="primary"
              size="lg"
              icon={uploading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CloudUpload className="h-4 w-4" />}
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? "正在上传…" : "上传素材"}
            </Button>
          </div>
        </div>

        <div className="mt-8 grid gap-3 lg:grid-cols-[1fr_auto]">
          <div className="panel-soft flex flex-wrap items-center gap-2 p-2">
            <div className="flex flex-1 flex-wrap items-center gap-1">
              {FILTERS.map((item) => {
                const Icon = item.icon;
                const active = filter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setFilter(item.value)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11.5px] font-medium transition",
                      active
                        ? "bg-[var(--ink)] text-[var(--surface)]"
                        : "text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                    <span className={cn("font-mono text-[9px]", active ? "opacity-70" : "text-[var(--faint)]")}>
                      {counts[item.value]}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="relative w-full sm:w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--faint)]" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="input input-sm border-transparent bg-[var(--surface)] pl-8 pr-8"
                placeholder="搜索素材名称…"
                aria-label="搜索素材"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--faint)]"
                  aria-label="清除搜索"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setFavoritesOnly((value) => !value)}
              className={cn(
                "inline-flex h-[34px] items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-medium transition",
                favoritesOnly
                  ? "border-transparent bg-[var(--accent)] text-white"
                  : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--danger)]",
              )}
            >
              <Heart className="h-3.5 w-3.5" fill={favoritesOnly ? "currentColor" : "none"} />
              只看收藏
            </button>
          </div>

          <div className="panel-soft hidden min-w-[240px] items-center gap-3 px-4 py-3 lg:flex">
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[10px] text-[var(--muted)]">
                <span className="font-mono uppercase tracking-wider">Local storage</span>
                <span className="font-mono">{formatBytes(storage.usage)}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--line-soft)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${Math.max(storagePercent, storage.usage > 0 ? 2 : 0)}%` }}
                />
              </div>
              <p className="mt-1.5 text-[9.5px] text-[var(--faint)]">
                {storage.quota > 0 ? `已使用 ${storagePercent.toFixed(1)}% · 浏览器配额 ${formatBytes(storage.quota)}` : "正在读取存储配额…"}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-7">
          {assets === undefined ? (
            <LoadingBlock label="正在整理你的素材库…" />
          ) : (assets?.length ?? 0) === 0 ? (
            <div
              className="flex flex-col items-center justify-center rounded-[32px] border border-dashed border-[var(--line-strong)] px-6 py-14 text-center"
              style={{ background: "color-mix(in srgb, var(--surface) 60%, transparent)" }}
            >
              <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-[22px] bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                <CloudUpload className="h-7 w-7" />
              </span>
              <p className="label mb-2">NOTHING HERE YET</p>
              <h2 className="font-display text-[32px] font-semibold">你的素材库还是空的</h2>
              <p className="mt-2 max-w-md text-[13px] leading-relaxed text-[var(--muted)]">
                上传一张喜欢的梦图、一个特别的字体，或者一首属于你们的歌。它们会留在这台设备里，供所有作品使用。
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button
                  variant="primary"
                  icon={<CloudUpload className="h-4 w-4" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  选择文件上传
                </Button>
                <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                  也可以拖拽到这里
                </Button>
              </div>
              <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--faint)]">
                PNG · JPG · WEBP · GIF · TTF · OTF · WOFF · WOFF2 · MP3 · WAV · OGG · M4A
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title={search.trim() ? "没有找到匹配的素材" : favoritesOnly ? "还没有收藏的素材" : "这一类里还没有素材"}
              description={
                search.trim()
                  ? `没有找到名称为「${search}」的素材。`
                  : favoritesOnly
                    ? "把喜欢的素材点上一颗心，它们会出现在这里。"
                    : "换一个分类看看，或者上传一些新素材。"
              }
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setFavoritesOnly(false);
                    setFilter("all");
                  }}
                >
                  查看全部素材
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {filtered.map((asset) => (
                <AssetCard
                  key={asset.id}
                  asset={asset}
                  onOpen={() => setSelectedId(asset.id)}
                  onToggleFavorite={() => void handleToggleFavorite(asset)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="mt-12 grid gap-4 rounded-[26px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-6 sm:grid-cols-3">
          <div>
            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-strong)]">
              USED EVERYWHERE
            </p>
            <h3 className="mt-2 font-display text-[22px] font-semibold">一处上传，处处可用</h3>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--muted)]">
              在编辑器里选中图片或音乐模块，就能直接打开素材选择器，不必重复上传。
            </p>
          </div>
          <div>
            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-strong)]">
              CUSTOM FONTS
            </p>
            <h3 className="mt-2 font-display text-[22px] font-semibold">你的字体，你的笔迹</h3>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--muted)]">
              上传 TTF、OTF、WOFF、WOFF2 字体后，可以在页面样式与文字模块中选择它们。
            </p>
          </div>
          <div>
            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-strong)]">
              STAY LOCAL
            </p>
            <h3 className="mt-2 font-display text-[22px] font-semibold">文件不会离开你的设备</h3>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--muted)]">
              素材以 Blob 形式保存在浏览器的 IndexedDB 中。清除浏览器数据前，记得先在 Settings 里做完整备份。
            </p>
          </div>
        </div>
      </div>

      {selectedAsset && (
        <AssetDetailModal
          asset={selectedAsset}
          usage={usage}
          onClose={() => setSelectedId(null)}
          onSave={handleSaveAsset}
          onToggleFavorite={() => void handleToggleFavorite(selectedAsset)}
          onRequestDelete={() => requestDelete(selectedAsset)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        title={deleteTarget ? `删除素材「${deleteTarget.name}」？` : "删除素材？"}
        description={
          <div className="space-y-2">
            <p>这个文件会从这台设备的素材库中永久删除，且无法恢复。</p>
            {deleteUsage.length > 0 ? (
              <div className="rounded-[14px] border border-[var(--danger)] bg-[var(--surface)] p-3">
                <p className="font-medium text-[var(--danger)]">
                  它仍然被 {deleteUsage.length} 处作品内容使用：
                </p>
                <ul className="mt-1.5 space-y-1 text-[11px]">
                  {deleteUsage.slice(0, 4).map((item, index) => (
                    <li key={`${item.projectId}-${index}`}>
                      《{item.projectTitle}》 · {item.where}
                    </li>
                  ))}
                  {deleteUsage.length > 4 && <li>还有其他 {deleteUsage.length - 4} 处…</li>}
                </ul>
                <p className="mt-2">删除后，对应位置会显示缺失。建议先在作品里替换它。</p>
              </div>
            ) : (
              <p>目前没有作品在使用它。</p>
            )}
            <p>如果需要再次使用，需要重新上传原文件。</p>
          </div>
        }
        confirmLabel={deleting ? "正在删除…" : "确认删除"}
        loading={deleting}
      />
    </>
  );
}
