/**
 * GitHub Pages serves project sites under `/<repo>/`.  Next.js prefixes
 * <Link> and router.push() automatically, but plain <a>, window.location,
 * fetches for public fonts, and metadata URLs need this explicit prefix.
 */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

export function withBasePath(path: string): string {
  if (!path.startsWith("/")) return path;
  return `${BASE_PATH}${path}`;
}
