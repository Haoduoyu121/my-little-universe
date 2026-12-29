import { db, DEFAULT_SETTINGS } from "./db";
import { createScaffold } from "./scaffolds";
import { PROJECT_KINDS, KIND_MAP } from "./kinds";
import type {
  AppSettings,
  BlockDraft,
  ContentBlock,
  DocumentDraft,
  DocumentRecord,
  HistoryRecord,
  PageRecord,
  Project,
  ProjectBundle,
  ProjectKind,
  TemplateRecord,
  ThemeId,
} from "./types";
import { pageStyleDefaults } from "./scaffolds";
import { uid } from "./utils";

export interface CreateProjectInput {
  title: string;
  projectKind: ProjectKind;
  variant?: string;
  themeId?: ThemeId;
  category?: string;
  description?: string;
  year?: number;
}

export interface CreateProjectResult {
  bundle: ProjectBundle;
}

function normalizeTheme(themeId: string | undefined, fallback: ThemeId): ThemeId {
  const valid: ThemeId[] = ["scrapbook", "editorial", "kawaii", "archive", "romantic"];
  return valid.includes(themeId as ThemeId) ? (themeId as ThemeId) : fallback;
}

export async function listProjects(): Promise<Project[]> {
  return db.projects.orderBy("updatedAt").reverse().toArray();
}

export async function getProject(projectId: string): Promise<Project | undefined> {
  return db.projects.get(projectId);
}

export async function getProjectBundle(projectId: string): Promise<ProjectBundle | null> {
  const project = await db.projects.get(projectId);
  if (!project) return null;
  const document = await db.documents.where("projectId").equals(projectId).first();
  if (!document) return { project, document: createEmptyDocument(project), pages: [], blocks: [] };
  const [pages, blocks] = await Promise.all([
    db.pages.where("documentId").equals(document.id).toArray(),
    db.contentBlocks.where("documentId").equals(document.id).toArray(),
  ]);
  pages.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  blocks.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  return { project, document, pages, blocks };
}

function createEmptyDocument(project: Project): DocumentRecord {
  const now = Date.now();
  return {
    id: uid("doc"),
    projectId: project.id,
    title: project.title,
    themeId: project.themeId,
    meta: {},
    createdAt: now,
    updatedAt: now,
  };
}

function makeBlocks(
  drafts: BlockDraft[],
  ids: { documentId: string; pageId: string; projectId: string },
  now: number,
): ContentBlock[] {
  return drafts.map((draft, index) => ({
    id: uid("blk"),
    documentId: ids.documentId,
    pageId: ids.pageId,
    projectId: ids.projectId,
    type: draft.type,
    title: draft.title,
    data: structuredClone(draft.data ?? {}),
    style: structuredClone(draft.style ?? {}),
    order: index,
    visible: draft.visible !== false,
    createdAt: now + index,
    updatedAt: now + index,
  }));
}

function materializeDraft(
  draft: DocumentDraft,
  project: Project,
  themeId: ThemeId,
  settings: Partial<Pick<AppSettings, "defaultFont" | "defaultTextColor" | "defaultAccentColor">>,
): { document: DocumentRecord; pages: PageRecord[]; blocks: ContentBlock[] } {
  const now = Date.now();
  const documentId = uid("doc");
  const projectId = project.id;
  const document: DocumentRecord = {
    id: documentId,
    projectId,
    title: project.title,
    themeId,
    meta: structuredClone(draft.meta ?? {}),
    createdAt: now,
    updatedAt: now,
  };
  const pages: PageRecord[] = [];
  const blocks: ContentBlock[] = [];

  draft.pages.forEach((pageDraft, pageIndex) => {
    const pageId = uid("pg");
    const style = {
      ...pageStyleDefaults(),
      ...(draft.meta?.year ? {} : {}),
      ...pageDraft.style,
      fontFamily: pageDraft.style?.fontFamily || settings.defaultFont || "theme",
      textColor: pageDraft.style?.textColor || settings.defaultTextColor || "",
      accentColor: pageDraft.style?.accentColor || settings.defaultAccentColor || "",
    };
    pages.push({
      id: pageId,
      documentId,
      projectId,
      title: pageDraft.title,
      kind: pageDraft.kind,
      order: pageIndex,
      visible: true,
      isCover: Boolean(pageDraft.isCover),
      style,
      createdAt: now + pageIndex,
      updatedAt: now + pageIndex,
    });
    blocks.push(
      ...makeBlocks(pageDraft.blocks, { documentId, pageId, projectId }, now + pageIndex * 1000).map(
        (block, blockIndex) => ({ ...block, order: blockIndex }),
      ),
    );
  });

  return { document, pages, blocks };
}

