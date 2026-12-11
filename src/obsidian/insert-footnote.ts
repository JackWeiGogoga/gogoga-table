/**
 * 格子里的「插入脚注」（#27 Bin-T）：Obsidian 的这条命令作用在正文编辑器自己的光标上，
 * 选中格子时光标停在表格旁边，`[^1]` 会插到表格外面。这里接管：选中了格子就插进这一格，
 * 定义 `[^1]: ` 照 Obsidian 的写法补在笔记最后，再弹出 Obsidian 自己的脚注浮窗，直接在里面写定义。
 */

import { type App, type Editor, type HoverParent, MarkdownView, type TFile } from "obsidian";
import type { EditorView } from "@codemirror/view";
import { activeTableEditor, type TableEditor } from "../editor/editor";
import { nextFootnoteId } from "./footnote";
import { appendToDoc } from "./live-preview";

interface CommandLike {
  editorCallback?: (editor: Editor, ctx: unknown) => unknown;
}

const COMMAND = "editor:insert-footnote";

/** 换掉 Obsidian「插入脚注」命令的 editorCallback；返回恢复原样的函数 */
export function patchInsertFootnote(app: App): () => void {
  const cmd = (app as unknown as { commands?: { commands?: Record<string, CommandLike> } }).commands?.commands?.[COMMAND];
  const orig = cmd?.editorCallback;
  if (!cmd || !orig) return () => {};
  const wrapped = (editor: Editor, ctx: unknown) => {
    const ed = activeTableEditor();
    if (ed && ctx instanceof MarkdownView && ctx.containerEl.contains(ed.root) && insertInTable(app, editor, ctx, ed)) return;
    return orig.call(cmd, editor, ctx);
  };
  cmd.editorCallback = wrapped;
  return () => {
    if (cmd.editorCallback === wrapped) cmd.editorCallback = orig;
  };
}

/** 光标在表格里时，表格把编辑器命令的快捷键拦下了（keys.ts）：「插入脚注」的快捷键从这里转给命令 */
export function isInsertFootnote(command: string | undefined): boolean {
  return command === COMMAND;
}

function insertInTable(app: App, editor: Editor, view: MarkdownView, ed: TableEditor): boolean {
  const cm = (editor as unknown as { cm?: EditorView }).cm;
  if (!cm) return false;
  const id = nextFootnoteId(editor.getValue());
  const mark = `[^${id}]`;
  const cell = ed.insertText(mark);
  if (!cell) return false;
  // 和 Obsidian 一样：定义前面空一行，后面带一个换行
  const tail = /\n*$/.exec(cm.state.doc.toString())?.[0].length ?? 0;
  appendToDoc(cm, "\n".repeat(2 - Math.min(tail, 2)) + `${mark}: \n`);
  void showDefinition(app, view, cell, id);
  return true;
}

/** 存盘、等元数据更新（浮窗按元数据找定义），再在这一格的脚注上（还在编辑就在格子上）以编辑模式弹出 Obsidian 的脚注浮窗 */
async function showDefinition(app: App, view: MarkdownView, cell: HTMLElement, id: string): Promise<void> {
  const file = view.file;
  if (!file) return;
  try {
    await view.save();
    const mc = app.metadataCache as unknown as { computeFileMetadataAsync?: (f: TFile) => Promise<unknown> };
    await mc.computeFileMetadataAsync?.(file);
  } catch {
    return;
  }
  const sup = Array.from(cell.querySelectorAll<HTMLElement>(".ggt-fn")).find((e) => e.dataset.fnId === id);
  const target = sup ?? cell;
  if (!target.isConnected) return;
  const r = target.getBoundingClientRect();
  const win = target.ownerDocument.defaultView ?? window;
  const event = new win.MouseEvent("mouseover", { clientX: r.left, clientY: (r.top + r.bottom) / 2, bubbles: false });
  const hoverParent: HoverParent = { hoverPopover: null };
  // 和 Obsidian 的「插入脚注」一样以编辑模式打开，焦点放进去：浮窗里拿着焦点就不会因为鼠标不在上面自己收起
  app.workspace.trigger("hover-link", { event, source: "preview", hoverParent, targetEl: target, linktext: `#[^${id}]`, sourcePath: file.path, state: { mode: "source" } });
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => window.setTimeout(r, 50));
    const pop = (hoverParent.hoverPopover as { hoverEl?: HTMLElement } | null)?.hoverEl;
    const cm = pop?.querySelector<HTMLElement>(".cm-content");
    if (!cm) continue;
    // 焦点进了浮窗，格子那边的编辑就此提交（和 Obsidian 一样，光标去了浮窗里写定义）
    cm.focus();
    return;
  }
}
