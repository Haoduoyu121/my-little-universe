"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Ellipsis,
  Eye,
  History,
  LoaderCircle,
  Minus,
  Palette,
  PencilLine,
  Plus,
  Redo2,
  Save,
  Undo2,
  X,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LoadingBlock } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { ScaledPublication } from "@/components/editor/ScaledPublication";
import { PagesRail, BlocksRail } from "@/components/editor/EditorRail";
import { EditorInspector, type InspectorTab } from "@/components/editor/EditorInspector";
import { AddBlockDialog } from "@/components/editor/AddBlockDialog";
import { AddPageDialog } from "@/components/editor/AddPageDialog";
import { ExportDialog } from "@/components/editor/ExportDialog";
import { HistoryDialog } from "@/components/editor/HistoryDialog";
import { TimelineToolsDialog } from "@/components/editor/TimelineToolsDialog";
import { useSettings, useToast } from "@/components/providers/AppProviders";
import { db } from "@/lib/db";
import { BLOCK_META, blockDraft } from "@/lib/blockCatalog";
import { THEME_LIST, THEMES } from "@/lib/themes";
import {
  getProjectBundle,
  recordHistory,
  saveProjectBundle,
  touchProject,
} from "@/lib/repository";
import { createPageTemplate, pageStyleDefaults } from "@/lib/scaffolds";
import { parseDateOnly, todayInputValue } from "@/lib/dates";
import type {
  BlockType,
  ContentBlock,
  DocumentMeta,
  HistoryRecord,
  PageKind,
  PageRecord,
  ProjectBundle,
  ThemeId,
} from "@/lib/types";
import { previewHref } from "@/lib/routes";
import { cn, uid } from "@/lib/utils";

type SaveStatus = "saved" | "saving" | "unsaved" | "error";
type MobilePanel = "pages" | "edit" | null;

function isNarrowViewport(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches;
}

function sortPages(bundle: ProjectBundle): PageRecord[] {
  return bundle.pages.slice().sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}

function sortPageBlocks(bundle: ProjectBundle, pageId: string): ContentBlock[] {
  return bundle.blocks
    .filter((block) => block.pageId === pageId)
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}

function resequencePages(draft: ProjectBundle): void {
  const sorted = sortPages(draft);
  sorted.forEach((page, index) => {
    page.order = index;
  });
  draft.pages = sorted;
}

function resequencePageBlocks(draft: ProjectBundle, pageId: string): void {
  const sorted = sortPageBlocks(draft, pageId);
  sorted.forEach((block, index) => {
    block.order = index;
  });
  const others = draft.blocks.filter((block) => block.pageId !== pageId);
  draft.blocks = [...others, ...sorted];
}

function SaveStatusBadge({ status, lastSavedAt }: { status: SaveStatus; lastSavedAt: number | null }) {
  const config =
    status === "saved"
      ? {
          label: "Saved",
          title: lastSavedAt ? `已保存 · ${new Date(lastSavedAt).toLocaleTimeString("zh-CN")}` : "已保存",
          icon: <CheckCircle2 className="h-3.5 w-3.5" />,
          className: "text-[var(--ok)]",
        }
      : status === "saving"
        ? {
            label: "Saving…",
            title: "正在保存到本地",
            icon: <LoaderCircle className="h-3.5 w-3.5 animate-spin" />,
            className: "text-[var(--muted)]",
          }
        : status === "unsaved"
          ? {
              label: "Unsaved Changes",
              title: "有尚未保存的更改",
              icon: <span className="h-2 w-2 rounded-full bg-current" />,
              className: "text-[#a36c1e]",
            }
          : {
              label: "Save Error",
              title: "保存失败，请点击保存重试",
              icon: <AlertTriangle className="h-3.5 w-3.5" />,
              className: "text-[var(--danger)]",
            };
  return (
    <span
      className={cn("inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[10px] font-semibold", config.className)}
      title={config.title}
      role="status"
      aria-live="polite"
    >
      {config.icon}
      <span>{config.label}</span>
    </span>
  );
}