export async function createProject(input: CreateProjectInput): Promise<CreateProjectResult> {
  const kind = KIND_MAP[input.projectKind];
  if (!kind) throw new Error("Unknown project kind");
  const settings = await getSettings();
  const themeId = normalizeTheme(input.themeId ?? kind.defaultTheme, settings.defaultThemeId);
  const now = Date.now();
  const projectId = uid("prj");
  const project: Project = {
    id: projectId,
    title: input.title.trim() || kind.defaultTitle,
    description: input.description ?? "",
    projectKind: input.projectKind,
    category: input.category ?? kind.nameEn,
    themeId,
    variant: input.variant ?? kind.variants[0]?.id,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  };
  const draft = createScaffold({
    kind: input.projectKind,
    variant: input.variant,
    title: project.title,
    themeId,
    year: input.year,
  });
  const materialized = materializeDraft(draft, project, themeId, settings);

  await db.transaction("rw", [db.projects, db.documents, db.pages, db.contentBlocks], async () => {
    await db.projects.add(project);
    await db.documents.add(materialized.document);
    await db.pages.bulkAdd(materialized.pages);
    await db.contentBlocks.bulkAdd(materialized.blocks);
  });

  return { bundle: { project, ...materialized } };
}

export async function saveProjectBundle(bundle: ProjectBundle): Promise<void> {
  const { project, document, pages, blocks } = bundle;
  await db.transaction(
    "rw",
    [db.projects, db.documents, db.pages, db.contentBlocks],
    async () => {
      await db.projects.put(project);
      await db.documents.put(document);
      const existingPageIds = await db.pages.where("projectId").equals(project.id).primaryKeys();
      const existingBlockIds = await db.contentBlocks
        .where("projectId")
        .equals(project.id)
        .primaryKeys();
      const pageIds = new Set(pages.map((page) => page.id));
      const blockIds = new Set(blocks.map((block) => block.id));
      const removedPages = existingPageIds.filter((id) => !pageIds.has(id));
      const removedBlocks = existingBlockIds.filter((id) => !blockIds.has(id));
      if (removedBlocks.length) await db.contentBlocks.bulkDelete(removedBlocks);
      if (removedPages.length) await db.pages.bulkDelete(removedPages);
      if (pages.length) await db.pages.bulkPut(pages);
      if (blocks.length) await db.contentBlocks.bulkPut(blocks);
    },
  );
}

export async function updateProject(
  projectId: string,
  patch: Partial<Pick<Project, "title" | "description" | "category" | "coverAssetId" | "themeId" | "favorite">>,
): Promise<void> {
  const now = Date.now();
  await db.transaction("rw", [db.projects, db.documents], async () => {
    await db.projects.update(projectId, { ...patch, updatedAt: now });
    if (typeof patch.title === "string") {
      await db.documents.where("projectId").equals(projectId).modify({ title: patch.title, updatedAt: now });
    }
  });
}

export async function touchProject(projectId: string): Promise<void> {
  await db.projects.update(projectId, { lastOpenedAt: Date.now() });
}

