// 构建时由 scripts/gen-whatsnew.mjs 从 CHANGELOG 生成，别直接改
export const WHATS_NEW: { version: string; date: string; zh: string; en: string }[] = [
 {
  "version": "0.34.2",
  "date": "2026-12-03",
  "zh": "### 改进\n- 诊断记录不再看普通笔记了（用户反馈：测试别的插件时弹出「笔记一次少了三成以上」的提示，不知道怎么回事）。平时只看带 `mindmap: true` 的脑图笔记，带表格的普通笔记和其他笔记都不读也不记，别的插件大改一篇笔记时不会再弹提示。改格子时记下的写回事件不变。打开「详细诊断」时才看所有打开着的笔记，这一项排查问题时按开发者的要求打开，7 天后自动关。\n- 笔记出异常时的提示里多了一句「如果是你自己或别的插件改的，可以忽略」，还有两个按钮：「不再提示」，以后只在本机保存副本、不再弹出，设置的「诊断」里新增的「笔记出异常时弹出提示」可以重新打开；「诊断设置」，直接打开设置里的诊断那几行。",
  "en": "### Changed\n- Diagnostics no longer watch ordinary notes (user feedback: a \"lost over 30% at once\" notice popped up while testing another plugin). By default only mind map notes with `mindmap: true` are watched; notes with tables and other notes are not read or recorded, so another plugin rewriting a note no longer shows a notice. Cell write-backs are still logged as before. Every open note is watched only while **Detailed diagnostics** is on, which you turn on when the developer asks; it turns itself off after 7 days.\n- The notice shown when a note goes wrong now says you can ignore it if you or another plugin made the change, and has two more buttons: **Don't show again** keeps saving copies on this computer without showing the notice (turn it back on with the new **Show a notice when a note goes wrong** setting under Diagnostics), and **Diagnostics settings** opens the diagnostics settings directly."
 },
 {
  "version": "0.34.1",
  "date": "2026-12-03",
  "zh": "### 修复\n- 有多行格子、比窗口还高的表格，点勾选或改完格子后，画面会一下跳到笔记底部（群友反馈）。格子里换行多的时候容易遇到，表格在笔记最后、下面显示反向链接时最明显。现在画面停在原处。",
  "en": "### Fixed\n- In a table taller than the window with multi-line cells, ticking a checkbox or finishing a cell edit could make the view jump to the bottom of the note (user feedback). It showed most when the table sits at the end of the note with backlinks shown below it. The view now stays where it is."
 },
 {
  "version": "0.34.0",
  "date": "2026-12-03",
  "zh": "### 新增\n- 设置里可以给所有表格定默认的文字大小和对齐方式了（#27），在「行距」下面：「文字大小」有很小、小、正常、大、很大五档，「对齐方式」有左对齐、居中、右对齐。没单独设过整表文字大小的表格、没设过对齐的列，都按这里显示；单独设过的不受影响。这两项只改显示，不往笔记里写，所以没装插件时这些列还是左对齐。默认文字大小不是「正常」时，可以在表格左上角菜单里把单张表设回「正常」；选和默认一样的那档，这张表就重新跟着设置走。",
  "en": "### Added\n- Default text size and alignment for all tables (#27), in settings below Row spacing. Text size has five steps from Smallest to Largest; Alignment can be Left, Center or Right. Tables without their own Table text size, and columns without their own alignment, use these settings; tables and columns you've set yourself keep their settings. Display only — nothing is written to your notes, so without the plugin these columns are left-aligned. When the default text size isn't Normal, you can set a single table back to Normal from its table menu; picking the same size as the default makes the table follow the setting again."
 },
 {
  "version": "0.33.2",
  "date": "2026-12-02",
  "zh": "### 修复\n- 格子里的脚注显示不出来（#27）：`[^1]` 只显示成一个普通的「1」；行内脚注 `^[…]` 编号总从 1 算起，格子里还多出一个脚注列表。现在两种都显示成上标，编号和阅读视图一样按整篇笔记的顺序排。鼠标停在上标上能看到脚注内容；点一下，编辑模式里跳到脚注定义那一行，阅读模式里滚到笔记底部对应的那条脚注。\n- 在比窗口还高的大表格里编辑，画面有时会突然跳到表格底部（B 站反馈）。现在光标被移出表格时，画面停在原处；要滚的话，只滚到你要看的那一行。",
  "en": "### Fixed\n- Footnotes in cells didn't work (#27): `[^1]` showed as a plain \"1\", and inline footnotes (`^[…]`) were always numbered from 1 and added their own footnote list inside the cell. Both now show as superscripts, numbered in note order like reading view. Hover over one to see the footnote; click it to jump to the footnote definition in Live Preview, or to the matching footnote at the bottom of the note in reading view.\n- Editing a table taller than the window could make the view jump to the bottom of the table (user feedback). The view now stays where it is when the cursor is moved out of the table, and only scrolls to the row you were going to."
 },
 {
  "version": "0.33.1",
  "date": "2026-12-01",
  "zh": "### 修复\n- 把带颜色的文字粘到另一段带颜色的文字里，会露出 `<span …>`（群友反馈）。荧光笔、下划线也会这样；加粗、斜体、高亮和删除线粘到同类格式里，粘进去的文字反而没有格式。现在格式一样就合并成一段，颜色不同就各自保留；高亮里面再粘高亮，颜色以外面的为准。\n- 以前已经套了两层的文字，现在也能正常显示，不用手动改。从里面复制时，不会再越套越多。\n- 选区从带格式的文字末尾开始、选到后面的普通文字时，不再多复制一个收尾标签。\n- 格子里的待办列表（`- [ ]`），复选框会往左偏，离边框太近，甚至贴在边框上（群友反馈）。现在和格子开头直接写的 `[ ]` 左对齐，和文字的间距也一样；文字换行后和第一行对齐。\n- 格子开头的 `[x]` 现在只划掉复选框旁边的那一行，不再连后面几行和下面的列表一起划掉（群友反馈）。第一行的加粗、颜色等格式延续到下一行时，也不会受影响。",
  "en": "### Fixed\n- Pasting colored text into other colored text showed `<span …>` (user feedback). Highlighter colors and underlines had the same problem, and bold, italic, highlighted or struck-through text lost its formatting when pasted into text with the same formatting. Text with the same formatting is now merged, and text in different colors keeps its own color. A highlight pasted inside another highlight takes the outer color.\n- Text that already had these extra tags now displays correctly, so you don't need to fix it by hand. Copying from it no longer adds more tags.\n- Copying from the very end of formatted text into the plain text after it no longer copies an extra closing tag.\n- Checkboxes in task lists (`- [ ]`) inside cells sat too far left and could touch the cell border (user feedback). They now line up with a `[ ]` typed directly at the start of a cell, with the same space before the text, and wrapped lines align with the first line.\n- A checked `[x]` at the start of a cell now crosses out only the line next to the checkbox, not the lines or lists below it (user feedback). Bold, color and other formatting that continues onto the next line isn't affected."
 },
 {
  "version": "0.33.0",
  "date": "2026-12-01",
  "zh": "### 新增\n- 普通引用（`>` 开头）里的表格，在编辑模式下也能显示和编辑了（群友反馈），多层引用和列表里的引用也一样。以前编辑模式只显示源码，这是 Obsidian 本身的限制。合并单元格、颜色、列宽等都能用；保存时，每行的 `>` 都会保留。阅读模式和导出也会显示这些效果。表格每行前面的 `>` 要写得一样，否则不处理；表格上面如果是引用里的文字，中间要空一行（写一个 `>`）。callout 里的表格仍由 Obsidian 显示。\n\n### 修复\n- 笔记从外面更新时（比如从别的设备同步过来，或被其他软件修改），如果表格只改了每行前面的缩进，编辑器里会还是旧内容，和文件不一致。\n- 给格子里的文字加格式时，如果选区的一头落在颜色、荧光笔等标签里，标签会被拆坏：原来的样式没了，`#ffd43b99` 这样的颜色代码还可能变成 Obsidian 的标签（群友反馈）。现在只给选中的文字加格式；只选了标签里的代码时，内容不变。清除格式也不会再拆坏标签；遇到原本就很乱、处理后会拆坏标签的格式，这次操作不会改动内容（随 gogoga Mind Map 同步）。",
  "en": "### Added\n- Tables in regular blockquotes (lines starting with `>`) now show as tables and can be edited in Live Preview (user feedback), including in nested blockquotes and blockquotes in lists. They used to show only as source text there, which is how Obsidian works on its own. Merged cells, colors, column widths and more all work, and every `>` is kept when the table is saved. Reading view and exports show them too. Every line of the table needs the same `>` prefix, or the table is left alone. If there is text above the table in the blockquote, put an empty line (a single `>`) between them. Obsidian still shows tables in callouts.\n\n### Fixed\n- When a note was updated from outside (for example, synced from another device or changed by another app) and only the indentation of a table's lines changed, the editor kept the old content and no longer matched the file.\n- If one end of the selection was inside a tag, such as a text color or highlight, formatting text in a cell broke the tag: the style was lost, and color codes such as `#ffd43b99` could become Obsidian tags (user feedback). Formatting now applies only to the selected text, and selecting only the code inside a tag changes nothing. Clearing formatting no longer breaks tags either. If the existing formatting is too tangled to change without breaking a tag, the cell is left as it is (synced from gogoga Mind Map)."
 },
 {
  "version": "0.32.2",
  "date": "2026-11-30",
  "zh": "### 修复\n- 笔记从外面更新后（比如从别的设备同步过来，或被其他软件、插件修改），如果光标正好在表格附近，接着改格子，内容可能会丢：表格里显示的是新内容，笔记里存的还是旧内容，也没有提示。原因是 Obsidian 自己的表格会在后台打开一个看不见的编辑框，拦下这次修改，之后又没能写进笔记。现在写入前会先把它关掉。\n- 按住 ⌘ / Ctrl，鼠标停在格子里的链接上时，会弹出两个叠在一起的预览。现在只弹一个，和 Obsidian 自己的表格一样：默认不用按 ⌘ / Ctrl，也可以在「页面预览」里改「预览模式」的设置。",
  "en": "### Fixed\n- Edits to a cell could be lost after the note was updated from outside (for example, synced from another device, or changed by another app or plugin) while the cursor was near the table: the table showed the new text, but the note still had the old text, with no warning. Obsidian's own table opened a hidden editor in the background, blocked the edit, then failed to write it to the note. That hidden editor is now closed before anything is written.\n- Holding ⌘ / Ctrl and hovering over a link in a cell opened two previews on top of each other. Only one opens now, as in Obsidian's own tables: by default you don't need to hold ⌘ / Ctrl, and you can change this for Reading view in the Page preview settings."
 },
 {
  "version": "0.32.1",
  "date": "2026-11-30",
  "zh": "### 修复\n- 编辑格子时输入 `[[#`，现在会列出当前笔记的标题；输入 `[[笔记#`，会列出那篇笔记的标题（#25）。继续打字可以筛选，↑↓ 选、回车插入。插入的链接和 Obsidian 在正文里补全的一样，标题里有看不见的字符时也能正常跳转。以前一打 `#`，补全列表就没了。\n- 链接还没写完时，输入空格和 `#`（比如 `[[笔记 #`），不再弹出标签列表。\n- 补全列表比较长时，用 ↑↓ 选，列表会跟着滚动。",
  "en": "### Fixed\n- Typing `[[#` while editing a cell now lists the current note's headings, and `[[note#` lists that note's headings (#25). Keep typing to filter, use ↑↓ to choose, and press Enter to insert. The links match the ones Obsidian inserts in the note text, so headings with invisible characters work too. Before, the list closed as soon as you typed `#`.\n- Typing a space and `#` in an unfinished link (such as `[[note #`) no longer opens the tag list.\n- When a suggestion list is long, it now scrolls as you move with ↑↓."
 },
 {
  "version": "0.32.0",
  "date": "2026-11-30",
  "zh": "### 修复\n- 格子开头、末尾的换行会丢（#13）：在末尾按 Shift+回车，退出编辑后换行就没了；文件里原来就有的 `<br>`，改同一张表的其他格子也会被删掉。现在首尾的换行都会存成 `<br>` 并显示出来，没改过的格子里的首尾换行也会保留。日期、数字、选项、加密等格子照旧去掉多余的换行，空格子里只输入换行还是空的。\n- 安卓手机、平板上开着「编辑格子时直接显示格式」时，编辑中点一下别处，光标挪不过去。现在点哪里光标就到哪里。\n- 双击图片看大图时，细长或很宽的图会缩得很小，也不能缩放。现在这类图先按能看清的大小显示，长图从顶部、宽图从左边看起，其他图片照旧完整显示。可以用滚轮或双指缩放、按住拖动，双击在完整显示和原始大小之间切换；点空白处、右上角的 × 或按 Esc 关闭，点图片不再关闭。",
  "en": "### Fixed\n- Line breaks at the start or end of a cell were lost (#13). A line break added at the end with Shift+Enter disappeared once you stopped editing, and an existing leading or trailing `<br>` was removed when you changed any other cell in the same table. These line breaks are now saved as `<br>` and shown, including those in cells you didn't change. Extra line breaks are still removed from date, number, option, encrypted and similar cells, and an empty cell where you only add line breaks stays empty.\n- On Android phones and tablets with \"Show formatting while editing a cell\" on, tapping elsewhere in the text while editing didn't move the cursor. It now goes where you tap.\n- When viewing an image large, long and narrow or very wide images shrank to almost nothing and couldn't be zoomed. They now open at a readable size, long ones from the top and wide ones from the left; other images still show in full. Zoom with the wheel or two fingers, drag to move, and double-click to switch between the whole image and its original size. Click empty space or the × in the top-right corner, or press Esc, to close; clicking the image no longer closes it."
 },
 {
  "version": "0.31.3",
  "date": "2026-11-29",
  "zh": "### 修复\n- 打开 Obsidian 的「严格换行」后，格子里用 Shift+回车分的行，退出编辑后会连成一行，实时预览和阅读视图都会（B 站反馈）。现在不管开没开这个设置都照常分行。只改显示，笔记内容不变。",
  "en": "### Fixed\n- With Obsidian's \"Strict line breaks\" setting on, lines in a cell (Shift+Enter) ran together into one line once you stopped editing, in both Live Preview and Reading view (reported on Bilibili). They now always show as separate lines. Only the display changes; your notes stay as they are."
 }
];
