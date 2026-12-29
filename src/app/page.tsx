"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CloudOff,
  Feather,
  Heart,
  Image as ImageIcon,
  Music2,
  PenLine,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Type,
} from "lucide-react";
import { CreateProjectDialog } from "@/components/CreateProjectDialog";
import { ProjectCard } from "@/components/ProjectCard";
import { ProjectThumb } from "@/components/ProjectThumb";
import { AssetPreview } from "@/components/publication/AssetImage";
import { KindCard } from "@/components/home/KindCard";
import { HeroCollage } from "@/components/home/HeroCollage";
import { Button } from "@/components/ui/Button";
import { db } from "@/lib/db";
import { PROJECT_KINDS } from "@/lib/kinds";
import type { Project, ProjectKind } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";
import { getKind } from "@/lib/kinds";
import { studioHref } from "@/lib/routes";

function SectionHead({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow mb-2">
          <Sparkles className="h-3 w-3" />
          {eyebrow}
        </p>
        <h2 className="section-heading text-[34px] sm:text-[42px]">{title}</h2>
        {description && (
          <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[var(--muted)]">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

function CompactProjectRow({ project, index }: { project: Project; index: number }) {
  const kind = getKind(project.projectKind);
  return (
    <Link
      href={studioHref(project.id)}
      className="group flex items-center gap-3 rounded-[22px] border border-[var(--line-soft)] bg-[var(--surface)] p-2.5 pr-4 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--line)] hover:shadow-soft sm:gap-4"
    >
      <span className="hidden w-7 shrink-0 text-center font-mono text-[10px] tracking-[0.1em] text-[var(--faint)] sm:block">
        {String(index + 1).padStart(2, "0")}
      </span>
      <div className="h-[70px] w-[58px] shrink-0 overflow-hidden rounded-[14px] border border-[var(--line-soft)]">
        <ProjectThumb project={project} height={70} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="truncate font-display text-[19px] font-semibold leading-tight text-[var(--ink)]">
            {project.title}
          </h3>
          <span className="hidden shrink-0 rounded-full border border-[var(--line)] px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider text-[var(--faint)] md:inline-block">
            {kind.nameEn}
          </span>
        </div>
        <p className="mt-1 line-clamp-1 text-[11px] leading-relaxed text-[var(--muted)]">
          {project.description?.trim() || kind.short}
        </p>
      </div>
      <div className="hidden shrink-0 text-right text-[10px] leading-relaxed text-[var(--faint)] sm:block">
        <span className="block">{formatRelativeTime(project.updatedAt)}</span>
        <span className="font-mono text-[8px] uppercase tracking-wider">已保存</span>
      </div>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--line)] text-[var(--muted)] transition group-hover:border-[var(--ink)] group-hover:bg-[var(--ink)] group-hover:text-[var(--surface)]">
        <ArrowUpRight className="h-3.5 w-3.5" />
      </span>
    </Link>
  );
}

export default function HomePage() {
  const projects = useLiveQuery(() => db.projects.orderBy("updatedAt").reverse().toArray(), []);
  const assets = useLiveQuery(() => db.assets.toArray(), []);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogKind, setDialogKind] = useState<ProjectKind | null>(null);

  const recent = (projects ?? []).slice(0, 3);
  const allWorks = projects ?? [];
  const imageAssets = (assets ?? []).filter((asset) =>
    ["image", "sticker", "background"].includes(asset.type),
  );
  const fontCount = (assets ?? []).filter((asset) => asset.type === "font").length;
  const musicCount = (assets ?? []).filter((asset) => asset.type === "music").length;

  const openCreate = (kind: ProjectKind | null) => {
    setDialogKind(kind);
    setDialogOpen(true);
  };

  return (
    <>
      <CreateProjectDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        initialKind={dialogKind}
      />

      <div className="mx-auto w-full max-w-[1420px] px-5 md:px-8">
        {/* ---------------------------------------------------------------- */}
        {/* Hero                                                              */}
        {/* ---------------------------------------------------------------- */}
        <section className="grid gap-8 pb-12 pt-9 lg:grid-cols-[1.06fr_0.94fr] lg:items-center lg:gap-10 lg:pb-20 lg:pt-16">
          <div className="reveal-up">
            <p className="eyebrow mb-5">
              <Star className="h-3 w-3" fill="currentColor" />
              WELCOME TO YOUR LITTLE UNIVERSE
            </p>
            <h1 className="font-display text-[46px] font-medium leading-[0.97] tracking-[-0.035em] text-[var(--ink)] sm:text-[62px] lg:text-[78px]">
              Make your
              <br />
              memories{" "}
              <span className="relative inline-block italic text-[var(--accent-strong)]">
                into something
                <svg
                  className="absolute -bottom-2 left-0 h-3 w-full"
                  style={{ color: "var(--accent)", opacity: 0.6 }}
                  viewBox="0 0 280 12"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 8.5C65 2.5 128 2 190 5.5c32 1.8 60 3.4 88 1.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>{" "}
              you can keep.
            </h1>
            <p className="mt-7 max-w-[580px] text-[14px] leading-[1.9] text-[var(--muted)] sm:text-[15px]">
              MY LITTLE UNIVERSE 是一个只属于你的私人创作出版工作室。写梦向介绍、记录关系、整理时间线，
              或者把一整年做成一本可以收藏的书。
              <br className="hidden sm:block" />
              你的故事，你的世界，只属于你的小宇宙。
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="lg"
                icon={<Plus className="h-4 w-4" />}
                onClick={() => openCreate(null)}
              >
                Create New Project
              </Button>
              <Button
                variant="secondary"
                size="lg"
                icon={<BookOpen className="h-4 w-4" />}
                onClick={() => openCreate(null)}
              >
                看看六种开始方式
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-medium text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5">
                <CloudOff className="h-3.5 w-3.5" /> 不需要登录
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" /> 资料只保存在本地
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5" /> 不限关系定义
              </span>
            </div>
          </div>

          <div className="relative min-w-0 reveal-up [animation-delay:120ms]">
            <span className="absolute -left-5 top-2 hidden font-hand text-[26px] text-[var(--accent-strong)] xl:block">
              a book only you can write
            </span>
            <HeroCollage />
          </div>
        </section>

        {/* small facts strip */}
        <section className="grid grid-cols-3 gap-3 border-y border-[var(--line-soft)] py-6">
          {[
            { value: "06", label: "WAYS TO BEGIN", detail: "六种创作入口" },
            { value: "05", label: "VISUAL THEMES", detail: "五套完整视觉主题" },
            { value: "100%", label: "LOCAL FIRST", detail: "内容不出这台设备" },
          ].map((item) => (
            <div key={item.label} className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
              <span className="font-display text-[27px] font-semibold leading-none tracking-tight text-[var(--ink)] sm:text-[34px]">
                {item.value}
              </span>
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                {item.label}
                <span className="block font-normal normal-case tracking-normal text-[var(--faint)]">
                  {item.detail}
                </span>
              </span>
            </div>
          ))}
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Six entries                                                       */}
        {/* ---------------------------------------------------------------- */}
        <section className="pb-6 pt-14 lg:pt-20">
          <SectionHead
            eyebrow="SIX WAYS TO BEGIN"
            title="今天，想从哪一种心情开始？"
            description="选择一种创作入口，我们为你准备好可编辑的开头。没有必须填写的字段，也没有固定的关系定义。"
          />
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {PROJECT_KINDS.map((kind) => (
              <KindCard key={kind.id} kind={kind} onCreate={openCreate} />
            ))}
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Recent                                                            */}
        {/* ---------------------------------------------------------------- */}
        <section className="pt-14 lg:pt-20">
          <SectionHead
            eyebrow="WELCOME BACK"
            title="最近编辑"
            description="继续上一次写到的位置。每一段内容都保存在这台设备里。"
            action={
              allWorks.length > 0 ? (
                <Link href="/projects" className="btn btn-ghost btn-sm">
                  全部作品 <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : undefined
            }
          />
          {recent.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {recent.map((project) => (
                <ProjectCard key={project.id} project={project} height={330} />
              ))}
            </div>
          ) : (
            <div
              className="relative overflow-hidden rounded-[30px] border border-dashed border-[var(--line-strong)] p-8 sm:p-12"
              style={{ background: "color-mix(in srgb, var(--surface) 70%, transparent)" }}
            >
              <div className="pointer-events-none absolute right-6 top-1/2 hidden -translate-y-1/2 rotate-6 opacity-70 lg:block">
                <div className="flex h-[194px] w-[160px] items-center justify-center rounded-[20px] border border-[var(--line)] bg-[var(--surface-2)] shadow-soft">
                  <span className="font-hand text-[30px] leading-none text-[var(--accent-strong)]">to be written…</span>
                </div>
              </div>
              <div className="relative max-w-lg">
                <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                  <Feather className="h-5 w-5" />
                </span>
                <h3 className="font-display text-[28px] font-semibold leading-tight">
                  你的第一本书，从一张空白页开始。
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--muted)]">
                  不必等到故事完整才开始。选一个入口，写下现在的心情，剩下的慢慢来。
                </p>
                <Button
                  variant="primary"
                  className="mt-5"
                  icon={<Plus className="h-4 w-4" />}
                  onClick={() => openCreate(null)}
                >
                  创建第一份作品
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* All works                                                         */}
        {/* ---------------------------------------------------------------- */}
        <section className="pt-16 lg:pt-24">
          <SectionHead
            eyebrow="YOUR SHELF"
            title="我的全部作品"
            description={
              allWorks.length > 0
                ? `书架上放着 ${allWorks.length} 本作品。每一本都可以继续写下去。`
                : "写过的每一本都会留在这里。"
            }
            action={
              allWorks.length > 0 ? (
                <Link href="/projects" className="btn btn-secondary btn-sm">
                  管理全部作品 <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <span className="chip">0 works yet</span>
              )
            }
          />
          {allWorks.length > 0 ? (
            <div className="grid gap-2.5 lg:grid-cols-2">
              {allWorks.slice(0, 6).map((project, index) => (
                <CompactProjectRow key={project.id} project={project} index={index} />
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {PROJECT_KINDS.slice(0, 3).map((kind) => (
                <button
                  key={kind.id}
                  type="button"
                  onClick={() => openCreate(kind.id)}
                  className="group rounded-[24px] border border-[var(--line-soft)] bg-[var(--surface)] p-5 text-left transition hover:-translate-y-0.5 hover:border-[var(--line)] hover:shadow-soft"
                >
                  <p className="font-mono text-[10px] text-[var(--accent-strong)]">{kind.index}</p>
                  <h3 className="mt-2 font-display text-[21px] font-semibold">{kind.nameEn}</h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">{kind.short}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--ink)]">
                    从这里开始 <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Asset library                                                     */}
        {/* ---------------------------------------------------------------- */}
        <section className="pt-16 lg:pt-24">
          <div className="relative overflow-hidden rounded-[32px] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[0_30px_70px_-50px_var(--shadow-color)] sm:p-9">
            <div
              className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] opacity-80 lg:block"
              style={{
                background:
                  "radial-gradient(circle at 63% 45%, var(--accent-soft), transparent 46%), radial-gradient(circle at 87% 70%, var(--sky), transparent 42%)",
              }}
            />
            <div className="relative grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
              <div>
                <p className="eyebrow mb-3">
                  <ImageIcon className="h-3 w-3" /> YOUR ASSET LIBRARY
                </p>
                <h2 className="section-heading text-[34px] sm:text-[40px]">
                  你的素材库，
                  <br />
                  也是故事的一部分。
                </h2>
                <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-[var(--muted)]">
                  上传图片、字体与音乐，贴纸和背景也收纳在这里。素材独立保存，可以被不同作品反复引用。
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  <span className="chip"><ImageIcon className="h-3 w-3" /> {imageAssets.length} 张图片</span>
                  <span className="chip"><Type className="h-3 w-3" /> {fontCount} 个字体</span>
                  <span className="chip"><Music2 className="h-3 w-3" /> {musicCount} 首音乐</span>
                </div>
                <Link href="/assets" className="btn btn-primary mt-6">
                  打开素材库 <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="relative flex h-[220px] items-center justify-center sm:h-[240px]">
                {imageAssets.length > 0 ? (
                  imageAssets.slice(0, 3).map((asset, index) => (
                    <div
                      key={asset.id}
                      className="absolute overflow-hidden rounded-[20px] border-4 border-white bg-[var(--surface-2)] shadow-[0_25px_50px_-28px_rgba(50,30,15,.5)]"
                      style={{
                        width: 148,
                        height: 186,
                        transform: `translateX(${(index - 1) * 92}px) rotate(${(index - 1) * 7}deg)`,
                        zIndex: index === 1 ? 3 : 2,
                      }}
                    >
                      <AssetPreview assetId={asset.id} className="h-full w-full object-cover" />
                    </div>
                  ))
                ) : (
                  <>
                    {[
                      { rotate: "-9deg", shift: -92, bg: "var(--accent-soft)", label: "photos" },
                      { rotate: "3deg", shift: 0, bg: "var(--surface-2)", label: "fonts" },
                      { rotate: "10deg", shift: 92, bg: "var(--sky)", label: "music" },
                    ].map((item, index) => (
                      <div
                        key={item.label}
                        className="absolute flex flex-col items-center justify-center gap-2 rounded-[20px] border-4 border-white text-center shadow-[0_25px_50px_-28px_rgba(50,30,15,.4)]"
                        style={{
                          width: 148,
                          height: 186,
                          transform: `translateX(${item.shift}px) rotate(${item.rotate})`,
                          background: item.bg,
                          zIndex: index === 1 ? 3 : 2,
                          color: "var(--ink)",
                        }}
                      >
                        <span className="font-display text-[30px]">✦</span>
                        <span className="font-mono text-[9px] uppercase tracking-[0.16em]">{item.label}</span>
                      </div>
                    ))}
                  </>
                )}
                <span className="absolute bottom-2 right-3 rotate-[-3deg] font-hand text-[20px] text-[var(--muted)] sm:right-1">
                  bring your own sparkle
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Closing CTA                                                       */}
        {/* ---------------------------------------------------------------- */}
        <section className="pb-4 pt-16 lg:pt-24">
          <div className="relative overflow-hidden rounded-[32px] bg-[var(--inverse-bg)] px-6 py-12 text-center text-[var(--inverse-fg)] sm:px-12 sm:py-16">
            <span className="pointer-events-none absolute left-[8%] top-6 font-display text-[80px] text-white/10">✦</span>
            <span className="pointer-events-none absolute right-[10%] top-12 font-display text-[50px] text-white/10">♡</span>
            <span className="pointer-events-none absolute bottom-6 left-[22%] font-display text-[38px] text-white/10">✧</span>
            <p className="font-mono text-[9px] uppercase tracking-[0.22em] opacity-60">
              Make your memories into something you can keep.
            </p>
            <h2 className="mx-auto mt-4 max-w-3xl font-display text-[34px] font-medium leading-[1.1] tracking-tight sm:text-[48px]">
              把你们的故事，
              <br />
              做成一本只有你能定义的书。
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[12.5px] leading-relaxed opacity-65">
              Your story, your world, your own little universe.
              这个小小的宇宙，随时等你回来继续写。
            </p>
            <div className="mt-7 flex justify-center">
              <button
                type="button"
                onClick={() => openCreate(null)}
                className="inline-flex h-[48px] items-center gap-2 rounded-full bg-[var(--butter)] px-6 text-[13px] font-semibold text-[#2b241f] transition hover:-translate-y-0.5 hover:brightness-105"
              >
                <PenLine className="h-4 w-4" />
                开始下一本书
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
