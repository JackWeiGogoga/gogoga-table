/** 引用里的表格：哪些认、哪些不认，写回时每行的 > 一个不少（群友反馈） */
import assert from "node:assert/strict";
import test from "node:test";
import { blankLine, blockTable, findTables, linePrefix, writeBlock } from "../../src/core/find";
import { canIndent } from "../../src/core/indent";

const T = ["| 甲 | 乙 |", "| --- | --- |", "| 1 | 2 |", "| 3 | 4 |"];
const META = '<!-- gogoga-table: {"merge":["A2:B2"]} -->';
const pre = (p: string, ls: readonly string[]) => ls.map((l) => (l === "" ? p.trimEnd() : p + l));
const find = (ls: readonly string[]) => findTables(ls, { quotes: true });
const none = (name: string, ls: readonly string[]) => assert.deepEqual(find(ls), [], name + "\n" + ls.join("\n"));

test("不给 quotes（脑图的备注）：引用里的照旧不认，别的结果也一样", () => {
  const doc = [...pre("> ", T), "", ...T, META, "", "- 项", ...pre("\t", T)];
  assert.deepEqual(findTables(doc).map((b) => [b.start, b.quote]), [[5, 0], [12, 0]]);
  assert.deepEqual(find(doc).filter((b) => !b.quote), findTables(doc));
});

test("各种引用：认得出来，前缀原样", () => {
  const cases: [string, string[], string, number][] = [
    ["一层", pre("> ", T), "> ", 1],
    ["没有空格", pre(">", T), ">", 1],
    ["两层", pre("> > ", T), "> > ", 2],
    ["两层没有空格", pre(">>", T), ">>", 2],
    ["前面有文字和空行", pre("> ", ["文字", "", ...T]), "> ", 1],
    ["空行带着空格", ["> 文字", "> ", ...pre("> ", T)], "> ", 1],
    ["前面是标题", pre("> ", ["# 标题", ...T]), "> ", 1],
    ["正文后面紧跟引用", ["正文", ...pre("> ", T)], "> ", 1],
    ["外层有文字，里层开头是表格", ["> 文字", ">", ...pre("> > ", T)], "> > ", 2],
    ["列表项下面", ["- 项", ...pre("\t> ", T)], "\t> ", 1],
    ["有序列表下面", ["1. 项", "", ...pre("   > ", T)], "   > ", 1],
    ["上一项下面也有引用", ["- 甲", "\t> 引用", "- 乙", ...pre("\t> ", T)], "\t> ", 1],
  ];
  for (const [name, doc, indent, quote] of cases) {
    const bs = find(doc);
    assert.equal(bs.length, 1, name + "\n" + doc.join("\n"));
    assert.deepEqual([bs[0].indent, bs[0].quote], [indent, quote], name);
    assert.deepEqual(blockTable(doc, bs[0])!.cells, [["甲", "乙"], ["1", "2"], ["3", "4"]], name);
    assert.ok(!canIndent(doc, bs[0], 1) && !canIndent(doc, bs[0], -1), name + "：不能缩进、移出");
  }
});

test("callout 里的：认得出来，标上 callout；普通引用不标（小红书反馈）", () => {
  const cases: [string, string[], number, string, number][] = [
    ["紧跟在标题下面", ["> [!note] 标题", ...pre("> ", T)], 1, "> ", 1],
    ["空一行、可折叠", ["> [!note]- 标题", ">", ...pre("> ", T)], 2, "> ", 1],
    ["前面有文字", ["> [!tip]", "> 文字", ">", ...pre("> ", T)], 3, "> ", 1],
    ["引用里的 callout", pre("> ", ["> [!tip]", ...pre("> ", T)]), 1, "> > ", 2],
    ["callout 里的引用", ["> [!tip]", ">", ...pre("> > ", T)], 2, "> > ", 2],
    ["列表里的 callout", ["- 项", "\t> [!note]", ...pre("\t> ", T)], 2, "\t> ", 1],
    ["带注释", ["> [!note]", ...pre("> ", [...T, META])], 1, "> ", 1],
  ];
  for (const [name, doc, start, indent, quote] of cases) {
    const bs = find(doc);
    assert.equal(bs.length, 1, name + "\n" + doc.join("\n"));
    assert.deepEqual([bs[0].start, bs[0].indent, bs[0].quote, bs[0].callout], [start, indent, quote, true], name);
    assert.deepEqual(blockTable(doc, bs[0])!.cells, [["甲", "乙"], ["1", "2"], ["3", "4"]], name);
  }
  assert.equal(find(pre("> ", T))[0].callout, undefined, "普通引用不标");
  // 改了写回：每行还在 callout 里，标题不动
  const doc = ["> [!note] 标题", ...pre("> ", T), "", "外面"];
  const b = find(doc)[0];
  const t = blockTable(doc, b)!;
  t.cells[1][0] = "改";
  const out = [...doc.slice(0, b.start), ...writeBlock(t, b), ...doc.slice(b.stop)];
  assert.deepEqual(out, ["> [!note] 标题", "> | 甲 | 乙 |", "> | --- | --- |", "> | 改 | 2 |", "> | 3 | 4 |", "", "外面"]);
});

