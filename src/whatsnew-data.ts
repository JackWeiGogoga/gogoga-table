// 构建时由 scripts/gen-whatsnew.mjs 从 CHANGELOG 生成，别直接改
export const WHATS_NEW: { version: string; date: string; zh: string; en: string }[] = [
 {
  "version": "0.50.2",
  "date": "2026-12-12",
  "zh": "### 修复\n- 格子里一整行只有 `#`、`-`、`*`、`+`、`>`、`1.`、`---` 这类符号时显示不出来（成了空标题、只剩圆点的列表、空引用或分隔线）：现在和 Obsidian 自己的表格一样原样显示。只改显示，笔记里不加转义。",
  "en": "### Fixed\n- A cell line holding only `#`, `-`, `*`, `+`, `>`, `1.`, `---` and the like showed up blank (an empty heading, a bare bullet, an empty quote or a rule). It now shows the characters as typed, like Obsidian's own tables. Display only; nothing is escaped in your notes."
 },
 {
  "version": "0.50.1",
  "date": "2026-12-12",
  "zh": "### 修复\n- 窄屏上「列宽按比例缩放」把日期列压得比日期还窄，日期伸进右边的格子（手机竖屏最明显）：日期这类不换行的列现在至少留够放下内容的宽度，其余列再按比例分。",
  "en": "### Fixed\n- On narrow screens, \"Scale column widths to fit\" squeezed date columns narrower than the dates, so the dates ran into the next cell (most visible on phones in portrait). Columns that don't wrap, like dates, now keep enough width for their content; the other columns share the rest proportionally."
 },
 {
  "version": "0.50.0",
  "date": "2026-12-11",
  "zh": "### 改进\n- 粘贴带图片、带合并单元格的表格（GitHub #36）：从 Excel、飞书、网页复制的表格，图片不再丢——网上的图写成 `![](网址)`，嵌在网页里或电脑上的图存成附件（装了 gogoga Image 时按它的命名和压缩设置存）；原表里合并的单元格贴过来也是合并的。粘进已有表格、在正文里粘成新表格都一样。",
  "en": "### Improved\n- Pasting tables with images and merged cells (GitHub #36): tables copied from Excel, Feishu or web pages keep their images — web images become `![](url)`, and images embedded in the page or stored on your computer are saved as attachments (using gogoga Image's naming and compression when it is installed). Merged cells in the source stay merged. Works both when pasting into a table and when pasting a new table into a note."
 },
 {
  "version": "0.49.0",
  "date": "2026-12-11",
  "zh": "### 新增\n- 表格里也能用「插入脚注」了（GitHub #27）：选中格子后执行这条命令（命令面板、你设的快捷键、手机工具栏都行），`[^1]` 插进这一格——正在编辑就插在光标处，否则插在上次编辑时光标停的位置。脚注定义自动补在笔记最后，并弹出脚注浮窗，直接接着写定义，和正文里一样。\n\n### 改进\n- 表格里的脚注悬停时，弹出的是 Obsidian 自己的脚注浮窗（GitHub #27）：字号和正文脚注一样偏小，点进去就能直接改脚注定义，编辑和阅读视图都可以。行内脚注 `^[…]` 仍是只看的浮窗，字号也改成一样。\n\n### 修复\n- 导出 PDF 后，表格里的脚注能跳到文末的脚注，文末的 ↩ 也能跳回表格（GitHub #27）。以前只有正文里的脚注能互相跳。",
  "en": "### Added\n- \"Insert footnote\" now works inside tables (GitHub #27): with a cell selected, run the command (command palette, your hotkey, or the mobile toolbar) and `[^1]` goes into the cell — at the cursor while editing, otherwise where the cursor was when you stopped editing. The definition is added at the end of the note and the footnote popup opens so you can type it right away, just like in the note body.\n\n### Changed\n- Hovering a footnote in a table now opens Obsidian's own footnote popup (GitHub #27): the text is the same smaller size, and you can click into it to edit the footnote's definition, in both editing and reading view. Inline footnotes `^[…]` keep the read-only popup, now at the same size.\n\n### Fixed\n- In PDFs exported from a note, footnotes in tables now link to the footnote at the end, and its ↩ links back to the table (GitHub #27). Previously only footnotes in the note body linked both ways."
 },
 {
  "version": "0.48.0",
  "date": "2026-12-11",
  "zh": "### 新增\n- 格子编辑的格式栏加上 H 按钮（Markdown 高亮 `==文字==`），和脑图、正文编辑一样。\n- 看大图能切换：表格里有几张图时，按 ← / →、点两边的箭头或左右滑，切到上一张、下一张，右下角显示「3 / 7」。",
  "en": "### Added\n- The format bar for editing cells now has an H button (Markdown highlight `==text==`), the same as in mind maps and the note editor.\n- The image viewer can switch images: when the table has several images, press ← / →, click the arrows on either side or swipe to go to the previous or next one. The bottom right shows \"3 / 7\"."
 },
 {
  "version": "0.47.0",
  "date": "2026-12-10",
  "zh": "### 新增\n- 单个格子也能设左右对齐：右键格子（或拖选一片）点左对齐、居中、右对齐，只改选中的格子，比如表格第一行的标题居中、下面的项目照旧靠左。合并的格子一样能设。列菜单里的对齐照旧改整列，同时把这一列单独设过的格子一起改过来。别的软件打开笔记时，看到的还是整列的对齐。",
  "en": "### Added\n- Left/center/right alignment for individual cells: right-click a cell (or a selected range) and pick an alignment to change just those cells, e.g. a centered title row above left-aligned items. Works on merged cells too. The column menu still aligns the whole column, and now also resets cells in that column that had their own alignment. Other apps still show the column alignment."
 },
 {
  "version": "0.46.0",
  "date": "2026-12-10",
  "zh": "### 新增\n- 表格四边加行、加列的「+」可以分别关掉（群友反馈：表格下面那条加号空隙大，总是误点）：设置里「加行、加列的『+』」一行有上、下、左、右四个按钮，亮着的那边显示，点一下切换；比如只关「下」，点表格下面就不会再加出一行。关掉的那边还能用行列菜单加行、加列，或者在最后一格按 Tab 加一行。默认都开，和以前一样。\n\n### 修复\n- 调列宽、行高的线太灵敏（GitHub #35）：鼠标在表格里随便划过就一路闪。现在线要在边线上停一下才淡入，划过去不再闪；光标照样马上变、按下就能拖。调行高改为只在首列（横着滚过就是看得见的第一列）的行边线上拖，表格中间上下划过不会再出横线；调列宽照旧在整张表的列边线上都能拖。\n- iPhone 上编辑横着滚过的表格时，整篇笔记往左偏一截、标题被切掉。原因是选中那一列的列手柄、调列宽的圆点在列滚出可视区时还画在笔记右边外面，把笔记撑宽了；现在列手柄放在这一列看得见的那段中间，圆点滚出去时先藏起来。\n- 手机、平板上也能调行高了：点一格后，这一格的下边线中间出现一个圆点把手，手指按住上下拖改这一行的高度（选着整几行时一起改），点两下恢复自动。之前触屏上没有「鼠标移到下边线」，行高没法调（iPhone 真机上测出来的）。",
  "en": "### Added\n- The + buttons for adding rows and columns can be turned off edge by edge (user feedback: the + strip under a table was easy to click by accident). The setting \"+ buttons for adding rows and columns\" has Top, Bottom, Left and Right buttons in one row — highlighted edges show them, click to switch; turn off just Bottom and clicking under a table no longer adds a row. You can still add rows and columns from the row and column menus, or press Tab in the last cell to add a row. All on by default, as before.\n\n### Fixed\n- The lines for resizing columns and rows were too eager (GitHub #35): just moving the mouse across a table made them flash on every border it crossed. A line now fades in only after the pointer rests on the border for a moment, so passing over it no longer flashes; the cursor still changes at once and you can drag right away. Row height is now dragged from the row borders in the first column (the first visible column after scrolling sideways), so moving up and down through the middle of a table no longer shows row lines; column widths can still be dragged from any column border.\n- On iPhone, editing a table that was scrolled sideways shifted the whole note left and cut off its title. The selected column's handle and the round column-width handle were still drawn past the note's right edge after the column scrolled out of view, widening the note. The column handle now sits in the middle of the column's visible part, and the width handle hides while its edge is out of view.\n- Row height can now be changed on phones and tablets: tap a cell and a round handle appears in the middle of its bottom edge; drag it up or down to set the row's height (all selected rows when whole rows are selected), and tap it twice to go back to automatic. Touch screens had no way to reach a row's bottom edge before."
 },
 {
  "version": "0.45.0",
  "date": "2026-12-10",
  "zh": "### 新增\n- 选中格子显示统计（小红书用户反馈）：选中几格（比如某一列的第 1～4 行，再选第 4～7 行），表格下面出一条，显示这几格的求和、平均、计数、最小、最大，点数字就复制。只是显示，不改笔记；要把整列合计留在表格里，照旧用合计行。表格比屏幕还长时，这条贴在可视区底边。\n- 冻结多列（B 站用户反馈）：列菜单里「冻结到这一列」，左右滚动时这一列和它左边的列都固定不动；「取消冻结列」去掉。不用再先开「第一列作为标题列」。跨出冻结范围的合并格照常滚动；最后一列不能冻结，要留一列能滚。\n- 拖动调行高（B 站用户反馈）：鼠标移到一行的下边线上拖动。放不下的字藏起来，编辑这一格时照常显示全部。双击下边线或行菜单「恢复自动行高」恢复自动。选着整几行时拖其中一行，这几行一起改。\n- 列菜单「文字过长时截断（…）」：这一列每格只显示一行，太长的末尾显示「…」，不再换行；编辑时照常显示全部文字。\n- 冻结列、行高、截断都存在表格下面那行注释里，没装插件时还是普通的 Markdown 表格。",
  "en": "### Added\n- Stats for selected cells (Xiaohongshu feedback): select a few cells — for example rows 1–4 of a column, then rows 4–7 — and a small bar under the table shows their sum, average, count, minimum and maximum. Click a number to copy it. It only displays the numbers and never changes the note; the total row is still the way to keep a whole-column total in the table. When the table is taller than the screen, the bar stays at the bottom edge of the view.\n- Freeze several columns (Bilibili feedback): \"Freeze up to this column\" in a column's menu keeps that column and every column to its left in place when you scroll sideways; \"Unfreeze columns\" turns it off. It no longer needs \"First column as header\". Merged cells that reach past the frozen columns scroll as usual, and the last column can't be frozen so something is left to scroll.\n- Row height (Bilibili feedback): move the mouse onto the bottom border of a row and drag it. Text that doesn't fit is hidden, and the whole cell shows again while you edit it. Double-click the border, or use \"Auto row height\" in the row menu, to go back to automatic height. With whole rows selected, dragging one of them sets the height of all of them.\n- \"Truncate long text (…)\" in a column's menu shows each cell of that column on one line and ends long text with \"…\" instead of wrapping. Editing a cell still shows all of its text.\n- Frozen columns, row heights and truncation are stored in the comment below the table, so without the plugin it is still a plain Markdown table."
 },
 {
  "version": "0.44.1",
  "date": "2026-12-09",
  "zh": "### 修复\n- 在别处用双链引用表格（`[[#^…]]`）以后，这张表的合并单元格、颜色、表标题表注都不显示了（B 站用户反馈）：Obsidian 把块标识插在表格和插件的注释中间，插件就认不出注释了。现在照样认，块标识原样留着，引用也能用。\n- 用 `![[笔记#^…]]` 把表格嵌进别的笔记时，嵌入里的表格没有合并和颜色；关掉「阅读视图里表格只读」后在嵌入里改表格，还会把原表的合并丢掉。现在嵌入里显示和原笔记一样，改了写回原笔记也带着这些设置。",
  "en": "### Fixed\n- After another paragraph links to a table with `[[#^…]]`, the table lost its merged cells, colors, title and note (Bilibili feedback): Obsidian puts the block id between the table and the plugin's comment, and the comment was no longer recognized. It is now, and the block id stays as it is, so the link keeps working.\n- A table embedded in another note with `![[note#^…]]` showed without its merged cells and colors, and with \"Read-only tables in Reading view\" turned off, editing it there dropped the original table's merges. The embed now looks like the original, and edits are written back with its settings."
 },
 {
  "version": "0.44.0",
  "date": "2026-12-09",
  "zh": "### 新增\n- 卡片视图（[#33](https://github.com/JackWeiGogoga/gogoga-table/issues/33)）：表格的每一行画成一张卡片，列很多、很长的表格方便快速浏览。整表菜单顶上那排图标里点「卡片视图」进入，卡片右上角的按钮可以搜索、改卡片设置、切回表格。\n  - 第一列当标题，后面默认显示 3 列，空的不显示；在「卡片设置」里勾选要显示的列。图片列自动当封面，也可以换一列或者不要封面。\n  - 卡片按面板宽度自动排，一行几张随宽度变；卡片最小宽度可以选 180、240、320，也可以自己填。\n  - 有上下合并格子的列（比如按组合并的第一列）不在卡片里显示；合计行不出卡片。\n  - 卡片只能看，要改的话切回表格。阅读视图、导出 PDF 里也显示成卡片；在阅读视图里切到表格只影响当前页面，不改笔记。\n  - 设置存在表格下面那行注释里（`\"view\":\"card\"`），没装插件时还是普通表格。",
  "en": "### Added\n- Card view ([#33](https://github.com/JackWeiGogoga/gogoga-table/issues/33)): each row of the table becomes a card, so long tables with many columns are easier to skim. Turn it on with \"Card view\" in the row of icons at the top of the table menu; the buttons at the top right of the cards let you search, change card settings and switch back to the table.\n  - The first column is the card title, followed by the next 3 columns by default; empty values are left out. Pick the columns to show under \"Card settings\". An image column becomes the cover automatically, and you can choose another column or no cover.\n  - Cards fill the width of the pane, and the number per row follows the width. The minimum card width can be 180, 240 or 320 px, or any value you enter.\n  - Columns with vertically merged cells (such as a first column merged into groups) are left off the cards, and so is the total row.\n  - Cards are read-only; switch back to the table to edit. Reading view and PDF export show cards too. Switching to the table in reading view only affects that view and leaves the note unchanged.\n  - The setting is stored in the comment below the table (`\"view\":\"card\"`), so without the plugin the table looks like a normal table."
 }
];
