"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Expand,
  List,
  Minimize,
  Sparkles,
} from "lucide-react";
import { ScaledPublication } from "@/components/editor/ScaledPublication";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, LoadingBlock } from "@/components/ui/EmptyState";
import { getProjectBundle } from "@/lib/repository";
import { studioHref } from "@/lib/routes";
import { getTheme } from "@/lib/themes";
import type { PageRecord, ProjectBundle } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PAGE_KIND_LABELS } from "@/lib/kinds";

export default function PreviewClient() {
  const projectId = useSearchParams().get("project") ?? "";
  const [bundle, setBundle] = useState<ProjectBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [contentsOpen, setContentsOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getProjectBundle(projectId)
      .then((loaded) => {
        if (cancelled) return;
        if (!loaded) {
          setError("这本作品可能已经被删除。");
        } else {
          setBundle(loaded);
          const requestedPage = new URLSearchParams(window.location.search).get("page");
          if (requestedPage) {
            const visible = loaded.pages
              .filter((item) => item.visible)
              .slice()
              .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
            const requestedIndex = visible.findIndex((item) => item.id === requestedPage);
            setIndex(requestedIndex >= 0 ? requestedIndex : 0);
          }
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "读取作品失败。");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const visiblePages = useMemo(
    () =>
      (bundle?.pages ?? [])
        .filter((page) => page.visible)
        .slice()
        .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt),
    [bundle],
  );
  const page = visiblePages[Math.min(index, Math.max(0, visiblePages.length - 1))] ?? null;
  const pageCount = visiblePages.length;

  const go = useCallback(
    (direction: -1 | 1) => {
      setIndex((current) => Math.max(0, Math.min(pageCount - 1, current + direction)));
    },
    [pageCount],
  );

  useEffect(() => {
    if (index > pageCount - 1) setIndex(Math.max(0, pageCount - 1));
  }, [index, pageCount]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (contentsOpen) return;
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [contentsOpen, go]);

  useEffect(() => {
    const onFullscreenChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await (rootRef.current ?? document.documentElement).requestFullscreen();
    } catch {
      // Fullscreen can be blocked by browser policies; ignore silently.
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--bg)]">
        <LoadingBlock label="正在打开预览…" />
      </div>
    );
  }

  if (error || !bundle) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--bg)] px-6">
        <EmptyState
          icon={<Sparkles className="h-6 w-6" />}
          title="预览暂时打不开"
          description={error ?? "没有找到这本作品。"}
          action={
            <Link href="/projects" className="btn btn-primary">
              <ArrowLeft className="h-4 w-4" /> 回到书架
            </Link>
          }
        />
      </div>
    );
  }

  const theme = getTheme(bundle.document.themeId);

  if (!page || pageCount === 0) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-[var(--bg)] px-6">
        <EmptyState
          icon={<Sparkles className="h-6 w-6" />}
          title="这本作品还没有可见页面"
          description="回到编辑器，显示或添加一个页面后再来预览。"
          action={
            <Link href={studioHref(projectId)} className="btn btn-primary">
              <ArrowLeft className="h-4 w-4" /> 返回编辑
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className="preview-root flex h-screen flex-col overflow-hidden"
      style={{
        background: theme.previewCss,
        color: theme.palette.ink,
      }}
    >
      <header className="preview-header preview-topbar flex shrink-0 items-center gap-3 px-4 sm:px-6">
        <Link
          href={studioHref(projectId)}
          className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/70 px-3 py-2 text-[11.5px] font-semibold text-[#352c25] backdrop-blur transition hover:bg-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">返回编辑</span>
        </Link>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate font-display text-[18px] font-semibold leading-tight text-[#352c25] sm:text-[21px]">
            {bundle.project.title}
          </p>
          <p className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.2em] text-[#6f6053]">
            Preview · {theme.nameEn}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setContentsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/70 px-3 py-2 text-[11.5px] font-medium text-[#352c25] backdrop-blur transition hover:bg-white"
          >
            <List className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">目录</span>
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/70 px-3 py-2 text-[11.5px] font-medium text-[#352c25] backdrop-blur transition hover:bg-white"
          >
            {fullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Expand className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{fullscreen ? "退出全屏" : "全屏"}</span>
          </button>
        </div>
      </header>

      <main className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-2 sm:px-8 sm:pb-4">
        {pageCount > 1 && (
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={index === 0}
            className="preview-arrow preview-arrow-left"
            aria-label="上一页"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <div className="flex h-full min-h-0 w-full max-w-[1460px] items-center justify-center">
          <ScaledPublication
            key={page.id}
            page={page}
            blocks={bundle.blocks}
            allPages={visiblePages}
            document={bundle.document}
            theme={theme}
            fitMode="page"
            className="preview-page-enter flex h-full max-h-full items-center justify-center"
            showPageNumbers
          />
        </div>

        {pageCount > 1 && (
          <button
            type="button"
            onClick={() => go(1)}
            disabled={index === pageCount - 1}
            className="preview-arrow preview-arrow-right"
            aria-label="下一页"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </main>

      <footer className="flex h-[calc(58px+env(safe-area-inset-bottom,0px))] shrink-0 items-center justify-center gap-4 px-4 pb-[env(safe-area-inset-bottom,0px)]">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={index === 0}
          className="preview-footer-btn"
          aria-label="上一页"
        >
          <ChevronLeft className="h-4 w-4" /> 上一页
        </button>
        <span className="min-w-[82px] text-center font-mono text-[10px] tracking-[0.15em] text-[#4f443b]">
          {String(index + 1).padStart(2, "0")} / {String(pageCount).padStart(2, "0")}
        </span>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={index === pageCount - 1}
          className="preview-footer-btn"
          aria-label="下一页"
        >
          下一页 <ChevronRight className="h-4 w-4" />
        </button>
      </footer>

      <Modal
        open={contentsOpen}
        onClose={() => setContentsOpen(false)}
        size="md"
        title="页面目录"
        description={`共 ${pageCount} 页 · 点击任意页面开始预览`}
      >
        <div className="space-y-1.5">
          {visiblePages.map((item: PageRecord, itemIndex: number) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setIndex(itemIndex);
                setContentsOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-[16px] border px-3 py-2.5 text-left transition",
                itemIndex === index
                  ? "border-[var(--ink)] bg-[var(--surface-2)]"
                  : "border-[var(--line-soft)] hover:border-[var(--line)] hover:bg-[var(--surface-2)]",
              )}
            >
              <span className="w-6 shrink-0 text-center font-mono text-[10px] text-[var(--faint)]">
                {String(itemIndex + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-semibold text-[var(--ink)]">
                  {item.title || "未命名页面"}
                </span>
                <span className="block text-[10px] text-[var(--muted)]">
                  {PAGE_KIND_LABELS[item.kind]}
                </span>
              </span>
              {item.isCover && (
                <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[7px] uppercase tracking-wider text-[var(--accent-strong)]">
                  cover
                </span>
              )}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
