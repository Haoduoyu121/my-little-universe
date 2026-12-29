"use client";

import { useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button, IconButton } from "@/components/ui/Button";
import { useToast } from "@/components/providers/AppProviders";
import {
  daysTogether,
  formatDateOnlyZh,
  nextAnniversary,
  parseDateOnly,
  todayInputValue,
} from "@/lib/dates";
import type { Anniversary, DocumentMeta, ProjectBundle } from "@/lib/types";
import { uid } from "@/lib/utils";

interface TimelineToolsDialogProps {
  open: boolean;
  onClose: () => void;
  bundle: ProjectBundle;
  onUpdateMeta: (updater: (meta: DocumentMeta) => void) => void;
  onImportEvents: () => Promise<number>;
  onAddEvent: () => void;
}

export function TimelineToolsDialog({
  open,
  onClose,
  bundle,
  onUpdateMeta,
  onImportEvents,
  onAddEvent,
}: TimelineToolsDialogProps) {
  const { toast } = useToast();
  const [importing, setImporting] = useState(false);
  const anniversaries = bundle.document.meta.anniversaries ?? [];
  const eventCount = bundle.blocks.filter(
    (block) => block.type === "timeline-event" && block.visible,
  ).length;
  const year = bundle.document.meta.year ?? new Date().getFullYear();
  const supportsImport = ["timeline", "year-recap"].includes(bundle.project.projectKind);

  const addAnniversary = () => {
    const item: Anniversary = {
      id: uid("ann"),
      label: "新的纪念日",
      date: todayInputValue(),
      icon: "✦",
    };
    onUpdateMeta((meta) => {
      meta.anniversaries = [...(meta.anniversaries ?? []), item];
    });
  };

  const updateAnniversary = (id: string, patch: Partial<Anniversary>) => {
    onUpdateMeta((meta) => {
      meta.anniversaries = (meta.anniversaries ?? []).map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      );
    });
  };

  const removeAnniversary = (id: string) => {
    onUpdateMeta((meta) => {
      meta.anniversaries = (meta.anniversaries ?? []).filter((item) => item.id !== id);
    });
  };

  const handleImport = async () => {
    if (importing) return;
    setImporting(true);
    try {
      const count = await onImportEvents();
      if (count > 0) {
        toast(`已从其他时间线项目导入 ${count} 个年度事件。`);
      } else {
        toast("没有找到可以导入的年度事件。可以先在时间线项目里记录一些事件。", "info");
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : "导入失败，请重试。", "error");
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title="时间线与纪念日工具"
      description="记录现实与故事两条时间线，管理纪念日，并把其他时间线项目的年度事件带进这本作品。"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>关闭</Button>
          <Button
            variant="secondary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              onAddEvent();
              toast("已添加一个新的时间线事件。");
              onClose();
            }}
          >
            添加时间线事件
          </Button>
        </>
      }
    >
      <div className="grid min-w-0 gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <p className="label mb-1">ANNIVERSARIES</p>
              <h3 className="font-display text-[23px] font-semibold">纪念日</h3>
            </div>
            <button
              type="button"
              onClick={addAnniversary}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink)] px-3 py-1.5 text-[11px] font-semibold text-[var(--surface)]"
            >
              <Plus className="h-3.5 w-3.5" /> 添加
            </button>
          </div>
          <p className="mb-3 text-[11.5px] leading-relaxed text-[var(--muted)]">
            相识日、初次心动日、关系确认日、生日，以及任何只属于你们的纪念日。
            页面上的纪念日模块会自动计算相伴天数。
          </p>
          {anniversaries.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-[var(--line-strong)] px-4 py-8 text-center text-[12px] text-[var(--muted)]">
              还没有纪念日。添加一个，开始倒数下一次心动。
            </div>
          ) : (
            <div className="space-y-2">
              {anniversaries.map((item) => (
                <AnniversaryRow
                  key={item.id}
                  item={item}
                  onChange={(patch) => updateAnniversary(item.id, patch)}
                  onRemove={() => removeAnniversary(item.id)}
                />
              ))}
            </div>
          )}
        </section>

        <section className="min-w-0 space-y-4">
          <div className="rounded-[22px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-4">
            <p className="label mb-1">TIMELINE</p>
            <h3 className="font-display text-[23px] font-semibold">我们的时间线</h3>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--muted)]">
              当前作品里有 <span className="font-semibold text-[var(--ink)]">{eventCount}</span> 个可见事件。
              每个事件都同时拥有现实日期与故事日期，可以在页面设置中选择垂直、横向、日历或瀑布流展示。
            </p>
            {supportsImport && (
              <div className="mt-4">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<RefreshCw className={importing ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />}
                  onClick={() => void handleImport()}
                  disabled={importing}
                >
                  {importing ? "正在寻找年度事件…" : `从其他时间线项目导入 ${year} 年事件`}
                </Button>
                <p className="mt-2 text-[10.5px] leading-relaxed text-[var(--faint)]">
                  会读取这台设备上其他时间线项目中日期属于 {year} 年的事件，并作为可编辑的副本加入这里。
                </p>
              </div>
            )}
          </div>

          <div className="rounded-[22px] border border-[var(--line-soft)] bg-[var(--surface)] p-4">
            <p className="label mb-1">HOW IT WORKS</p>
            <h3 className="font-display text-[21px] font-semibold">现实时间 × 故事时间</h3>
            <ul className="mt-2 space-y-2 text-[11.5px] leading-relaxed text-[var(--muted)]">
              <li>✦ 现实日期用于排序、年度统计与日历分组。</li>
              <li>✦ 故事日期可以写成「某个初夏」「约定之日」等自由文本，按原样显示。</li>
              <li>✦ 时间线项目的封面、事件与纪念日都是普通页面，可以自由增删。</li>
              <li>✦ 年度报告导入的事件是副本，不会修改原始时间线项目。</li>
            </ul>
          </div>

          <div className="rounded-[22px] border border-dashed border-[var(--line)] p-4 text-[10.5px] leading-relaxed text-[var(--faint)]">
            小提示：修改上方任意日期或文字后，内容会即时自动保存，不需要点击保存按钮。
          </div>
        </section>
      </div>
    </Modal>
  );
}

