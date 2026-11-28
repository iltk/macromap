/** Full backup of everything MacroMap keeps in this browser (log, targets, favourites, saved places, prefs). */
const PREFIX = "macromap.";
const APP = "macromap";
const VERSION = 1;

export interface Backup {
  app: typeof APP;
  version: number;
  exportedAt: string;
  data: Record<string, string>;
}

export function createBackup(): Backup {
  const data: Record<string, string> = {};
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (!key?.startsWith(PREFIX)) continue;
    const raw = window.localStorage.getItem(key);
    // Kept as the exact stored string, so restoring writes back byte-for-byte what was there
    if (raw !== null) data[key] = raw;
  }
  return { app: APP, version: VERSION, exportedAt: new Date().toISOString(), data };
}

/** Replaces this browser's MacroMap data with the backup. Throws on a file that isn't a MacroMap backup. */
export function restoreBackup(text: string): number {
  const parsed = JSON.parse(text) as Partial<Backup>;
  if (parsed?.app !== APP || typeof parsed.data !== "object" || parsed.data === null) {
    throw new Error("Not a MacroMap backup file");
  }
  if ((parsed.version ?? 0) > VERSION) throw new Error("This backup is from a newer version of MacroMap");

  const entries = Object.entries(parsed.data).filter(([key]) => key.startsWith(PREFIX));
  // Clear first so data that didn't exist in the backup doesn't linger
  const existing: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (key?.startsWith(PREFIX)) existing.push(key);
  }
  existing.forEach((key) => window.localStorage.removeItem(key));
  for (const [key, value] of entries) {
    window.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  return entries.length;
}
