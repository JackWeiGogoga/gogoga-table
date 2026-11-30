// 构建时由 scripts/gen-whatsnew.mjs 从 CHANGELOG 生成，别直接改
export const WHATS_NEW: { version: string; date: string; zh: string; en: string }[] = [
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
 },
 {
  "version": "0.29.0",
  "date": "2026-11-26",
  "zh": "### 改进\n- 表格菜单里不能用的项不再只是灰着、不说原因（B 站反馈，以为是收费版才能用）。没东西可清的「所有列恢复自动宽度」「清除所有颜色」「自动列宽」「清空内容」「不合计」不再出现，等设过列宽、上过色、写过字、设过合计才有；「增加缩进」「减少缩进」只显示能用的那个。条件不直观的（表头行数、折叠表格、合并单元格、排序、复制表头行、多选时加勾选框）还是灰的，但鼠标停上去会说明原因，点一下也会弹提示，手机上同样能看到。\n- 「更新内容」窗口底部加了一行支持说明和「请我喝杯咖啡」按钮（打开爱发电），旁边「好的」关窗。只在这个窗口里出现，不另外弹。\n\n### 修复\n- 用模板新建笔记（Templater、首页看板、日记插件）时，诊断会误报「内容一次少了三成以上」：模板里的 `<% … %>` 换成日期、链接后变短了。现在模板展开不算删减；同时真删掉了正文的照样会提示。",
  "en": "### Changed\n- Menu items that can't be used no longer just sit there greyed out without a reason (reported on Bilibili: a user thought they were paid features). \"Auto width for all columns\", \"Clear all colors\", \"Auto width\", \"Clear contents\" and \"No total\" only appear when there's something to reset or clear; of \"Indent\" and \"Outdent\" only the one that applies is shown. Items whose conditions aren't obvious (header rows, fold table, merge cells, sort, duplicate the header row, checkbox with several cells selected) are still greyed out, but hovering shows why and clicking shows a notice, so it works on phones too.\n- The \"What's new\" window now ends with a short note and a \"Buy me a coffee\" button (opens afdian), next to \"Got it\" to close it. It only appears in that window, never as a separate popup.\n\n### Fixed\n- Creating a note from a template (Templater, a home dashboard, a daily-notes plugin) could trigger a false diagnostics warning that the note lost over 30% of its content, because `<% … %>` was replaced with shorter dates and links. Template expansion no longer counts as a loss; if real text disappears at the same time it still warns."
 },
 {
  "version": "0.28.0",
  "date": "2026-11-25",
  "zh": "### 新增\n- 诊断记录（只在电脑端，设置 →「诊断」）：笔记突然变空、被大量删减或疑似被拼坏时，自动在本机保存变化前后的副本和最近的读写事件，看起来不是你自己改的会弹提示，可以一键恢复为新笔记。平时只在内存里记事件，不含笔记内容；全部存在库外的 Obsidian 应用数据目录，不上传、不被 git 或网盘同步。表格写回也会记一笔（只记改了几处，不记内容）。另有「详细诊断」和「导出诊断包」，方便把问题发给开发者排查（群友反馈笔记被写坏、清空）。\n- 更新后提示更新内容：插件更新后右下角提示一下更新到了哪个版本，点「查看更新内容」看这次改了什么；隔了几版才打开也只提示一次，列出这期间的全部版本。不想看可以在设置里关掉，命令面板的「查看更新内容」随时能看。",
  "en": "### Added\n- Diagnostics (desktop only, Settings → \"Diagnostics\"): if a note suddenly becomes empty, loses a large part or looks garbled, copies from before and after plus recent read/write events are saved on this computer; if it doesn't look like your own edit, a notice offers to restore it as a new note. Day to day only events are kept in memory, never note content; everything stays in Obsidian's app data folder outside the vault, never uploaded and untouched by git or cloud sync. Table write-backs are noted too (how many changes, not the content). \"Detailed diagnostics\" and \"Export diagnostics\" help send a problem to the developer (reports of notes being garbled or emptied).\n- What's new after updating: after the plugin updates, a notice in the bottom right says which version it is now; click \"What's new\" to see what changed. If you skipped a few versions it shows once, listing all of them. Turn it off in settings, or run \"Show what's new\" from the command palette any time."
 },
 {
  "version": "0.27.1",
  "date": "2026-11-24",
  "zh": "### 修复\n- 用 Minimal 主题并关掉「表格样式优先于主题」时，竖着合并格子后，后面一列有几行多缩进一截、对不齐（群友反馈）。Minimal 给每行第一个格子去掉了左内边距，被合并盖住的那几行，第一个格子成了第二列。现在格子的内边距不受主题影响。\n- 选中格子后点表格外面或按 Esc，原选区右下角的填充小方块不消失；现在跟着选区一起收起。\n- 手机、平板上拖表格的把手和调整大小的横条时，不会再被 Obsidian 打开侧栏的滑动手势抢走。",
  "en": "### Fixed\n- With the Minimal theme and \"Table style over theme\" turned off, merging cells down a column made some rows of the next column indented further, so the column didn't line up (feedback from the user group). Minimal removes the left padding of each row's first cell, and in the rows under a merged cell the first cell is the second column. Cell padding is no longer affected by the theme.\n- After selecting cells, clicking outside the table or pressing Esc left the small fill handle at the bottom right of the old selection; it now goes away with the selection.\n- On phones and tablets, dragging the table's handles and resize bar can no longer be taken over by Obsidian's swipe gesture that opens the sidebar."
 }
];
