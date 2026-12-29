import type { ThemeId } from "./types";

export interface ThemePalette {
  paper: string;
  paperAlt: string;
  ink: string;
  muted: string;
  accent: string;
  accent2: string;
  soft: string;
  border: string;
  highlight: string;
}

export interface ThemeFonts {
  display: string;
  body: string;
  hand: string;
  mono: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  nameEn: string;
  label: string;
  tagline: string;
  description: string;
  palette: ThemePalette;
  fonts: ThemeFonts;
  swatches: string[];
  appSurface: string;
  previewCss: string;
  fromCss: string;
}

const CJK_SERIF = '"Songti SC", "STSong", "SimSun"';
const CJK_SANS = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC"';
const CJK_HAND = '"KaiTi", "STKaiti", "Kaiti SC"';

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  scrapbook: {
    id: "scrapbook",
    name: "复古拼贴",
    nameEn: "Scrapbook",
    label: "SCRAPBOOK",
    tagline: "Tape, torn paper & a little nostalgia.",
    description: "撕纸、胶带、Polaroid 与打字机质感，像一本被时间温柔翻旧的剪贴簿。",
    palette: {
      paper: "#f2e8d5",
      paperAlt: "#fbf5e9",
      ink: "#352b24",
      muted: "#7d6a58",
      accent: "#b95f49",
      accent2: "#5f7f8c",
      soft: "#e9d9ba",
      border: "#d5bf9e",
      highlight: "#efdfa8",
    },
    fonts: {
      display: `"Playfair Display", ${CJK_SERIF}, serif`,
      body: `"DM Sans", ${CJK_SANS}, sans-serif`,
      hand: `"Caveat", ${CJK_HAND}, cursive`,
      mono: `"IBM Plex Mono", "Courier New", monospace`,
    },
    swatches: ["#f2e8d5", "#b95f49", "#5f7f8c", "#352b24"],
    appSurface: "#f7efe2",
    previewCss:
      "radial-gradient(circle at 18% 16%, rgba(185,95,73,.20), transparent 28%), radial-gradient(circle at 82% 80%, rgba(95,127,140,.18), transparent 30%), #f2e8d5",
    fromCss: "from-[#f2e8d5] via-[#eadcc3] to-[#d8c4a4]",
  },
  editorial: {
    id: "editorial",
    name: "简约杂志",
    nameEn: "Editorial",
    label: "EDITORIAL",
    tagline: "White space is a love language.",
    description: "大面积留白、细线分栏与杂志式标题，克制、干净，让文字自己发光。",
    palette: {
      paper: "#f7f5ef",
      paperAlt: "#fdfcf8",
      ink: "#20201d",
      muted: "#777267",
      accent: "#a94736",
      accent2: "#2f3c37",
      soft: "#efebe1",
      border: "#d9d3c6",
      highlight: "#e6ddc9",
    },
    fonts: {
      display: `"Playfair Display", ${CJK_SERIF}, serif`,
      body: `"DM Sans", ${CJK_SANS}, sans-serif`,
      hand: `"Caveat", ${CJK_HAND}, cursive`,
      mono: `"IBM Plex Mono", "Courier New", monospace`,
    },
    swatches: ["#f7f5ef", "#20201d", "#a94736", "#2f3c37"],
    appSurface: "#f7f5ef",
    previewCss:
      "linear-gradient(168deg, #faf8f3 0%, #f3f0e7 62%, #e9e3d6 100%)",
    fromCss: "from-[#faf8f3] via-[#f2eee4] to-[#e4ddcf]",
  },
  kawaii: {
    id: "kawaii",
    name: "可爱手账",
    nameEn: "Kawaii",
    label: "KAWAII",
    tagline: "Stickers, stars & sugar-soft pages.",
    description: "粉蓝奶油配色、圆润卡片、星星爱心与软乎乎的贴纸，像一本甜甜的手账。",
    palette: {
      paper: "#fff0f4",
      paperAlt: "#fffafc",
      ink: "#573a47",
      muted: "#a67f90",
      accent: "#ed84a8",
      accent2: "#7db8de",
      soft: "#ffe0ea",
      border: "#f4c3d5",
      highlight: "#fff4b5",
    },
    fonts: {
      display: `"DM Sans", ${CJK_SANS}, sans-serif`,
      body: `"DM Sans", ${CJK_SANS}, sans-serif`,
      hand: `"Caveat", ${CJK_HAND}, cursive`,
      mono: `"IBM Plex Mono", "Courier New", monospace`,
    },
    swatches: ["#fff0f4", "#ed84a8", "#7db8de", "#573a47"],
    appSurface: "#fff4f8",
    previewCss:
      "radial-gradient(circle at 15% 20%, rgba(255,255,255,.85), transparent 24%), radial-gradient(circle at 85% 80%, rgba(125,184,222,.22), transparent 32%), #ffedf3",
    fromCss: "from-[#fff2f7] via-[#ffe0ea] to-[#cfe6f7]",
  },
  archive: {
    id: "archive",
    name: "人物档案",
    nameEn: "Archive",
    label: "ARCHIVE",
    tagline: "Filed under: ours.",
    description: "黑白灰、档案编号、标签与文件夹，像一份只属于你们两个人的秘密资料卷宗。",
    palette: {
      paper: "#efede6",
      paperAlt: "#f8f7f2",
      ink: "#242422",
      muted: "#737068",
      accent: "#99382b",
      accent2: "#374954",
      soft: "#e3e0d6",
      border: "#c8c3b6",
      highlight: "#d9d3c5",
    },
    fonts: {
      display: `"Playfair Display", ${CJK_SERIF}, serif`,
      body: `"DM Sans", ${CJK_SANS}, sans-serif`,
      hand: `"Caveat", ${CJK_HAND}, cursive`,
      mono: `"IBM Plex Mono", "Courier New", monospace`,
    },
    swatches: ["#efede6", "#242422", "#99382b", "#374954"],
    appSurface: "#f0eee7",
    previewCss:
      "repeating-linear-gradient(0deg, rgba(36,36,34,.035) 0 1px, transparent 1px 26px), linear-gradient(135deg, #f2f0e9, #e5e2d8)",
    fromCss: "from-[#f4f2ec] via-[#e8e5db] to-[#cec9bc]",
  },
  romantic: {
    id: "romantic",
    name: "浪漫纪念册",
    nameEn: "Romantic",
    label: "ROMANTIC",
    tagline: "Cream, roses & every little vow.",
    description: "奶油色、柔粉、花朵与细腻边框，像一本在纪念日被轻轻翻开的纪念册。",
    palette: {
      paper: "#fbf3ea",
      paperAlt: "#fffaf4",
      ink: "#493832",
      muted: "#987e73",
      accent: "#c77b7c",
      accent2: "#9a9c7b",
      soft: "#f4e0d5",
      border: "#e5c9ba",
      highlight: "#f2d6c7",
    },
    fonts: {
      display: `"Playfair Display", ${CJK_SERIF}, serif`,
      body: `"DM Sans", ${CJK_SANS}, sans-serif`,
      hand: `"Caveat", ${CJK_HAND}, cursive`,
      mono: `"IBM Plex Mono", "Courier New", monospace`,
    },
    swatches: ["#fbf3ea", "#c77b7c", "#9a9c7b", "#493832"],
    appSurface: "#fbf5ee",
    previewCss:
      "radial-gradient(circle at 82% 14%, rgba(199,123,124,.22), transparent 26%), radial-gradient(circle at 15% 85%, rgba(154,156,123,.18), transparent 30%), #fbf3ea",
    fromCss: "from-[#fdf7f1] via-[#f7e7dd] to-[#e9cfbf]",
  },
};