function AnniversaryRow({
  item,
  onChange,
  onRemove,
}: {
  item: Anniversary;
  onChange: (patch: Partial<Anniversary>) => void;
  onRemove: () => void;
}) {
  const parsed = parseDateOnly(item.date);
  const days = daysTogether(item.date);
  const next = nextAnniversary(item.date);
  return (
    <div className="min-w-0 rounded-[18px] border border-[var(--line-soft)] bg-[var(--surface)] p-3">
      <div className="flex items-start gap-2">
        <div className="w-11 shrink-0">
          <input
            className="input input-sm w-full px-1 text-center"
            value={item.icon ?? "✦"}
            onChange={(event) => onChange({ icon: event.target.value.slice(0, 2) })}
            aria-label="纪念日图标"
            maxLength={2}
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="grid min-w-0 gap-1.5 sm:grid-cols-[1.1fr_0.9fr]">
            <input
              className="input input-sm min-w-0 font-medium"
              value={item.label}
              onChange={(event) => onChange({ label: event.target.value })}
              placeholder="纪念日名称"
              aria-label="纪念日名称"
            />
            <input
              type="date"
              className="input input-sm min-w-0"
              value={item.date}
              onChange={(event) => onChange({ date: event.target.value })}
              aria-label="纪念日日期"
            />
          </div>
          <p className="px-0.5 text-[10.5px] leading-relaxed text-[var(--muted)]">
            {parsed ? formatDateOnlyZh(item.date) : "日期待定"}
            {days !== null ? ` · 已经相伴 ${days} 天` : ""}
            {next
              ? next.days === 0
                ? " · 今天就是纪念日"
                : ` · 距离下一次 ${next.days} 天`
              : ""}
          </p>
        </div>
        <IconButton label="删除纪念日" className="h-8 w-8 shrink-0 hover:text-[var(--danger)]" onClick={onRemove}>
          <Trash2 className="h-3.5 w-3.5" />
        </IconButton>
      </div>
    </div>
  );
}
