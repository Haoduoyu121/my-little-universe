"use client";

import { useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { CloudUpload, FileAudio, Heart, Image as ImageIcon, Search, Type, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { AssetPreview } from "@/components/publication/AssetImage";
import { useToast } from "@/components/providers/AppProviders";
import { db } from "@/lib/db";
import { ASSET_ACCEPT, uploadAssetFile } from "@/lib/assets";
import { userFontFamily } from "@/lib/themes";
import type { AssetCategory, AssetRecord } from "@/lib/types";
import { cn, formatBytes } from "@/lib/utils";

type PickerKind = "image" | "music" | "font";

interface AssetPickerDialogProps {
  open: boolean;
  onClose: () => void;
  kind?: PickerKind;
  onSelect: (asset: AssetRecord) => void;
  title?: string;
  description?: string;
}

const KIND_LABELS: Record<PickerKind, string> = {
  image: "图片",
  music: "音乐",
  font: "字体",
};

export function AssetPickerDialog({
  open,
  onClose,
  kind = "image",
  onSelect,
  title,
  description,
}: AssetPickerDialogProps) {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const assets = useLiveQuery(async () => {
    const types: AssetCategory[] =
      kind === "image" ? ["image", "sticker", "background"] : kind === "music" ? ["music"] : ["font"];
    return db.assets.where("type").anyOf(types).reverse().sortBy("createdAt");
  }, [kind]);

  const filtered = useMemo(() => {
    const list = (assets ?? []).slice().sort((a, b) => b.createdAt - a.createdAt);
    const query = search.trim().toLowerCase();
    return list.filter((asset) => {
      if (favoritesOnly && !asset.favorite) return false;
      if (query && !asset.name.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [assets, favoritesOnly, search]);

  const upload = async (files: FileList) => {
    if (!files.length) return;
    setUploading(true);
    try {
      const asset = await uploadAssetFile(files[0], kind);
      toast(`「${asset.name}」已上传到素材库并选用。`);
      onSelect(asset);
      onClose();
    } catch (error) {
      toast(error instanceof Error ? error.message : "上传失败，请重试。", "error");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const accept = ASSET_ACCEPT[kind];

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={title ?? `选择${KIND_LABELS[kind]}`}
      description={description ?? "从素材库中选择，或者直接上传一个新文件。"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button
            variant="primary"
            icon={uploading ? <CloudUpload className="h-4 w-4 animate-pulse" /> : <CloudUpload className="h-4 w-4" />}
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? "正在上传…" : "上传新文件"}
          </Button>
        </>
      }
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => {
          if (event.target.files?.length) void upload(event.target.files);
        }}
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--faint)]" />
          <input
            className="input input-sm pl-8 pr-8"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`搜索${KIND_LABELS[kind]}素材…`}
            data-autofocus
          />
          {search && (
            <button
              type="button"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--faint)]"
              onClick={() => setSearch("")}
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
            "inline-flex h-[34px] items-center justify-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition",
            favoritesOnly
              ? "border-transparent bg-[var(--accent)] text-white"
              : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]",
          )}
        >
          <Heart className="h-3 w-3" fill={favoritesOnly ? "currentColor" : "none"} />
          只看收藏
        </button>
      </div>

      {!assets ? (
        <div className="py-12 text-center text-sm text-[var(--muted)]">正在整理素材…</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[22px] border border-dashed border-[var(--line-strong)] px-5 py-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-strong)]">
            {kind === "music" ? <FileAudio className="h-5 w-5" /> : kind === "font" ? <Type className="h-5 w-5" /> : <ImageIcon className="h-5 w-5" />}
          </div>
          <p className="text-[13px] font-medium text-[var(--ink)]">
            {search.trim() || favoritesOnly ? "没有找到匹配的素材" : `素材库里还没有${KIND_LABELS[kind]}`}
          </p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--muted)]">
            点击下方按钮上传一个，它会立刻出现在这里并被选用。
          </p>
        </div>
      ) : (
        <div className="max-h-[380px] overflow-y-auto pr-1">
          {kind === "image" ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {filtered.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset);
                    onClose();
                  }}
                  className="group overflow-hidden rounded-[18px] border border-[var(--line-soft)] bg-[var(--surface-2)] text-left transition hover:-translate-y-0.5 hover:border-[var(--line-strong)] hover:shadow-soft"
                >
                  <span className="block aspect-[4/3] overflow-hidden bg-[var(--surface-soft)]">
                    <AssetPreview assetId={asset.id} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  </span>
                  <span className="flex items-center justify-between gap-2 px-2.5 pb-2.5 pt-2">
                    <span className="min-w-0">
                      <span className="block truncate text-[11.5px] font-medium">{asset.name}</span>
                      <span className="block font-mono text-[8px] uppercase tracking-wider text-[var(--faint)]">
                        {asset.type}
                      </span>
                    </span>
                    {asset.favorite && <Heart className="h-3 w-3 shrink-0 text-[var(--accent-strong)]" fill="currentColor" />}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset);
                    onClose();
                  }}
                  className="flex w-full items-center gap-3 rounded-[18px] border border-[var(--line-soft)] bg-[var(--surface)] p-3 text-left transition hover:border-[var(--line-strong)] hover:bg-[var(--surface-2)]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                    {kind === "music" ? <FileAudio className="h-5 w-5" /> : <Type className="h-5 w-5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium">{asset.name}</span>
                    <span className="block text-[10px] text-[var(--faint)]">
                      {formatBytes(asset.size)} · {asset.mime}
                    </span>
                    {kind === "font" && (
                      <span
                        className="mt-1 block truncate text-[19px] leading-tight text-[var(--ink)]"
                        style={{ fontFamily: `"${userFontFamily(asset.id)}", "DM Sans", sans-serif` }}
                      >
                        The quick brown fox · 你的故事
                      </span>
                    )}
                  </span>
                  {asset.favorite && <Heart className="h-3.5 w-3.5 shrink-0 text-[var(--accent-strong)]" fill="currentColor" />}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
