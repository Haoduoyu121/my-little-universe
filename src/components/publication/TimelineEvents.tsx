"use client";

import type { ContentBlock, TimelineMode } from "@/lib/types";
import type { ThemeDefinition } from "@/lib/themes";
import { calendarGrid, parseDateOnly } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { resolveBlockStyle } from "./BlockRenderer";
import { TimelineEventCard } from "./TimelineEventCard";

interface TimelineEventsProps {
  events: ContentBlock[];
  mode: TimelineMode;
  theme: ThemeDefinition;
  editing?: boolean;
  selectedBlockId?: string | null;
  onSelectBlock?: (blockId: string) => void;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function TimelineEvents({
  events,
  mode,
  theme,
  editing = false,
  selectedBlockId,
  onSelectBlock,
}: TimelineEventsProps) {
  if (!events.length) {
    return (
      <div className="pub-timeline-empty">
        ✦ 还没有事件 · {editing ? "在右侧添加第一个时间线事件" : "The story is still being written"}
      </div>
    );
  }

  const renderEvent = (block: ContentBlock) => (
    <TimelineEventCard
      key={block.id}
      block={block}
      clickable={editing}
      className={cn(selectedBlockId === block.id && "is-selected")}
      onClick={() => onSelectBlock?.(block.id)}
      style={resolveBlockStyle(block, theme)}
    />
  );

  if (mode === "calendar") {
    const groups = new Map<string, { label: string; sort: string; events: ContentBlock[] }>();
    for (const block of events) {
      const date = parseDateOnly(block.data.date);
      const key = date ? `${date.getUTCFullYear()}-${date.getUTCMonth()}` : "undated";
      const label = date
        ? `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCFullYear()}`
        : "Undated";
      if (!groups.has(key)) {
        groups.set(key, { label, sort: date ? key : "9999-99", events: [] });
      }
      groups.get(key)!.events.push(block);
    }
    const ordered = Array.from(groups.values()).sort((a, b) => a.sort.localeCompare(b.sort));
    return (
      <div className="pub-timeline calendar">
        {ordered.map((group) => {
          const datedEvents = group.events
            .map((event) => ({ event, date: parseDateOnly(event.data.date) }))
            .filter((entry): entry is { event: ContentBlock; date: Date } => Boolean(entry.date));
          const dated = datedEvents[0]?.date;
          const eventDays = new Set(datedEvents.map((entry) => entry.date.getTime()));
          return (
            <section key={group.label}>
              <div className="tl-month-heading">{group.label}</div>
              {dated && (
                <div className="tl-calendar" aria-hidden="true">
                  <div className="tl-calendar-weekdays">
                    {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((day) => (
                      <span key={day}>{day}</span>
                    ))}
                  </div>
                  <div className="tl-calendar-grid">
                    {calendarGrid(dated.getUTCFullYear(), dated.getUTCMonth()).map(({ date, inMonth }) => {
                      const hasEvent = eventDays.has(date.getTime());
                      return (
                        <div
                          key={date.toISOString()}
                          className={cn(
                            "tl-calendar-cell",
                            !inMonth && "is-outside",
                            hasEvent && "has-event",
                          )}
                        >
                          <span>{date.getUTCDate()}</span>
                          {hasEvent && <i>✦</i>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="tl-month-events">{group.events.map(renderEvent)}</div>
            </section>
          );
        })}
      </div>
    );
  }

  return <div className={cn("pub-timeline", mode)}>{events.map(renderEvent)}</div>;
}