export async function duplicateProject(projectId: string): Promise<string | null> {
  const bundle = await getProjectBundle(projectId);
  if (!bundle) return null;
  const now = Date.now();
  const newProjectId = uid("prj");
  const newDocId = uid("doc");
  const pageIdMap = new Map<string, string>();
  const project: Project = {
    ...bundle.project,
    id: newProjectId,
    title: `${bundle.project.title} 副本`,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  };
  const document: DocumentRecord = {
    ...structuredClone(bundle.document),
    id: newDocId,
    projectId: newProjectId,
    createdAt: now,
    updatedAt: now,
  };
  const newPages: PageRecord[] = bundle.pages.map((page, index) => {
    const id = uid("pg");
    pageIdMap.set(page.id, id);
    return { ...structuredClone(page), id, projectId: newProjectId, documentId: newDocId, order: index, createdAt: now + index, updatedAt: now + index };
  });
  const newBlocks: ContentBlock[] = bundle.blocks.map((block, index) => ({
    ...structuredClone(block),
    id: uid("blk"),
    projectId: newProjectId,
    documentId: newDocId,
    pageId: pageIdMap.get(block.pageId) ?? newPages[0]?.id ?? "",
    order: index,
    createdAt: now + index,
    updatedAt: now + index,
  }));
  await db.transaction("rw", [db.projects, db.documents, db.pages, db.contentBlocks], async () => {
    await db.projects.add(project);
    await db.documents.add(document);
    if (newPages.length) await db.pages.bulkAdd(newPages);
    if (newBlocks.length) await db.contentBlocks.bulkAdd(newBlocks);
  });
  return newProjectId;
}

export async function deleteProject(projectId: string): Promise<void> {
  await db.transaction(
    "rw",
    [db.projects, db.documents, db.pages, db.contentBlocks, db.history],
    async () => {
      await db.projects.delete(projectId);
      await db.documents.where("projectId").equals(projectId).delete();
      await db.pages.where("projectId").equals(projectId).delete();
      await db.contentBlocks.where("projectId").equals(projectId).delete();
      await db.history.where("projectId").equals(projectId).delete();
    },
  );
}

export async function recordHistory(bundle: ProjectBundle, label = "自动保存"): Promise<void> {
  const snapshot = {
    document: structuredClone(bundle.document),
    pages: structuredClone(bundle.pages),
    blocks: structuredClone(bundle.blocks),
  };
  const latest = await db.history
    .where("projectId")
    .equals(bundle.project.id)
    .reverse()
    .sortBy("createdAt")
    .then((items) => items[0]);
  if (latest && JSON.stringify(latest.snapshot) === JSON.stringify(snapshot)) return;
  const record: HistoryRecord = {
    id: uid("his"),
    projectId: bundle.project.id,
    label,
    createdAt: Date.now(),
    snapshot,
  };
  await db.history.add(record);
  const all = await db.history
    .where("projectId")
    .equals(bundle.project.id)
    .reverse()
    .sortBy("createdAt");
  if (all.length > 24) {
    await db.history.bulkDelete(all.slice(24).map((item) => item.id));
  }
}

export async function listHistory(projectId: string): Promise<HistoryRecord[]> {
  return db.history.where("projectId").equals(projectId).reverse().sortBy("createdAt");
}

export async function getHistory(historyId: string): Promise<HistoryRecord | undefined> {
  return db.history.get(historyId);
}

export async function getSettings(): Promise<AppSettings> {
  const settings = await db.settings.get("app");
  if (settings) return { ...DEFAULT_SETTINGS, ...settings };
  const fresh = { ...DEFAULT_SETTINGS, updatedAt: Date.now() };
  await db.settings.put(fresh);
  return fresh;
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const current = await getSettings();
  const next = { ...current, ...patch, key: "app" as const, updatedAt: Date.now() };
  await db.settings.put(next);
  return next;
}

export async function clearAllLocalData(): Promise<void> {
  await db.transaction(
    "rw",
    [db.projects, db.documents, db.pages, db.contentBlocks, db.assets, db.templates, db.settings, db.history],
    async () => {
      await Promise.all([
        db.projects.clear(),
        db.documents.clear(),
        db.pages.clear(),
        db.contentBlocks.clear(),
        db.assets.clear(),
        db.templates.clear(),
        db.settings.clear(),
        db.history.clear(),
      ]);
    },
  );
}

