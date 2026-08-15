/**
 * Minimal YAML subset: maps, nested maps, lists, scalars, | blocks, comments.
 * Enough for catalog/monitors/*.yaml without extra runtime deps.
 */
export function parseYaml(text: string): unknown {
  const lines = text.replace(/\t/g, "  ").split(/\r?\n/);
  let i = 0;

  function peek(): { indent: number; raw: string; content: string } | null {
    while (i < lines.length) {
      const raw = lines[i];
      const trimmed = raw.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        i += 1;
        continue;
      }
      const indent = raw.match(/^ */)?.[0].length ?? 0;
      return { indent, raw, content: trimmed };
    }
    return null;
  }

  function parseValue(indent: number): unknown {
    const first = peek();
    if (!first || first.indent < indent) return {};
    if (first.content.startsWith("- ")) {
      return parseList(indent);
    }
    return parseMap(indent);
  }

  function parseMap(indent: number): Record<string, unknown> {
    const obj: Record<string, unknown> = {};
    while (true) {
      const line = peek();
      if (!line || line.indent < indent) break;
      if (line.indent > indent) break;
      if (line.content.startsWith("- ")) break;
      i += 1;
      const idx = line.content.indexOf(":");
      if (idx < 0) continue;
      const key = line.content.slice(0, idx).trim();
      const rest = line.content.slice(idx + 1).trim();
      if (rest === "|" || rest === ">") {
        obj[key] = parseBlock(line.indent);
      } else if (rest.length > 0) {
        obj[key] = parseScalar(rest);
      } else {
        const next = peek();
        if (!next || next.indent <= line.indent) {
          obj[key] = null;
        } else {
          obj[key] = parseValue(next.indent);
        }
      }
    }
    return obj;
  }

  function parseList(indent: number): unknown[] {
    const arr: unknown[] = [];
    while (true) {
      const line = peek();
      if (!line || line.indent < indent) break;
      if (line.indent > indent) break;
      if (!line.content.startsWith("- ")) break;
      i += 1;
      const rest = line.content.slice(2).trim();
      if (!rest) {
        const next = peek();
        arr.push(next && next.indent > indent ? parseValue(next.indent) : null);
      } else if (rest.includes(":") && !rest.startsWith("{")) {
        const fake = `${" ".repeat(indent + 2)}${rest}`;
        lines.splice(i, 0, fake);
        arr.push(parseMap(indent + 2));
      } else {
        arr.push(parseScalar(rest));
      }
    }
    return arr;
  }

  function parseBlock(parentIndent: number): string {
    const chunks: string[] = [];
    while (i < lines.length) {
      const raw = lines[i];
      if (!raw.trim()) {
        chunks.push("");
        i += 1;
        continue;
      }
      const indent = raw.match(/^ */)?.[0].length ?? 0;
      if (indent <= parentIndent) break;
      chunks.push(raw.slice(parentIndent + 2));
      i += 1;
    }
    return chunks.join("\n").replace(/\n+$/, "");
  }

  return parseValue(0);
}

function parseScalar(raw: string): unknown {
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    return raw.slice(1, -1);
  }
  if (raw === "true") return true;
  if (raw === "false") return false;
  if (raw === "null" || raw === "~") return null;
  if (/^-?\d+(\.\d+)?$/.test(raw)) return Number(raw);
  return raw;
}
