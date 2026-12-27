import type { App } from "obsidian";
import { getAllTags } from "obsidian";
import type { StoredIndex } from "./indexer.ts";
import { isNotePath } from "./validation.ts";

export type FolderScope = { kind: "all" } | { kind: "root" } | { kind: "folder"; path: string };
export interface SearchScope { folder: FolderScope; tag: string | null }
export const defaultScope = (): SearchScope => ({ folder: { kind: "all" }, tag: null });
export interface ScopeFile { path: string; tags: string[] | null }
export interface SearchCatalog { files: ScopeFile[]; folders: string[]; tags: string[]; unknown: number; signature: string }

export function validTag(value: unknown): value is string {
  if (typeof value !== "string" || value.length < 2 || value.length > 256 || !value.startsWith("#")) return false;
  for (const c of value) { const n = c.charCodeAt(0); if (n < 32 || (n >= 127 && n <= 159)) return false; }
  return !/[\s#]/u.test(value.slice(1)) && !value.slice(1).split("/").some((part) => !part);
}

/** Only inspect metadata of eligible, indexed, currently existing files. */
export function searchCatalog(app: App, index: StoredIndex | null, eligible: (path: string) => boolean): SearchCatalog {
  const files: ScopeFile[] = [];
  const folders = new Set<string>();
  const tags = new Map<string, string>();
  for (const path of [...new Set(index?.chunks.map((chunk) => chunk.path) ?? [])].sort()) {
    if (!isNotePath(path) || !eligible(path)) continue;
    const file = app.vault.getFileByPath(path);
    if (!file) continue;
    const parts = path.split("/");
    for (let n = 1; n < parts.length; n++) folders.add(parts.slice(0, n).join("/"));
    let values: string[] | null = null;
    try {
      const cache = app.metadataCache.getFileCache(file);
      if (cache) {
        const raw: unknown = getAllTags(cache);
        if (raw === null) values = [];
        else if (Array.isArray(raw) && raw.length <= 1024 && raw.every(validTag)) values = [...new Set(raw)].sort();
      }
    } catch { /* Missing or malformed cache is unknown, never a tag match. */ }
    files.push({ path, tags: values });
    for (const tag of values ?? []) if (!tags.has(tag.toLowerCase())) tags.set(tag.toLowerCase(), tag);
  }
  return { files, folders: [...folders].sort(), tags: [...tags.values()].sort(),
    unknown: files.filter((file) => file.tags === null).length,
    signature: JSON.stringify(files),
  };
}

export function scopedPaths(catalog: SearchCatalog, scope: SearchScope): Set<string> {
  const folder = scope.folder;
  if (folder.kind === "folder" && !catalog.folders.includes(folder.path)) return new Set();
  if (scope.tag !== null && !validTag(scope.tag)) return new Set();
  const tag = scope.tag?.toLowerCase();
  return new Set(catalog.files.filter((file) => {
    if (folder.kind === "root" && file.path.includes("/")) return false;
    if (folder.kind === "folder" && !file.path.startsWith(`${folder.path}/`)) return false;
    return !tag || (file.tags?.some((value) => {
      const name = value.toLowerCase(); return name === tag || name.startsWith(`${tag}/`);
    }) ?? false);
  }).map((file) => file.path));
}

export function tagOptions(tags: string[]): string[] {
  const values = new Map<string, string>();
  for (const tag of tags) {
    const parts = tag.split("/");
    for (let n = 1; n <= parts.length; n++) {
      const parent = parts.slice(0, n).join("/");
      if (!values.has(parent.toLowerCase())) values.set(parent.toLowerCase(), parent);
    }
  }
  return [...values.values()].sort();
}
