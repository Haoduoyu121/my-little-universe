export type ID = string;

export type ProjectKind =
  | "dream-profile"
  | "relationship-archive"
  | "timeline"
  | "year-recap"
  | "my-year"
  | "letters-memories";

export type ProfileVariant =
  | "simple"
  | "complete"
  | "relationship"
  | "dream-self"
  | "commission";

export type ThemeId = "scrapbook" | "editorial" | "kawaii" | "archive" | "romantic";

export type AssetCategory = "image" | "font" | "music" | "sticker" | "background";

export type AppThemeId = "cream" | "midnight" | "meadow";

export type PageKind =
  | "content"
  | "cover"
  | "timeline"
  | "letter"
  | "index"
  | "gallery"
  | "closing";

export type TimelineMode = "vertical" | "horizontal" | "calendar" | "masonry";

export type StationeryStyle = "vintage" | "lined" | "grid" | "solid" | "handwritten" | "stamp";

/** Non-destructive crop / framing for an image inside its frame. */
export interface ImageCrop {
  /** Horizontal focal point, 0–100. */
  x: number;
  /** Vertical focal point, 0–100. */
  y: number;
  /** Scale inside the frame, 1–3. */
  zoom: number;
}

export type BlockPositionMode = "flow" | "free";

export interface Project {
  id: ID;
  title: string;
  description: string;
  projectKind: ProjectKind;
  category: string;
  coverAssetId?: ID;
  themeId: ThemeId;
  variant?: ProfileVariant | string;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number;
  favorite?: boolean;
}

export interface Anniversary {
  id: ID;
  label: string;
  date: string;
  note?: string;
  icon?: string;
}

export interface DocumentMeta {
  year?: number;
  reportTitle?: string;
  subtitle?: string;
  anniversaries?: Anniversary[];
  timelineImported?: string[];
  [key: string]: unknown;
}

export interface DocumentRecord {
  id: ID;
  projectId: ID;
  title: string;
  themeId: ThemeId;
  meta: DocumentMeta;
  createdAt: number;
  updatedAt: number;
}

export interface PageStyle {
  background?: string;
  backgroundAssetId?: ID;
  fontFamily?: string;
  titleColor?: string;
  textColor?: string;
  accentColor?: string;
  pageWidth?: number;
  minHeight?: number;
  padding?: number;
  radius?: number;
  shadow?: boolean;
  border?: string;
  gap?: number;
  timelineMode?: TimelineMode;
  stationery?: StationeryStyle;
  align?: "left" | "center" | "right";
  pattern?: string;
}

export interface PageRecord {
  id: ID;
  documentId: ID;
  projectId: ID;
  title: string;
  kind: PageKind;
  order: number;
  visible: boolean;
  isCover: boolean;
  style: PageStyle;
  createdAt: number;
  updatedAt: number;
}

export type BlockType =
  | "heading"
  | "subheading"
  | "paragraph"
  | "quote"
  | "date"
  | "number"
  | "tag"
  | "handwriting"
  | "single-image"
  | "image-duo"
  | "image-grid"
  | "image-album"
  | "polaroid"
  | "image-text"
  | "profile-card"
  | "stats"
  | "qa"
  | "tag-list"
  | "timeline-event"
  | "anniversary"
  | "leaderboard"
  | "rating"
  | "divider"
  | "sticker"
  | "pattern"
  | "stamp"
  | "tape"
  | "heart"
  | "stars"
  | "custom-svg"
  | "letter"
  | "index-list"
  | "audio"
  | "custom";

export interface BlockData {
  text?: string;
  secondary?: string;
  caption?: string;
  assetId?: ID;
  assetIds?: ID[];
  items?: BlockItem[];
  tags?: string[];
  label?: string;
  value?: string;
  unit?: string;
  date?: string;
  storyDate?: string;
  category?: string;
  importance?: number;
  description?: string;
  note?: string;
  question?: string;
  answer?: string;
  title?: string;
  signature?: string;
  salutation?: string;
  dual?: boolean;
  showAll?: boolean;
  anniversaryId?: ID;
  svg?: string;
  personA?: string;
  personB?: string;
  accent?: boolean;
  isAvatar?: boolean;
  fit?: string;
  crop?: ImageCrop;
  aspectAuto?: boolean;
  [key: string]: unknown;
}

