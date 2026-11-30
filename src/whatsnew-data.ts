// 构建时由 scripts/gen-whatsnew.mjs 从 CHANGELOG 生成，别直接改
export const WHATS_NEW: { version: string; date: string; zh: string; en: string }[] = [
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
 },
 {
  "version": "0.31.2",
  "date": "2026-11-29",
  "zh": "### 修复\n- 编辑格子时（开着「编辑格子时直接显示格式」），在 `[[` 后面用输入法打字，上屏的字可能还是灰的，没变成链接色（B 站反馈）。现在输入法一上屏就刷新颜色。",
  "en": "### Fixed\n- While editing a cell (with \"Show formatting while editing a cell\" on), text typed with an input method (such as Chinese pinyin) right after `[[` could stay gray instead of turning the link color (reported on Bilibili). Its color is now refreshed as soon as the input method commits the text."
 },
 {
  "version": "0.31.1",
  "date": "2026-11-28",
  "zh": "### 改进\n- 开着「单击格子直接编辑」时，点一下格子，光标落在点的那个字旁边，不再总是跑到最后；想改中间的字点一下就行（B 站反馈）。双击进编辑还是放在最后。",
  "en": "### Changed\n- With \"Edit a cell with a single click\" on, the cursor now lands where you click instead of always at the end, so you can change text in the middle with one click (reported on Bilibili). Double-clicking still puts the cursor at the end."
 },
 {
  "version": "0.31.0",
  "date": "2026-11-28",
  "zh": "### 修复\n- 打开 Obsidian 的「从右到左」后，表格的操作是反的（#23）。表格从右往左排时，下面这些现在都按屏幕上的方向来：\n  - 方向键：按 ← 去屏幕左边那一格；编辑时光标到了一端再按方向键，跳到那一边的格子。\n  - 拖列宽：拖每一列左边那条线，往左拖变宽（以前改的是旁边那一列）。\n  - 行手柄在表格右边外面，整表菜单按钮在右上角，填充柄在选中格的左下角，加一列的按钮在左边。\n  - 冻结首列贴在右边；横向滚动时两边的渐隐、浮动的横向滚动条跟着表格走。\n  - 菜单里的「在左侧插入列」「左移一列」等按屏幕上的左右来做。\n  - 用鼠标、手指框选，拖填充柄，拖列换顺序，也都按从右往左算。",
  "en": "### Fixed\n- With Obsidian's \"Right-to-left (RTL)\" setting on, table interactions were reversed (#23). When a table is laid out right to left, these now follow the direction on screen:\n  - Arrow keys: ← moves to the cell on the left of the screen; while editing, an arrow key at that end of the text jumps to the cell on that side.\n  - Column widths: drag a column's left edge, and dragging left widens it (before, the neighboring column changed).\n  - The row handle sits outside the table's right edge, the table menu button at the top-right corner, the fill handle at the bottom-left of the selection, and the add-column button on the left.\n  - A frozen first column sticks to the right; the side fades and the floating horizontal scrollbar follow the table when it scrolls sideways.\n  - Menu items such as \"Insert column left\" and \"Move column left\" use left and right as seen on screen.\n  - Selecting cells with the mouse or a finger, dragging the fill handle and dragging columns to reorder them all work right to left."
 },
 {
  "version": "0.30.1",
  "date": "2026-11-28",
  "zh": "### 改进\n- 编辑格子时（开着「编辑格子时直接显示格式」），`[[笔记]]`、`[文字](网址)` 这些链接显示成链接色，`[[`、`]]` 变淡，和 Obsidian 编辑器里一样；正在打的 `[[…` 也是链接色（B 站反馈）。\n- 输入 `[[` 的补全里，名字差不多时笔记排在图片等附件前面，没打字时按最近修改排（B 站反馈）。\n\n### 修复\n- 编辑格子时选中文字再粘贴网址或本地文件路径，现在会变成 `[文字](网址)`，和 Obsidian 自带的表格一样（B 站反馈）。没选中文字时照常粘贴。\n- 宽表格铺到窗口右边时，可视区底部浮出的横向滚动条会盖住右下角的状态栏。现在滚动条抬到状态栏上面，状态栏照常能点（#21，感谢 @zlzhang96）。",
  "en": "### Changed\n- While editing a cell (with \"Show formatting while editing a cell\" on), links such as `[[note]]` and `[text](url)` are shown in the link color with faded `[[` and `]]`, like in Obsidian's editor, including a `[[…` you're still typing (reported on Bilibili).\n- In the `[[` suggestions, notes now come before images and other attachments with similar names, and with nothing typed yet they're listed by most recently modified (reported on Bilibili).\n\n### Fixed\n- Selecting text in a cell and pasting a URL or a local file path now turns it into `[text](url)`, as in Obsidian's own tables (reported on Bilibili). Without a selection it pastes as before.\n- When a wide table reached the right edge of the window, the floating horizontal scrollbar at the bottom of the view covered the status bar in the bottom-right corner. It now sits above the status bar, which stays clickable (#21, thanks @zlzhang96)."
 },
 {
  "version": "0.30.0",
  "date": "2026-11-27",
  "zh": "### 新增\n- 忘了主密码可以重新设置（群友反馈：忘了主密码，按提示怎么输都不对）。输入主密码的弹框里点「忘了主密码？」，或者用命令「忘记主密码，重新设置」（设置页也有这一行），不用输旧密码就能设一个新的。开始前会说明库里有几篇笔记、几段加密内容会再也解不开；确认后笔记一个字都不改，旧的加密内容原样留着，只是新主密码解不开。之后加密的内容都用新主密码。用了钥匙串的，记得把钥匙串里存的也改成新密码。\n\n### 修复\n- 换了设备、重装插件后插件设置没同步过来时，在一张还没加密过的表里加密一列，会弹「设置主密码」，输了别的密码就和原来加密的内容对不上了。现在会先找库里已有的加密内容，有的话弹「输入主密码」，要输原来的主密码（能解开库里已有内容的密码）才行。",
  "en": "### Added\n- You can now set a new master password if you forgot the old one (reported in the user group: a forgotten master password and no way past the prompt). Click \"Forgot the master password?\" in the password prompt, or run \"Forgot master password, set a new one\" (also in settings), to set a new one without entering the old one. Before anything changes it tells you how many encrypted items in how many notes will no longer open. Your notes aren't modified: the old encrypted text stays as it is, the new password just can't open it. Everything you encrypt afterwards uses the new password. If you use the keychain, update the saved password there too.\n\n### Fixed\n- On a new device, or after reinstalling the plugin without its settings, encrypting a column in a table with no encrypted cells asked you to set a master password, so a different password there wouldn't match what you had already encrypted. It now looks for existing encrypted content in the vault first and, if there is any, asks for your master password instead (one that opens that content)."
 }
];
