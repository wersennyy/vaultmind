export type Language = "auto" | "en" | "ru";
export interface VaultMindSettings {
  language: Language;
  autoUpdate: boolean;
  excludedFolders: string[];
}
export const DEFAULT_SETTINGS: VaultMindSettings = {
  language: "auto", autoUpdate: false, excludedFolders: [],
};

export function parseExcludedFolders(value: string): string[] {
  const folders = value.split(/\r?\n/).map((part) => part.trim().replace(/\/+$/, "")).filter(Boolean);
  if (folders.some((folder) => folder.startsWith("/") || /[\\\u0000-\u001f:*?]/.test(folder)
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
  try {
    if (Array.isArray(data.excludedFolders) && data.excludedFolders.every((item) => typeof item === "string")) {
      excludedFolders = parseExcludedFolders(data.excludedFolders.join("\n"));
    }
  } catch { /* Invalid persisted settings must not break plugin startup. */ }
  return {
    language: data.language === "ru" || data.language === "en" ? data.language : "auto",
    autoUpdate: data.autoUpdate === true,
    excludedFolders,
  };
}
