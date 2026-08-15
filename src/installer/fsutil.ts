import fs from "node:fs";
import path from "node:path";
import { ensureDir } from "../core/paths";

export function copyDir(src: string, dest: string): void {
  ensureDir(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

export function readJson(file: string): Record<string, unknown> {
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function writeJson(file: string, data: unknown): void {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export function quoteCmd(nodeBin: string, script: string, extra?: string): string {
  const parts = [nodeBin, script];
  if (extra) parts.push(extra);
  return parts
    .map((p) => (/\s/.test(p) ? `"${p}"` : p))
    .join(" ");
}

export function repoRoot(): string {
  return path.resolve(__dirname, "..", "..");
}
