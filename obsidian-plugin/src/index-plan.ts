import { isNotePath } from "./validation.ts";
import { isExcluded } from "./settings.ts";

interface IndexFile { path: string; stat?: { size?: number; mtime?: number } }
export interface IndexPlan {
  notes: number;
  excluded: number;
  skipped: number;
  bytes: number;
  unknownSizes: number;
  large: boolean;
  folders: string[];
  signature: string;
}

export function isIndexablePath(path: string, configDir: string, folders: string[]): boolean {
  return isNotePath(path) && !path.startsWith(`${configDir}/`) && !isExcluded(path, folders);
}

/** Metadata only. No note reads, inference, persistence or network access. */
export function createIndexPlan(files: readonly IndexFile[], configDir: string, folders: string[]): IndexPlan {
  let excluded = 0, skipped = 0, bytes = 0, unknownSizes = 0;
  const entries: [string, number | null, number | null][] = [];
  for (const file of files) {
    if (!isNotePath(file.path) || file.path.startsWith(`${configDir}/`)) { skipped++; continue; }
    if (isExcluded(file.path, folders)) { excluded++; continue; }
    const size = file.stat?.size;
    const knownSize = typeof size === "number" && Number.isSafeInteger(size) && size >= 0 ? size : null;
    if (knownSize === null) unknownSizes++; else bytes += knownSize;
    const mtime = file.stat?.mtime;
    entries.push([file.path, knownSize, typeof mtime === "number" && Number.isFinite(mtime) ? mtime : null]);
  }
  entries.sort((a, b) => a[0].localeCompare(b[0]));
  return {
    notes: entries.length, excluded, skipped, bytes, unknownSizes,
    large: entries.length >= 1000 || bytes >= 20 * 1024 * 1024,
    folders: [...folders],
    signature: JSON.stringify([entries, configDir, folders, excluded, skipped]),
  };
}

export function formatSourceSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
}
