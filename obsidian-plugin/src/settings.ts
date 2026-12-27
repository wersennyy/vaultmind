import { hasControlCharacters } from "./validation.ts";

export type Language = "auto" | "en" | "ru";
export interface VaultMindSettings {
  language: Language;
  autoUpdate: boolean;
  excludedFolders: string[];
  privacyResetRequired: boolean;
}
export const DEFAULT_SETTINGS: VaultMindSettings = {
  language: "auto", autoUpdate: false, excludedFolders: [], privacyResetRequired: false,
};

export function parseExcludedFolders(value: string): string[] {
  const lines = value.split(/\r?\n/).map((part) => part.trim()).filter(Boolean);
  const folders = lines.map((part) => part.replace(/\/+$/, ""));
  if (folders.some((folder) => !folder || folder.startsWith("/") || hasControlCharacters(folder) || /[\\:*?]/.test(folder)
    || folder.split("/").some((part) => !part || part === "." || part === ".."))) {
    throw new Error("Use relative folder paths, one per line.");
  }
  return [...new Set(folders)].sort();
}

export function isExcluded(path: string, folders: string[]): boolean {
  return folders.some((folder) => path === folder || path.startsWith(`${folder}/`));
}

export function readSettings(value: unknown): VaultMindSettings {
  const data = (value && typeof value === "object" ? value : {}) as Partial<VaultMindSettings>;
  let excludedFolders: string[] = [];
  let privacyResetRequired = data.privacyResetRequired !== undefined && data.privacyResetRequired !== false;
  try {
    if (data.excludedFolders !== undefined) {
      if (!Array.isArray(data.excludedFolders) || !data.excludedFolders.every((item) => typeof item === "string" && item.trim().length > 0 && !hasControlCharacters(item))) {
        throw new Error("Invalid saved folder exclusions.");
      }
      excludedFolders = parseExcludedFolders(data.excludedFolders.join("\n"));
    }
  } catch {
    // Fail closed: never silently turn damaged privacy preferences into indexing every folder.
    privacyResetRequired = true;
  }
  return {
    language: data.language === "ru" || data.language === "en" ? data.language : "auto",
    autoUpdate: data.autoUpdate === true && !privacyResetRequired,
    excludedFolders,
    privacyResetRequired,
  };
}
