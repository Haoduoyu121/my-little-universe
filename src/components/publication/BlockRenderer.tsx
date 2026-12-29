"use client";

import type { CSSProperties } from "react";
import {
  parseDateOnly,
  formatDateOnlyZh,
  formatCalendarDate,
  nextAnniversary,
  daysTogether,
  monthsTogether,
  yearsTogether,
  anniversaryInYear,
} from "@/lib/dates";
import type {
  Anniversary,
  BlockData,
  BlockItem,
  BlockStyle,
  ContentBlock,
  DocumentMeta,
  PageRecord,
} from "@/lib/types";
import type { ThemeDefinition } from "@/lib/themes";
import { resolveFont } from "@/lib/themes";
import { sanitizeSvg } from "@/lib/svg";
import { cn } from "@/lib/utils";
import { AssetImage } from "./AssetImage";
import { AudioBlock } from "./AudioBlock";
import { TimelineEventCard } from "./TimelineEventCard";

interface BlockRendererProps {
  block: ContentBlock;
  theme: ThemeDefinition;
  meta: DocumentMeta;
  allPages: PageRecord[];
  page: PageRecord;
  editing?: boolean;
  showPageNumbers?: boolean;
  selected?: boolean;
  onSelect?: () => void;
  free?: boolean;
  onFreePointerDown?: (event: React.PointerEvent<HTMLElement>) => void;
}

type CSSVars = CSSProperties & Record<`--${string}`, string | number>;

const IMAGE_CAPTION_PLACEHOLDER = "A LITTLE SPACE FOR YOUR MEMORY";

export function resolveBlockStyle(block: ContentBlock, theme: ThemeDefinition): CSSVars {
  const bs: BlockStyle = block.style ?? {};
  const style: CSSVars = {};
  if (bs.align) {
    style.textAlign = bs.align;
    if (bs.align === "center") {
      style.marginLeft = "auto";
      style.marginRight = "auto";
    } else if (bs.align === "right") {
      style.marginLeft = "auto";
    }
  }
  if (bs.fontFamily) {
    const stack = resolveFont(bs.fontFamily, theme);
    style["--pub-display"] = stack;
    style["--pub-body"] = stack;
    style.fontFamily = stack;
  }
  if (typeof bs.fontSize === "number" && bs.fontSize > 0) {
    style["--blk-font-size"] = `${bs.fontSize}px`;
  }
  if (typeof bs.qaQuestionFontSize === "number" && bs.qaQuestionFontSize > 0) {
    style["--blk-qa-question-size"] = `${bs.qaQuestionFontSize}px`;
  }
  if (typeof bs.qaAnswerFontSize === "number" && bs.qaAnswerFontSize > 0) {
    style["--blk-qa-answer-size"] = `${bs.qaAnswerFontSize}px`;
  }
  if (bs.color) {
    style["--pub-heading"] = bs.color;
    style["--pub-ink"] = bs.color;
  }
  if (bs.background) style.background = bs.background;
  if (typeof bs.borderRadius === "number") style.borderRadius = `${bs.borderRadius}px`;
  if (typeof bs.rotate === "number") style.transform = `rotate(${bs.rotate}deg)`;
  if (bs.italic) style.fontStyle = "italic";
  if (bs.uppercase) style.textTransform = "uppercase";
  if (typeof bs.opacity === "number") style.opacity = bs.opacity;
  if (typeof bs.padding === "number") style.padding = `${bs.padding}px`;
  if (bs.width) style.width = bs.width;
  if (bs.columns) style["--grid-cols"] = bs.columns;
  if (bs.columns) style["--stats-cols"] = bs.columns;
  return style;
}

function cleanText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function itemsOf(data: BlockData): BlockItem[] {
  return Array.isArray(data.items)
    ? data.items.filter((item): item is BlockItem => Boolean(item) && typeof item === "object")
    : [];
}

