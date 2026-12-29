"use client";

import type { ComponentType } from "react";
import {
  ArrowUpRight,
  CalendarHeart,
  GitCommitVertical,
  HeartHandshake,
  Mail,
  Sparkles,
  SunMedium,
  type LucideProps,
} from "lucide-react";
import { ScaffoldPreview } from "@/components/ScaffoldPreview";
import { projectKindPreview } from "@/components/ProjectThumb";
import { getTheme } from "@/lib/themes";
import type { KindDefinition } from "@/lib/kinds";
import type { ProjectKind } from "@/lib/types";

const ICONS: Record<string, ComponentType<LucideProps>> = {
  sparkles: Sparkles,
  heartHandshake: HeartHandshake,
  gitCommitVertical: GitCommitVertical,
  calendarHeart: CalendarHeart,
  sunMedium: SunMedium,
  mail: Mail,
};

export function KindCard({
  kind,
  onCreate,
}: {
  kind: KindDefinition;
  onCreate: (kind: ProjectKind) => void;
}) {
  const theme = getTheme(kind.defaultTheme);
  const Icon = ICONS[kind.icon] ?? Sparkles;
  const previewInfo = projectKindPreview(kind.id, kind.variants[0]?.id);
  const variant = kind.variants[0]?.id;
  const sceneStyle = {
    background: theme.previewCss,
    color: theme.palette.ink,
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--surface)] shadow-[0_24px_60px_-48px_var(--shadow-color)] transition duration-300 hover:-translate-y-1 hover:shadow-soft">
      <div className="relative h-[226px] overflow-hidden" style={sceneStyle}>
        <div className="pointer-events-none absolute inset-0 opacity-60">
          <span className="absolute left-[7%] top-[17%] font-display text-[60px] leading-none text-white/40">✦</span>
          <span className="absolute right-[9%] top-[28%] font-display text-[78px] leading-none text-white/25">✧</span>
          <span className="absolute bottom-[4%] left-[46%] font-display text-[42px] leading-none text-white/25">♡</span>
        </div>

        {/* washi tape strip */}
        <div
          className="absolute left-[27%] top-[20px] z-10 h-[24px] w-[96px] rotate-[-4deg] opacity-90"
          style={{
            background: `${theme.palette.highlight}`,
            clipPath: "polygon(2% 0, 100% 4%, 97% 100%, 0 94%)",
            boxShadow: "0 2px 5px rgba(60,40,20,.12)",
          }}
        />

        {/* a tilted real page */}
        <div className="absolute left-1/2 top-[38px] z-10 w-[186px] -translate-x-1/2 rotate-[-2.5deg] overflow-hidden rounded-[15px] border border-white/70 bg-white p-2 shadow-[0_30px_50px_-30px_rgba(50,30,15,.55)] transition duration-500 group-hover:-translate-y-1.5 group-hover:rotate-[1deg]">
          <div className="flex items-center justify-between px-1 pb-1.5">
            <span className="font-mono text-[6px] uppercase tracking-[0.18em] text-[#6f5d4c]">
              {theme.label}
            </span>
            <span className="font-mono text-[6px] text-[#b49d87]">MLU</span>
          </div>
          <div className="overflow-hidden rounded-[9px]">
            <ScaffoldPreview
              kind={kind.id}
              variant={variant}
              themeId={theme.id}
              pageIndex={previewInfo.pageIndex}
              width={170}
              cropHeight={330}
              title={kind.defaultTitle}
            />
          </div>
        </div>

        {/* index and floating icon */}
        <span className="absolute left-5 top-5 z-20 font-mono text-[10px] font-semibold tracking-[0.15em] text-white/80 mix-blend-difference">
          {kind.index}
        </span>
        <span
          className="absolute right-5 top-5 z-20 flex h-9 w-9 items-center justify-center rounded-full shadow-sm"
          style={{ background: theme.palette.highlight, color: "#30251e" }}
        >
          <Icon className="h-4 w-4" />
        </span>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/25 to-transparent" />
        <span className="absolute bottom-3 right-4 z-20 font-mono text-[8px] uppercase tracking-[0.18em] text-white/80">
          {kind.nameEn}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--accent-strong)]">
            {kind.index}
          </span>
          <span className="h-1 w-1 rounded-full bg-[var(--line-strong)]" />
          <h3 className="font-display text-[24px] font-semibold leading-tight tracking-tight text-[var(--ink)]">
            {kind.name}
          </h3>
        </div>
        <p className="mt-2 min-h-[42px] text-[12.5px] leading-relaxed text-[var(--muted)]">
          {kind.short}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <button
            type="button"
            onClick={() => onCreate(kind.id)}
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink)] underline decoration-[var(--line-strong)] underline-offset-4 transition hover:decoration-[var(--ink)]"
          >
            创建这个作品
            <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
          <span className="font-hand text-[18px] leading-none text-[var(--faint)]">let&apos;s begin</span>
        </div>
      </div>
    </article>
  );
}
