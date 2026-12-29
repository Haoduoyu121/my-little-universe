"use client";

import { useEffect, useState, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarHeart,
  Check,
  GitCommitVertical,
  HeartHandshake,
  Mail,
  Sparkles,
  SunMedium,
  WandSparkles,
  type LucideProps,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { ScaffoldPreview } from "@/components/ScaffoldPreview";
import { useSettings, useToast } from "@/components/providers/AppProviders";
import { PROJECT_KINDS, getKind, type KindDefinition } from "@/lib/kinds";
import { THEME_LIST, getTheme } from "@/lib/themes";
import { createProject } from "@/lib/repository";
import { studioHref } from "@/lib/routes";
import type { ProjectKind, ThemeId } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<string, ComponentType<LucideProps>> = {
  sparkles: Sparkles,
  heartHandshake: HeartHandshake,
  gitCommitVertical: GitCommitVertical,
  calendarHeart: CalendarHeart,
  sunMedium: SunMedium,
  mail: Mail,
};

interface CreateProjectDialogProps {
  open: boolean;
  onClose: () => void;
  initialKind?: ProjectKind | null;
  initialThemeId?: ThemeId | null;
}

export function CreateProjectDialog({
  open,
  onClose,
  initialKind = null,
  initialThemeId = null,
}: CreateProjectDialogProps) {
  const router = useRouter();
  const { settings } = useSettings();
  const { toast } = useToast();
  const [kind, setKind] = useState<ProjectKind | null>(initialKind);
  const [variant, setVariant] = useState<string>("");
  const [themeId, setThemeId] = useState<ThemeId>(settings.defaultThemeId);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCreating(false);
    setThemeId(initialThemeId ?? settings.defaultThemeId);
    if (initialKind) {
      const def = getKind(initialKind);
      setKind(initialKind);
      setVariant(def.variants[0]?.id ?? "complete");
      setTitle(def.defaultTitle);
    } else {
      setKind(null);
      setVariant("");
      setTitle("");
    }
  }, [open, initialKind, initialThemeId, settings.defaultThemeId]);

  const definition = kind ? getKind(kind) : null;
  const selectedVariant = definition?.variants.find((item) => item.id === variant) ?? definition?.variants[0];

  const selectKind = (next: KindDefinition) => {
    setKind(next.id);
    setVariant(next.variants[0]?.id ?? "complete");
    setTitle(next.defaultTitle);
  };

  const handleCreate = async () => {
    if (!kind || !definition) return;
    setCreating(true);
    try {
      const { bundle } = await createProject({
        title: title.trim() || definition.defaultTitle,
        projectKind: kind,
        variant: selectedVariant?.id,
        themeId,
        category: definition.nameEn,
        description: "",
      });
      toast("新作品已创建，开始写你们的故事吧。");
      onClose();
      router.push(studioHref(bundle.project.id));
    } catch (error) {
      setCreating(false);
      toast(error instanceof Error ? error.message : "创建作品失败，请稍后重试。", "error");
    }
  };

  const previewVariant = selectedVariant?.id;

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!creating) onClose();
      }}
      size="xl"
      title={definition ? definition.nameEn : "What are we making?"}
      description={
        definition
          ? definition.name
          : "选择一种开始的方式。之后你随时可以增删页面与模块，内容不会被类型限制。"
      }
      footer={
        definition ? (
          <>
            <Button
              variant="ghost"
              icon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => setKind(null)}
              disabled={creating}
              className="mr-auto"
            >
              换一种开始
            </Button>
            <Button variant="ghost" onClick={onClose} disabled={creating}>
              取消
            </Button>
            <Button
              variant="primary"
              icon={<WandSparkles className="h-4 w-4" />}
              onClick={() => void handleCreate()}
              loading={creating}
              data-autofocus={!title ? true : undefined}
            >
              创建作品
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
        )
      }
    >
      {!definition ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {PROJECT_KINDS.map((item) => {
            const Icon = ICONS[item.icon] ?? Sparkles;
            const theme = getTheme(item.defaultTheme);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectKind(item)}
                className="group flex items-start gap-4 rounded-[22px] border border-[var(--line)] bg-[var(--surface)] p-4 text-left transition hover:-translate-y-0.5 hover:border-[var(--line-strong)] hover:shadow-soft"
              >
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[#30251e]"
                  style={{ background: theme.palette.highlight }}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="font-display text-[20px] font-semibold leading-tight text-[var(--ink)]">
                      {item.nameEn}
                    </span>
                    <span className="font-mono text-[9px] text-[var(--muted)]">{item.index}</span>
                  </span>
                  <span className="mt-0.5 block text-[12.5px] font-medium text-[var(--muted)]">{item.name}</span>
                  <span className="mt-2 block text-[12px] leading-relaxed text-[var(--muted)]">
                    {item.short}
                  </span>
                </span>
                <span className="mt-1 text-[var(--faint)] transition group-hover:translate-x-0.5 group-hover:text-[var(--ink)]">
                  →
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <div className="hidden lg:block">
            <div className="overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--surface-2)] p-3">
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="label">LIVE PREVIEW</span>
                <span className="font-mono text-[9px] text-[var(--faint)]">01 / {selectedVariant?.pages.length ?? 1}</span>
              </div>
              <div className="overflow-hidden rounded-[18px] shadow-soft">
                <ScaffoldPreview
                  kind={kind ?? "dream-profile"}
                  variant={previewVariant}
                  themeId={themeId}
                  pageIndex={definition.id === "dream-profile" && previewVariant === "complete" ? 0 : 0}
                  width={250}
                  cropHeight={360}
                  title={title.trim() || definition.defaultTitle}
                />
              </div>
              <p className="mt-3 text-center text-[10px] leading-relaxed text-[var(--faint)]">
                你看到的是真实模板页面，内容创建后都能修改。
              </p>
            </div>
          </div>

          <div className="min-w-0 space-y-6">
            <div>
              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                  style={{ background: getTheme(themeId).palette.highlight, color: "#30251e" }}
                >
                  {(() => {
                    const Icon = ICONS[definition.icon] ?? Sparkles;
                    return <Icon className="h-5 w-5" />;
                  })()}
                </span>
                <div>
                  <h3 className="font-display text-2xl font-semibold leading-tight">{definition.name}</h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">
                    {definition.longDescription}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="new-project-title">
                作品名称
              </label>
              <input
                id="new-project-title"
                className="input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={definition.defaultTitle}
                data-autofocus
                maxLength={80}
              />
              <p className="field-hint">不用急着想好，之后可以随时改名。</p>
            </div>

            {definition.variants.length > 1 && (
              <div>
                <p className="field-label">选择内容结构</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {definition.variants.map((option) => {
                    const active = selectedVariant?.id === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setVariant(option.id)}
                        className={cn(
                          "rounded-[18px] border p-3 text-left transition",
                          active
                            ? "border-[var(--ink)] bg-[var(--surface-2)] shadow-[0_0_0_1px_var(--ink)]"
                            : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--line-strong)]",
                        )}
                      >
                        <span className="flex items-start justify-between gap-2">
                          <span className="font-mono text-[9.5px] font-semibold tracking-[0.08em] text-[var(--ink)]">
                            {option.name}
                          </span>
                          {active && (
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--surface)]">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </span>
                        <span className="mt-1 block text-[11.5px] font-medium text-[var(--muted)]">
                          {option.nameEn}
                        </span>
                        <span className="mt-1.5 block text-[11px] leading-relaxed text-[var(--muted)]">
                          {option.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <p className="field-label">选择视觉主题</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {THEME_LIST.map((theme) => {
                  const active = theme.id === themeId;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setThemeId(theme.id)}
                      className={cn(
                        "rounded-[16px] border p-2 text-left transition",
                        active
                          ? "border-[var(--ink)] bg-[var(--surface-2)] shadow-[0_0_0_1px_var(--ink)]"
                          : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--line-strong)]",
                      )}
                    >
                      <span
                        className="block h-12 rounded-[10px]"
                        style={{ background: theme.previewCss }}
                      />
                      <span className="mt-2 flex items-center justify-between gap-1">
                        <span className="text-[11px] font-semibold text-[var(--ink)]">{theme.name}</span>
                        {active && <Check className="h-3 w-3 text-[var(--accent-strong)]" />}
                      </span>
                      <span className="block font-mono text-[8px] uppercase tracking-wider text-[var(--faint)]">
                        {theme.nameEn}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="field-hint">
                主题只改变视觉，不会改变你写下的内容。创建后在编辑器里也可以随时切换。
              </p>
            </div>

            <div>
              <p className="field-label">预置页面 · {selectedVariant?.pages.length ?? 1} 页</p>
              <div className="flex flex-wrap gap-1.5">
                {(selectedVariant?.pages ?? ["CONTENT"]).map((pageTitle) => (
                  <span key={pageTitle} className="chip py-1 text-[10px]">
                    {pageTitle}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
