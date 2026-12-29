"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowUpDown,
  Copy,
  FolderHeart,
  Plus,
  Search,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { ProjectCard } from "@/components/ProjectCard";
import { ProjectEditDialog } from "@/components/ProjectEditDialog";
import { CreateProjectDialog } from "@/components/CreateProjectDialog";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState, LoadingBlock } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/providers/AppProviders";
import { db } from "@/lib/db";
import { deleteProject, duplicateProject } from "@/lib/repository";
import { importProjectZip } from "@/lib/export/backup";
import { studioHref } from "@/lib/routes";
import { getKind } from "@/lib/kinds";
import type { Project } from "@/lib/types";

type SortKey = "updated" | "created" | "title" | "kind";

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "updated", label: "最近编辑" },
  { value: "created", label: "最新创建" },
  { value: "title", label: "按名称" },
  { value: "kind", label: "按类型" },
];

export default function ProjectsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const projects = useLiveQuery(() => db.projects.orderBy("updatedAt").reverse().toArray(), []);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("updated");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setDialogOpen(true);
      router.replace("/projects", { scroll: false });
    }
  }, [searchParams, router]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = (projects ?? []).filter((project) => {
      if (!query) return true;
      const kind = getKind(project.projectKind);
      return [project.title, project.description, project.category, kind.name, kind.nameEn, project.id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
    const sorted = [...list];
    if (sort === "title") {
      sorted.sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
    } else if (sort === "created") {
      sorted.sort((a, b) => b.createdAt - a.createdAt);
    } else if (sort === "kind") {
      sorted.sort((a, b) => a.projectKind.localeCompare(b.projectKind) || b.updatedAt - a.updatedAt);
    } else {
      sorted.sort((a, b) => b.updatedAt - a.updatedAt);
    }
    return sorted;
  }, [projects, search, sort]);

  const handleDuplicate = useCallback(
    async (project: Project) => {
      if (duplicatingId) return;
      setDuplicatingId(project.id);
      try {
        const newId = await duplicateProject(project.id);
        if (newId) {
          toast("作品已复制，副本已放到书架上。");
        } else {
          toast("没有找到要复制的作品。", "error");
        }
      } catch (error) {
        toast(error instanceof Error ? error.message : "复制失败，请重试。", "error");
      } finally {
        setDuplicatingId(null);
      }
    },
    [duplicatingId, toast],
  );

  const handleImport = async (file: File) => {
    setImporting(true);
    setImportError(null);
    try {
      const result = await importProjectZip(file);
      toast(`已导入「${result.title}」，包含 ${result.importedAssets} 个素材。`);
      router.push(studioHref(result.projectId));
    } catch (error) {
      const message = error instanceof Error ? error.message : "导入失败。";
      setImportError(message);
      toast(message, "error");
    } finally {
      setImporting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProject(deleteTarget.id);
      toast(`《${deleteTarget.title}》已从本地删除。`);
      setDeleteTarget(null);
    } catch (error) {
      toast(error instanceof Error ? error.message : "删除失败，请重试。", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[1420px] px-5 py-10 md:px-8 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow mb-3">
              <FolderHeart className="h-3 w-3" /> YOUR SHELF
            </p>
            <h1 className="font-display text-[46px] font-medium leading-none tracking-[-0.03em] sm:text-[58px]">
              My Projects
            </h1>
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-[var(--muted)]">
              所有作品都安静地待在这台设备里。你可以随时继续写、复制一份重新开始，或删掉不再需要的篇章。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={importInputRef}
              type="file"
              accept=".zip,application/zip"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handleImport(file);
                event.target.value = "";
              }}
            />
            <Button
              variant="secondary"
              size="lg"
              icon={<Upload className="h-4 w-4" />}
              onClick={() => importInputRef.current?.click()}
              loading={importing}
              disabled={importing}
            >
              {importing ? "正在导入…" : "导入备份"}
            </Button>
            <Button
              variant="primary"
              size="lg"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => setDialogOpen(true)}
            >
              创建新作品
            </Button>
          </div>
        </div>
        {importError && (
          <div className="mt-4 flex items-start gap-2 rounded-[16px] border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-[11.5px] leading-relaxed text-[var(--danger)]">
            <span className="mt-0.5">!</span>
            <p className="flex-1">{importError}</p>
            <button type="button" onClick={() => setImportError(null)} className="shrink-0 text-[var(--muted)]" aria-label="关闭导入错误">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="panel-soft mt-8 flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--faint)]" />
            <input
              ref={searchRef}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="input border-transparent bg-[var(--surface)] pl-10 pr-9"
              placeholder="搜索作品名称、类型、简介… 按 / 快速聚焦"
              aria-label="搜索作品"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--faint)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                aria-label="清除搜索"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <ArrowUpDown className="ml-1 h-3.5 w-3.5 text-[var(--faint)]" />
            <select
              className="select h-[42px] min-w-[132px] border-transparent bg-[var(--surface)]"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              aria-label="排序方式"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 px-1">
          <p className="text-[11.5px] text-[var(--muted)]">
            {projects === undefined ? (
              "正在打开书架…"
            ) : (
              <>
                共 <span className="font-semibold text-[var(--ink)]">{projects.length}</span> 本作品
                {search.trim() ? (
                  <>
                    {" "}
                    · 搜索到 <span className="font-semibold text-[var(--ink)]">{filtered.length}</span> 本
                  </>
                ) : null}
              </>
            )}
          </p>
          {projects && projects.length > 0 && (
            <span className="hidden items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--faint)] sm:inline-flex">
              <Sparkles className="h-3 w-3" /> auto-saved locally
            </span>
          )}
        </div>

        <div className="mt-5">
          {projects === undefined ? (
            <LoadingBlock label="正在打开你的书架…" />
          ) : projects.length === 0 ? (
            <EmptyState
              icon={<FolderHeart className="h-6 w-6" />}
              eyebrow="A FRESH START"
              title="书架上还没有作品"
              description="从六种创作入口里选一个开始。这里没有必须填写的字段，也不用先想好结局。"
              action={
                <Button
                  variant="primary"
                  icon={<Plus className="h-4 w-4" />}
                  onClick={() => setDialogOpen(true)}
                >
                  创建第一份作品
                </Button>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="没有找到匹配的作品"
              description={`没有找到与「${search}」相关的作品。试试更短的关键词，或者换一种排序。`}
              action={
                <Button variant="secondary" onClick={() => setSearch("")}>
                  清除搜索
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  showActions
                  height={300}
                  onEdit={(item) => setEditing(item)}
                  onDuplicate={(item) => void handleDuplicate(item)}
                  onDelete={(item) => setDeleteTarget(item)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="mt-12 flex items-start gap-3 rounded-[22px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-4 text-[11.5px] leading-relaxed text-[var(--muted)]">
          <Copy className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            复制作品只会复制页面和文字内容，不会重复占用素材库里的图片与字体。
            删除作品前请确认已经导出备份；素材库中的资源不会被一起删除。
          </p>
        </div>
      </div>

      <CreateProjectDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
      <ProjectEditDialog project={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        title={deleteTarget ? `删除《${deleteTarget.title}》？` : "删除作品？"}
        description={
          <div className="space-y-2">
            <p>
              这个作品的全部页面、内容模块与历史版本都会从这台设备的浏览器中永久移除，且无法恢复。
            </p>
            <p className="text-[var(--ink)]">素材库里的图片、字体和音乐不会被删除。</p>
            <p>如果还想留下它，建议先到编辑器里导出 ZIP 备份。</p>
          </div>
        }
        confirmLabel={deleting ? "正在删除…" : "确认删除"}
        loading={deleting}
      />
    </>
  );
}