export function StudioEditor({ projectId }: { projectId: string }) {
  const router = useRouter();
  const { settings } = useSettings();
  const { toast } = useToast();

  const [bundle, setBundle] = useState<ProjectBundle | null>(null);
  const bundleRef = useRef<ProjectBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedPageId, setSelectedPageId] = useState("");
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("page");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [revision, setRevision] = useState(0);
  const [undoStack, setUndoStack] = useState<ProjectBundle[]>([]);
  const [redoStack, setRedoStack] = useState<ProjectBundle[]>([]);
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const saveChainRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const lastCoalesceRef = useRef<{ key: string | null; at: number }>({ key: null, at: 0 });
  const mountedRef = useRef(true);

  const [zoom, setZoom] = useState(1);
  const [currentScale, setCurrentScale] = useState(1);
  const canvasScrollRef = useRef<HTMLDivElement>(null);

  const [addBlockOpen, setAddBlockOpen] = useState(false);
  const [addPageOpen, setAddPageOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [pageToDelete, setPageToDelete] = useState<string | null>(null);
  const [deletingPage, setDeletingPage] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pages = useMemo(() => (bundle ? sortPages(bundle) : []), [bundle]);
  const selectedPage = useMemo(
    () => pages.find((page) => page.id === selectedPageId) ?? null,
    [pages, selectedPageId],
  );
  const selectedBlock = useMemo(
    () => bundle?.blocks.find((block) => block.id === selectedBlockId) ?? null,
    [bundle, selectedBlockId],
  );
  const selectedPageBlocks = useMemo(
    () => (bundle && selectedPage ? sortPageBlocks(bundle, selectedPage.id) : []),
    [bundle, selectedPage],
  );
  const selectedPageIndex = pages.findIndex((page) => page.id === selectedPage?.id);

  /* ---------------------------------------------------------------------- */
  /* Load                                                                    */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setBundle(null);
    bundleRef.current = null;
    dirtyRef.current = false;
    setUndoStack([]);
    setRedoStack([]);
    setRevision(0);
    setSelectedBlockId(null);
    setInspectorTab("page");
    setSaveStatus("saved");

    async function load() {
      try {
        const loaded = await getProjectBundle(projectId);
        if (cancelled) return;
        if (!loaded) {
          setLoadError("这本作品可能已经被删除，或者不属于当前浏览器。");
          setLoading(false);
          return;
        }
        bundleRef.current = loaded;
        setBundle(loaded);
        const sorted = sortPages(loaded);
        const firstPage = sorted.find((page) => page.isCover) ?? sorted[0];
        setSelectedPageId(firstPage?.id ?? "");
        setLastSavedAt(loaded.project.updatedAt);
        setSaveStatus("saved");
        setCurrentScale(1);
        setLoading(false);
        void touchProject(projectId).catch(() => undefined);
      } catch (error) {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error.message : "读取作品时出现了问题。");
        setLoading(false);
      }
    }
    void load();

    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, [projectId]);

  /* Keep selected page / block valid after undo, delete, history restore. */
  useEffect(() => {
    if (!bundle) return;
    const pageExists = bundle.pages.some((page) => page.id === selectedPageId);
    if (!pageExists) {
      const fallback = sortPages(bundle).find((page) => page.isCover) ?? sortPages(bundle)[0];
      setSelectedPageId(fallback?.id ?? "");
      setSelectedBlockId(null);
    }
    if (selectedBlockId && !bundle.blocks.some((block) => block.id === selectedBlockId)) {
      setSelectedBlockId(null);
    }
  }, [bundle, selectedPageId, selectedBlockId]);

  useEffect(() => {
    if (!selectedPageId) return;
    if (canvasScrollRef.current) canvasScrollRef.current.scrollTop = 0;
  }, [selectedPageId]);

  /* ---------------------------------------------------------------------- */
  /* Commit & undo                                                           */
  /* ---------------------------------------------------------------------- */

  const commit = useCallback(
    (updater: (draft: ProjectBundle) => void, options?: { coalesceKey?: string }) => {
      const previous = bundleRef.current;
      if (!previous) return;
      try {
        const now = Date.now();
        const next = structuredClone(previous);
        updater(next);
        next.project.updatedAt = now;
        next.document.updatedAt = now;
        bundleRef.current = next;

        const last = lastCoalesceRef.current;
        const shouldCoalesce =
          Boolean(options?.coalesceKey) &&
          last.key === options?.coalesceKey &&
          now - last.at < 900;
        if (!shouldCoalesce) {
          setUndoStack((stack) => [...stack.slice(-49), previous]);
        }
        setRedoStack([]);
        lastCoalesceRef.current = { key: options?.coalesceKey ?? null, at: now };

        setBundle(next);
        dirtyRef.current = true;
        setSaveStatus("unsaved");
        setRevision((value) => value + 1);
      } catch (error) {
        console.error(error);
        toast(error instanceof Error ? error.message : "编辑失败，请重试。", "error");
      }
    },
    [toast],
  );

  const applyBundle = useCallback((next: ProjectBundle) => {
    bundleRef.current = next;
    setBundle(next);
    dirtyRef.current = true;
    setSaveStatus("unsaved");
    setRevision((value) => value + 1);
    lastCoalesceRef.current = { key: null, at: 0 };
  }, []);

  const undo = useCallback(() => {
    if (!undoStack.length || !bundleRef.current) return;
    const previous = undoStack[undoStack.length - 1];
    const current = bundleRef.current;
    setUndoStack(undoStack.slice(0, -1));
    setRedoStack((stack) => [...stack.slice(-49), current]);
    applyBundle(previous);
  }, [undoStack, applyBundle]);

  const redo = useCallback(() => {
    if (!redoStack.length || !bundleRef.current) return;
    const next = redoStack[redoStack.length - 1];
    const current = bundleRef.current;
    setRedoStack(redoStack.slice(0, -1));
    setUndoStack((stack) => [...stack.slice(-49), current]);
    applyBundle(next);
  }, [redoStack, applyBundle]);

  /* ---------------------------------------------------------------------- */
  /* Saving                                                                  */
  /* ---------------------------------------------------------------------- */

  const requestSave = useCallback((): Promise<boolean> => {
    const task = saveChainRef.current
      .catch(() => true)
      .then(async () => {
        if (!dirtyRef.current) {
          if (bundleRef.current) {
            setSaveStatus((status) => (status === "error" ? "saved" : status));
          }
          return true;
        }
        const current = bundleRef.current;
        if (!current) return false;
        savingRef.current = true;
        if (mountedRef.current) setSaveStatus("saving");
        try {
          await saveProjectBundle(current);
          await recordHistory(current).catch(() => undefined);
          if (bundleRef.current === current) {
            dirtyRef.current = false;
            if (mountedRef.current) {
              setSaveStatus("saved");
              setLastSavedAt(Date.now());
            }
            return true;
          }
          if (mountedRef.current) setSaveStatus("unsaved");
          return false;
        } catch (error) {
          console.error(error);
          if (mountedRef.current) {
            setSaveStatus("error");
            toast(
              error instanceof Error
                ? `保存失败：${error.message}`
                : "保存失败，请检查浏览器存储空间后重试。",
              "error",
            );
          }
          return false;
        } finally {
          savingRef.current = false;
        }
      });
    saveChainRef.current = task;
    return task;
  }, [toast]);

  const ensureSaved = useCallback(async () => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const ok = await requestSave();
      if (ok) return true;
      await new Promise((resolve) => setTimeout(resolve, 180));
    }
    return false;
  }, [requestSave]);

  /* Debounced auto-save. Every change bumps revision. */
  useEffect(() => {
    if (!bundle || !settings.autosave || !dirtyRef.current) return;
    if (revision === 0) return;
    const timer = window.setTimeout(() => {
      void requestSave();
    }, Math.max(250, settings.autosaveDelay));
    return () => window.clearTimeout(timer);
  }, [revision, bundle, settings.autosave, settings.autosaveDelay, requestSave]);

  /* Warn before leaving a tab with unsaved changes. */
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    const onPageHide = () => {
      if (dirtyRef.current) void requestSave();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [requestSave]);

  /* Flush the latest changes when navigating away inside the app. */
  useEffect(() => {
    return () => {
      if (dirtyRef.current) void requestSave();
    };
  }, [requestSave]);

  /* Keyboard shortcuts. Text inputs keep their native undo. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const modifier = event.metaKey || event.ctrlKey;
      const target = event.target as HTMLElement | null;
      const editingText =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (modifier && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void requestSave().then((ok) => {
          if (ok) toast("已保存到本地。");
        });
        return;
      }
      if (!modifier || editingText) return;
      if (event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [redo, undo, requestSave, toast]);

  /* ---------------------------------------------------------------------- */
  /* Selection helpers                                                       */
  /* ---------------------------------------------------------------------- */

  const resetCoalesce = () => {
    lastCoalesceRef.current = { key: null, at: 0 };
  };

  const selectPage = useCallback(
    (pageId: string, options: { closeMobile?: boolean } = {}) => {
      setSelectedPageId(pageId);
      setSelectedBlockId(null);
      setInspectorTab("page");
      resetCoalesce();
      if (options.closeMobile) setMobilePanel(null);
    },
    [],
  );

  const goToAdjacentPage = useCallback(
    (direction: -1 | 1) => {
      const currentIndex = pages.findIndex((page) => page.id === selectedPageId);
      if (currentIndex < 0) return;
      const target = pages[currentIndex + direction];
      if (!target) return;
      selectPage(target.id);
    },
    [pages, selectedPageId, selectPage],
  );

  /* Left / right arrows flip pages while the canvas is active. Inputs keep
     their native arrow-key behaviour, and open dialogs block page turning. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      if (addBlockOpen || addPageOpen || exportOpen || historyOpen || timelineOpen || mobileMenuOpen) {
        return;
      }
      if (!pages.length) return;
      event.preventDefault();
      goToAdjacentPage(event.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    goToAdjacentPage,
    pages.length,
    addBlockOpen,
    addPageOpen,
    exportOpen,
    historyOpen,
    timelineOpen,
    mobileMenuOpen,
  ]);

  const selectBlock = useCallback(
    (blockId: string, options: { openOnMobile?: boolean } = {}) => {
      setSelectedBlockId(blockId);
      setInspectorTab("content");
      resetCoalesce();
      if (options.openOnMobile && isNarrowViewport()) {
        setMobilePanel("edit");
      }
    },
    [],
  );

  const handleCanvasSelect = useCallback(
    (blockId: string | null, options?: { openMobile?: boolean }) => {
      if (blockId) {
        setSelectedBlockId(blockId);
        setInspectorTab("content");
        if (isNarrowViewport() && options?.openMobile !== false) setMobilePanel("edit");
      } else {
        setSelectedBlockId(null);
        setInspectorTab("page");
      }
    },
    [],
  );

  /* ---------------------------------------------------------------------- */
  /* Page operations                                                         */
  /* ---------------------------------------------------------------------- */

  const updatePage = useCallback(
    (pageId: string, updater: (page: PageRecord) => void) => {
      commit(
        (draft) => {
          const page = draft.pages.find((item) => item.id === pageId);
          if (page) updater(page);
        },
        { coalesceKey: `page:${pageId}` },
      );
    },
    [commit],
  );

  const setCover = (pageId: string, isCover: boolean) => {
    commit((draft) => {
      if (isCover) draft.pages.forEach((page) => (page.isCover = false));
      const page = draft.pages.find((item) => item.id === pageId);
      if (page) page.isCover = isCover;
    });
    resetCoalesce();
  };

  const movePage = (pageId: string, direction: -1 | 1) => {
    const current = pages;
    const index = current.findIndex((page) => page.id === pageId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= current.length) return;
    commit((draft) => {
      const sorted = sortPages(draft);
      const draftIndex = sorted.findIndex((page) => page.id === pageId);
      const targetIndex = draftIndex + direction;
      if (draftIndex < 0 || targetIndex < 0 || targetIndex >= sorted.length) return;
      const temp = sorted[draftIndex].order;
      sorted[draftIndex].order = sorted[targetIndex].order;
      sorted[targetIndex].order = temp;
      resequencePages(draft);
    });
  };

  const addPage = (pageType: PageKind) => {
    if (!bundle) return;
    const now = Date.now();
    const template = createPageTemplate(bundle.project.projectKind, pageType, new Date());
    const newPageId = uid("pg");
    const currentIndex = pages.findIndex((page) => page.id === selectedPage?.id);
    const insertionOrder =
      currentIndex >= 0 ? pages[currentIndex].order + 0.5 : pages.length + 0.5;
    const newPage: PageRecord = {
      id: newPageId,
      documentId: bundle.document.id,
      projectId: bundle.project.id,
      title: template.title,
      kind: template.kind,
      order: insertionOrder,
      visible: true,
      isCover: Boolean(template.isCover),
      style: {
        ...pageStyleDefaults(),
        fontFamily: "theme",
        ...(template.style ?? {}),
      },
      createdAt: now,
      updatedAt: now,
    };
    const newBlocks: ContentBlock[] = template.blocks.map((draft, index) => ({
      id: uid("blk"),
      documentId: bundle.document.id,
      pageId: newPageId,
      projectId: bundle.project.id,
      type: draft.type,
      title: draft.title,
      data: structuredClone(draft.data),
      style: structuredClone(draft.style ?? {}),
      order: index,
      visible: draft.visible !== false,
      createdAt: now + index,
      updatedAt: now + index,
    }));
    commit((draft) => {
      if (newPage.isCover) draft.pages.forEach((page) => (page.isCover = false));
      draft.pages.push(newPage);
      draft.blocks.push(...newBlocks);
      resequencePages(draft);
      resequencePageBlocks(draft, newPageId);
    });
    setAddPageOpen(false);
    setSelectedPageId(newPageId);
    setSelectedBlockId(null);
    setInspectorTab("page");
    resetCoalesce();
    toast(`已添加页面「${template.title}」。`);
  };

  const duplicatePage = (pageId: string) => {
    const source = bundle?.pages.find((page) => page.id === pageId);
    if (!source) return;
    const now = Date.now();
    const newPageId = uid("pg");
    const sourceBlocks = bundle ? sortPageBlocks(bundle, pageId) : [];
    const newPage: PageRecord = {
      ...structuredClone(source),
      id: newPageId,
      title: `${source.title} 副本`,
      isCover: false,
      order: source.order + 0.5,
      createdAt: now,
      updatedAt: now,
    };
    const newBlocks = sourceBlocks.map((block, index) => ({
      ...structuredClone(block),
      id: uid("blk"),
      pageId: newPageId,
      order: index,
      createdAt: now + index,
      updatedAt: now + index,
    }));
    commit((draft) => {
      draft.pages.push(newPage);
      draft.blocks.push(...newBlocks);
      resequencePages(draft);
      resequencePageBlocks(draft, newPageId);
    });
    setSelectedPageId(newPageId);
    setSelectedBlockId(null);
    setInspectorTab("page");
    resetCoalesce();
    toast("页面已复制。");
  };

  const requestDeletePage = (pageId: string) => {
    if (pages.length <= 1) {
      toast("至少需要保留一个页面。", "error");
      return;
    }
    setPageToDelete(pageId);
  };

  const deletePage = async () => {
    if (!pageToDelete || !bundle) return;
    setDeletingPage(true);
    const sorted = pages;
    const index = sorted.findIndex((page) => page.id === pageToDelete);
    const remaining = sorted.filter((page) => page.id !== pageToDelete);
    const fallback = remaining[Math.min(Math.max(index, 0), remaining.length - 1)] ?? remaining[0];
    try {
      commit((draft) => {
        draft.pages = draft.pages.filter((page) => page.id !== pageToDelete);
        draft.blocks = draft.blocks.filter((block) => block.pageId !== pageToDelete);
        resequencePages(draft);
      });
      setSelectedPageId(fallback?.id ?? "");
      setSelectedBlockId(null);
      setInspectorTab("page");
      setPageToDelete(null);
      resetCoalesce();
      toast("页面已删除，可以用撤销找回。");
    } finally {
      setDeletingPage(false);
    }
  };

  /* ---------------------------------------------------------------------- */
  /* Block operations                                                        */
  /* ---------------------------------------------------------------------- */

  const updateBlock = useCallback(
    (blockId: string, updater: (block: ContentBlock) => void) => {
      commit(
        (draft) => {
          const block = draft.blocks.find((item) => item.id === blockId);
          if (block) updater(block);
        },
        { coalesceKey: `block:${blockId}` },
      );
    },
    [commit],
  );

  const addBlock = (type: BlockType) => {
    if (!selectedPage || !bundle) return;
    const meta = BLOCK_META[type];
    const draft = blockDraft(meta);
    const now = Date.now();
    const existingCount = selectedPageBlocks.length;
    const block: ContentBlock = {
      id: uid("blk"),
      documentId: bundle.document.id,
      pageId: selectedPage.id,
      projectId: bundle.project.id,
      type,
      title: draft.title,
      data: structuredClone(draft.data),
      style: structuredClone(draft.style ?? {}),
      order: existingCount + 0.5,
      visible: true,
      createdAt: now,
      updatedAt: now,
    };
    commit((draftBundle) => {
      draftBundle.blocks.push(block);
      resequencePageBlocks(draftBundle, selectedPage.id);
    });
    setAddBlockOpen(false);
    setSelectedBlockId(block.id);
    setInspectorTab("content");
    resetCoalesce();
    if (isNarrowViewport()) setMobilePanel("edit");
    toast(`已添加「${meta.label}」模块。`);
  };

  const duplicateBlock = (block: ContentBlock) => {
    if (!bundle) return;
    const now = Date.now();
    const copy: ContentBlock = {
      ...structuredClone(block),
      id: uid("blk"),
      title: block.title ? `${block.title} 副本` : `${BLOCK_META[block.type]?.label ?? "模块"} 副本`,
      order: block.order + 0.5,
      createdAt: now,
      updatedAt: now,
    };
    commit((draft) => {
      draft.blocks.push(copy);
      resequencePageBlocks(draft, copy.pageId);
    });
    setSelectedBlockId(copy.id);
    setInspectorTab("content");
    resetCoalesce();
    toast("模块已复制。");
  };

  const deleteBlock = (block: ContentBlock) => {
    commit((draft) => {
      draft.blocks = draft.blocks.filter((item) => item.id !== block.id);
      resequencePageBlocks(draft, block.pageId);
    });
    setSelectedBlockId(null);
    setInspectorTab("page");
    resetCoalesce();
    toast("模块已删除，可以用撤销找回。");
  };

  const moveFreeBlock = useCallback(
    (blockId: string, x: number, y: number) => {
      lastCoalesceRef.current = { key: null, at: 0 };
      updateBlock(blockId, (draft) => {
        draft.style = { ...draft.style, freeX: x, freeY: y };
      });
    },
    [updateBlock],
  );

  const moveBlock = (block: ContentBlock, direction: -1 | 1) => {
    commit((draft) => {
      const sorted = sortPageBlocks(draft, block.pageId);
      const index = sorted.findIndex((item) => item.id === block.id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= sorted.length) return;
      const temp = sorted[index].order;
      sorted[index].order = sorted[target].order;
      sorted[target].order = temp;
      resequencePageBlocks(draft, block.pageId);
    });
    resetCoalesce();
  };

  const toggleBlockVisible = (block: ContentBlock) => {
    updateBlock(block.id, (draft) => {
      draft.visible = !draft.visible;
    });
    resetCoalesce();
  };

  /* ---------------------------------------------------------------------- */
  /* Project / theme / meta                                                  */
  /* ---------------------------------------------------------------------- */

  const changeTheme = (themeId: ThemeId) => {
    commit((draft) => {
      draft.project.themeId = themeId;
      draft.document.themeId = themeId;
    });
    resetCoalesce();
    toast(`已切换为「${THEMES[themeId].name}」主题，所有内容保持不变。`);
    setMobileMenuOpen(false);
  };

  const updateMeta = useCallback(
    (updater: (meta: DocumentMeta) => void) => {
      commit(
        (draft) => {
          updater(draft.document.meta);
        },
        { coalesceKey: "meta" },
      );
    },
    [commit],
  );

  const addTimelineEvent = () => {
    if (!bundle) return;
    const now = Date.now();
    let targetPage =
      selectedPage?.kind === "timeline"
        ? selectedPage
        : pages.find((page) => page.kind === "timeline") ?? null;
    if (!targetPage) {
      const newPageId = uid("pg");
      targetPage = {
        id: newPageId,
        documentId: bundle.document.id,
        projectId: bundle.project.id,
        title: "OUR TIMELINE",
        kind: "timeline",
        order: pages.length + 0.5,
        visible: true,
        isCover: false,
        style: {
          ...pageStyleDefaults(),
          fontFamily: "theme",
          timelineMode: "vertical",
        },
        createdAt: now,
        updatedAt: now,
      };
    }
    const targetPageId = targetPage.id;
    const meta = BLOCK_META["timeline-event"];
    const draft = blockDraft(meta);
    const event: ContentBlock = {
      id: uid("blk"),
      documentId: bundle.document.id,
      pageId: targetPageId,
      projectId: bundle.project.id,
      type: "timeline-event",
      title: draft.title,
      data: { ...structuredClone(draft.data), date: todayInputValue() },
      style: {},
      order: 1000,
      visible: true,
      createdAt: now,
      updatedAt: now,
    };
    const isNewPage = !bundle.pages.some((page) => page.id === targetPageId);
    const heading: ContentBlock | null = isNewPage
      ? {
          id: uid("blk"),
          documentId: bundle.document.id,
          pageId: targetPageId,
          projectId: bundle.project.id,
          type: "heading",
          title: "标题",
          data: { text: "我们的事件" },
          style: {},
          order: 0,
          visible: true,
          createdAt: now,
          updatedAt: now,
        }
      : null;
    commit((draftBundle) => {
      if (isNewPage) draftBundle.pages.push(targetPage as PageRecord);
      if (heading) draftBundle.blocks.push(heading);
      draftBundle.blocks.push(event);
      resequencePages(draftBundle);
      resequencePageBlocks(draftBundle, targetPageId);
    });
    setSelectedPageId(targetPageId);
    setSelectedBlockId(event.id);
    setInspectorTab("content");
    setTimelineOpen(false);
    resetCoalesce();
  };

  const importTimelineEvents = async (): Promise<number> => {
    const current = bundleRef.current;
    if (!current) return 0;
    const year = Number(current.document.meta.year) || new Date().getFullYear();
    const imported = new Set(
      Array.isArray(current.document.meta.timelineImported)
        ? current.document.meta.timelineImported
        : [],
    );
    const sourceProjects = await db.projects.where("projectKind").equals("timeline").toArray();
    const sources: Array<{ block: ContentBlock; key: string }> = [];
    for (const project of sourceProjects) {
      if (project.id === current.project.id) continue;
      const sourceDocument = await db.documents.where("projectId").equals(project.id).first();
      if (!sourceDocument) continue;
      const sourceBlocks = await db.contentBlocks
        .where("documentId")
        .equals(sourceDocument.id)
        .toArray();
      for (const block of sourceBlocks) {
        if (block.type !== "timeline-event" || !block.visible) continue;
        const date = parseDateOnly(String(block.data.date ?? ""));
        if (!date || date.getUTCFullYear() !== year) continue;
        const key = `${project.id}:${block.id}`;
        if (imported.has(key)) continue;
        sources.push({ block, key });
      }
    }
    if (!sources.length) return 0;
    sources.sort((a, b) => String(a.block.data.date).localeCompare(String(b.block.data.date)));
    const now = Date.now();
    commit((draft) => {
      let target = draft.pages
        .slice()
        .sort((a, b) => a.order - b.order)
        .find((page) => page.kind === "timeline");
      let heading: ContentBlock | null = null;
      if (!target) {
        const pageId = uid("pg");
        target = {
          id: pageId,
          documentId: draft.document.id,
          projectId: draft.project.id,
          title: "OUR TIMELINE",
          kind: "timeline",
          order: draft.pages.length + 0.5,
          visible: true,
          isCover: false,
          style: { ...pageStyleDefaults(), fontFamily: "theme", timelineMode: "vertical" },
          createdAt: now,
          updatedAt: now,
        };
        draft.pages.push(target);
        heading = {
          id: uid("blk"),
          documentId: draft.document.id,
          projectId: draft.project.id,
          pageId,
          type: "heading",
          title: "标题",
          data: { text: `${year} 年，我们的事件` },
          style: {},
          order: 0,
          visible: true,
          createdAt: now,
          updatedAt: now,
        };
      }
      let nextOrder = sortPageBlocks(draft, target.id).length + 1;
      if (heading) {
        draft.blocks.push(heading);
      }
      for (const source of sources) {
        const copy: ContentBlock = {
          ...structuredClone(source.block),
          id: uid("blk"),
          projectId: draft.project.id,
          documentId: draft.document.id,
          pageId: target.id,
          order: nextOrder,
          visible: true,
          createdAt: now + nextOrder,
          updatedAt: now + nextOrder,
        };
        nextOrder += 1;
        draft.blocks.push(copy);
      }
      draft.document.meta.timelineImported = [...imported, ...sources.map((source) => source.key)];
      resequencePages(draft);
      resequencePageBlocks(draft, target.id);
    });
    setSelectedPageId((currentPageId) => currentPageId);
    resetCoalesce();
    return sources.length;
  };

  const restoreHistory = (record: HistoryRecord) => {
    const snapshot = structuredClone(record.snapshot);
    commit((draft) => {
      draft.document = {
        ...snapshot.document,
        id: draft.document.id,
        projectId: draft.project.id,
        updatedAt: Date.now(),
      };
      draft.project.themeId = draft.document.themeId;
      draft.pages = snapshot.pages.map((page) => ({
        ...page,
        documentId: draft.document.id,
        projectId: draft.project.id,
      }));
      draft.blocks = snapshot.blocks.map((block) => ({
        ...block,
        documentId: draft.document.id,
        projectId: draft.project.id,
      }));
      resequencePages(draft);
    });
    setHistoryOpen(false);
    setSelectedBlockId(null);
    setInspectorTab("page");
    resetCoalesce();
    toast("已恢复到选中的历史版本。它也被写入了撤销记录。");
  };

  const handleManualSave = async () => {
    if (!dirtyRef.current) {
      toast("已经是最新的版本。", "info");
      return;
    }
    const ok = await requestSave();
    if (ok) toast("已保存到本地。");
  };

  const handlePreview = async () => {
    const ok = await ensureSaved();
    if (!ok) {
      toast("还有更改没有成功保存，请稍后重试。", "error");
      return;
    }
    router.push(previewHref(projectId, selectedPage?.id));
  };

  /* ---------------------------------------------------------------------- */
  /* Render                                                                  */
  /* ---------------------------------------------------------------------- */

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--bg)]">
        <LoadingBlock label="正在翻开这本小书…" />
      </div>
    );
  }

  if (loadError || !bundle) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--bg)] px-5">
        <div className="panel max-w-md p-8 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--danger-soft)] text-[var(--danger)]">
            <AlertTriangle className="h-6 w-6" />
          </span>
          <h1 className="font-display text-3xl font-semibold">打不开这本作品</h1>
          <p className="mt-3 text-[13px] leading-relaxed text-[var(--muted)]">
            {loadError ?? "这本作品不存在，或者已经被删除。"}
          </p>
          <Link href="/projects" className="btn btn-primary mt-6">
            <ArrowLeft className="h-4 w-4" /> 回到我的书架
          </Link>
        </div>
      </div>
    );
  }

  const mobilePanelTitle = mobilePanel === "pages" ? "页面与模块" : "编辑";

  return (
    <div className="studio-root flex h-screen flex-col overflow-hidden bg-[var(--bg)] text-[var(--ink)]">
      {/* Top bar ----------------------------------------------------------- */}
      <header className="studio-topbar relative z-50 flex shrink-0 items-center gap-1.5 border-b border-[var(--line-soft)] bg-[var(--surface)] px-2.5 sm:gap-2 sm:px-4">
        <Link
          href="/projects"
          className="icon-btn shrink-0"
          aria-label="返回我的作品"
          title="返回我的作品"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <input
            aria-label="作品名称"
            className="studio-title-input min-w-0 max-w-[300px] flex-1"
            value={bundle.project.title}
            onChange={(event) => {
              const value = event.target.value;
              commit(
                (draft) => {
                  draft.project.title = value;
                  draft.document.title = value;
                },
                { coalesceKey: "project-title" },
              );
            }}
            maxLength={80}
            spellCheck={false}
          />
          <SaveStatusBadge status={saveStatus} lastSavedAt={lastSavedAt} />
        </div>

        <div className="hidden shrink-0 items-center gap-1 lg:flex">
          <IconButton label="撤销 (Ctrl+Z)" onClick={undo} disabled={!undoStack.length}>
            <Undo2 className="h-4 w-4" />
          </IconButton>
          <IconButton label="重做 (Ctrl+Shift+Z)" onClick={redo} disabled={!redoStack.length}>
            <Redo2 className="h-4 w-4" />
          </IconButton>
          <span className="mx-1 h-5 w-px bg-[var(--line-soft)]" />
          <label className="relative inline-flex h-9 items-center rounded-full border border-[var(--line)] bg-[var(--surface)] pl-8 pr-2 text-[11px] text-[var(--muted)]">
            <Palette className="pointer-events-none absolute left-2.5 h-3.5 w-3.5" />
            <select
              aria-label="切换视觉主题"
              className="max-w-[130px] cursor-pointer appearance-none bg-transparent pr-4 text-[11px] font-medium text-[var(--ink)] outline-none"
              value={bundle.document.themeId}
              onChange={(event) => changeTheme(event.target.value as ThemeId)}
              title="切换视觉主题（不会丢失内容）"
            >
              {THEME_LIST.map((theme) => (
                <option key={theme.id} value={theme.id}>
                  {theme.name}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-2.5 text-[8px]">▾</span>
          </label>
          <IconButton label="时间线与纪念日" onClick={() => setTimelineOpen(true)}>
            <Clock3 className="h-4 w-4" />
          </IconButton>
          <IconButton label="历史版本" onClick={() => setHistoryOpen(true)}>
            <History className="h-4 w-4" />
          </IconButton>
          <span className="mx-1 h-5 w-px bg-[var(--line-soft)]" />
          <Button variant="secondary" size="sm" icon={<Eye className="h-3.5 w-3.5" />} onClick={() => void handlePreview()}>
            Preview
          </Button>
          <IconButton
            label={saveStatus === "saving" ? "正在保存" : "保存到本地 (Ctrl+S)"}
            onClick={() => void handleManualSave()}
            disabled={saveStatus === "saving"}
          >
            {saveStatus === "saving" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          </IconButton>
          <Button
            variant="primary"
            size="sm"
            icon={<Download className="h-3.5 w-3.5" />}
            onClick={() => setExportOpen(true)}
          >
            Export
          </Button>
        </div>

        <div className="flex shrink-0 items-center gap-1 lg:hidden">
          <IconButton label="预览" onClick={() => void handlePreview()}>
            <Eye className="h-4 w-4" />
          </IconButton>
          <IconButton
            label="更多操作"
            active={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((value) => !value)}
          >
            <Ellipsis className="h-4 w-4" />
          </IconButton>
        </div>

        {mobileMenuOpen && (
          <>
            <button
              type="button"
              aria-label="关闭菜单"
              className="fixed inset-0 z-40 cursor-default bg-black/15"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div
              className="mobile-menu-panel fixed right-3 z-50 w-[264px] rounded-[22px] border border-[var(--line)] bg-[var(--surface)] p-3 shadow-[0_30px_70px_-25px_rgba(30,20,10,.45)]"
              style={{ top: "calc(64px + env(safe-area-inset-top, 0px))" }}
            >
              <div className="flex items-center justify-between gap-2 px-1 pb-2">
                <span className="label">STUDIO MENU</span>
                <button
                  type="button"
                  className="icon-btn h-7 w-7"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="关闭菜单"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <label className="mb-2 flex items-center gap-2 rounded-[14px] border border-[var(--line-soft)] bg-[var(--surface-2)] px-3 py-2">
                <Palette className="h-4 w-4 text-[var(--muted)]" />
                <select
                  aria-label="切换视觉主题"
                  className="min-w-0 flex-1 bg-transparent text-[12px] font-medium outline-none"
                  value={bundle.document.themeId}
                  onChange={(event) => changeTheme(event.target.value as ThemeId)}
                >
                  {THEME_LIST.map((theme) => (
                    <option key={theme.id} value={theme.id}>
                      {theme.name} · {theme.nameEn}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-[13px] bg-[var(--surface-2)] px-3 py-2.5 text-left text-[11.5px] font-medium disabled:opacity-40"
                  disabled={!undoStack.length}
                  onClick={() => {
                    undo();
                    setMobileMenuOpen(false);
                  }}
                >
                  <Undo2 className="h-3.5 w-3.5" /> 撤销
                </button>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-[13px] bg-[var(--surface-2)] px-3 py-2.5 text-left text-[11.5px] font-medium disabled:opacity-40"
                  disabled={!redoStack.length}
                  onClick={() => {
                    redo();
                    setMobileMenuOpen(false);
                  }}
                >
                  <Redo2 className="h-3.5 w-3.5" /> 重做
                </button>
              </div>
              <div className="mt-2 space-y-1.5">
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-[13px] px-3 py-2.5 text-left text-[11.5px] font-medium transition hover:bg-[var(--surface-2)]"
                  onClick={() => {
                    void handleManualSave();
                    setMobileMenuOpen(false);
                  }}
                >
                  <Save className="h-3.5 w-3.5" /> 立即保存
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-[13px] px-3 py-2.5 text-left text-[11.5px] font-medium transition hover:bg-[var(--surface-2)]"
                  onClick={() => {
                    setHistoryOpen(true);
                    setMobileMenuOpen(false);
                  }}
                >
                  <History className="h-3.5 w-3.5" /> 历史版本
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-[13px] px-3 py-2.5 text-left text-[11.5px] font-medium transition hover:bg-[var(--surface-2)]"
                  onClick={() => {
                    setTimelineOpen(true);
                    setMobileMenuOpen(false);
                  }}
                >
                  <Clock3 className="h-3.5 w-3.5" /> 时间线与纪念日
                </button>
              </div>
            </div>
          </>
        )}
      </header>

      {/* Workspace --------------------------------------------------------- */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className="hidden shrink-0 flex-col overflow-hidden border-r border-[var(--line-soft)] bg-[var(--surface)] lg:flex"
          style={{ width: settings.compactEditor ? 216 : 250 }}
        >
          <PagesRail
            pages={pages}
            selectedPageId={selectedPage?.id ?? ""}
            blocks={bundle.blocks}
            onSelectPage={(pageId) => selectPage(pageId)}
            onAddPage={() => setAddPageOpen(true)}
          />
          <BlocksRail
            blocks={selectedPageBlocks}
            selectedBlockId={selectedBlockId}
            onSelectBlock={(blockId) => selectBlock(blockId)}
            onAddBlock={() => setAddBlockOpen(true)}
          />
        </aside>

        <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex h-[44px] shrink-0 items-center gap-2 border-b border-[var(--line-soft)] bg-[var(--surface)] px-3 sm:px-4">
            <div className="flex shrink-0 items-center gap-0.5">
              <IconButton
                label="上一页（←）"
                className="h-7 w-7"
                onClick={() => goToAdjacentPage(-1)}
                disabled={selectedPageIndex <= 0}
              >
                <ChevronLeft className="h-4 w-4" />
              </IconButton>
              <IconButton
                label="下一页（→）"
                className="h-7 w-7"
                onClick={() => goToAdjacentPage(1)}
                disabled={selectedPageIndex < 0 || selectedPageIndex >= pages.length - 1}
              >
                <ChevronRight className="h-4 w-4" />
              </IconButton>
            </div>
            <span className="label shrink-0">
              PAGE {String(selectedPageIndex + 1).padStart(2, "0")} / {String(pages.length).padStart(2, "0")}
            </span>
            {selectedPage && !selectedPage.visible && (
              <span className="shrink-0 rounded-full bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider text-[var(--muted)]">
                hidden
              </span>
            )}
            <span className="min-w-0 flex-1 truncate text-[11.5px] text-[var(--muted)]">
              {selectedPage?.title ?? "还没有页面"}
            </span>
            <div className="flex shrink-0 items-center gap-0.5">
              <IconButton
                label="缩小画布"
                className="h-7 w-7"
                onClick={() => setZoom((value) => Math.max(0.5, value / 1.15))}
              >
                <Minus className="h-3.5 w-3.5" />
              </IconButton>
              <span className="w-[46px] text-center font-mono text-[9px] text-[var(--muted)]">
                {Math.round(currentScale * 100)}%
              </span>
              <IconButton
                label="放大画布"
                className="h-7 w-7"
                onClick={() => setZoom((value) => Math.min(2.4, value * 1.15))}
              >
                <Plus className="h-3.5 w-3.5" />
              </IconButton>
              <button
                type="button"
                className="ml-1 rounded-full border border-[var(--line)] px-2 py-1 font-mono text-[8px] uppercase tracking-wider text-[var(--muted)] transition hover:text-[var(--ink)]"
                onClick={() => setZoom(1)}
                title="让页面适应画布宽度"
              >
                fit
              </button>
            </div>
          </div>

          <div ref={canvasScrollRef} className="editor-canvas min-h-0 flex-1 overflow-auto">
            {selectedPage ? (
              <div className="mx-auto w-full max-w-[1360px] px-3 py-5 sm:px-6 sm:py-8">
                <ScaledPublication
                  page={selectedPage}
                  blocks={bundle.blocks}
                  allPages={pages}
                  document={bundle.document}
                  editing
                  selectedBlockId={selectedBlockId}
                  onSelectBlock={handleCanvasSelect}
                  onFreeBlockMove={moveFreeBlock}
                  showPageNumbers={settings.showPageNumbers}
                  zoom={zoom}
                  onScaleChange={setCurrentScale}
                />
                {!selectedPage.visible && (
                  <p className="mx-auto mt-4 max-w-[560px] rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-1.5 text-center text-[10px] text-[var(--muted)]">
                    这一页处于隐藏状态，不会出现在预览与导出中。
                  </p>
                )}
              </div>
            ) : (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 p-8 text-center">
                <BookOpen className="h-7 w-7 text-[var(--faint)]" />
                <p className="text-[12px] text-[var(--muted)]">这本作品还没有页面。</p>
              </div>
            )}
          </div>
        </section>

        <aside
          className="hidden shrink-0 flex-col overflow-hidden border-l border-[var(--line-soft)] bg-[var(--surface)] lg:flex"
          style={{ width: settings.compactEditor ? 326 : 360 }}
        >
          {selectedPage ? (
            <EditorInspector
              bundle={bundle}
              page={selectedPage}
              selectedBlock={selectedBlock}
              tab={inspectorTab}
              onTabChange={setInspectorTab}
              onUpdateBlock={updateBlock}
              onDuplicateBlock={duplicateBlock}
              onDeleteBlock={deleteBlock}
              onMoveBlock={moveBlock}
              onToggleBlockVisible={toggleBlockVisible}
              onUpdatePage={updatePage}
              onSetCover={setCover}
              onDuplicatePage={duplicatePage}
              onRequestDeletePage={requestDeletePage}
              onMovePage={movePage}
            />
          ) : (
            <div className="flex flex-1 items-center justify-center p-6 text-center text-[12px] text-[var(--muted)]">
              添加一个页面后，就可以开始编辑。
            </div>
          )}
        </aside>
      </div>

      {/* Mobile bottom toolbar --------------------------------------------- */}
      <nav className="studio-mobile-bar shrink-0 border-t border-[var(--line-soft)] bg-[var(--surface)] px-2 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5 lg:hidden">
        <div className="grid grid-cols-5 gap-1">
          <button
            type="button"
            className="mobile-dock-btn"
            onClick={() => setMobilePanel("pages")}
          >
            <BookOpen className="h-4 w-4" />
            Pages
          </button>
          <button
            type="button"
            className="mobile-dock-btn"
            onClick={() => {
              setInspectorTab(selectedBlock ? "content" : "page");
              setMobilePanel("edit");
            }}
          >
            <PencilLine className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            className="mobile-dock-btn is-primary"
            onClick={() => setAddBlockOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
          <button
            type="button"
            className="mobile-dock-btn"
            onClick={() => {
              setInspectorTab("page");
              setMobilePanel("edit");
            }}
          >
            <Palette className="h-4 w-4" />
            Style
          </button>
          <button
            type="button"
            className="mobile-dock-btn"
            onClick={() => setExportOpen(true)}
          >
            <Download className="h-4 w-4" />
            Export
          </button>
        </div>
      </nav>

      {/* Mobile panels ----------------------------------------------------- */}
      <Modal
        open={mobilePanel === "pages"}
        onClose={() => setMobilePanel(null)}
        size="lg"
        title="页面与模块"
        description="点击页面切换，点击模块进入编辑。"
        bodyClassName="!px-2 !pb-2 !pt-0"
      >
        <div className="flex h-[62vh] min-h-[360px] flex-col overflow-hidden rounded-[20px] border border-[var(--line-soft)] bg-[var(--surface)]">
          <PagesRail
            pages={pages}
            selectedPageId={selectedPage?.id ?? ""}
            blocks={bundle.blocks}
            onSelectPage={(pageId) => selectPage(pageId, { closeMobile: true })}
            onAddPage={() => {
              setMobilePanel(null);
              setAddPageOpen(true);
            }}
          />
          <BlocksRail
            blocks={selectedPageBlocks}
            selectedBlockId={selectedBlockId}
            onSelectBlock={(blockId) => {
              setSelectedBlockId(blockId);
              setInspectorTab("content");
              setMobilePanel("edit");
            }}
            onAddBlock={() => {
              setMobilePanel(null);
              setAddBlockOpen(true);
            }}
          />
        </div>
      </Modal>

      <Modal
        open={mobilePanel === "edit"}
        onClose={() => setMobilePanel(null)}
        size="lg"
        title={mobilePanelTitle}
        description="编辑会自动保存。"
        bodyClassName="!h-[68vh] !overflow-hidden !px-0 !pb-0 !pt-0"
      >
        <div className="flex h-full min-h-0 flex-col bg-[var(--surface)]">
          {selectedPage ? (
            <EditorInspector
              bundle={bundle}
              page={selectedPage}
              selectedBlock={selectedBlock}
              tab={inspectorTab}
              onTabChange={setInspectorTab}
              onUpdateBlock={updateBlock}
              onDuplicateBlock={duplicateBlock}
              onDeleteBlock={deleteBlock}
              onMoveBlock={moveBlock}
              onToggleBlockVisible={toggleBlockVisible}
              onUpdatePage={updatePage}
              onSetCover={setCover}
              onDuplicatePage={duplicatePage}
              onRequestDeletePage={requestDeletePage}
              onMovePage={movePage}
            />
          ) : (
            <div className="p-6 text-center text-[12px] text-[var(--muted)]">还没有页面。</div>
          )}
        </div>
      </Modal>

      {/* Dialogs ----------------------------------------------------------- */}
      <AddBlockDialog open={addBlockOpen} onClose={() => setAddBlockOpen(false)} onAdd={addBlock} />
      <AddPageDialog open={addPageOpen} onClose={() => setAddPageOpen(false)} onAdd={addPage} />
      <ExportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        bundle={bundle}
        currentPageId={selectedPage?.id ?? ""}
      />
      <HistoryDialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        bundle={bundle}
        onRestore={restoreHistory}
      />
      <TimelineToolsDialog
        open={timelineOpen}
        onClose={() => setTimelineOpen(false)}
        bundle={bundle}
        onUpdateMeta={updateMeta}
        onImportEvents={importTimelineEvents}
        onAddEvent={addTimelineEvent}
      />
      <ConfirmDialog
        open={Boolean(pageToDelete)}
        onClose={() => {
          if (!deletingPage) setPageToDelete(null);
        }}
        onConfirm={deletePage}
        title="删除这一页？"
        description={
          <div className="space-y-2">
            <p>这一页以及其中的所有内容模块都会被移除。</p>
            <p className="text-[var(--ink)]">删除后可以通过撤销或历史版本找回。</p>
          </div>
        }
        confirmLabel={deletingPage ? "正在删除…" : "确认删除"}
        loading={deletingPage}
      />
    </div>
  );
}