export interface BlockItem {
  id?: ID;
  label?: string;
  value?: string;
  question?: string;
  answer?: string;
  answerA?: string;
  answerB?: string;
  text?: string;
  caption?: string;
  assetId?: ID;
  title?: string;
  date?: string;
  storyDate?: string;
  description?: string;
  unit?: string;
  tags?: string[];
  category?: string;
  importance?: number;
  note?: string;
  crop?: ImageCrop;
  [key: string]: unknown;
}

export interface BlockStyle {
  align?: "left" | "center" | "right";
  fontFamily?: string;
  fontSize?: number;
  /** Q&A text can be sized separately from the module-level fallback. */
  qaQuestionFontSize?: number;
  qaAnswerFontSize?: number;
  color?: string;
  background?: string;
  accent?: string;
  columns?: number;
  aspect?: string;
  borderRadius?: number;
  rotate?: number;
  italic?: boolean;
  uppercase?: boolean;
  padding?: number;
  width?: string;
  opacity?: number;
  positionMode?: BlockPositionMode;
  /** Free-layout X as a percentage of the page width. */
  freeX?: number;
  /** Free-layout Y as a percentage of the page height. */
  freeY?: number;
  zIndex?: number;
}

export interface ContentBlock {
  id: ID;
  documentId: ID;
  pageId: ID;
  projectId: ID;
  type: BlockType;
  title: string;
  data: BlockData;
  style: BlockStyle;
  order: number;
  visible: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface AssetRecord {
  id: ID;
  name: string;
  type: AssetCategory;
  mime: string;
  size: number;
  blob: Blob;
  /** Natural pixel dimensions for image-family assets. */
  width?: number;
  height?: number;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface TemplateRecord {
  id: ID;
  name: string;
  projectKind: ProjectKind;
  variant?: string;
  themeId?: ThemeId;
  description: string;
  builtIn: boolean;
  snapshot?: {
    document: Omit<DocumentRecord, "id" | "projectId" | "createdAt" | "updatedAt">;
    pages: Array<
      Omit<PageRecord, "id" | "documentId" | "projectId" | "createdAt" | "updatedAt">
    >;
    blocks: Array<
      Pick<ContentBlock, "type" | "title" | "data" | "style" | "order" | "visible">
    >;
  };
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  key: "app";
  appTheme: AppThemeId;
  defaultThemeId: ThemeId;
  defaultFont: string;
  defaultTextColor: string;
  defaultAccentColor: string;
  autosave: boolean;
  autosaveDelay: number;
  exportFormat: "png" | "jpeg";
  exportScale: 2 | 3 | 4;
  compactEditor: boolean;
  showPageNumbers: boolean;
  language: "zh";
  updatedAt: number;
}

export interface HistoryRecord {
  id: ID;
  projectId: ID;
  label: string;
  createdAt: number;
  snapshot: {
    document: DocumentRecord;
    pages: PageRecord[];
    blocks: ContentBlock[];
  };
}

export interface ProjectBundle {
  project: Project;
  document: DocumentRecord;
  pages: PageRecord[];
  blocks: ContentBlock[];
}

export interface BlockDraft {
  type: BlockType;
  title: string;
  data: BlockData;
  style: BlockStyle;
  visible?: boolean;
}

export interface PageDraft {
  title: string;
  kind: PageKind;
  isCover?: boolean;
  style?: PageStyle;
  blocks: BlockDraft[];
}

export interface DocumentDraft {
  meta?: DocumentMeta;
  pages: PageDraft[];
}

export interface StorageInfo {
  usage: number;
  quota: number;
  persisted: boolean;
}

export interface BackupFileMeta {
  format: "mlu-backup";
  version: number;
  exportedAt: string;
  projectTitle: string;
  assets: Array<{
    id: ID;
    name: string;
    type: AssetCategory;
    mime: string;
    path: string;
    size: number;
    favorite: boolean;
    width?: number;
    height?: number;
  }>;
}
