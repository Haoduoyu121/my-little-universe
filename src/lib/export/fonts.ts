import { db } from "@/lib/db";
import { blobToDataUrl } from "@/lib/utils";
import { userFontFamily } from "@/lib/themes";
import { withBasePath } from "@/lib/basePath";

interface BuiltinFont {
  family: string;
  weight: number;
  file: string;
}

const BUILTIN_FONTS: BuiltinFont[] = [
  { family: "Playfair Display", weight: 400, file: "playfair-display-latin-400-normal.woff2" },
  { family: "Playfair Display", weight: 700, file: "playfair-display-latin-700-normal.woff2" },
  { family: "Playfair Display", weight: 900, file: "playfair-display-latin-900-normal.woff2" },
  { family: "DM Sans", weight: 400, file: "dm-sans-latin-400-normal.woff2" },
  { family: "DM Sans", weight: 500, file: "dm-sans-latin-500-normal.woff2" },
  { family: "DM Sans", weight: 600, file: "dm-sans-latin-600-normal.woff2" },
  { family: "DM Sans", weight: 700, file: "dm-sans-latin-700-normal.woff2" },
  { family: "Caveat", weight: 400, file: "caveat-latin-400-normal.woff2" },
  { family: "Caveat", weight: 700, file: "caveat-latin-700-normal.woff2" },
  { family: "IBM Plex Mono", weight: 400, file: "ibm-plex-mono-latin-400-normal.woff2" },
  { family: "IBM Plex Mono", weight: 600, file: "ibm-plex-mono-latin-600-normal.woff2" },
];

let builtinCache: Promise<string> | null = null;

function formatForMime(mime: string): string {
  if (mime.includes("woff2")) return "woff2";
  if (mime.includes("woff")) return "woff";
  if (mime.includes("otf")) return "opentype";
  return "truetype";
}

async function loadBuiltinCss(): Promise<string> {
  const rules = await Promise.all(
    BUILTIN_FONTS.map(async (font) => {
      const response = await fetch(withBasePath(`/fonts/${font.file}`));
      if (!response.ok) throw new Error(`Font ${font.file} is unavailable`);
      const blob = await response.blob();
      const dataUrl = await blobToDataUrl(blob);
      return `@font-face{font-family:"${font.family}";font-style:normal;font-weight:${font.weight};font-display:swap;src:url("${dataUrl}") format("woff2");}`;
    }),
  );
  return rules.join("\n");
}

/**
 * Builds @font-face CSS with data URLs for all bundled + user-uploaded fonts.
 * Passed to html-to-image so SVGs can render text correctly, and used by the
 * self-contained HTML export so it works completely offline.
 */
export async function buildEmbeddedFontCss(): Promise<string> {
  if (!builtinCache) {
    builtinCache = loadBuiltinCss().catch((error) => {
      builtinCache = null;
      throw error;
    });
  }
  const builtin = await builtinCache;
  const userFonts = await db.assets.where("type").equals("font").toArray();
  const userRules = await Promise.all(
    userFonts.map(async (font) => {
      try {
        const dataUrl = await blobToDataUrl(font.blob);
        return `@font-face{font-family:"${userFontFamily(font.id)}";font-style:normal;font-weight:400 900;font-display:swap;src:url("${dataUrl}") format("${formatForMime(font.mime)}");}`;
      } catch {
        return "";
      }
    }),
  );
  return [builtin, ...userRules].filter(Boolean).join("\n");
}
