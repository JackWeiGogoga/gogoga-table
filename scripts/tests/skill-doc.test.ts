import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CALCS, CELL_COLORS, CURRENCIES, TABLE_DENSITIES, TABLE_STYLES, VALIGNS } from "../../src/core/table";

// skills/gogoga-table/SKILL.md 是给 AI 看的写法说明，也是表格注释格式唯一的文档。
// 这里从源码里取出注释认识的每个键、每种列类型，从导出的常量里取出每个取值，逐个查 SKILL.md 里有没有写到：
// 加了新键、新取值却忘了写文档时这里会挂。挂了就去 SKILL.md 补上。

const DOC = "skills/gogoga-table/SKILL.md";
const SRC = "src/core/table.ts";

/** 文档里所有行内代码（`…`）按空白拆开的片段；代码块不算，那是示例 */
function codeTokens(doc: string): Set<string> {
  const prose = doc.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, "");
  const out = new Set<string>();
  for (const m of prose.matchAll(/`([^`\n]+)`/g)) for (const part of m[1].split(/\s+/)) if (part) out.add(part);
  return out;
}

/** 源码里一段：从 start 开始到第一个顶格的 } 为止 */
function section(src: string, start: string): string {
  const i = src.indexOf(start);
  assert.ok(i >= 0, `${SRC} 里找不到 ${start}`);
  return src.slice(i, src.indexOf("\n}\n", i));
}

/** 注释认识的键：TableMeta 接口里声明的，加上 sanitizeMeta 里检查的 */
function metaKeys(src: string): string[] {
  const keys = new Set<string>();
  for (const m of section(src, "export interface TableMeta").matchAll(/^ {2}(\w+)\??:/gm)) keys.add(m[1]);
  for (const m of section(src, "function sanitizeMeta(").matchAll(/\braw\.(\w+)/g)) keys.add(m[1]);
  return [...keys].sort();
}

/** 列类型：cleanColType 里认的 t、日期的 f、数字的选项字段 */
function colTypeParts(src: string): { types: string[]; dateFormats: string[]; numFields: string[] } {
  const body = section(src, "function cleanColType(");
  const pick = (re: RegExp) => [...new Set([...body.matchAll(re)].map((m) => m[1]))];
  return {
    types: pick(/o\.t === "(\w+)"/g),
    dateFormats: pick(/o\.f === "(\w+)"/g),
    numFields: pick(/\bo\.(?!t\b|f\b)(\w+)/g),
  };
}

const src = readFileSync(SRC, "utf8");
const tokens = codeTokens(readFileSync(DOC, "utf8"));
/** 写成 `值`、`"值"`，或者在一段 JSON 里出现 "值"（`{"t":"date"}`）都算 */
const hasValue = (v: string) => [...tokens].some((t) => t === v || t.includes(`"${v}"`));
/** 键：写成 `键`，或者在 JSON 里出现 "键": */
const hasKey = (k: string) => [...tokens].some((t) => t === k || t.includes(`"${k}":`));

test("从源码里取键和列类型的办法还管用（取到的是已知的那些）", () => {
  const keys = metaKeys(src);
  for (const k of ["w", "bg", "merge", "calc", "ty", "freeze", "rh", "view", "title"]) {
    assert.ok(keys.includes(k), `没取到键 ${k}：TableMeta / sanitizeMeta 的写法变了，要改这个测试取词的办法`);
  }
  const ty = colTypeParts(src);
  for (const t of ["date", "num", "bar", "multi", "enc"]) assert.ok(ty.types.includes(t), `没取到列类型 ${t}：cleanColType 的写法变了`);
  assert.ok(ty.dateFormats.includes("slash") && ty.numFields.includes("g"), "没取到日期写法或数字选项：cleanColType 的写法变了");
});

test(`${DOC} 写到了注释认识的每个键`, () => {
  const missing = metaKeys(src).filter((k) => !hasKey(k));
  assert.deepEqual(missing, [], `这些键 ${DOC} 里没写（行内代码里要出现 \`键\` 或 "键":）：${missing.join(" ")}`);
});

test(`${DOC} 写到了每个取值：颜色、合计、对齐、样式、行距、货币、列类型`, () => {
  const ty = colTypeParts(src);
  const values: [string, readonly string[]][] = [
    ["颜色", CELL_COLORS],
    ["合计 calc", CALCS],
    ["垂直对齐 va", VALIGNS],
    ["样式 style", TABLE_STYLES],
    ["行距 density", TABLE_DENSITIES],
    ["货币符号", CURRENCIES],
    ["列类型 t", ty.types],
    ["日期写法 f", ty.dateFormats],
  ];
  const missing = values.flatMap(([what, vs]) => vs.filter((v) => !hasValue(v)).map((v) => `${what}：${v}`));
  missing.push(...ty.numFields.filter((f) => !hasKey(f)).map((f) => `数字列选项：${f}`));
  assert.deepEqual(missing, [], `这些取值 ${DOC} 里没写（写成 \`值\`、\`"值"\` 或出现在 JSON 里）：\n${missing.join("\n")}`);
});
