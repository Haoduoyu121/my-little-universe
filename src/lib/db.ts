import Dexie, { type Table } from "dexie";
import type {
  AppSettings,
  AssetRecord,
  ContentBlock,
  DocumentRecord,
  HistoryRecord,
  PageRecord,
  Project,
  TemplateRecord,
} from "./types";

export const DB_NAME = "my-little-universe";

/**
 * Local-first database. Bump the version and add a migration whenever the
 * schema changes. Version 2 introduces snapshot history for safe restoring.
 */
export class MLUDatabase extends Dexie {
  projects!: Table<Project, string>;
  documents!: Table<DocumentRecord, string>;
  pages!: Table<PageRecord, string>;
  contentBlocks!: Table<ContentBlock, string>;
  assets!: Table<AssetRecord, string>;
  templates!: Table<TemplateRecord, string>;
  settings!: Table<AppSettings, string>;
  history!: Table<HistoryRecord, string>;

  constructor() {
    super(DB_NAME);
    this.version(1).stores({
      projects: "id, projectKind, updatedAt, lastOpenedAt, createdAt",
      documents: "id, projectId, updatedAt",
      pages: "id, documentId, projectId, order",
      contentBlocks: "id, pageId, documentId, projectId, order, type",
      assets: "id, type, createdAt, name, favorite",
      templates: "id, projectKind, builtIn",
      settings: "key",
    });
    this.version(2)
      .stores({
        projects: "id, projectKind, updatedAt, lastOpenedAt, createdAt",
        documents: "id, projectId, updatedAt",
        pages: "id, documentId, projectId, order",
        contentBlocks: "id, pageId, documentId, projectId, order, type",
        assets: "id, type, createdAt, name, favorite",
        templates: "id, projectKind, builtIn",
        settings: "key",
        history: "id, projectId, createdAt",
      })
      .upgrade(async () => {
        // Existing version-1 data needs no transformation; the new history
        // table starts empty and will be populated on future saves.
      });
  }
}

export const db = new MLUDatabase();

export const DEFAULT_SETTINGS: AppSettings = {
  key: "app",
  appTheme: "cream",
  defaultThemeId: "scrapbook",
  defaultFont: "theme",
  defaultTextColor: "",
  defaultAccentColor: "",
  autosave: true,
  autosaveDelay: 600,
  exportFormat: "png",
  exportScale: 2,
  compactEditor: false,
  showPageNumbers: true,
  language: "zh",
  updatedAt: 0,
};

export function isIndexedDBAvailable(): boolean {
  try {
    return typeof indexedDB !== "undefined";
  } catch {
    return false;
  }
}
