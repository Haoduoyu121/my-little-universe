"use client";

import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Image as ImageIcon, Search, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { AssetPreview } from "@/components/publication/AssetImage";
import { useToast } from "@/components/providers/AppProviders";
import { db } from "@/lib/db";
import { CATEGORY_OPTIONS, getKind } from "@/lib/kinds";
import { updateProject } from "@/lib/repository";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ProjectEditDialogProps {
  project: Project | null;
  onClose: () => void;
}

export function ProjectEditDialog({ project, onClose }: ProjectEditDialogProps) {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [coverAssetId, setCoverAssetId] = useState<string | undefined>(undefined);
  const [coverSearch, setCoverSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const assets = useLiveQuery(
    () => db.assets.where("type").anyOf(["image", "sticker", "background"]).toArray(),
    [],
  );

  useEffect(() => {
    if (!project) return;
    setTitle(project.title);
    setDescription(project.description ?? "");
    setCategory(project.category ?? "");
    setCoverAssetId(project.coverAssetId);
    setCoverSearch("");
    setSaving(false);
  }, [project]);

  const visibleAssets = useMemo(() => {
    const list = assets ?? [];
    const query = coverSearch.trim().toLowerCase();
    return query ? list.filter((asset) => asset.name.toLowerCase().includes(query)) : list;
  }, [assets, coverSearch]);

  if (!project) return null;
  const kind = getKind(project.projectKind);

  const handleSave = async () => {
    if (!title.trim()) {
      toast("请给作品起一个名字。", "error");
      return;
    }
    setSaving(true);
    try {
      await updateProject(project.id, {
        title: title.trim(),
        description: description.trim(),
        category,
        coverAssetId,
      });
      toast("作品资料已更新。");
      onClose();
    } catch (error) {
      setSaving(false);
      toast(error instanceof Error ? error.message : "保存失败，请重试。", "error");
    }
  };

  return (
    <Modal
      open={Boolean(project)}
      onClose={() => {
        if (!saving) onClose();
      }}
      size="lg"
      title="编辑作品资料"
      description={`${kind.name} · 项目资料会立即保存到本地`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            取消
          </Button>
          <Button variant="primary" onClick={() => void handleSave()} loading={saving}>
            保存修改
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <label className="field-label" htmlFor="edit-project-title">
            作品名称
          </label>
          <input
            id="edit-project-title"
            className="input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={80}
            data-autofocus
          />
        </div>

        <div>
          <label className="field-label" htmlFor="edit-project-description">
            作品简介
          </label>
          <textarea
            id="edit-project-description"
            className="textarea"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="写给这本小书的一句话，或者记录它关于什么。"
            rows={3}
            maxLength={280}
          />
          <p className="field-hint">{description.length}/280 · 可以留空。</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="edit-project-category">
              项目分类
            </label>
            <select
              id="edit-project-category"
              className="select"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {!CATEGORY_OPTIONS.includes(category) && category && (
                <option value={category}>{category}</option>
              )}
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div>
            <p className="field-label">内容类型</p>
            <div className="flex h-[42px] items-center rounded-[14px] border border-[var(--line-soft)] bg-[var(--surface-2)] px-3.5 text-[12px] text-[var(--muted)]">
              {kind.nameEn} · {kind.name}
            </div>
          </div>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="field-label mb-0">作品封面</p>
            <button
              type="button"
              onClick={() => setCoverAssetId(undefined)}
              className={cn(
                "rounded-full px-3 py-1 text-[11px] transition",
                !coverAssetId
                  ? "bg-[var(--ink)] text-[var(--surface)]"
                  : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]",
              )}
            >
              不设置封面
            </button>
          </div>
          {(assets?.length ?? 0) > 0 ? (
            <>
              <div className="relative mb-2.5">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--faint)]" />
                <input
                  className="input input-sm pl-8"
                  value={coverSearch}
                  onChange={(event) => setCoverSearch(event.target.value)}
                  placeholder="搜索素材名称…"
                />
                {coverSearch && (
                  <button
                    type="button"
                    onClick={() => setCoverSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--faint)]"
                    aria-label="清除搜索"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="grid max-h-[218px] grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-6">
                {visibleAssets.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setCoverAssetId(asset.id)}
                    className={cn(
                      "group relative aspect-square overflow-hidden rounded-[14px] border-2 bg-[var(--surface-2)] transition",
                      coverAssetId === asset.id
                        ? "border-[var(--ink)] shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--line-strong)]"
                        : "border-transparent hover:border-[var(--line-strong)]",
                    )}
                    title={asset.name}
                  >
                    <AssetPreview assetId={asset.id} className="h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-5 text-left text-[9px] text-white">
                      {asset.name}
                    </span>
                  </button>
                ))}
              </div>
              {visibleAssets.length === 0 && (
                <p className="rounded-2xl border border-dashed border-[var(--line)] px-4 py-6 text-center text-[12px] text-[var(--muted)]">
                  没有找到匹配的封面素材。
                </p>
              )}
            </>
          ) : (
            <div className="flex items-start gap-3 rounded-[18px] border border-dashed border-[var(--line)] bg-[var(--surface-2)] p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--muted)]">
                <ImageIcon className="h-4 w-4" />
              </span>
              <div className="text-[12px] leading-relaxed text-[var(--muted)]">
                素材库里还没有图片。你可以先上传图片，或者暂时使用第一页作为作品缩略图。
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
