import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ensureDir, saltPath } from "./paths";

const SECRET_RE =
  /(api[_-]?key|secret|passwd|password|token|authorization|-----BEGIN(?:\s+\w+)?\s+PRIVATE KEY-----|sk-[A-Za-z0-9]{10,}|ghp_[A-Za-z0-9]{20,})/i;

export function ensureSalt(): string {
  const p = saltPath();
  ensureDir(path.dirname(p));
  if (!fs.existsSync(p)) {
    fs.writeFileSync(p, crypto.randomBytes(32).toString("hex"), { mode: 0o600 });
  }
  return fs.readFileSync(p, "utf8").trim();
}

export function looksSecret(value: string): boolean {
  return SECRET_RE.test(value);
}

export function dropSecrets(value: string): string {
  if (!value) return value;
  return value.replace(SECRET_RE, "[redacted]");
}

export function hashPrompt(prompt: string): string {
  const salt = ensureSalt();
  return crypto.createHmac("sha256", salt).update(prompt).digest("hex");
}

export function normalizePrompt(prompt: string): string {
  return prompt
    .toLowerCase()
    .replace(/[a-z]:\\[^\s]+/gi, "<path>")
    .replace(/\/(?:home|users)\/[^\s]+/gi, "<path>")
    .replace(/\b\d+\b/g, "<n>")
    .replace(/\s+/g, " ")
    .trim();
}

export function maskPath(p: string): string {
  if (!p) return p;
  const home = os.homedir();
  let out = p;
  if (home && out.toLowerCase().startsWith(home.toLowerCase())) {
    out = path.join("~", out.slice(home.length));
  }
  const parts = out.split(/[/\\]/).filter(Boolean);
  if (parts.length <= 2) return out.replace(/\\/g, "/");
  return ["…", parts[parts.length - 2], parts[parts.length - 1]].join("/");
}

export function redactString(value: string | undefined): string | undefined {
  if (value == null) return value;
  if (looksSecret(value)) return "[redacted]";
  return dropSecrets(value);
}
