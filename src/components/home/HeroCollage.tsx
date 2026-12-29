"use client";

import { useEffect, useRef, useState } from "react";
import { Heart, Sparkles } from "lucide-react";
import { ScaffoldPreview } from "@/components/ScaffoldPreview";

/**
 * A responsive collage of real scaffold pages. The composition is designed on
 * a 580 × 480 stage and scaled to fit any container width.
 */
export function HeroCollage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const STAGE_WIDTH = 580;
  const STAGE_HEIGHT = 486;

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const update = () => {
      const width = node.clientWidth;
      if (width > 0) setScale(Math.min(1, width / STAGE_WIDTH));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative w-full">
      <div
        ref={containerRef}
        className="relative w-full"
        style={{ height: STAGE_HEIGHT * scale }}
        aria-hidden="true"
      >
        <div
          className="absolute left-0 top-0"
          style={{
            width: STAGE_WIDTH,
            height: STAGE_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          {/* soft backdrop shapes */}
          <div
            className="absolute left-[20px] top-[44px] h-[330px] w-[330px] rounded-full blur-2xl"
            style={{ background: "color-mix(in srgb, var(--butter) 55%, transparent)" }}
          />
          <div
            className="absolute right-[10px] top-[150px] h-[280px] w-[280px] rounded-full blur-3xl"
            style={{ background: "color-mix(in srgb, var(--accent) 25%, transparent)" }}
          />
          <div
            className="absolute left-[170px] bottom-[10px] h-[200px] w-[260px] rounded-full blur-3xl"
            style={{ background: "color-mix(in srgb, var(--sky) 40%, transparent)" }}
          />

          {/* back page: year recap */}
          <div className="absolute left-[16px] top-[38px] w-[236px] -rotate-[7deg] overflow-hidden rounded-[18px] border border-white/60 bg-white p-2 shadow-[0_30px_60px_-34px_rgba(55,35,20,.45)]">
            <div className="overflow-hidden rounded-[12px]">
              <ScaffoldPreview
                kind="year-recap"
                variant="complete"
                themeId="kawaii"
                pageIndex={0}
                width={220}
                cropHeight={310}
                title="Our Year"
              />
            </div>
          </div>

          {/* front page: complete dream profile */}
          <div className="absolute left-[214px] top-[22px] w-[286px] rotate-[4.5deg] overflow-hidden rounded-[20px] border border-white/70 bg-white p-2.5 shadow-[0_40px_80px_-36px_rgba(55,35,20,.55)]">
            <div className="flex items-center justify-between px-1 pb-2">
              <span className="font-mono text-[7px] uppercase tracking-[0.2em] text-[#6d5b4a]">My Little Universe</span>
              <span className="font-mono text-[7px] text-[#b29780]">PG. 01</span>
            </div>
            <div className="overflow-hidden rounded-[13px]">
              <ScaffoldPreview
                kind="dream-profile"
                variant="complete"
                themeId="scrapbook"
                pageIndex={0}
                width={264}
                cropHeight={372}
                title="My Little Universe"
              />
            </div>
          </div>

          {/* small letter page */}
          <div className="absolute left-[58px] top-[286px] w-[182px] -rotate-[4deg] overflow-hidden rounded-[16px] border border-white/70 bg-white p-2 shadow-[0_28px_50px_-32px_rgba(55,35,20,.5)]">
            <div className="overflow-hidden rounded-[10px]">
              <ScaffoldPreview
                kind="letters-memories"
                variant="complete"
                themeId="romantic"
                pageIndex={2}
                width={168}
                cropHeight={190}
                title="Letters & Memories"
              />
            </div>
          </div>

          {/* floating stamps */}
          <div
            className="absolute left-[446px] top-[10px] flex h-[94px] w-[94px] rotate-[9deg] flex-col items-center justify-center rounded-full border text-center shadow-soft backdrop-blur"
            style={{
              borderColor: "color-mix(in srgb, var(--ink) 25%, transparent)",
              background: "color-mix(in srgb, var(--surface) 90%, transparent)",
            }}
          >
            <Sparkles className="mb-1 h-4 w-4 text-[var(--accent-strong)]" />
            <span className="font-mono text-[7px] font-semibold uppercase leading-[1.5] tracking-[0.16em] text-[var(--ink)]">
              100%
              <br />
              your own
            </span>
          </div>

          <div className="absolute left-[466px] top-[354px] flex h-[82px] w-[82px] rotate-[-8deg] items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-[0_18px_36px_-18px_rgba(147,76,92,.75)]">
            <Heart className="h-7 w-7" fill="currentColor" />
          </div>

          <div className="absolute left-[252px] top-[410px] -rotate-[2deg] rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 shadow-soft">
            <span className="font-hand text-[21px] leading-none text-[var(--ink)]">
              only you can write this ♡
            </span>
          </div>

          <div className="absolute left-[5px] top-[6px] rotate-[-4deg]">
            <span className="font-mono text-[8px] uppercase tracking-[0.22em] text-[var(--muted)]">
              ✦ Vol. 01 · Private edition
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
