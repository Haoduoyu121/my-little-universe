const SVG_NS = "http://www.w3.org/2000/svg";

const ALLOWED_TAGS = new Set([
  "svg",
  "g",
  "path",
  "circle",
  "ellipse",
  "rect",
  "line",
  "polyline",
  "polygon",
  "text",
  "tspan",
  "defs",
  "linearGradient",
  "radialGradient",
  "stop",
  "clipPath",
  "mask",
  "title",
  "desc",
  "pattern",
  "symbol",
]);

const FORBIDDEN_ATTRIBUTES = new Set([
  "href",
  "xlink:href",
  "src",
  "style",
  "class",
  "id",
  "xml:base",
  "formaction",
  "onload",
  "onerror",
  "onclick",
]);

/**
 * Sanitizes an SVG string with an allowlist before it is rendered with
 * dangerouslySetInnerHTML. Scripts, event handlers, external references,
 * foreignObject and animation tags are removed. This is intentionally a
 * conservative, presentation-only sanitizer.
 */
export function sanitizeSvg(input: string): string {
  if (!input || typeof DOMParser === "undefined") return "";
  if (input.length > 200_000) return "";
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(input, "image/svg+xml");
    if (doc.querySelector("parsererror")) return "";
    const root = doc.documentElement;
    if (!root || root.tagName.toLowerCase() !== "svg") return "";

    const walk = (element: Element, isRoot = false): Element | null => {
      const tag = element.tagName.toLowerCase();
      if (!ALLOWED_TAGS.has(tag) && !isRoot) return null;
      if (element.namespaceURI && element.namespaceURI !== SVG_NS && !isRoot) return null;
      for (const child of Array.from(element.children)) {
        const cleaned = walk(child);
        if (!cleaned) element.removeChild(child);
      }
      for (const attr of Array.from(element.attributes)) {
        const name = attr.name.toLowerCase();
        const value = attr.value;
        if (name.startsWith("on")) {
          element.removeAttribute(attr.name);
          continue;
        }
        if (FORBIDDEN_ATTRIBUTES.has(name)) {
          element.removeAttribute(attr.name);
          continue;
        }
        if (name === "style") {
          element.removeAttribute(attr.name);
          continue;
        }
        if (/javascript:|data:text\/html|url\s*\(/i.test(value) && name !== "d" && name !== "points") {
          element.removeAttribute(attr.name);
        }
      }
      return element;
    };

    const cleanedRoot = walk(root, true);
    if (!cleanedRoot) return "";
    cleanedRoot.removeAttribute("width");
    cleanedRoot.removeAttribute("height");
    return new XMLSerializer().serializeToString(cleanedRoot);
  } catch {
    return "";
  }
}

export function isPotentiallyUnsafeSvg(input: string): boolean {
  return /<\s*(script|foreignObject|iframe|object|embed|animate|set)\b|on\w+\s*=|javascript:/i.test(input);
}
