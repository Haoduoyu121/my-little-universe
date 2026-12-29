"use client";

import { cn } from "@/lib/utils";
import { parseDateOnly, formatCalendarDate } from "@/lib/dates";
import type { ContentBlock } from "@/lib/types";
import { AssetImage } from "./AssetImage";

interface TimelineEventCardProps {
  block: ContentBlock;
  className?: string;
  onClick?: () => void;
  clickable?: boolean;
  style?: React.CSSProperties;
}

export function TimelineEventCard({ block, className, onClick, clickable, style }: TimelineEventCardProps) {
  const d = block.data;
  const importance = Math.max(0, Math.min(5, Number(d.importance ?? 0)));
  const date = parseDateOnly(d.date);
  const dateLabel = date ? formatCalendarDate(date) : "日期未定";
  const title = block.title || d.title || "未命名事件";
  const tags = Array.isArray(d.tags) ? d.tags.filter(Boolean) : [];
  const hasMeta = tags.length > 0 || importance > 0;

  return (
    <article
      className={cn("tl-event", clickable && "is-editing", className)}
      style={style}
      onClick={(event) => {
        if (!clickable) return;
        event.stopPropagation();
        onClick?.();
      }}
    >
      {d.assetId && (
        <div className="tl-event-image">
          <AssetImage assetId={d.assetId} alt={title} crop={d.crop} />
        </div>
      )}
      <div className="tl-event-top">
        <span className="tl-event-date">{dateLabel}</span>
        {d.storyDate && <span className="tl-event-story-date">故事 · {d.storyDate}</span>}
        {d.category && <span className="tl-event-category">{d.category}</span>}
      </div>
      <h4 className="tl-event-title">{title}</h4>
      {d.description && <p className="tl-event-description">{d.description}</p>}
      {hasMeta && (
        <div className="tl-event-footer">
          <div className="tl-event-tags">
            {tags.map((tag) => (
              <span key={String(tag)} className="tl-event-tag">
                #{tag}
              </span>
            ))}
          </div>
          {importance > 0 && (
            <span className="tl-event-importance" aria-label={`重要程度 ${importance} / 5`}>
              {"✦".repeat(importance)}
              <span style={{ opacity: 0.25 }}>{"✦".repeat(5 - importance)}</span>
            </span>
          )}
        </div>
      )}
      {d.note && <p className="tl-event-note">{d.note}</p>}
    </article>
  );
}
