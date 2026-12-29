"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Camera, Clock3, RotateCcw } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/providers/AppProviders";
import { db } from "@/lib/db";
import { recordHistory } from "@/lib/repository";
import type { HistoryRecord, ProjectBundle } from "@/lib/types";
import { formatDateTime, formatRelativeTime } from "@/lib/utils";

interface HistoryDialogProps {
  open: boolean;
  onClose: () => void;
  bundle: ProjectBundle;
  onRestore: (record: HistoryRecord) => void;
}

export function HistoryDialog({ open, onClose, bundle, onRestore }: HistoryDialogProps) {
  const { toast } = useToast();
  const [snapshotting, setSnapshotting] = useState(false);
  const history = useLiveQuery(
    () => db.history.where("projectId").equals(bundle.project.id).reverse().sortBy("createdAt"),
    [bundle.project.id],
  );

  const takeSnapshot = async () => {
    setSnapshotting(true);
    try {
      await recordHistory(bundle, "手动快照");
      toast("当前版本已经保存为一个历史快照。");
    } catch (error) {
      toast(error instanceof Error ? error.message : "创建快照失败。", "error");
    } finally {
      setSnapshotting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="历史版本"
      description="每次自动保存后，这里会留下一个可以回去的版本。最多保留最近 24 个。"
      footer={
        <>
          <Button
            variant="secondary"
            icon={<Camera className="h-4 w-4" />}
            onClick={() => void takeSnapshot()}
            loading={snapshotting}
            className="mr-auto"
          >
            保存当前快照
          </Button>
          <Button variant="ghost" onClick={onClose}>
            关闭
          </Button>
        </>
      }
    >
      {!history ? (
        <div className="py-12 text-center text-[12px] text-[var(--muted)]">正在读取历史版本…</div>
      ) : history.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[var(--line-strong)] px-4 py-10 text-center">
          <Clock3 className="mx-auto mb-3 h-6 w-6 text-[var(--faint)]" />
          <p className="text-[12.5px] font-medium">还没有历史版本</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--muted)]">
            继续编辑并自动保存，或者点击「保存当前快照」，这里就会留下第一个版本。
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {history.map((record, index) => (
            <div
              key={record.id}
              className="flex items-start gap-3 rounded-[18px] border border-[var(--line-soft)] bg-[var(--surface)] p-3"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--muted)]">
                <Clock3 className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-semibold text-[var(--ink)]">
                    {record.label}
                  </span>
                  {index === 0 && (
                    <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider text-[var(--accent-strong)]">
                      latest
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[10.5px] text-[var(--muted)]">
                  {formatDateTime(record.createdAt)} · {formatRelativeTime(record.createdAt)}
                </p>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-[var(--faint)]">
                  {record.snapshot.pages.length} pages · {record.snapshot.blocks.length} blocks
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                icon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => onRestore(record)}
              >
                恢复
              </Button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
