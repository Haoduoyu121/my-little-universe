"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Layers,
  Palette,
  Sparkles,
  Star,
  Wand2,
} from "lucide-react";
import { CreateProjectDialog } from "@/components/CreateProjectDialog";
import { KindCard } from "@/components/home/KindCard";
import { ScaffoldPreview } from "@/components/ScaffoldPreview";
import { Button } from "@/components/ui/Button";
import { PROJECT_KINDS } from "@/lib/kinds";
import { THEME_LIST } from "@/lib/themes";
import type { ProjectKind, ThemeId } from "@/lib/types";

export default function TemplatesPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogKind, setDialogKind] = useState<ProjectKind | null>("dream-profile");
  const [dialogTheme, setDialogTheme] = useState<ThemeId | null>(null);

  const openKind = (kind: ProjectKind) => {
    setDialogKind(kind);
    setDialogTheme(null);
    setDialogOpen(true);
  };

  const openTheme = (themeId: ThemeId) => {
    setDialogKind("dream-profile");
    setDialogTheme(themeId);
    setDialogOpen(true);
  };

  return (
    <>
      <CreateProjectDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        initialKind={dialogKind}
        initialThemeId={dialogTheme}
      />

      <div className="mx-auto w-full max-w-[1420px] px-5 py-10 md:px-8 lg:py-14">
        <section className="relative overflow-hidden rounded-[34px] border border-[var(--line)] bg-[var(--surface)] px-6 py-10 shadow-[0_30px_80px_-55px_var(--shadow-color)] sm:px-10 lg:px-14 lg:py-14">
          <div
            className="pointer-events-none absolute right-0 top-0 h-full w-[48%] opacity-80"
            style={{
              background:
                "radial-gradient(circle at 66% 34%, var(--accent-soft), transparent 45%), radial-gradient(circle at 86% 76%, var(--sky), transparent 40%)",
            }}
          />
          <div className="relative max-w-2xl">
            <p className="eyebrow mb-4">
              <Layers className="h-3 w-3" /> TEMPLATE LIBRARY
            </p>
            <h1 className="font-display text-[46px] font-medium leading-[0.98] tracking-[-0.035em] sm:text-[62px]">
              Templates
            </h1>
            <p className="mt-5 text-[14px] leading-relaxed text-[var(--muted)]">
              六种内容结构，五套完整视觉主题。模板只负责打开第一扇门，走进去之后，
              每一个字段、每一页、每个字都可以按你的方式重新安排。
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="chip chip-accent"><Star className="h-3 w-3" /> 6 content starters</span>
              <span className="chip"><Palette className="h-3 w-3" /> 5 full themes</span>
              <span className="chip"><Wand2 className="h-3 w-3" /> 100% editable</span>
            </div>
          </div>
          <div className="pointer-events-none absolute right-10 top-1/2 hidden -translate-y-1/2 xl:block">
            <div className="relative h-[270px] w-[360px]">
              <div className="absolute right-4 top-2 w-[190px] rotate-[7deg] overflow-hidden rounded-[18px] border border-white bg-white p-2 shadow-soft">
                <ScaffoldPreview
                  kind="letters-memories"
                  variant="complete"
                  themeId="romantic"
                  pageIndex={0}
                  width={174}
                  cropHeight={250}
                  title="Letters & Memories"
                />
              </div>
              <div className="absolute left-2 top-10 w-[180px] -rotate-[7deg] overflow-hidden rounded-[18px] border border-white bg-white p-2 shadow-soft">
                <ScaffoldPreview
                  kind="timeline"
                  variant="complete"
                  themeId="editorial"
                  pageIndex={0}
                  width={164}
                  cropHeight={238}
                  title="Our Timeline"
                />
              </div>
              <span className="absolute bottom-0 right-10 rotate-[-3deg] font-hand text-[24px] text-[var(--accent-strong)]">
                pick a page, make it yours
              </span>
            </div>
          </div>
        </section>

        <section className="pt-14 lg:pt-20">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">
                <Sparkles className="h-3 w-3" /> CONTENT STARTERS
              </p>
              <h2 className="section-heading text-[34px] sm:text-[42px]">六种内容结构</h2>
              <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[var(--muted)]">
                从最简单的单页介绍，到完整九页梦向档案、八页年度特刊与多封信件。它们共享同一套编辑系统。
              </p>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {PROJECT_KINDS.map((kind) => (
              <KindCard key={kind.id} kind={kind} onCreate={openKind} />
            ))}
          </div>
        </section>

        <section className="pt-16 lg:pt-24">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">
                <Palette className="h-3 w-3" /> VISUAL THEMES
              </p>
              <h2 className="section-heading text-[34px] sm:text-[42px]">五套完整视觉主题</h2>
              <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[var(--muted)]">
                主题会完整改变整本作品的字体、纸张、配色、卡片样式与装饰。切换主题时，文字、图片和模块顺序都会原样保留。
              </p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {THEME_LIST.map((theme, index) => (
              <article
                key={theme.id}
                className="group flex flex-col overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--surface)] shadow-[0_24px_60px_-48px_var(--shadow-color)] transition duration-300 hover:-translate-y-1 hover:shadow-soft"
              >
                <div
                  className="relative flex h-[300px] items-start justify-center overflow-hidden pt-8"
                  style={{ background: theme.previewCss }}
                >
                  <span className="absolute left-5 top-5 z-20 font-mono text-[10px] font-semibold tracking-[0.15em] text-white/85 mix-blend-difference">
                    {String(index + 1).padStart(2, "0")} / {theme.label}
                  </span>
                  <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <span className="absolute -left-8 top-10 font-display text-[120px] leading-none text-white/20">✧</span>
                    <span className="absolute -right-4 bottom-6 font-display text-[100px] leading-none text-white/15">✦</span>
                  </div>
                  <div className="relative z-10 w-[210px] rotate-[-2deg] overflow-hidden rounded-[16px] border border-white/70 bg-white p-2 shadow-[0_30px_55px_-32px_rgba(50,30,15,.55)] transition duration-500 group-hover:-translate-y-1.5 group-hover:rotate-[0.5deg]">
                    <div className="flex items-center justify-between px-1 pb-1.5">
                      <span className="font-mono text-[6px] uppercase tracking-[0.18em] text-[#6c5a49]">
                        {theme.label} · SAMPLE
                      </span>
                      <span className="font-mono text-[6px] text-[#b39c86]">MLU</span>
                    </div>
                    <div className="overflow-hidden rounded-[9px]">
                      <ScaffoldPreview
                        kind="dream-profile"
                        variant="complete"
                        themeId={theme.id}
                        pageIndex={1}
                        width={194}
                        cropHeight={246}
                        title="About Me"
                      />
                    </div>
                  </div>
                  <span className="absolute bottom-4 right-5 font-hand text-[22px] leading-none text-white/90">
                    {theme.tagline}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-strong)]">
                        {theme.nameEn}
                      </p>
                      <h3 className="mt-1 font-display text-[26px] font-semibold leading-tight">{theme.name}</h3>
                    </div>
                    <div className="flex shrink-0 gap-1 pt-1">
                      {theme.swatches.map((swatch) => (
                        <span
                          key={swatch}
                          className="h-4 w-4 rounded-full border border-black/10 shadow-sm"
                          style={{ background: swatch }}
                          title={swatch}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-3 text-[12.5px] leading-relaxed text-[var(--muted)]">{theme.description}</p>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                    <button
                      type="button"
                      onClick={() => openTheme(theme.id)}
                      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink)] underline decoration-[var(--line-strong)] underline-offset-4 transition hover:decoration-[var(--ink)]"
                    >
                      用这个主题开始 <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-hand text-[19px] leading-none text-[var(--faint)]">
                      {theme.swatches[0]}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="pt-16 lg:pt-24">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                title: "内容永远属于你",
                en: "CONTENT FIRST",
                text: "所有文字、图片引用与模块结构都与视觉分离。主题只是一层可以随时更换的衣服。",
              },
              {
                title: "切换不会丢内容",
                en: "SWITCH SAFELY",
                text: "更换主题只会更新字体、配色与装饰。已经写下的东西、上传的图片和页面顺序都保持不变。",
              },
              {
                title: "从模板到自己的书",
                en: "MAKE IT YOURS",
                text: "模板里的每一页、每个字段、每个模块都可以删除、重命名、复制或重新排序。",
              },
            ].map((item) => (
              <div key={item.en} className="rounded-[26px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-6">
                <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-strong)]">
                  {item.en}
                </p>
                <h3 className="mt-2 font-display text-[24px] font-semibold">{item.title}</h3>
                <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--muted)]">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="pb-4 pt-16 lg:pt-20">
          <div
            className="flex flex-col items-center gap-5 rounded-[30px] border border-dashed border-[var(--line-strong)] px-6 py-10 text-center"
            style={{ background: "color-mix(in srgb, var(--surface) 60%, transparent)" }}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-strong)]">
              <Star className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-[30px] font-semibold">还没有找到想要的？从一张空白开始。</h2>
              <p className="mt-2 text-[13px] text-[var(--muted)]">
                所有入口都会生成可编辑的内容页。你可以把任何一本作品，改成完全不同的样子。
              </p>
            </div>
            <Button variant="primary" size="lg" onClick={() => openKind("dream-profile")}>
              创建新作品
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
