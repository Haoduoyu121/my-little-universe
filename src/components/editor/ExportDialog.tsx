"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  Braces,
  CheckCircle2,
  Download,
  FileText,
  Globe2,
  Image as ImageIcon,
  LoaderCircle,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useSettings, useToast } from "@/components/providers/AppProviders";
import { exportPageImages } from "@/lib/export/images";
import { exportProjectPdf } from "@/lib/export/pdf";
import { exportProjectHtml } from "@/lib/export/html";
import { exportProjectJson, exportProjectZip } from "@/lib/export/backup";
import type { ProjectBundle } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ExportDialogProps {
  open: boolean;
  onClose: () => void;
  bundle: ProjectBundle;
  currentPageId: string;
}

type BusyKind = "image" | "pdf" | "html" | "zip" | "json" | null;

interface ProgressState {
  done: number;
  total: number;
  label: string;
}

export function ExportDialog({ open, onClose, bundle, currentPageId }: ExportDialogProps) {
  const { settings } = useSettings();
  const { toast } = useToast();
  const [format, setFormat] = useState<"png" | "jpeg">(settings.exportFormat);
  const [scale, setScale] = useState<number>(settings.exportScale);
  const [scope, setScope] = useState<"current" | "all">("all");
  const [busy, setBusy] = useState<BusyKind>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);

  useEffect(() => {
    if (!open) return;
    setFormat(settings.exportFormat);
    setScale(settings.exportScale);
    setScope("all");
    setBusy(null);
    setProgress(null);
  }, [open, settings.exportFormat, settings.exportScale]);

  const visiblePages = useMemo(
    () => bundle.pages.filter((page) => page.visible).sort((a, b) => a.order - b.order),
    [bundle.pages],
  );
  const currentPage = bundle.pages.find((page) => page.id === currentPageId);
  const currentVisible = Boolean(currentPage?.visible);

  const run = async (kind: Exclude<BusyKind, null>, action: () => Promise<string>) => {
    if (busy) return;
    setBusy(kind);
    try {
      const message = await action();
      toast(message);
    } catch (error) {
      console.error(error);
      toast(error instanceof Error ? error.message : "导出失败，请稍后重试。", "error");
    } finally {
      setBusy(null);
      setProgress(null);
    }
  };

  const handleImageExport = () =>
    run("image", async () => {
      const pageIds =
        scope === "current"
          ? currentPageId
            ? [currentPageId]
            : []
          : visiblePages.map((page) => page.id);
      if (!pageIds.length) throw new Error("没有可以导出的页面。");
      const result = await exportPageImages(bundle, {
        format,
        scale,
        pageIds,
        quality: 0.95,
        onProgress: (done, total, label) => setProgress({ done, total, label }),
      });
      return result.zipped
        ? `已导出 ${result.files} 张图片，并打包为 ${result.filename}。`
        : `图片已导出：${result.filename}。`;
    });

  const handlePdf = () =>
    run("pdf", async () => {
      const result = await exportProjectPdf(bundle, {
        scale,
        onProgress: (done, total, label) => setProgress({ done, total, label }),
      });
      return `PDF 已导出：${result.filename}（${result.pages} 页）。`;
    });

  const handleHtml = () =>
    run("html", async () => {
      setProgress({ done: 0, total: 1, label: "正在打包图片与字体…" });
      const result = await exportProjectHtml(bundle);
      return `离线 HTML 已导出：${result.filename}（${(result.bytes / 1024 / 1024).toFixed(1)} MB）。`;
    });

  const handleZip = () =>
    run("zip", async () => {
      const filename = await exportProjectZip(bundle);
      return `项目备份已导出：${filename}。`;
    });

  const handleJson = () =>
    run("json", async () => {
      const filename = await exportProjectJson(bundle);
      return `项目 JSON 已导出：${filename}。`;
    });

  const disabled = Boolean(busy);
  const progressPercent = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!busy) onClose();
      }}
      size="lg"
      title="Export your universe"
      description="只导出最终作品，不包含编辑器界面。隐藏的页面会被跳过。"
      footer={
        <Button variant="ghost" onClick={onClose} disabled={disabled}>
          {disabled ? "正在导出…" : "关闭"}
        </Button>
      }
    >
      <div className="space-y-3">
        {progress && (
          <div className="rounded-[16px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-3">
            <div className="flex items-center justify-between gap-3 text-[11px] text-[var(--muted)]">
              <span>{progress.label}</span>
              <span className="font-mono">
                {progress.done}/{progress.total}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--line-soft)]">
              <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        )}

        {visiblePages.length === 0 && (
          <div className="rounded-[16px] border border-dashed border-[var(--line-strong)] px-4 py-3 text-[11.5px] leading-relaxed text-[var(--muted)]">
            当前没有可见页面。请先到页面设置里显示至少一页，再导出。
          </div>
        )}

        <section className="rounded-[22px] border border-[var(--line)] bg-[var(--surface)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                <ImageIcon className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-display text-[20px] font-semibold">高清图片</h3>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--muted)]">
                  当前页或全部页面，PNG / JPG，支持 1x–3x 高清导出。
                </p>
              </div>
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <p className="field-label">格式</p>
              <div className="segmented w-full">
                <button
                  type="button"
                  className={cn("flex-1", format === "png" && "is-active")}
                  onClick={() => setFormat("png")}
                  disabled={disabled}
                >
                  PNG
                </button>
                <button
                  type="button"
                  className={cn("flex-1", format === "jpeg" && "is-active")}
                  onClick={() => setFormat("jpeg")}
                  disabled={disabled}
                >
                  JPG
                </button>
              </div>
            </div>
            <div>
              <p className="field-label">范围</p>
              <div className="segmented w-full">
                <button
                  type="button"
                  className={cn("flex-1", scope === "current" && "is-active")}
                  onClick={() => setScope("current")}
                  disabled={disabled}
                >
                  当前页
                </button>
                <button
                  type="button"
                  className={cn("flex-1", scope === "all" && "is-active")}
                  onClick={() => setScope("all")}
                  disabled={disabled}
                >
                  全部
                </button>
              </div>
            </div>
            <div>
              <p className="field-label">清晰度</p>
              <select
                className="select h-[34px] text-[11.5px]"
                value={scale}
                onChange={(event) => setScale(Number(event.target.value))}
                disabled={disabled}
              >
                <option value={1}>1x · 标准</option>
                <option value={2}>2x · 高清</option>
                <option value={3}>3x · 超高清</option>
              </select>
            </div>
          </div>
          {scope === "current" && !currentVisible && (
            <p className="mt-2 text-[10.5px] text-[var(--danger)]">当前页面已隐藏，但仍然会单独导出这一页。</p>
          )}
          {scope === "all" && visiblePages.length > 1 && (
            <p className="mt-2 text-[10.5px] text-[var(--faint)]">全部页面会打包成一个 ZIP 文件下载。</p>
          )}
          <Button
            variant="primary"
            className="mt-4"
            icon={busy === "image" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            onClick={() => void handleImageExport()}
            disabled={disabled || visiblePages.length === 0}
          >
            {busy === "image" ? "正在导出图片…" : "Export Images"}
          </Button>
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <section className="rounded-[22px] border border-[var(--line-soft)] bg-[var(--surface)] p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--surface-2)] text-[var(--ink)]">
                <FileText className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-display text-[19px] font-semibold">PDF 电子书</h3>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--muted)]">
                  按页面顺序合成为多页 PDF，保持页面比例。
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              icon={busy === "pdf" ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              onClick={() => void handlePdf()}
              disabled={disabled || visiblePages.length === 0}
            >
              {busy === "pdf" ? "正在排版 PDF…" : "Export PDF"}
            </Button>
          </section>

          <section className="rounded-[22px] border border-[var(--line-soft)] bg-[var(--surface)] p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--surface-2)] text-[var(--ink)]">
                <Globe2 className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-display text-[19px] font-semibold">离线 HTML</h3>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--muted)]">
                  独立的网页文件，图片、字体与音乐都已内嵌，可离线翻阅。
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              icon={busy === "html" ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Globe2 className="h-3.5 w-3.5" />}
              onClick={() => void handleHtml()}
              disabled={disabled || visiblePages.length === 0}
            >
              {busy === "html" ? "正在打包网页…" : "Export HTML"}
            </Button>
          </section>
        </div>

        <section className="rounded-[22px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-[19px] font-semibold">备份与工程文件</h3>
              <p className="mt-1 max-w-md text-[11px] leading-relaxed text-[var(--muted)]">
                ZIP 会包含 project.json 和这个作品用到的图片、字体与音乐，可以在另一台设备或重新导入时完整恢复。
                JSON 只包含内容，不包含素材文件。
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={busy === "zip" ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Archive className="h-3.5 w-3.5" />}
                onClick={() => void handleZip()}
                disabled={disabled}
              >
                {busy === "zip" ? "正在打包…" : "ZIP 项目备份"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={busy === "json" ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Braces className="h-3.5 w-3.5" />}
                onClick={() => void handleJson()}
                disabled={disabled}
              >
                JSON
              </Button>
            </div>
          </div>
        </section>

        <div className="flex items-start gap-2 rounded-[16px] border border-[var(--line-soft)] px-3 py-2.5 text-[10.5px] leading-relaxed text-[var(--faint)]">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            导出只在你的浏览器里完成，不会上传作品。高清导出像素更大，生成时间也越长；如果导出 HTML，文件会比较大。
          </p>
        </div>
      </div>
    </Modal>
  );
}