test("拿不准的、Obsidian 不当成表格的：都不认", () => {
  none("callout 里文字紧跟表格", ["> [!note]", "> 文字", ...pre("> ", T)]);
  none("callout 标题行后面接着写的表格（还在标题行）", ["> [!note] | 甲 | 乙 |", ...pre("> ", T.slice(1))]);
  none("文字紧跟表格", pre("> ", ["文字", ...T]));
  none("里层的文字紧跟着外层的表格（续行）", ["> > 文字", ...pre("> ", T)]);
  none("没带 > 的续行后面", ["> 文字", "续行", ...pre("> ", T)]);
  none("里层的续行后面", ["> > 文字", "> 续行", ...pre("> > ", T)]);
  none("写在列表项那一行的引用", ["- > 文字", ...pre("  > ", T)]);
  none("写在列表项那一行的 callout", ["- > [!note]", ...pre("  > ", T)]);
  none("引用里的代码块", pre("> ", ["```", ...T, "```"]));
  none("外层代码块里的大于号", ["> ```", ...pre("> > ", T), "> ```"]);
  none("代码块", ["```", ...pre("> ", T), "```"]);
  none("引用里再缩进", pre(">     ", T));
  none("引用里的列表下面", pre("> ", ["- 项", ...pre("  ", T)]));
  none("四个空格，不在列表里", pre("    > ", T));
  none("引用后面紧跟没有 > 的表格", ["> 文字", ...T]);
});

test("前缀不一致：整张都不认，后面的表格照常", () => {
  for (const odd of [">| 5 | 6 |", ">  | 5 | 6 |", " > | 5 | 6 |"]) none(odd, [...pre("> ", T), odd]);
  none("分隔行不一样", ["> | 甲 | 乙 |", ">| --- | --- |", "> | 1 | 2 |"]);
  none("注释不一样", [...pre("> ", T), ">" + META]);
  none("隔着空行的注释不一样", [...pre("> ", T), ">", ">" + META]);
  const doc = [...pre("> ", T), ">| 5 | 6 |", "", ...pre("> ", T), META, "", ...T];
  assert.deepEqual(find(doc).map((b) => [b.start, b.quote]), [[6, 1], [12, 0]]);
  assert.equal(find(doc)[0].meta, null, "引用外面的注释不是这张表的");
});

test("代码块结束以后的照常认", () => {
  assert.equal(find(pre("> ", ["```", "代码", "```", "", ...T])).length, 1);
});

test("没改就一字不差；改了只动表格，每行还在引用里", () => {
  for (const p of ["> ", ">", "> > ", ">>", "\t> "]) {
    const head = p.startsWith("\t") ? ["- 项"] : [];
    for (const blank of [p.trimEnd(), p, p + " "]) {
      const bodies: string[][] = [
        pre(p, T),
        pre(p, [...T, META]),
        [...pre(p, T), blank, p + META],
        [...pre(p, [...T, "<!-- TBLFM: @2$1=1 -->"]), p + META],
        [...pre(p, [...T, "^id1"]), blank, p + META],
        [...pre(p, T), blank, p.trimEnd(), blank, p + META],
      ];
      for (const body of bodies) {
        const doc = [...head, ...body, p.trimEnd(), p + "后面的字", "", "外面"];
        const [b] = find(doc);
        assert.ok(b, doc.join("\n"));
        assert.deepEqual([b.start, b.stop], [head.length, head.length + body.length - 0], doc.join("\n"));
        const t = blockTable(doc, b)!;
        assert.deepEqual(writeBlock(t, b), body);
        // 改一格、加一行、加上设置
        t.cells[1][0] = "改|过\n两行";
        t.cells.push(["5", ""]);
        t.meta = { ...t.meta, bg: { A2: "red" } };
        const out = writeBlock(t, b);
        for (const l of out) assert.ok(linePrefix(l).trimEnd() === p.trimEnd(), JSON.stringify(l));
        const next = [...doc.slice(0, b.start), ...out, ...doc.slice(b.stop)];
        const again = find(next);
        assert.equal(again.length, 1, next.join("\n"));
        assert.deepEqual(blockTable(next, again[0])!.cells, t.cells);
        assert.equal(again[0].meta?.bg?.A2, "red");
        assert.equal(next.filter((l) => l.includes("gogoga-table:")).length, 1, "注释只有一条");
        assert.deepEqual(next.slice(again[0].stop), doc.slice(b.stop), "后面的不动");
      }
    }
  }
});

test("块标识后面没有注释时加上设置：中间的空行带着 >，引用不断开", () => {
  const doc = pre("> ", [...T, "^id1", "", "后面"]);
  const [b] = find(doc);
  const t = blockTable(doc, b)!;
  t.meta = { ...t.meta, bg: { A2: "red" } };
  const out = writeBlock(t, b);
  assert.deepEqual(out.slice(4, 6), ["> ^id1", ">"]);
  assert.ok(out[6].startsWith("> <!-- gogoga-table:") && out.every((l) => l.startsWith(">")));
});

test("linePrefix、blankLine", () => {
  assert.deepEqual(["> > 字", ">>字", "\t> 字", "\t字", "字", ">"].map(linePrefix), ["> > ", ">>", "\t> ", "\t", "", ">"]);
  assert.deepEqual(["", "  ", ">", "> > ", "> 字", "字"].map(blankLine), [true, true, true, true, false, false]);
});

test("很长的引用也很快", () => {
  const doc: string[] = [];
  for (let i = 0; i < 300; i++) doc.push(...pre("> ", [...T, "", "文字", ""]));
  const t0 = performance.now();
  assert.equal(find(doc).length, 300);
  assert.ok(performance.now() - t0 < 1000, `${performance.now() - t0}ms`);
});
