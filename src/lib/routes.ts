/**
 * Projects live in IndexedDB, so the editor and preview are static shells that
 * read the project id from the query string. This works on GitHub Pages where
 * arbitrary dynamic URLs are not generated at build time.
 */
export function studioHref(projectId: string): string {
  return `/studio/?${new URLSearchParams({ project: projectId }).toString()}`;
}

export function previewHref(projectId: string, pageId?: string): string {
  const params = new URLSearchParams({ project: projectId });
  if (pageId) params.set("page", pageId);
  return `/preview/?${params.toString()}`;
}