/** All project data with assets, used by full local backup. */
export async function dumpAllData(): Promise<{
  projects: Project[];
  documents: DocumentRecord[];
  pages: PageRecord[];
  blocks: ContentBlock[];
  assets: Array<Omit<import("./types").AssetRecord, "blob"> & { blob?: Blob }>;
  templates: TemplateRecord[];
  settings: AppSettings[];
  history: HistoryRecord[];
}> {
  const [projects, documents, pages, blocks, assets, templates, settings, history] = await Promise.all([
    db.projects.toArray(),
    db.documents.toArray(),
    db.pages.toArray(),
    db.contentBlocks.toArray(),
    db.assets.toArray(),
    db.templates.toArray(),
    db.settings.toArray(),
    db.history.toArray(),
  ]);
  return { projects, documents, pages, blocks, assets, templates, settings, history };
}

export async function ensureBuiltInTemplates(): Promise<void> {
  const count = await db.templates.count();
  if (count > 0) return;
  const now = Date.now();
  const records: TemplateRecord[] = PROJECT_KINDS.map((kind, index) => ({
    id: `builtin-${kind.id}`,
    name: kind.nameEn,
    projectKind: kind.id,
    variant: kind.variants[0]?.id,
    themeId: kind.defaultTheme,
    description: kind.description,
    builtIn: true,
    createdAt: now + index,
    updatedAt: now + index,
  }));
  await db.templates.bulkPut(records);
}

export async function findAssetUsage(assetId: string): Promise<Array<{ projectId: string; projectTitle: string; where: string }>> {
  const usage: Array<{ projectId: string; projectTitle: string; where: string }> = [];
  const projects = await db.projects.toArray();
  const pages = await db.pages.toArray();
  const blocks = await db.contentBlocks.toArray();
  for (const project of projects) {
    if (project.coverAssetId === assetId) {
      usage.push({ projectId: project.id, projectTitle: project.title, where: "项目封面" });
    }
  }
  for (const page of pages) {
    const project = projects.find((item) => item.id === page.projectId);
    if (page.style.backgroundAssetId === assetId) {
      usage.push({
        projectId: page.projectId,
        projectTitle: project?.title ?? "未知项目",
        where: `页面「${page.title}」背景`,
      });
    }
    if (page.style.fontFamily === `user:${assetId}`) {
      usage.push({
        projectId: page.projectId,
        projectTitle: project?.title ?? "未知项目",
        where: `页面「${page.title}」字体`,
      });
    }
  }
  for (const block of blocks) {
    const project = projects.find((item) => item.id === block.projectId);
    if (blockUsesAsset(block, assetId)) {
      usage.push({
        projectId: block.projectId,
        projectTitle: project?.title ?? "未知项目",
        where: `模块「${block.title}」`,
      });
    }
    if (block.style.fontFamily === `user:${assetId}`) {
      usage.push({
        projectId: block.projectId,
        projectTitle: project?.title ?? "未知项目",
        where: `模块「${block.title}」字体`,
      });
    }
  }
  return usage;
}

function blockUsesAsset(block: ContentBlock, assetId: string): boolean {
  const data = block.data;
  if (data.assetId === assetId) return true;
  if (Array.isArray(data.assetIds) && data.assetIds.includes(assetId)) return true;
  if (Array.isArray(data.items)) {
    return data.items.some((item) => {
      if (!item || typeof item !== "object") return false;
      const record = item as Record<string, unknown>;
      if (record.assetId === assetId) return true;
      if (Array.isArray(record.assetIds) && record.assetIds.includes(assetId)) return true;
      return false;
    });
  }
  return false;
}

export function emptyBlockDraft(type: ContentBlock["type"]): BlockDraft {
  return {
    type,
    title: "自定义模块",
    data: {},
    style: {},
  };
}

export { createScaffold };