export const THEME_LIST: ThemeDefinition[] = Object.values(THEMES);

export function isThemeId(value: string | undefined | null): value is ThemeId {
  return Boolean(value && value in THEMES);
}

export function getTheme(id: string | undefined | null): ThemeDefinition {
  return isThemeId(id) ? THEMES[id] : THEMES.scrapbook;
}

export function userFontFamily(assetId: string): string {
  return `MLU-${assetId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export interface FontChoice {
  value: string;
  label: string;
  stack: string;
}

/** Resolve a stored font choice into a safe CSS font stack. */
export function resolveFont(choice: string | undefined, theme: ThemeDefinition): string {
  if (!choice || choice === "theme") return theme.fonts.body;
  if (choice === "display") return theme.fonts.display;
  if (choice === "serif") return theme.fonts.display;
  if (choice === "body" || choice === "sans") return theme.fonts.body;
  if (choice === "hand") return theme.fonts.hand;
  if (choice === "mono") return theme.fonts.mono;
  if (choice.startsWith("user:")) {
    const assetId = choice.slice(5);
    if (!assetId) return theme.fonts.body;
    return `"${userFontFamily(assetId)}", "DM Sans", ${CJK_SANS}, sans-serif`;
  }
  return theme.fonts.body;
}

export function fontChoiceLabel(value: string | undefined, userFonts?: Array<{ id: string; name: string }>): string {
  if (!value || value === "theme") return "跟随主题";
  if (value === "display") return "主题标题字体";
  if (value === "body") return "主题正文字体";
  if (value === "hand") return "主题手写字体";
  if (value === "mono") return "主题等宽字体";
  if (value === "serif") return "衬线 / 宋体";
  if (value === "sans") return "无衬线 / 黑体";
  if (value.startsWith("user:")) {
    return userFonts?.find((font) => font.id === value.slice(5))?.name ?? "自定义字体";
  }
  return value;
}

export const BLOCK_FONT_OPTIONS: Array<{ value: string; label: string; fallback?: string }> = [
  { value: "theme", label: "跟随主题" },
  { value: "display", label: "主题标题字体" },
  { value: "body", label: "主题正文字体" },
  { value: "hand", label: "主题手写字体" },
  { value: "mono", label: "主题等宽字体" },
  { value: "serif", label: "衬线 / 宋体" },
  { value: "sans", label: "无衬线 / 黑体" },
];