function tagsOf(data: BlockData): string[] {
  return Array.isArray(data.tags) ? data.tags.filter((tag) => typeof tag === "string" && tag.trim()) : [];
}

function TextEmpty({ editing, label }: { editing?: boolean; label: string }) {
  if (!editing) return null;
  return <span className="blk-inline-empty">{label}</span>;
}

function SectionTitle({ title }: { title?: string }) {
  if (!title?.trim()) return null;
  return <div className="blk-section-title">{title}</div>;
}

function MediaPlaceholder({
  label = "选择一张图片",
  star = true,
  avatar = false,
}: {
  label?: string;
  star?: boolean;
  avatar?: boolean;
}) {
  return (
    <div className={cn("blk-image-placeholder", avatar && "is-avatar")}>
      {star && <span className="blk-image-placeholder-star">✦</span>}
      <span>{label}</span>
    </div>
  );
}

function ImageFrame({
  data,
  style,
  aspect,
  editing,
  className,
  alt,
}: {
  data: BlockData;
  style: BlockStyle;
  aspect?: string;
  editing?: boolean;
  className?: string;
  alt?: string;
}) {
  const isAvatar = Boolean(data.isAvatar) || (typeof style.borderRadius === "number" && style.borderRadius >= 999);
  return (
    <div
      className={cn("blk-image-frame", isAvatar && "is-avatar", className)}
      style={{
        aspectRatio: aspect || style.aspect || "4 / 3",
        borderRadius:
          typeof style.borderRadius === "number"
            ? isAvatar
              ? "999px"
              : `${style.borderRadius}px`
            : undefined,
      }}
    >
      {data.assetId ? (
        <AssetImage
          assetId={data.assetId}
          alt={alt || cleanText(data.caption) || "image"}
          fit={data.fit === "contain" ? "contain" : "cover"}
          crop={data.crop}
        />
      ) : (
        <MediaPlaceholder
          label={editing ? "在右侧选择一张图片" : cleanText(data.caption) || IMAGE_CAPTION_PLACEHOLDER}
          avatar={isAvatar}
        />
      )}
    </div>
  );
}

function getAnniversaryList(meta: DocumentMeta, block: ContentBlock): Anniversary[] {
  const data = block.data;
  const configured = Array.isArray(meta.anniversaries) ? meta.anniversaries : [];
  if (data.anniversaryId) {
    const found = configured.find((item) => item.id === data.anniversaryId);
    if (found) return [found];
  }
  if (data.date) {
    return [
      {
        id: "inline",
        label: cleanText(data.label) || block.title || "纪念日",
        date: data.date,
        icon: "✦",
      },
    ];
  }
  if (data.showAll === false) return [];
  return configured;
}

