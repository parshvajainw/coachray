import fs from "node:fs";
import path from "node:path";
import { backupsDir, ensureDir } from "../core/paths";

export function timestamp(): string {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

export function backupFile(agent: string, sourcePath: string): string | null {
  if (!fs.existsSync(sourcePath)) return null;
  const destDir = path.join(backupsDir(agent), timestamp());
  ensureDir(destDir);
  const dest = path.join(destDir, path.basename(sourcePath));
  fs.copyFileSync(sourcePath, dest);
  return dest;
}

export function latestBackupDir(agent: string): string | null {
  const root = backupsDir(agent);
  if (!fs.existsSync(root)) return null;
  const dirs = fs
    .readdirSync(root)
    .filter((d) => fs.statSync(path.join(root, d)).isDirectory())
    .sort();
  if (!dirs.length) return null;
  return path.join(root, dirs[dirs.length - 1]);
}

export function restoreLatestBackup(agent: string): string[] {
  const dir = latestBackupDir(agent);
  if (!dir) return [];
  const restored: string[] = [];
  for (const file of fs.readdirSync(dir)) {
    restored.push(path.join(dir, file));
  }
  return restored;
}

export function restoreFile(backupFilePath: string, destPath: string): void {
  fs.copyFileSync(backupFilePath, destPath);
}