function AnniversaryCards({
  items,
  editing,
}: {
  items: Anniversary[];
  editing?: boolean;
}) {
  if (!items.length) {
    return (
      <div className="pub-timeline-empty">
        {editing ? "还没有纪念日 · 在左侧「纪念日」工具中添加" : "还没有纪念日"}
      </div>
    );
  }
  return (
    <div className="blk-anniversary-grid">
      {items.map((item) => {
        const date = parseDateOnly(item.date);
        const days = daysTogether(item.date);
        const months = monthsTogether(item.date);
        const years = yearsTogether(item.date);
        const next = nextAnniversary(item.date);
        const thisYears = date ? date.getUTCFullYear() + (days ?? 0) : null;
        return (
          <div className="blk-anniversary-card" key={item.id}>
            <div className="blk-anniversary-top">
              <span className="blk-anniversary-icon">{item.icon || "✦"}</span>
              <span>{item.label}</span>
            </div>
            <div className="blk-anniversary-label">{item.label}</div>
            <div className="blk-anniversary-period">
              {date ? formatDateOnlyZh(item.date) : "日期待定"}
              {months !== null && years !== null && years > 0 ? ` · 已走过 ${years} 年 ${months % 12} 个月` : ""}
              {years === 0 && months !== null ? ` · 已走过 ${months} 个月` : ""}
            </div>
            <div className="blk-anniversary-days">
              <strong>{days ?? "—"}</strong>
              <span>{days === null ? "等待这一天" : "DAY(S) TOGETHER"}</span>
            </div>
            <div className="blk-anniversary-next">
              {next ? (
                next.days === 0 ? (
                  <>今天就是纪念日 · <em>周年快乐</em></>
                ) : (
                  <>距离下一个纪念日还有 <em>{next.days}</em> 天{thisYears && next.years > 0 ? ` · 第 ${next.years} 年` : ""}</>
                )
              ) : (
                "写下日期后，这里会自动计算"
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function mediaFigure(item: BlockItem, aspect = "1 / 1", editing?: boolean) {
  return (
    <figure className="blk-figure" key={item.id ?? item.assetId}>
      <div className="blk-image-frame" style={{ aspectRatio: aspect }}>
        {item.assetId ? (
          <AssetImage assetId={item.assetId} alt={cleanText(item.caption) || "image"} crop={item.crop} />
        ) : (
          <MediaPlaceholder
            label={editing ? "选择图片" : cleanText(item.caption) || IMAGE_CAPTION_PLACEHOLDER}
          />
        )}
      </div>
      {item.caption && <figcaption className="blk-caption">{item.caption}</figcaption>}
    </figure>
  );
}

function renderImageGrid(block: ContentBlock, editing?: boolean) {
  const items = itemsOf(block.data);
  const cols = block.style?.columns || (block.type === "image-duo" ? 2 : 2);
  const style: CSSVars = { "--grid-cols": cols };
  const caption = cleanText(block.data.caption);
  return (
    <>
      <SectionTitle title={block.title} />
      <div
        className={cn(block.type === "image-duo" ? "blk-image-duo" : "blk-image-grid")}
        style={style}
      >
        {items.length > 0
          ? items.map((item) => mediaFigure(item, block.style?.aspect || "1 / 1", editing))
          : Array.from({ length: block.type === "image-duo" ? 2 : 3 }, (_, index) => (
              <figure className="blk-figure" key={index}>
                <div className="blk-image-frame" style={{ aspectRatio: block.style?.aspect || "1 / 1" }}>
                  <MediaPlaceholder label={editing ? "选择图片" : IMAGE_CAPTION_PLACEHOLDER} />
                </div>
              </figure>
            ))}
      </div>
      {caption && <span className="blk-caption">{caption}</span>}
    </>
  );
}

function renderImageAlbum(block: ContentBlock, editing?: boolean) {
  const items = itemsOf(block.data);
  const caption = cleanText(block.data.caption);
  return (
    <>
      <SectionTitle title={block.title} />
      {items.length === 0 ? (
        <div className="blk-image-album">
          <div className="blk-image-album-row">
            <div className="blk-image-frame" style={{ aspectRatio: block.style?.aspect || "16 / 10" }}>
              <MediaPlaceholder label={editing ? "在右侧添加图片" : IMAGE_CAPTION_PLACEHOLDER} />
            </div>
            <div className="blk-image-album-text">
              <span className="blk-image-album-number">01</span>
              <p className="blk-image-album-caption">
                {editing ? "为这张图片写一句说明。" : caption || IMAGE_CAPTION_PLACEHOLDER}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="blk-image-album">
          {items.map((item, index) => (
            <div className="blk-image-album-row" key={item.id ?? item.assetId ?? index}>
              <div className="blk-figure">
                <div className="blk-image-frame" style={{ aspectRatio: block.style?.aspect || "16 / 10" }}>
                  {item.assetId ? (
                    <AssetImage assetId={item.assetId} alt={cleanText(item.caption) || "image"} crop={item.crop} />
                  ) : (
                    <MediaPlaceholder label={editing ? "选择图片" : IMAGE_CAPTION_PLACEHOLDER} />
                  )}
                </div>
              </div>
              <div className="blk-image-album-text">
                <span className="blk-image-album-number">{String(index + 1).padStart(2, "0")}</span>
                <p className="blk-image-album-caption">
                  {item.caption || (editing ? "写一句图片说明…" : "")}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
      {caption && items.length > 0 && <span className="blk-caption">{caption}</span>}
    </>
  );
}

function renderProfileCard(block: ContentBlock, editing?: boolean) {
  const items = itemsOf(block.data);
  return (
    <>
      <SectionTitle title={block.title} />
      <div className="blk-card">
        {items.length === 0 ? (
          <div className="blk-inline-empty">
            {editing ? "在右侧添加资料条目。" : "No details yet."}
          </div>
        ) : (
          <div className="blk-profile-list">
            {items.map((item, index) => (
              <div className="blk-profile-row" key={item.id ?? index}>
                <div className="blk-profile-label">{cleanText(item.label) || "—"}</div>
                <div className="blk-profile-value">
                  {cleanText(item.value) || (editing ? <span className="blk-inline-empty">点击填写…</span> : "——")}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function renderStats(block: ContentBlock, editing?: boolean) {
  const items = itemsOf(block.data);
  const cols = block.style?.columns || 3;
  const style: CSSVars = { "--stats-cols": cols };
  return (
    <>
      <SectionTitle title={block.title} />
      {items.length === 0 ? (
        <div className="blk-inline-empty">{editing ? "在右侧添加统计数字。" : ""}</div>
      ) : (
        <div className="blk-stats" style={style}>
          {items.map((item, index) => (
            <div className="blk-stat" key={item.id ?? index}>
              <div className="blk-stat-value">
                {cleanText(item.value) || (editing ? "—" : "0")}
                {item.unit ? <span className="ml-1 text-[0.38em] font-normal opacity-70">{item.unit}</span> : null}
              </div>
              <div className="blk-stat-label">{cleanText(item.label) || "统计"}</div>
            </div>
          ))}
        </div>
      )}
      {block.data.caption && <span className="blk-caption">{block.data.caption}</span>}
    </>
  );
}

function renderQA(block: ContentBlock, editing?: boolean) {
  const items = itemsOf(block.data);
  const dual = Boolean(block.data.dual);
  const nameA = cleanText(block.data.personA) || "ME";
  const nameB = cleanText(block.data.personB) || "TA";
  return (
    <>
      <SectionTitle title={block.title} />
      {items.length === 0 ? (
        <div className="blk-inline-empty">{editing ? "在右侧添加问答。" : ""}</div>
      ) : (
        <div className="blk-qa-list">
          {items.map((item, index) => {
            const answer = cleanText(item.answer);
            const answerA = cleanText(item.answerA);
            const answerB = cleanText(item.answerB);
            return (
              <div className="blk-qa-item" key={item.id ?? index}>
                <p className="blk-qa-question">{cleanText(item.question) || "Question"}</p>
                {dual ? (
                  <div className="blk-qa-answers is-dual">
                    <div className="blk-qa-answer">
                      <span className="blk-qa-answer-name">{nameA}</span>
                      <span className="blk-qa-answer-text">
                        {answerA || (editing ? "写出回答…" : "……")}
                      </span>
                    </div>
                    <div className="blk-qa-answer is-b">
                      <span className="blk-qa-answer-name">{nameB}</span>
                      <span className="blk-qa-answer-text">
                        {answerB || (editing ? "写出回答…" : "……")}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="blk-qa-answers">
                    <div className="blk-qa-answer">
                      <span className="blk-qa-answer-text">
                        {answer || (editing ? "写出回答…" : "……")}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function renderLeaderboard(block: ContentBlock, editing?: boolean) {
  const items = itemsOf(block.data);
  return (
    <>
      <SectionTitle title={block.title} />
      {items.length === 0 ? (
        <div className="blk-inline-empty">{editing ? "在右侧添加榜单条目。" : ""}</div>
      ) : (
        <div className="blk-board">
          {items.map((item, index) => (
            <div className="blk-board-row" key={item.id ?? index}>
              <div className="blk-board-rank">{String(index + 1).padStart(2, "0")}</div>
              <div className="blk-board-content">
                <div className="blk-board-label">{cleanText(item.label) || "AWARD"}</div>
                <div className="blk-board-value">
                  {cleanText(item.value) || (editing ? "填写获奖的是……" : "——")}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function renderRating(block: ContentBlock, editing?: boolean) {
  const items = itemsOf(block.data);
  return (
    <>
      <SectionTitle title={block.title} />
      <div className="blk-rating-list">
        {items.map((item, index) => {
          const raw = Number.parseFloat(cleanText(item.value));
          const score = Number.isFinite(raw) ? Math.max(0, Math.min(5, raw)) : 0;
          return (
            <div className="blk-rating-row" key={item.id ?? index}>
              <span className="blk-rating-label">{cleanText(item.label) || "Rate"}</span>
              <span className="blk-rating-value">
                {Number.isFinite(raw) ? raw.toFixed(1) : editing ? "0.0" : "—"}
              </span>
              <div className="blk-rating-bar">
                <div className="blk-rating-fill" style={{ width: `${(score / 5) * 100}%` }} />
              </div>
              <span className="blk-rating-stars" aria-hidden>
                {"★".repeat(Math.round(score))}
                {"☆".repeat(5 - Math.round(score))}
              </span>
            </div>
          );
        })}
      </div>
      {items.length === 0 && <div className="blk-inline-empty">{editing ? "在右侧添加评分维度。" : ""}</div>}
    </>
  );
}

function renderTagList(block: ContentBlock, editing?: boolean) {
  const tags = tagsOf(block.data);
  if (!tags.length && !editing) return null;
  return (
    <>
      <SectionTitle title={block.title} />
      {tags.length === 0 ? (
        <div className="blk-inline-empty">在右侧添加标签。</div>
      ) : (
        <div className="blk-tags">
          {tags.map((tag) => (
            <span className="blk-tag-pill" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      )}
    </>
  );
}

function renderTimelineEvent(block: ContentBlock, editing?: boolean) {
  return <TimelineEventCard block={block} clickable={false} className={cn(!editing && "is-readonly")} />;
}

function renderAnniversary(block: ContentBlock, meta: DocumentMeta, editing?: boolean) {
  const items = getAnniversaryList(meta, block);
  return (
    <>
      <SectionTitle title={block.title} />
      <AnniversaryCards items={items} editing={editing} />
      {block.data.caption && <span className="blk-caption">{block.data.caption}</span>}
    </>
  );
}

function renderCustom(block: ContentBlock, editing?: boolean) {
  const data = block.data;
  const hasContent = data.text || data.secondary || data.assetId;
  if (!hasContent && !block.title && !editing) return null;
  return (
    <div className="blk-custom">
      {block.title && <h4 className="blk-custom-title">{block.title}</h4>}
      {data.text && <p className="blk-custom-text">{data.text}</p>}
      {data.secondary && <p className="blk-custom-text opacity-80">{data.secondary}</p>}
      {data.assetId && (
        <div className="blk-custom-image">
          <div className="blk-image-frame" style={{ aspectRatio: block.style?.aspect || "16 / 9" }}>
            <AssetImage assetId={data.assetId} alt={block.title || "image"} crop={data.crop} />
          </div>
        </div>
      )}
      {!hasContent && editing && <div className="blk-inline-empty">在右侧写下内容，或添加一张图片。</div>}
    </div>
  );
}

export function BlockRenderer({
  block,
  theme,
  meta,
  allPages,
  page,
  editing = false,
  showPageNumbers = true,
  selected = false,
  onSelect,
  free = false,
  onFreePointerDown,
}: BlockRendererProps) {
  const data = block.data ?? {};
  const style = block.style ?? {};
  const wrapperStyle = resolveBlockStyle(block, theme);
  const type = block.type;
  if (free) {
    wrapperStyle.position = "absolute";
    wrapperStyle.left = `${style.freeX ?? 0}%`;
    wrapperStyle.top = `${style.freeY ?? 0}%`;
    wrapperStyle.width = style.width ?? "100%";
    wrapperStyle.zIndex = style.zIndex ?? 4;
    wrapperStyle.margin = 0;
    wrapperStyle.marginLeft = 0;
    wrapperStyle.marginRight = 0;
  }
  let content: React.ReactNode = null;

  switch (type) {
    case "heading": {
      const text = cleanText(data.text);
      content = text ? (
        <h2 className="blk-heading">{text}</h2>
      ) : (
        <h2 className="blk-heading"><TextEmpty editing={editing} label="点击编辑标题…" /></h2>
      );
      break;
    }
    case "subheading": {
      const text = cleanText(data.text);
      content = text ? (
        <h3 className="blk-subheading">{text}</h3>
      ) : (
        <h3 className="blk-subheading"><TextEmpty editing={editing} label="点击编辑副标题…" /></h3>
      );
      break;
    }
    case "paragraph": {
      const text = cleanText(data.text);
      content = text ? (
        <p className="blk-paragraph">{text}</p>
      ) : (
        <p className="blk-paragraph"><TextEmpty editing={editing} label="点击写下正文…" /></p>
      );
      break;
    }
    case "quote": {
      const text = cleanText(data.text);
      content = text ? (
        <blockquote className="blk-quote">{text}</blockquote>
      ) : (
        <blockquote className="blk-quote"><TextEmpty editing={editing} label="写一句引用…" /></blockquote>
      );
      break;
    }
    case "date": {
      const date = parseDateOnly(data.date);
      const text = cleanText(data.text) || (date ? formatCalendarDate(date) : "");
      content = text ? (
        <div className="blk-date">
          <span className="blk-date-inner">{text}</span>
        </div>
      ) : (
        <div className="blk-date"><TextEmpty editing={editing} label="选择日期…" /></div>
      );
      break;
    }
    case "number": {
      content = (
        <div className="blk-number">
          <span className="blk-number-value">{cleanText(data.value) || cleanText(data.text) || (editing ? "00" : "—")}</span>
          {(data.label || block.title) && <span className="blk-number-label">{data.label || block.title}</span>}
        </div>
      );
      break;
    }
    case "tag": {
      const text = cleanText(data.text);
      content = text ? (
        <span className={cn("blk-tag", data.accent && "blk-tag-accent")}>{text}</span>
      ) : (
        <span className="blk-tag"><TextEmpty editing={editing} label="标签…" /></span>
      );
      break;
    }
    case "handwriting": {
      const text = cleanText(data.text);
      content = text ? (
        <div className="blk-handwriting"><span className="blk-handwriting-inner">{text}</span></div>
      ) : (
        <div className="blk-handwriting"><TextEmpty editing={editing} label="写一句手写体…" /></div>
      );
      break;
    }
    case "single-image":
      content = (
        <figure className="blk-figure">
          <ImageFrame
            data={data}
            style={style}
            aspect={style.aspect || "4 / 3"}
            editing={editing}
            alt={block.title}
          />
          {data.caption && <figcaption className="blk-caption">{data.caption}</figcaption>}
        </figure>
      );
      break;
    case "image-duo":
    case "image-grid":
      content = renderImageGrid(block, editing);
      break;
    case "image-album":
      content = renderImageAlbum(block, editing);
      break;
    case "polaroid": {
      const isAvatar = Boolean(data.isAvatar);
      content = (
        <div className="blk-polaroid-frame">
          <span className="blk-polaroid-tape" />
          <div
            className={cn("blk-image-frame", isAvatar && "is-avatar")}
            style={{ aspectRatio: style.aspect || "1 / 1" }}
          >
            {data.assetId ? (
              <AssetImage assetId={data.assetId} alt={cleanText(data.caption) || "polaroid"} crop={data.crop} />
            ) : (
              <MediaPlaceholder
                label={editing ? "选择一张拍立得照片" : IMAGE_CAPTION_PLACEHOLDER}
                star={false}
                avatar={isAvatar}
              />
            )}
          </div>
          <div className="blk-polaroid-caption">
            {cleanText(data.caption) || (editing ? "写一句拍立得留言…" : "")}
          </div>
        </div>
      );
      break;
    }
    case "image-text": {
      const sideText = cleanText(data.text) || cleanText(data.caption);
      const caption = cleanText(data.text) ? cleanText(data.caption) : "";
      content = (
        <>
          <SectionTitle title={block.title} />
          <div className="blk-image-text">
            <figure className="blk-figure">
              <ImageFrame
                data={data}
                style={style}
                aspect={style.aspect || "1 / 1"}
                editing={editing}
                alt={block.title}
              />
              {caption && <figcaption className="blk-caption">{caption}</figcaption>}
            </figure>
            <div className="blk-image-text-copy">
              {sideText ? (
                <p>{sideText}</p>
              ) : (
                <p className="blk-inline-empty">{editing ? "写一段文字…" : ""}</p>
              )}
            </div>
          </div>
        </>
      );
      break;
    }
    case "profile-card":
      content = renderProfileCard(block, editing);
      break;
    case "stats":
      content = renderStats(block, editing);
      break;
    case "qa":
      content = renderQA(block, editing);
      break;
    case "tag-list":
      content = renderTagList(block, editing);
      break;
    case "timeline-event":
      content = renderTimelineEvent(block, editing);
      break;
    case "anniversary":
      content = renderAnniversary(block, meta, editing);
      break;
    case "leaderboard":
      content = renderLeaderboard(block, editing);
      break;
    case "rating":
      content = renderRating(block, editing);
      break;
    case "divider":
      content = <div className="blk-divider">{cleanText(data.text) || "✦"}</div>;
      break;
    case "sticker": {
      const text = cleanText(data.text);
      content = text ? (
        <span className="blk-sticker-inner">{text}</span>
      ) : (
        <TextEmpty editing={editing} label="写一句贴纸文字…" />
      );
      break;
    }
    case "pattern":
      content = data.assetId ? (
        <div className="blk-image-frame" style={{ aspectRatio: style.aspect || "16 / 7" }}>
          <AssetImage assetId={data.assetId} alt="pattern" crop={data.crop} />
        </div>
      ) : (
        <div className="blk-pattern" />
      );
      break;
    case "stamp": {
      const text = cleanText(data.text);
      content = text ? <span className="blk-stamp-inner">{text}</span> : <TextEmpty editing={editing} label="写一句印章文字…" />;
      break;
    }
    case "tape":
      content = (
        <span className="blk-tape-inner">{cleanText(data.text) || (editing ? "WASHI TAPE" : "")}</span>
      );
      break;
    case "heart":
      content = <div className="blk-heart">{cleanText(data.text) || "♡"}</div>;
      break;
    case "stars":
      content = <div className="blk-stars">{cleanText(data.text) || "✦ ✧ ✦"}</div>;
      break;
    case "custom-svg": {
      const svg = sanitizeSvg(cleanText(data.svg));
      content = svg ? (
        <div className="blk-svg-wrap" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <div className="blk-inline-empty">
          {editing ? "在右侧粘贴或上传安全过滤后的 SVG 图形。" : ""}
        </div>
      );
      break;
    }
    case "letter": {
      const date = parseDateOnly(data.date);
      content = (
        <div className="blk-letter">
          {data.salutation && <div className="blk-letter-salutation">{data.salutation}</div>}
          <div className="blk-letter-body">
            {cleanText(data.text) || (editing ? "写下信的内容…" : "")}
          </div>
          {data.signature && <div className="blk-letter-signature">{data.signature}</div>}
          <div className="blk-letter-date">
            {date ? formatDateOnlyZh(data.date) : cleanText(data.date)}
          </div>
        </div>
      );
      break;
    }
    case "index-list": {
      const visiblePages = allPages.filter((item) => item.visible);
      const index = visiblePages.findIndex((item) => item.id === page.id);
      const targetPages = visiblePages.filter((item) => item.id !== page.id && !item.isCover);
      content = (
        <>
          <SectionTitle title={block.title} />
          {targetPages.length === 0 ? (
            <div className="blk-inline-empty">还没有可以列出的页面。</div>
          ) : (
            <div className="blk-index-list">
              {targetPages.map((item, itemIndex) => {
                const globalIndex = visiblePages.findIndex((p) => p.id === item.id);
                return (
                  <div className="blk-index-row" key={item.id}>
                    <span className="blk-index-number">
                      {String(globalIndex >= 0 ? globalIndex + 1 : itemIndex + 1).padStart(2, "0")}
                    </span>
                    <span className="blk-index-title">{item.title}</span>
                    <span className="blk-index-dots" />
                    <span className="blk-index-page">
                      {showPageNumbers ? String(globalIndex >= 0 ? globalIndex + 1 : itemIndex + 1).padStart(2, "0") : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          {index < 0 && editing ? <span className="blk-caption">目录会自动列出这本作品的所有页面。</span> : null}
        </>
      );
      break;
    }
    case "audio":
      content = (
        <>
          <SectionTitle title={block.title} />
          <AudioBlock data={data} style={style} />
        </>
      );
      break;
    case "custom":
      content = renderCustom(block, editing);
      break;
    default: {
      const text = cleanText(data.text);
      content = text ? <p className="blk-paragraph">{text}</p> : null;
    }
  }

  return (
    <div
      className={cn(
        "blk",
        `blk-type-${type}`,
        !block.visible && "is-hidden",
        editing && selected && "is-selected",
      )}
      style={wrapperStyle}
      data-block-type={type}
      data-block-id={block.id}
      data-free={free ? "true" : undefined}
      onPointerDown={
        free && editing && onFreePointerDown
          ? (event) => {
              // Desktop users can grab the image / module directly. Touch users
              // use the dedicated handle so page scrolling stays comfortable.
              if (event.pointerType !== "mouse") return;
              const target = event.target as HTMLElement | null;
              if (
                target?.closest(
                  "button, a, input, select, textarea, audio, [contenteditable='true']",
                )
              ) {
                return;
              }
              onFreePointerDown(event);
            }
          : undefined
      }
      onClick={(event) => {
        if (!editing || !onSelect) return;
        event.stopPropagation();
        onSelect();
      }}
    >
      {free && editing && onFreePointerDown && (
        <button
          type="button"
          className="blk-free-handle"
          aria-label="拖动模块位置"
          title="拖动移动 · 位置也会自动保存"
          onPointerDown={(event) => {
            event.stopPropagation();
            onFreePointerDown(event);
          }}
        >
          ✥
        </button>
      )}
      {content}
    </div>
  );
}

export function previewTimelineDate(value?: string): string {
  const date = parseDateOnly(value);
  return date ? formatCalendarDate(date) : "";
}

export function yearAnniversaryOccurrence(dateValue: string, year: number): Date | null {
  const date = parseDateOnly(dateValue);
  return date ? anniversaryInYear(date, year) : null;
}

export function anniversarySummary(dateValue?: string): { days: number | null; next: number | null } {
  const days = daysTogether(dateValue);
  const next = nextAnniversary(dateValue);
  return { days, next: next?.days ?? null };
}
