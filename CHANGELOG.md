# Changelog

All notable changes to gogoga Table are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/). 中文版见 [CHANGELOG.zh-CN.md](CHANGELOG.zh-CN.md).

## [Unreleased]

### Changed
- The gap below tables is about 12 pixels smaller, so the text that follows sits closer. The add-row button keeps its size, and nothing changes on mobile.

### Fixed
- With "Hide the blank line above tables" on, the add-row button above a table covered the line of text before it. The + buttons on all four sides now sit equally close to the table and stay clear of the text.
- With a table note right below the table and a cell in the last row selected, clicking the add-row button could hit the fill handle instead and add nothing.
- While editing a cell, the tags `<strong>`, `<b>`, `<em>`, `<i>`, `<del>`, `<s>` and `<ins>` no longer show; the text appears as bold, italic, strikethrough or underlined instead. Select the text and apply the same format again to remove it. The note's text isn't changed.

## [0.69.1] - 2026-12-31

### Fixed
- When a table sits at the very top of a note, `⌘A` / `Ctrl+A` selects all the text below it again (0.69.0 only selected up to the cursor), and `⌘↑` moves to the first line below the table instead of doing nothing.
- Pressing `⌘B` (or italic, strikethrough, highlight) on a selected cell that already has a few bold parts, such as `**A** and **B**`, now makes the whole cell bold and the next press removes it, instead of piling up more asterisks each time.
- If the same table changes elsewhere (sync, another app) while you are editing a cell, saving the cell now merges just that cell into the latest table instead of overwriting the other changes. If that very cell changed too, both versions are kept in it with a notice; if its row or column is gone, nothing is overwritten and your text is copied to the clipboard.
- Text still being typed in a cell is no longer lost when the table is taken away before it is saved: switching to reading view (`⌘E`) or source mode, opening another note, closing the tab, or scrolling far away writes it back to the note it belongs to.
- Tables written without outer pipes no longer fall apart when the first cell of a row is cleared, an empty column is added at either end, or only one column is left: the rows that need outer pipes get them, other rows stay as they were.
- In tables without a header, formulas keep pointing at the same columns after inserting, deleting, moving, or duplicating columns. If a referenced column is deleted, the formula is removed and the calculated numbers stay.
- Deleting a header row no longer empties formula columns: formulas follow the new column names, or are removed with their numbers kept when the new names can't be referenced.
- Running "Insert footnote" on a formula or encrypted cell now shows why it can't be done, instead of inserting the footnote into the text outside the table.

## [0.69.0] - 2026-12-30

### Improved
- **Format bar when selecting text in a cell** is now enabled by default for new setups: selecting part of the text while editing a cell automatically shows the floating format bar for coloring, highlighting, or formatting just the selected text. Existing saved settings that have it turned off are preserved and can be toggled in plugin settings at any time.
- Single-header tables without a total row can now be deleted down to a header-only table (#45): delete the last data row to keep just the header, or delete the header row to promote the remaining data row as the header. The table always keeps at least one row; multi-row headers and tables with a total row keep requiring at least one data row (deleting the total row itself still removes totals), multi-row deletion now validates atomically without silently skipping rows, copying and pasting a header-only table preserves its metadata comment, and deleting down to one row clears any leftover fold flag.
- Selecting text while editing a cell and pasting a wikilink without an alias (such as `[[Note]]`) now wraps the selected text as its alias (`[[Note|text]]`, or `[[Note]]` when it matches the target), matching how pasting a URL works.

### Fixed
- Fixed an issue in Live Preview where pressing `↑` on the line right below a table (or `↓` right above a table) could get stuck or bounce back below the table (#44). The cursor now moves cleanly across the table block (and any adjacent hidden comment line or consecutive tables) while preserving column offset and blockquote/callout prefixes, without interfering with wrapped lines, folded sections, or open suggestion menus.

## [0.68.0] - 2026-12-28

### Improved
- Table note font size now scales with the table's base text size (table theme size × whole-table text size or global default text size) at 87.5%, keeping notes strictly smaller than table text across Live Preview, Reading view, and PDF export without being affected by per-cell text sizes. Multi-line hanging indents (for notes starting with `注:` / `Note:`) also re-measure cleanly when the text size changes.

## [0.67.2] - 2026-12-28

### Fixed
- Fixed an issue where clicking plugin-rendered internal links without an `href` (such as Tasks backlinks) inside table cells or card view was intercepted and redirected back to the current note instead of navigating; regular wikilinks and in-note anchors continue to open as expected.

## [0.67.1] - 2026-12-28

### Fixed
- Fixed an issue where fullscreen tables could be covered by Obsidian 1.16+ UI: mobile native top and bottom bars now hide automatically, active editors blur to dismiss the soft keyboard and toolbar, sidebar edge-swipe gestures are suppressed, and the fullscreen header and close button stay clear of status bars, screen cutouts, and window overlay controls.

## [0.67.0] - 2026-12-28

### Improved
- Support 4 or more header rows: the **Header rows** row in the table menu now offers `0`–`5` (and shows the current count when a table has more than 5), and comments accept any integer `head >= 2` (or `0` for no header) while leaving at least one data row. Inserting rows inside a 5-row header now preserves the header count and merges cleanly instead of reverting to 1 on reload.

## [0.66.0] - 2026-12-27

### Added
- Move multiple selected rows together (#41): after selecting consecutive data rows, drag the row handle of any selected row up or down to reorder the whole block at once (works with mouse and touch). Cell styles, row heights, and merged cells inside the selection move with their rows, the multi-row selection stays intact after dropping, and the whole move can be undone or redone in one step.

### Fixed
- Fixed row-drag boundaries for tables with multi-row headers or a total row so header and total rows cannot be dragged or crossed, and protected active row search and vertical merges that cross the selection boundary with a notice (dropping over other vertical merges snaps cleanly to their outer edge).

## [0.65.0] - 2026-12-27

### Added
- Added a **Show top-right full-screen button** setting (on by default, #42): turn it off to hide the top-right full-screen button on tables (on both desktop and mobile) while keeping **View full screen** in the top-left table menu. Display only — nothing is written to your notes.

### Fixed
- Formula columns and total row cells now preserve outer inline formatting (such as bold via `Ctrl/⌘B`, #43).
- Adapted to newer Obsidian versions (1.16+) so running **Insert footnote** inside a table inserts the footnote in the cell instead of outside the table in the note body.

## [0.64.3] - 2026-12-24

### Fixed
- Fixed an issue where opening or reopening a note that starts on the first line with a single table taller than the viewport jumped straight to the lower part of the table instead of staying at the note title. Both tall and wide tables now open cleanly at the top without unwanted vertical or horizontal scrolling.

## [0.64.2] - 2026-12-24

### Fixed
- Fixed an issue where sticky table headers overlapped the top navigation buttons on mobile when floating navigation (or auto-hide fixed navigation) was enabled, for both wide and narrow tables in Live Preview and Reading view.
- Fixed an issue where image viewer buttons could be covered by Obsidian 1.16+ UI: native top and bottom bars now hide automatically on mobile when native interface is enabled, close and rotate buttons clear the titlebar and window controls on Windows and Linux, and zoom/double-click positioning stays aligned when offset below the titlebar.

## [0.64.1] - 2026-12-23

### Fixed
- Fixed an issue where sticky table headers on wide tables could fail to stick or sit behind the status bar when scrolling vertically on mobile, while keeping frozen columns working in both Live Preview and Reading view.

## [0.64.0] - 2026-12-23

### Added
- Export tables to CSV: choose **Export as CSV** from the table menu or run **Export table as CSV** from the command palette to save a UTF-8 BOM `.csv` file next to the note (numbered automatically if the name already exists; works on desktop and mobile). All rows and columns are exported with displayed values for merged, formula and total cells, while encrypted cells are exported as `••••••` without exposing plaintext.
- Added **Sticky table header** (on by default) and **Freeze first column by default** (off by default) display settings. Nothing is written to your notes, and per-table freeze settings take priority.

### Improved
- On phones and tablets, long-pressing a link in a cell now opens the cell menu (with **Edit cell** at the top) and lets you drag to select multiple cells, without opening the link or the system link menu. A short tap still opens the link as before.

### Fixed
- Tapping a column or row handle on touch screens no longer triggers a command in the newly opened menu during the same tap, and the menu opens clear of the handle.
- Fixed an issue where dragging column borders could not narrow columns in tables with manually resized rows (including tables with multiple images and the first column). Images still scale down proportionally, automatic widths stay intact until resized, and Live Preview matches Reading view.

## [0.63.0] - 2026-12-22

### Improved
- When you make a row shorter, images in its cells scale down proportionally to show the whole image. The column width, image links and embed width settings stay unchanged.
- Cells now display text colors from `<font color>` and `<font style>` as read-only formatting. The original Markdown stays intact, and color codes no longer appear as tags.

### Fixed
- After a plugin update or reload while the app was running, the recovery prompt could fail to appear if another app emptied a note.

## [0.62.0] - 2026-12-21

### Added
- In Live Preview or Source mode, right-click in a note and choose **Insert table**. Pick the number of rows and columns from the grid.
- Open **Visible columns** from the table menu to choose which columns to show or restore all columns. The hidden column markers are shown by default. You can turn them off in the plugin settings and restore columns from the checklist.

### Improved
- The column menu puts all five totals in one row, with tooltips and keyboard controls. An icon to clear the total appears when the column has one.
- The default table width setting explains how to adjust column proportions with the dividers and how to exit fill mode with the outer width handle.

## [0.61.1] - 2026-12-19

### Fixed
- Table body rows stay visible on older Android WebViews, including WebView 87 (#39).

## [0.61.0] - 2026-12-17

### Added
- Rotate an image while viewing it large (gogoga-image#16): a new button to the left of the close button turns it 90° clockwise per click, and you can still zoom and drag it afterwards. This only affects the current view: the image file isn't changed, and the rotation resets when you switch images or close the viewer.

### Improved
- Status columns: clicking an option in the dropdown now saves it and finishes editing right away, with the cell still selected, just like clicking a day in a date column. Choosing with the keyboard works as before (Enter picks, Enter again finishes), and multi-select columns still stay open so you can keep picking.
- Options in the dropdown are highlighted as you move the mouse over them.
- Viewing images large on phones and tablets (gogoga-image#16): the previous / next arrows are now at the bottom, on either side of "3 / 7", so they no longer sit on top of the image, and the image stays clear of that strip. If you were typing when you opened the image, the keyboard and editing toolbar are put away first so they don't cover the arrows.
- Pressing a button in the image viewer and releasing outside it no longer closes the viewer.

### Fixed
- With "Show formatting while editing a cell" on, choosing an option in a status column (group chat feedback) made the dropdown pop up again with the first option highlighted, so pressing Enter replaced your choice with the first option. The dropdown now stays closed and your choice is saved.
- Status columns: pressing Enter or Tab right after starting to edit a cell that already had a value replaced it with the first option in the dropdown, and so did typing an option's full name and pressing Enter. The dropdown now starts on the cell's current value, so it stays as it is unless you pick another one.

## [0.60.0] - 2026-12-17

### Improved
- Table notes that start with "注:", "注：" or "Note:" and run over several lines now hang-indent (Bilibili feedback): the second line onward, and any wrapped part of the first line, starts under the text after "Note:" instead of under "Note:" itself. Works in live preview and reading view, with centered tables too. One-line notes, and notes that don't start this way, look the same as before.

## [0.59.1] - 2026-12-17

### Improved
- Big tables open faster in reading view: a 1000 × 20 table no longer makes the page re-lay itself out four extra times right after it's drawn, so it settles about 0.3 seconds sooner. Scrolling and window resizes also skip some of that work.

### Fixed
- After renaming or moving a note, its tables kept using the old name (group chat feedback): the full-screen view showed the old title (such as "Untitled"), footnotes in cells stopped showing as superscripts and didn't jump when clicked, and in an editable reading view, edits to cells weren't saved to the note. Tables now follow the note's current name.

## [0.59.0] - 2026-12-16

### Added
- Hide columns (group chat feedback): **Hide this column** in the column menu, or right-click a selection that spans several columns and choose **Hide these columns**. Hidden columns aren't drawn and the columns on either side sit together; a small mark on that header border shows them again with one click, and the table menu gets **Show all columns** while any are hidden. Only the display changes: the cells stay in the note, and formulas and totals still count them. Arrow keys, Tab, selections, paste and fill skip hidden columns. Older versions, and Obsidian without the plugin, show every column.
- Click an image in card view to open it large (#38): cover and field images both work, left/right steps through them in card order, and it works read-only and on touch.

### Improved
- In a read-only table (reading view is read-only by default), a single click on an image in a cell opens it large, and you can step through the table's images; Obsidian's own image zoom no longer opens instead. Images inside links still follow the link; editable tables keep click to select and double-click to view. Stepping through images only includes images in cells you can see.

### Changed
- A note on 0.58.0: tables you set to **Fit** before updating don't follow the page width yet. Choose **Fit** once more (under Widths in the table menu) and they'll grow and shrink with the page from then on.

## [0.58.0] - 2026-12-16

### Improved
- Tables set to **Fit** (under Widths in the table menu) now keep filling the page when it gets wider or narrower (group chat feedback): on a bigger screen, or when you open or close the sidebars, the columns grow or shrink together instead of staying at their old pixel widths. The table remembers this in its comment (`"fit":1`); the pixel widths are still saved, so older versions and other devices show it as before. Tables you haven't set to Fit are unchanged.
- Dragging a column border in a Fit table keeps the table filling the page: only the two columns next to the border change. Dragging the rightmost border sets the table's own width and turns Fit off. Double-clicking a border fits that column to its content and the other columns share the rest; **Set column width…** keeps the total width the same too.
- Choosing **Auto** or **Even** widths, or locking column widths, turns Fit off. With **Tables fill the page width** on in settings, dragging a column in a table that has no widths yet also keeps it filling the page.

## [0.57.0] - 2026-12-16

### Fixed
- You couldn't add text above a table on the first line of a note: pressing ↑ in the header row now adds a line above the table and puts the cursor there.

### Improved
- Deleting a table is easier: press Backspace at the start of the line below a table (or Delete at the end of the line above) to select the whole table, shown with a red frame; press it again to delete the table (⌘Z undoes). This used to join that line into the table and break it. With all cells selected, Backspace first clears them; pressing it again on an empty table deletes it.

## [0.56.0] - 2026-12-15

### Added
- **None** style (suggested on Bilibili, for side-by-side layouts): no lines at all; the header stays bold and tinted, and zebra stripes still work. On an editable table, faint dashed lines appear while you hover or edit, without the table shifting; reading view and PDF export show no lines. Pick it in the table menu or under **Style** in settings.

### Changed
- The table menu is tidier: style, row spacing, text size, align, column widths and header rows are each one row of buttons with their names lined up on the left, so the menu is shorter. Zebra stripes, fold, header column, freeze and lock widths sit together as checked items.
- Styles renamed: Grid (was Default), Minimal, 3-line, None, Theme (was Follow theme), each with a short hint on hover. Existing tables are unchanged.
- No more "Follow settings" under style and row spacing: the button chosen in settings has a small dot; pick it and the table follows settings, pick another to set this table on its own.
- Column widths are now a choice of Auto (no widths set, sized by content), Even and Fit, with the current one highlighted; none is lit after you drag a column yourself. **Lock column widths** moved to the toggles.

### Fixed
- Menu buttons showed the same tooltip twice on hover.

## [0.55.0] - 2026-12-15

### Added
- Tables without a header (suggested by ZhangLe_1949101 on Bilibili): pick 0 under **Header rows** in the table menu and the first row is drawn as an ordinary row, without bold text, tint or sticking to the top. You can insert rows above it, delete it and drag it, and sorting, totals and fill include it. Calculated columns refer to columns by letter (`{A}`, `{B}`), and formulas are rewritten when you switch. A table without a header can't be folded. Markdown always treats the first row as the header, so it still shows as one without the plugin.

## [0.54.0] - 2026-12-14

### Added
- Drag to resize images in cells (Bilibili feedback): hover an image and drag the small square at its bottom-right corner. On phones and tablets, tap the image to show the square, and tap again to edit the cell. The width is saved in the image link (`![[image.png\|200]]`), so it works without the plugin too. Undo takes one step, and double-clicking the square resets the size. Web images work as well.

### Changed
- Images with a width in their link (such as `![[image.png\|500]]`) now show at that width in cells instead of stopping at 320 px. In columns with a set width, images go up to the edge of the cell.

### Fixed
- On phones and tablets, tapping an image in a cell started editing and dropped out of it right away.

## [0.53.0] - 2026-12-13

### Added
- Type how many rows or columns to insert (group chat feedback): in the right-click menu and the row and column handle menus, "Insert row above / below" and "Insert column left / right" now have a number box. Type 10 to insert 10 at once. Clicking without changing the number works as before.

## [0.52.2] - 2026-12-13

### Changed
- The large gap between a table and its note, which looked like a blank line you couldn't delete (Bilibili feedback), was room for the add-row button. Tables with a note now keep only a narrow strip that holds the button without covering the note. Reading view and PDF export are tightened too.

## [0.52.1] - 2026-12-13

### Fixed
- Adding underline, bold or color from the format bar to text right at the start or end of existing highlight, bold or color could interleave the tags, so markup like `==`, `</u>` or `<span …>` showed up (group chat feedback). Selections now step inside hidden markers and grow to cover a whole format they only half cover, so tags no longer cross.

## [0.52.0] - 2026-12-13

### Added
- New setting Table title alignment (Bilibili feedback): with Center, a table's title is centered between the table's left and right edges, whether the table sits on the left or in the middle, in Live Preview, reading view and PDF export. Table notes are unchanged, and nothing is written to your notes.

## [0.51.1] - 2026-12-13

### Fixed
- After merging cells down the first column, the next cell in the merge's lower rows could turn bold (or change font) even though the note had no formatting. This happened with themes or CSS snippets that style the first cell of each row. Only the real first column follows that style now.

## [0.51.0] - 2026-12-12

### Added
- A "Follow theme" style (#37): the header background, header text color and weight, the line under the header and the borders come from what your theme (or a CSS snippet, or Style Settings) sets for Obsidian tables, such as an accent-colored header with a dark line under it. Pick it under Style in settings or from a single table's menu; when the theme sets none of these, tables look like Obsidian's own.

## [0.50.2] - 2026-12-12

### Fixed
- A cell line holding only `#`, `-`, `*`, `+`, `>`, `1.`, `---` and the like showed up blank (an empty heading, a bare bullet, an empty quote or a rule). It now shows the characters as typed, like Obsidian's own tables. Display only; nothing is escaped in your notes.

## [0.50.1] - 2026-12-12

### Fixed
- On narrow screens, "Scale column widths to fit" squeezed date columns narrower than the dates, so the dates ran into the next cell (most visible on phones in portrait). Columns that don't wrap, like dates, now keep enough width for their content; the other columns share the rest proportionally.

## [0.50.0] - 2026-12-11

### Improved
- Pasting tables with images and merged cells (GitHub #36): tables copied from Excel, Feishu or web pages keep their images — web images become `![](url)`, and images embedded in the page or stored on your computer are saved as attachments (using gogoga Image's naming and compression when it is installed). Merged cells in the source stay merged. Works both when pasting into a table and when pasting a new table into a note.


## [0.49.0] - 2026-12-11

### Added
- "Insert footnote" now works inside tables (GitHub #27): with a cell selected, run the command (command palette, your hotkey, or the mobile toolbar) and `[^1]` goes into the cell — at the cursor while editing, otherwise where the cursor was when you stopped editing. The definition is added at the end of the note and the footnote popup opens so you can type it right away, just like in the note body.

### Changed
- Hovering a footnote in a table now opens Obsidian's own footnote popup (GitHub #27): the text is the same smaller size, and you can click into it to edit the footnote's definition, in both editing and reading view. Inline footnotes `^[…]` keep the read-only popup, now at the same size.

### Fixed
- In PDFs exported from a note, footnotes in tables now link to the footnote at the end, and its ↩ links back to the table (GitHub #27). Previously only footnotes in the note body linked both ways.

## [0.48.0] - 2026-12-11

### Added
- The format bar for editing cells now has an H button (Markdown highlight `==text==`), the same as in mind maps and the note editor.
- The image viewer can switch images: when the table has several images, press ← / →, click the arrows on either side or swipe to go to the previous or next one. The bottom right shows "3 / 7".

## [0.47.0] - 2026-12-10

### Added
- Left/center/right alignment for individual cells: right-click a cell (or a selected range) and pick an alignment to change just those cells, e.g. a centered title row above left-aligned items. Works on merged cells too. The column menu still aligns the whole column, and now also resets cells in that column that had their own alignment. Other apps still show the column alignment.

## [0.46.0] - 2026-12-10

### Added
- The + buttons for adding rows and columns can be turned off edge by edge (user feedback: the + strip under a table was easy to click by accident). The setting "+ buttons for adding rows and columns" has Top, Bottom, Left and Right buttons in one row — highlighted edges show them, click to switch; turn off just Bottom and clicking under a table no longer adds a row. You can still add rows and columns from the row and column menus, or press Tab in the last cell to add a row. All on by default, as before.

### Fixed
- The lines for resizing columns and rows were too eager (GitHub #35): just moving the mouse across a table made them flash on every border it crossed. A line now fades in only after the pointer rests on the border for a moment, so passing over it no longer flashes; the cursor still changes at once and you can drag right away. Row height is now dragged from the row borders in the first column (the first visible column after scrolling sideways), so moving up and down through the middle of a table no longer shows row lines; column widths can still be dragged from any column border.
- On iPhone, editing a table that was scrolled sideways shifted the whole note left and cut off its title. The selected column's handle and the round column-width handle were still drawn past the note's right edge after the column scrolled out of view, widening the note. The column handle now sits in the middle of the column's visible part, and the width handle hides while its edge is out of view.
- Row height can now be changed on phones and tablets: tap a cell and a round handle appears in the middle of its bottom edge; drag it up or down to set the row's height (all selected rows when whole rows are selected), and tap it twice to go back to automatic. Touch screens had no way to reach a row's bottom edge before.

## [0.45.0] - 2026-12-10

### Added
- Stats for selected cells (Xiaohongshu feedback): select a few cells — for example rows 1–4 of a column, then rows 4–7 — and a small bar under the table shows their sum, average, count, minimum and maximum. Click a number to copy it. It only displays the numbers and never changes the note; the total row is still the way to keep a whole-column total in the table. When the table is taller than the screen, the bar stays at the bottom edge of the view.
- Freeze several columns (Bilibili feedback): "Freeze up to this column" in a column's menu keeps that column and every column to its left in place when you scroll sideways; "Unfreeze columns" turns it off. It no longer needs "First column as header". Merged cells that reach past the frozen columns scroll as usual, and the last column can't be frozen so something is left to scroll.
- Row height (Bilibili feedback): move the mouse onto the bottom border of a row and drag it. Text that doesn't fit is hidden, and the whole cell shows again while you edit it. Double-click the border, or use "Auto row height" in the row menu, to go back to automatic height. With whole rows selected, dragging one of them sets the height of all of them.
- "Truncate long text (…)" in a column's menu shows each cell of that column on one line and ends long text with "…" instead of wrapping. Editing a cell still shows all of its text.
- Frozen columns, row heights and truncation are stored in the comment below the table, so without the plugin it is still a plain Markdown table.

## [0.44.1] - 2026-12-09

### Fixed
- After another paragraph links to a table with `[[#^…]]`, the table lost its merged cells, colors, title and note (Bilibili feedback): Obsidian puts the block id between the table and the plugin's comment, and the comment was no longer recognized. It is now, and the block id stays as it is, so the link keeps working.
- A table embedded in another note with `![[note#^…]]` showed without its merged cells and colors, and with "Read-only tables in Reading view" turned off, editing it there dropped the original table's merges. The embed now looks like the original, and edits are written back with its settings.

## [0.44.0] - 2026-12-09

### Added
- Card view ([#33](https://github.com/JackWeiGogoga/gogoga-table/issues/33)): each row of the table becomes a card, so long tables with many columns are easier to skim. Turn it on with "Card view" in the row of icons at the top of the table menu; the buttons at the top right of the cards let you search, change card settings and switch back to the table.
  - The first column is the card title, followed by the next 3 columns by default; empty values are left out. Pick the columns to show under "Card settings". An image column becomes the cover automatically, and you can choose another column or no cover.
  - Cards fill the width of the pane, and the number per row follows the width. The minimum card width can be 180, 240 or 320 px, or any value you enter.
  - Columns with vertically merged cells (such as a first column merged into groups) are left off the cards, and so is the total row.
  - Cards are read-only; switch back to the table to edit. Reading view and PDF export show cards too. Switching to the table in reading view only affects that view and leaves the note unchanged.
  - The setting is stored in the comment below the table (`"view":"card"`), so without the plugin the table looks like a normal table.

## [0.43.0] - 2026-12-07

### Added
- Table notes can span several lines (user feedback). The note is now the whole paragraph right below the table, so instead of typing `<br>` you can press Enter at the end of the note and keep writing; an empty line starts ordinary text again. Removing the note removes all of its lines. Older notes with text right below them keep treating only the first line as the note.

### Changed
- With **Center tables** on, the table title and note line up with the table's left and right borders instead of the page edge, and long notes wrap at the table's right border (user feedback). This works in Live Preview and reading view, and follows the table when you resize columns or the window.

### Fixed
- After changing column widths or label colors in Live Preview, reading view kept showing the old widths and colors until the note was reopened, so labels could be cut off ([#32](https://github.com/JackWeiGogoga/gogoga-table/issues/32)).
- Spaces at the start of a line inside a cell (after a line break) were dropped when the cell was displayed; they now show as typed (user feedback). List items, quotes and code keep their usual indentation.

## [0.42.0] - 2026-12-07

### Added
- **Bold header text** setting (on by default). Turn it off for regular-weight text in header rows and in a first column set as a header; the header background stays, and text you made bold yourself stays bold (user feedback).

### Changed
- With gogoga Image installed and its paste handling on, images pasted into table cells are saved with gogoga Image's file name template, format and folder instead of "Pasted image …". Needs gogoga Image 0.10.0 or later (user feedback).

## [0.41.0] - 2026-12-07

### Added
- Table titles and notes (user feedback). In the table menu, next to **Header rows**, click **Title** to put a line above the table (with an empty line in between) or **Note** to put one right below it; type over the selected placeholder. Both are plain lines in your note, so they still show without the plugin or in other apps. The title is shown in bold and the note in smaller, muted text in Live Preview, reading view and PDF export. Edit them like any text; click **Title** / **Note** again to delete that line. Only tables at the top level of a note (not in lists, quotes or callouts). If the line is deleted or replaced by other text, that text is never treated as a title or note, and removing never deletes it.

## [0.40.0] - 2026-12-06

### Added
- Tables in callouts are now handled by the plugin too (user feedback). With the cursor outside the callout, Obsidian shows the callout as usual and the table inside it shows merged cells, colors and column widths. Click the callout to edit it: the table can be edited like any other, and the callout stays open while you work in the table. Reading view and exports show them too. A table can sit right under the callout title.

## [0.39.1] - 2026-12-06

### Fixed
- Lowering a number column's decimal places (say from 3 to 1) didn't change anything: numbers kept the zeros padded in by the higher setting. Padded trailing zeros are now dropped down to the new setting. Digits you typed yourself are never rounded away.
- With themes that set the table text size as a relative value (such as Cupertino), tables in reading view had smaller text and came out narrower than in Live Preview, so they changed width when you switched views. Both views now use the same text size.

## [0.39.0] - 2026-12-05

### Added
- **Cut whole table** right below **Copy whole table** in the table menu: copies the table with its colours, column widths and merged cells, then deletes it once the clipboard write succeeds; ⌘Z brings it back. Also available in reading view when the table is editable.

### Improved
- With the crosshair highlight on, the selected cell is now tinted too, a bit darker than its row and column, so the crossing point is easy to see (it used to be the only cell without colour). The same goes for the cell under the mouse in hover mode, and for cells in frozen columns.

### Fixed
- Clicking a table cell didn't close a menu opened outside the table (the editor's right-click menu or another plugin's menu). It closes now, and the cell is selected as usual; full-screen tables too.

## [0.38.0] - 2026-12-04

### Added
- Insert a link from the right-click menu (user feedback: ⌘K / Ctrl+K is awkward). Right-click a cell and choose **Insert link**: the cell's text becomes the link text and the cursor waits where the URL goes, so you can paste or type it. If the cell is already a single link, its URL is selected so pasting replaces it. While editing a cell, select some text and right-click to get **Insert link** for just that text; this menu also has cut, copy, paste and select all. On phones and tablets the long-press cell menu has it too.
- Options of status and multi-select columns can be edited (#31). Choose **Edit options…** in the column menu: type a new option at the bottom and press Enter to add it; rename an option and every cell in the column that uses it changes too (in multi-select cells only that tag), and renaming it to an existing option merges the two; click the color square to change its color; drag the handle on the left to reorder, which is the order the dropdown uses. Deleting only removes the option and never changes the text in cells, so an option still used by some cells can't be deleted — each option shows how many cells use it. Change those cells first, or rename the option to merge it into another.
- Status column presets (#31). Under **Status column presets** in settings you can set up options and colors you use often, each with a header rule (is or contains; separate several headers with commas). When you turn a column into a status or multi-select column and its header matches, the preset is applied: its options come first in its order and colors, followed by values already in the cells. You can also choose **Apply preset…** in the column menu, or **Save as preset** in Edit options to keep an existing column's options. A matching header never turns a plain column into a status column by itself, so opening old notes doesn't change their tables.
- Search inside a table and show only matching rows (#24). With a cell selected press ⌘F / Ctrl+F, or choose **Search this table** in the table menu (top-left corner); a search bar appears above the table. Rows where any column contains what you type stay visible (case-insensitive; formatting marks don't count, link text and URLs do), the header and total row always stay, and rows joined by a vertical merge show or hide together. The bar shows how many rows match; totals still count all rows. Press Enter to jump to the first match; arrow keys skip hidden rows. While searching you can edit and copy single cells, but anything that could change hidden rows (inserting, deleting, moving or duplicating rows and columns, sorting, merging, fill, multi-cell paste) is turned off with the reason shown. Esc or × closes the search and every row comes back. Searching only changes what you see and is never written to the note. To use Obsidian's own find, click outside the table first.

### Fixed
- Selecting a range of cells (click one, then Shift-click another) turned the grey header of the selected column white. Headers now keep their colour while a range is selected; with a single cell selected, its column header is still lightly highlighted.

## [0.37.0] - 2026-12-04

### Added
- Column widths can be locked (user feedback: once a template table's widths are right, keep them that way on both desktop and phone). Turn on **Lock column widths** in the table menu (top-left corner) and the table's widths can't change: dragging or double-clicking a column edge, distribute, fit to page, reset to automatic and set column width do nothing, and those menu items are greyed out with the reason. Adding columns and editing content work as usual. The lock is saved with the table in the note and comes along when the table is copied. Click **Lock column widths** again to unlock.

### Fixed
- When a selection included header cells, its outline and tint didn't show, only the small square at the bottom right (user feedback); dragging from the header into the body outlined only the body cells, so it looked as if only those were selected. The selection outline is now drawn above the header.
- On phones, the × in the top-right corner of the full-screen table view sat under the status bar and was hard to tap (user feedback). It now moves down by the height of the status bar, and the button is larger.

## [0.36.1] - 2026-12-04

### Changed
- Hovering a footnote in a cell now shows its content rendered (#27): bold, links and HTML show properly, indented continuation lines of the definition are included, and it looks like Obsidian's own hover preview. It used to be a plain-text tooltip with only the first line of the definition.

### Fixed
- After editing a footnote's content (its definition or an inline footnote), switching to reading view still showed the old content when hovering the footnote in a cell until the note was reopened (#27). Hovering now always shows the current content.
- The ↩ links in the footnote list at the bottom of reading view didn't jump back to footnotes in tables (#27). Clicking ↩ now scrolls to the matching superscript in the table and briefly highlights it.

## [0.36.0] - 2026-12-04

### Added
- Column widths can be set to an exact number (user feedback: to pick a width that suits both desktop and phone screens). **Set column width…** in the column menu opens a box where you enter pixels (40–2000) and press Enter or click OK; with a selection spanning several columns, **Set column width…** in the right-click menu gives them all the same width.

### Fixed
- With themes such as Minimal and Border, tables were held to the width of the text and widened columns got squeezed (user feedback). These themes cap the width of every table in a note; the plugin's tables are no longer affected and can be wider than the text with sideways scrolling, as with the default theme.
- In a cell, text written flush left after a list and a blank line was shown indented into the last list item (user feedback). It now shows flush left as it does while editing, and the blank line is kept.

## [0.35.0] - 2026-12-04

### Added
- Tables can be viewed full screen (#26). Hover a table and click the expand button in its top-right corner to open it in a dialog nearly as large as the window (full screen on phones), so wide tables no longer need sideways scrolling in the note; **View full screen**, the first item in the table menu, does the same. You can still edit the table there and changes go straight back to the note; tables that are read-only in reading view can be viewed full screen too and stay read-only. Press Esc (it first leaves a cell you're editing), click × in the top-right corner or click outside the dialog to close.

### Changed
- Zebra stripes are no longer a style of their own, so Default, Minimal and Three-line tables can all have them (#28). Before, picking Zebra meant giving up Minimal or Three-line. Settings now have a **Zebra stripes** toggle under **Style**, and the table menu has **Zebra stripes** below the styles to turn them on or off for a single table. Tables and settings that used the Zebra style switch to Default plus zebra stripes automatically and look the same as before.

### Fixed
- After a note was changed elsewhere (sync or another plugin), pressing Enter in the text below a table could occasionally mangle the table, adding spaces and `<br>` to cells and moving the cursor into it. Obsidian's built-in table cell editor was left open in the background and took the Enter; it is now closed as soon as it opens.

## [0.34.2] - 2026-12-03

### Changed
- Diagnostics no longer watch ordinary notes (user feedback: a "lost over 30% at once" notice popped up while testing another plugin). By default only mind map notes with `mindmap: true` are watched; notes with tables and other notes are not read or recorded, so another plugin rewriting a note no longer shows a notice. Cell write-backs are still logged as before. Every open note is watched only while **Detailed diagnostics** is on, which you turn on when the developer asks; it turns itself off after 7 days.
- The notice shown when a note goes wrong now says you can ignore it if you or another plugin made the change, and has two more buttons: **Don't show again** keeps saving copies on this computer without showing the notice (turn it back on with the new **Show a notice when a note goes wrong** setting under Diagnostics), and **Diagnostics settings** opens the diagnostics settings directly.

## [0.34.1] - 2026-12-03

### Fixed
- In a table taller than the window with multi-line cells, ticking a checkbox or finishing a cell edit could make the view jump to the bottom of the note (user feedback). It showed most when the table sits at the end of the note with backlinks shown below it. The view now stays where it is.

## [0.34.0] - 2026-12-03

### Added
- Default text size and alignment for all tables (#27), in settings below Row spacing. Text size has five steps from Smallest to Largest; Alignment can be Left, Center or Right. Tables without their own Table text size, and columns without their own alignment, use these settings; tables and columns you've set yourself keep their settings. Display only — nothing is written to your notes, so without the plugin these columns are left-aligned. When the default text size isn't Normal, you can set a single table back to Normal from its table menu; picking the same size as the default makes the table follow the setting again.

## [0.33.2] - 2026-12-02

### Fixed
- Footnotes in cells didn't work (#27): `[^1]` showed as a plain "1", and inline footnotes (`^[…]`) were always numbered from 1 and added their own footnote list inside the cell. Both now show as superscripts, numbered in note order like reading view. Hover over one to see the footnote; click it to jump to the footnote definition in Live Preview, or to the matching footnote at the bottom of the note in reading view.
- Editing a table taller than the window could make the view jump to the bottom of the table (user feedback). The view now stays where it is when the cursor is moved out of the table, and only scrolls to the row you were going to.

## [0.33.1] - 2026-12-01

### Fixed
- Pasting colored text into other colored text showed `<span …>` (user feedback). Highlighter colors and underlines had the same problem, and bold, italic, highlighted or struck-through text lost its formatting when pasted into text with the same formatting. Text with the same formatting is now merged, and text in different colors keeps its own color. A highlight pasted inside another highlight takes the outer color.
- Text that already had these extra tags now displays correctly, so you don't need to fix it by hand. Copying from it no longer adds more tags.
- Copying from the very end of formatted text into the plain text after it no longer copies an extra closing tag.
- Checkboxes in task lists (`- [ ]`) inside cells sat too far left and could touch the cell border (user feedback). They now line up with a `[ ]` typed directly at the start of a cell, with the same space before the text, and wrapped lines align with the first line.
- A checked `[x]` at the start of a cell now crosses out only the line next to the checkbox, not the lines or lists below it (user feedback). Bold, color and other formatting that continues onto the next line isn't affected.

## [0.33.0] - 2026-12-01

### Added
- Tables in regular blockquotes (lines starting with `>`) now show as tables and can be edited in Live Preview (user feedback), including in nested blockquotes and blockquotes in lists. They used to show only as source text there, which is how Obsidian works on its own. Merged cells, colors, column widths and more all work, and every `>` is kept when the table is saved. Reading view and exports show them too. Every line of the table needs the same `>` prefix, or the table is left alone. If there is text above the table in the blockquote, put an empty line (a single `>`) between them. Obsidian still shows tables in callouts.

### Fixed
- When a note was updated from outside (for example, synced from another device or changed by another app) and only the indentation of a table's lines changed, the editor kept the old content and no longer matched the file.
- If one end of the selection was inside a tag, such as a text color or highlight, formatting text in a cell broke the tag: the style was lost, and color codes such as `#ffd43b99` could become Obsidian tags (user feedback). Formatting now applies only to the selected text, and selecting only the code inside a tag changes nothing. Clearing formatting no longer breaks tags either. If the existing formatting is too tangled to change without breaking a tag, the cell is left as it is (synced from gogoga Mind Map).

## [0.32.2] - 2026-11-30

### Fixed
- Edits to a cell could be lost after the note was updated from outside (for example, synced from another device, or changed by another app or plugin) while the cursor was near the table: the table showed the new text, but the note still had the old text, with no warning. Obsidian's own table opened a hidden editor in the background, blocked the edit, then failed to write it to the note. That hidden editor is now closed before anything is written.
- Holding ⌘ / Ctrl and hovering over a link in a cell opened two previews on top of each other. Only one opens now, as in Obsidian's own tables: by default you don't need to hold ⌘ / Ctrl, and you can change this for Reading view in the Page preview settings.

## [0.32.1] - 2026-11-30

### Fixed
- Typing `[[#` while editing a cell now lists the current note's headings, and `[[note#` lists that note's headings (#25). Keep typing to filter, use ↑↓ to choose, and press Enter to insert. The links match the ones Obsidian inserts in the note text, so headings with invisible characters work too. Before, the list closed as soon as you typed `#`.
- Typing a space and `#` in an unfinished link (such as `[[note #`) no longer opens the tag list.
- When a suggestion list is long, it now scrolls as you move with ↑↓.

## [0.32.0] - 2026-11-30

### Fixed
- Line breaks at the start or end of a cell were lost (#13). A line break added at the end with Shift+Enter disappeared once you stopped editing, and an existing leading or trailing `<br>` was removed when you changed any other cell in the same table. These line breaks are now saved as `<br>` and shown, including those in cells you didn't change. Extra line breaks are still removed from date, number, option, encrypted and similar cells, and an empty cell where you only add line breaks stays empty.
- On Android phones and tablets with "Show formatting while editing a cell" on, tapping elsewhere in the text while editing didn't move the cursor. It now goes where you tap.
- When viewing an image large, long and narrow or very wide images shrank to almost nothing and couldn't be zoomed. They now open at a readable size, long ones from the top and wide ones from the left; other images still show in full. Zoom with the wheel or two fingers, drag to move, and double-click to switch between the whole image and its original size. Click empty space or the × in the top-right corner, or press Esc, to close; clicking the image no longer closes it.

## [0.31.3] - 2026-11-29

### Fixed
- With Obsidian's "Strict line breaks" setting on, lines in a cell (Shift+Enter) ran together into one line once you stopped editing, in both Live Preview and Reading view (reported on Bilibili). They now always show as separate lines. Only the display changes; your notes stay as they are.

## [0.31.2] - 2026-11-29

### Fixed
- While editing a cell (with "Show formatting while editing a cell" on), text typed with an input method (such as Chinese pinyin) right after `[[` could stay gray instead of turning the link color (reported on Bilibili). Its color is now refreshed as soon as the input method commits the text.

## [0.31.1] - 2026-11-28

### Changed
- With "Edit a cell with a single click" on, the cursor now lands where you click instead of always at the end, so you can change text in the middle with one click (reported on Bilibili). Double-clicking still puts the cursor at the end.

## [0.31.0] - 2026-11-28

### Fixed
- With Obsidian's "Right-to-left (RTL)" setting on, table interactions were reversed (#23). When a table is laid out right to left, these now follow the direction on screen:
  - Arrow keys: ← moves to the cell on the left of the screen; while editing, an arrow key at that end of the text jumps to the cell on that side.
  - Column widths: drag a column's left edge, and dragging left widens it (before, the neighboring column changed).
  - The row handle sits outside the table's right edge, the table menu button at the top-right corner, the fill handle at the bottom-left of the selection, and the add-column button on the left.
  - A frozen first column sticks to the right; the side fades and the floating horizontal scrollbar follow the table when it scrolls sideways.
  - Menu items such as "Insert column left" and "Move column left" use left and right as seen on screen.
  - Selecting cells with the mouse or a finger, dragging the fill handle and dragging columns to reorder them all work right to left.

## [0.30.1] - 2026-11-28

### Changed
- While editing a cell (with "Show formatting while editing a cell" on), links such as `[[note]]` and `[text](url)` are shown in the link color with faded `[[` and `]]`, like in Obsidian's editor, including a `[[…` you're still typing (reported on Bilibili).
- In the `[[` suggestions, notes now come before images and other attachments with similar names, and with nothing typed yet they're listed by most recently modified (reported on Bilibili).

### Fixed
- Selecting text in a cell and pasting a URL or a local file path now turns it into `[text](url)`, as in Obsidian's own tables (reported on Bilibili). Without a selection it pastes as before.
- When a wide table reached the right edge of the window, the floating horizontal scrollbar at the bottom of the view covered the status bar in the bottom-right corner. It now sits above the status bar, which stays clickable (#21, thanks @zlzhang96).

## [0.30.0] - 2026-11-27

### Added
- You can now set a new master password if you forgot the old one (reported in the user group: a forgotten master password and no way past the prompt). Click "Forgot the master password?" in the password prompt, or run "Forgot master password, set a new one" (also in settings), to set a new one without entering the old one. Before anything changes it tells you how many encrypted items in how many notes will no longer open. Your notes aren't modified: the old encrypted text stays as it is, the new password just can't open it. Everything you encrypt afterwards uses the new password. If you use the keychain, update the saved password there too.

### Fixed
- On a new device, or after reinstalling the plugin without its settings, encrypting a column in a table with no encrypted cells asked you to set a master password, so a different password there wouldn't match what you had already encrypted. It now looks for existing encrypted content in the vault first and, if there is any, asks for your master password instead (one that opens that content).

## [0.29.0] - 2026-11-26

### Changed
- Menu items that can't be used no longer just sit there greyed out without a reason (reported on Bilibili: a user thought they were paid features). "Auto width for all columns", "Clear all colors", "Auto width", "Clear contents" and "No total" only appear when there's something to reset or clear; of "Indent" and "Outdent" only the one that applies is shown. Items whose conditions aren't obvious (header rows, fold table, merge cells, sort, duplicate the header row, checkbox with several cells selected) are still greyed out, but hovering shows why and clicking shows a notice, so it works on phones too.
- The "What's new" window now ends with a short note and a "Buy me a coffee" button (opens afdian), next to "Got it" to close it. It only appears in that window, never as a separate popup.

### Fixed
- Creating a note from a template (Templater, a home dashboard, a daily-notes plugin) could trigger a false diagnostics warning that the note lost over 30% of its content, because `<% … %>` was replaced with shorter dates and links. Template expansion no longer counts as a loss; if real text disappears at the same time it still warns.

## [0.28.0] - 2026-11-25

### Added
- Diagnostics (desktop only, Settings → "Diagnostics"): if a note suddenly becomes empty, loses a large part or looks garbled, copies from before and after plus recent read/write events are saved on this computer; if it doesn't look like your own edit, a notice offers to restore it as a new note. Day to day only events are kept in memory, never note content; everything stays in Obsidian's app data folder outside the vault, never uploaded and untouched by git or cloud sync. Table write-backs are noted too (how many changes, not the content). "Detailed diagnostics" and "Export diagnostics" help send a problem to the developer (reports of notes being garbled or emptied).
- What's new after updating: after the plugin updates, a notice in the bottom right says which version it is now; click "What's new" to see what changed. If you skipped a few versions it shows once, listing all of them. Turn it off in settings, or run "Show what's new" from the command palette any time.

## [0.27.1] - 2026-11-24

### Fixed
- With the Minimal theme and "Table style over theme" turned off, merging cells down a column made some rows of the next column indented further, so the column didn't line up (feedback from the user group). Minimal removes the left padding of each row's first cell, and in the rows under a merged cell the first cell is the second column. Cell padding is no longer affected by the theme.
- After selecting cells, clicking outside the table or pressing Esc left the small fill handle at the bottom right of the old selection; it now goes away with the selection.
- On phones and tablets, dragging the table's handles and resize bar can no longer be taken over by Obsidian's swipe gesture that opens the sidebar.

## [0.27.0] - 2026-11-24

### Added
- "Edit a cell with a single click" setting (off by default, reported on Bilibili): clicking a cell with the mouse starts editing it, no double-click needed. Links, checkboxes and images, dragging, and Shift- or ⌘-clicking to select cells work as before.
- On phones and tablets, press and hold a cell, then drag without lifting your finger to select a range of cells in any direction. Releasing opens the menu with Merge cells at the top (suggested in the user group: the corner dot was hard to hit). Releasing without dragging still opens the cell menu. Dragging to the left or right edge of the table, or the top or bottom of the screen, scrolls the table or note and keeps extending the selection. The system text selection no longer pops up while dragging. The small corner dot is no longer shown for touch; it's still there with a mouse or pencil (dragging it fills cells).

### Fixed
- On Obsidian installed with an older installer (common on Windows, with an engine like Electron 25), the column-resize hit area and the crosshair highlight were shifted left, more so for columns further right (#22). These engines report column positions incorrectly, so positions are now taken from the cells in that case.

## [0.26.0] - 2026-11-24

### Added
- A "Change master password" item in settings, same as the command of that name (users couldn't find it). It's unavailable until something has been encrypted.

### Changed
- If the keychain entry you picked doesn't hold the master password, the password prompt now says it wasn't used. Before, it was skipped silently, so users thought the keychain password was the master password and got "Wrong password" when typing it.
- The password prompt is now titled "Enter master password" instead of "Unlock encrypted content". It also appears when encrypting a column, and the old title made it look like decrypting.
- Clearer description for "Master password from the keychain": the keychain only remembers your master password and doesn't set or change it, so the saved entry must match the password you set when you first encrypted something.

### Fixed
- Clicking a list task (`- [ ]`) inside a multi-line cell only ticked it on screen without changing the note, so it went back to unchecked the next time you edited the cell or reopened the note (reported in the user group). Clicking now updates that task in the note and can be undone. Cells that start with `[ ]` work as before.
- Pressing Shift+Enter at the start or end of colored text showed a stray `</span>` in the editor (reported in the mind map user group; cells behaved the same). The line break now goes outside the color, without leaving an empty color tag behind.

## [0.25.0] - 2026-11-23

### Added
- "Hide the blank line above tables" setting (off by default, suggested on Bilibili): Markdown needs a blank line before a table, which leaves a gap in Live Preview. On: that line is hidden so the table sits right under the text above, and it shows again when the cursor is on it. Display only — the blank line stays in your notes.
- "Convert selected text to table" understands more ways of splitting columns (requested on Xiaohongshu): two or more spaces or full-width spaces (aligned text copied from AI chats or web pages), single spaces when every line has the same number of columns, and text that looks like a Markdown table with pipes. Before, only tabs and commas worked.
- If the plugin's styles.css didn't load (left out of a manual install, or not synced yet), a notice now says where to check or to reinstall. Before, tables just showed a row of buttons underneath and very tall rows (reported on Bilibili).

## [0.24.1] - 2026-11-22

### Fixed
- With themes or CSS snippets that center all table cells, "Align left" had no effect and "Align center" looked like it did nothing (reported on Bilibili). Alignment is now applied inside the cell, so the theme can no longer override it, including while editing.

## [0.24.0] - 2026-11-22

### Added
- Merge cells on phones and tablets (requested on Xiaohongshu): long-press a cell and a dot appears at its bottom-right corner; drag the dot to select a block, and the menu that opens on release has "Merge cells" at the top. On desktop the dot still fills down.
- On phones and tablets, long-pressing a cell that has text while editing it goes to the system (cursor, text selection, paste), so the table menu couldn't be reached. The table toolbar above the keyboard now has a Table menu button (⋯) that closes the keyboard and opens the menu for that cell.

### Fixed
- On phones, the table toolbar above the keyboard (Done, Undo, Bold, links, previous / next cell and so on) never showed: on iPhone it sat behind the keyboard, without a keyboard the bottom navigation bar covered it, and Obsidian's own editing toolbar sat on top of it. It now sits right above the keyboard, and Obsidian's toolbar is hidden while you edit a cell.
- On phones, long-pressing a cell while the keyboard was up (cursor in a cell or in the note around the table) opened the table menu behind the keyboard. The keyboard now closes first.

## [0.23.4] - 2026-11-21

### Fixed
- On phones and tablets, a wide table no longer makes the whole page slide sideways: the add-column button now sits inside the page margin instead of poking past it.
- On iPhone and iPad, table menus (long-pressing a cell, the table corner button) showed up but couldn't be tapped: taps went through to the cell or note behind them, so only items that happened to sit outside the table sometimes worked (reported on Xiaohongshu). Menus, the format bar, suggestions and the date picker now respond to taps on phones and tablets.
- On iPhone and iPad, the column-width handle sat at the table's left edge, so dragging it opened Obsidian's left sidebar and resizing columns was hard (reported on Xiaohongshu). The handle now sits on the right edge of the selected column, and dragging it no longer pulls out the sidebar.
- On phones and tablets, long-pressing an empty cell while editing it showed only the system's Paste / Select / Select All menu instead of the table menu (reported on Xiaohongshu). An empty cell now opens the table menu; cells with text still get the system long-press for placing the cursor and selecting text.

## [0.23.3] - 2026-11-20

### Fixed
- With "Show formatting while editing a cell" on, text in centered and right-aligned cells shifted left while editing, so alignment looked broken (reported on Bilibili): Obsidian reserves room for the editor's scrollbar, which left 15px empty on the right of the cell editor. The editor now fills the cell, so text sits in the same place while editing as when viewing.

## [0.23.2] - 2026-11-20

### Fixed
- When a formatter (such as Linter's blank lines around tables) put a blank line between a table and the comment below it, merged cells, colors and column widths were all lost (reported on Bilibili): the comment was only read when it sat right under the table. It is now read with blank lines in between too, and they stay as they are when you edit the table, so the plugin and the formatter don't keep rewriting each other.
- Exporting with plugins such as Advanced PDF Export and Beautiful PDF lost merged cells and cell colors (reported on Bilibili). They render the note somewhere hidden and print that, and the plugin used to leave tables there alone. Those tables now get their merges and colors filled in; they stay plain tables without buttons, so they show correctly with those plugins' own styles.

## [0.23.1] - 2026-11-20

### Fixed
- On phones, tapping a row or column handle opened the menu and brought up the keyboard, which covered the menu; a long menu also went up behind the status bar. Tapping a handle no longer focuses the cell input (an open keyboard closes), and the menu stays inside the visible area below the status bar, scrolls when it's taller than the screen, and moves when the keyboard opens or closes.
- A colored span that contains a line break (`<span style="color:…">a<br>b</span>`) showed its HTML tags while you edited the cell. Colors and highlights that span lines are now hidden and shown in color while editing, like single-line ones.
- With some themes, text in a cell got bigger or smaller as soon as you started editing it: the theme's font size for the editor applied to the cell editor too. The cell editor now always uses the cell's own font size, font and line height.

## [0.23.0] - 2026-11-20

### Added
- Encrypted columns: choose Encrypted under Column type in the column menu, and the column stores text encrypted with a master password, for things like passwords and account numbers. The first time, you set a master password (typed twice, with an optional hint); after that, enter it once per Obsidian session to view and edit encrypted columns in every table. Cells show ••••••; hover to show a cell with the eye button or copy it with the copy button (cleared from the clipboard after 30 seconds), and Mod+C on a single encrypted cell copies it too. While editing, the cell shows the plain text and is encrypted when you press Enter; content pasted into an encrypted column is encrypted before it's saved. Notes only ever contain the encrypted text.
  - The encrypted text uses the same format as Meld Encrypt 3.x inline encryption (`%%🔐γ … 🔐%%`), so either plugin can decrypt it with the same password. Without this plugin, Obsidian's own tables hide it as a comment.
  - "Lock encrypted columns after" setting: lock after 5 minutes, 15 minutes or 1 hour of inactivity, or never. "Lock encrypted content" in the command palette or the column menu locks right away.
  - "Master password from the keychain" setting (Obsidian 1.13.2 and later): pick the keychain entry that holds your master password so you don't have to type it. Pick the same entry in Meld Encrypt to share one master password.
  - The master password is kept in memory only. Settings store a short text encrypted with it to check the password, not the password itself. If you forget the master password, the content can't be recovered.
  - Encrypted columns can't be sorted or totaled. Changing one to another type asks first, then saves its content back to the note decrypted.
- Encrypt single cells: select one or more cells in a regular column and choose Encrypt from the right-click menu to encrypt just those cells. Right-click an encrypted cell and choose Remove encryption (after a confirmation) to save it as plain text again. Status and multi-select cells can't be encrypted on their own.
- "Change master password" command: re-encrypts everything in the vault that uses the old master password with a new one, including encrypted table cells and Meld Encrypt inline text that uses the same password. It tells you how many notes and items it will change first. Text encrypted with other passwords and whole-note .mdenc files aren't changed. If any item can't be re-encrypted, nothing is changed.
- Meld Encrypt's older `🔐β` format can be decrypted too; cells you edit are saved in the newer `🔐γ` format.
- With gogoga Mind Map installed as well, encrypted cells in mind map node tables can be unlocked, viewed and edited too, using the same master password, and they lock together.

### Fixed
- Pressing Mod+Z (or Mod+Shift+Z) in a table in Live Preview jumped the view and the editor cursor to the top of the note (reported by a user). Undoing a change in the table now keeps the view where it is, with the cursor next to the table; undoing a change outside the table still jumps there as before.

## [0.22.1] - 2026-11-19

### Fixed
- In the note editor of gogoga Mind Map, selecting text in a table cell didn't show the format bar unless "Format bar when selecting text in a cell" was on (reported by a user: highlighting worked in the note's text but not in its tables). There it now always shows, like the format bar for the rest of the note. Elsewhere the setting works as before.

## [0.22.0] - 2026-11-19

### Added
- "Center tables" setting (off by default, requested by a user): tables narrower than the page sit in the middle of it, in Reading view and Live Preview. Tables wider than the page keep their left edge lined up with the text and scroll sideways as before, and tables that fill the page width are unchanged. CSS snippets that center tables with `margin: auto` on `table` didn't work with this plugin, because each table sits in a frame as wide as the table, on the left; this setting centers the frame.

## [0.21.0] - 2026-11-19

### Added
- The "Insert table" grid responds to the keyboard (requested by a user): Enter inserts the highlighted size (3 × 3 when you haven't moved the mouse), the arrow keys change the number of rows and columns, and Esc closes it.

### Fixed
- Clicking a + button on the table's edge to add a row or column while you were still typing in a cell lost what you had just typed (reported by a user). The cell is now saved first, then the row or column is added.

## [0.20.0] - 2026-11-19

### Changed
- The eraser button on the cell format bar now clears all formatting (bold, italic, strikethrough, underline, highlight, text color and highlighter color), not just colors. Selecting part of a formatted run clears only that part.

### Fixed
- Dragging to select text in a cell that included the `**` around bold text could make the text flicker and cut the selection short. The markers now stay as they were while you drag, and update when you let go.

## [0.19.3] - 2026-11-19

### Fixed
- When a cell was taller than the window (lots of text), the format bar for selected text could end up off screen, so it looked like it never appeared: it was placed above or below the whole cell, and both ends were out of view. It now sits next to the selected text, within the visible part of the cell.

## [0.19.2] - 2026-11-18

### Changed
- On Obsidian 1.13 and later, this plugin's settings show up in the search box of Obsidian's settings (for example, searching "three-line" finds the Style setting). The settings page looks the same as before, and earlier Obsidian versions keep the old page.
- Small code updates suggested by the Obsidian plugin review: the interface language comes from Obsidian's language API, and input method detection no longer relies on the deprecated `keyCode`. Nothing works differently.

### Fixed
- Copy image on a web image in a cell could fail for images from sites that don't allow cross-origin access. It now downloads the image through Obsidian, so any image shown in the cell can be copied.

## [0.19.1] - 2026-11-18

### Changed
- Styles no longer use the CSS `:has()` selector, which the Obsidian plugin review flags for performance: the wrapper Obsidian puts around tables in Reading view now gets a class from the plugin instead. Nothing looks or works differently.

## [0.19.0] - 2026-11-18

### Added
- Date columns understand more ways of typing a date: `1/5`, `11-17`, `1月5日`, `2026年1月5日`, `20260105`, `today`, `tomorrow`, `yesterday` (and 今天, 明天, 昨天) become the column's date style when you press Enter. Dates without a year use the current year. In a column set to daily note links, typed dates also become `[[2026-01-05]]`, so you no longer have to pick them from the calendar. Only cells you typed in are changed, so a "today" saved earlier is never silently turned into a date later. Turn this off with "Recognize dates typed in date columns" in settings (on by default); when off, only dates like `2026-1-5` are tidied, as before.
- Cells in a date column that aren't a date (such as `TBD` or a day that doesn't exist like `2026-02-30`) are kept as typed but get a faint wavy underline, with a tooltip saying they aren't treated as a date. This is display only; the file isn't changed.

### Changed
- Sorting a date column orders by the actual day, including `2026年1月5日` and daily note links. Cells that aren't dates come after the dates and empty cells come last, in both ascending and descending order, instead of being mixed in with the dates.

### Fixed
- Date columns: with "Show formatting while editing a cell" turned on, picking a day in the calendar seemed to do nothing. The date was written, but the cell immediately went back into editing with an empty box, and the next action cleared the date. The Today and Clear buttons had the same problem.

## [0.18.0] - 2026-11-17

### Added
- Column types (suggested by HARUKA春花 on Xiaohongshu, plus formatted results for calculated columns): the column menu's **Column type: …** opens a submenu with Text, Status (single select), Multi-select tags, Date, Number and Progress bar. Cells still hold plain readable text, so the note reads fine without the plugin; the type is saved as `"ty"` in the table's comment.
  - **Date**: editing a date cell shows a calendar; click a day to fill the cell, or use Today and Clear, or just type and the calendar follows. Write dates as `2026-11-17`, `2026/11/17` or a daily note link `[[2026-11-17]]` (using your Daily notes date format). Cells that are only a date are padded and switched to the column's style.
  - **Number**: thousands separator, percent, currency (¥ $ € £) and decimals; values are written in that format when you commit, so `1200` becomes `¥1,200.00`. Extra decimals you type are kept rather than rounded away. In a percent column, typing `12` gives `12%`. Calculated columns can use a number format too, and the total row follows the column's format.
  - **Progress bar**: cells like `60%`, `3/5` or `0.6` are drawn as a bar followed by the original text, green when full.
  - **Multi-select tags**: comma-separated values become colored tags, colored automatically like status columns and recolorable from the right-click menu. While editing, tags not yet used in the cell are listed; press ↓ to pick one and Enter to add it, or just press Enter to finish editing.

## [0.17.5] - 2026-11-17

### Changed
- Arrow keys while editing a cell (suggested on Bilibili): once the cursor is at the edge of the cell (start, end, first line or last line, counting wrapped lines), pressing the arrow key again saves the cell and moves to the next one, as in Obsidian's own tables. After typing into a cell, → or ↓ moves on straight away. In the middle of the text the arrows still move the cursor, and Shift+arrow still selects text.
- Narrow columns (suggested on Bilibili): a column you've dragged can now be as narrow as 40px; before, every column stayed at least 80px wide even though a smaller width was saved. Columns you haven't resized still start at 80px.

## [0.17.4] - 2026-11-17

### Fixed
- With the Minimal theme, **Settings → Tables fill the page width** had no effect; only the per-table **Fill page width** worked (#19). Minimal gives every table in the editor and Reading view `width: auto` with a more specific rule, which overrode the plugin's. The setting now wins over the theme. A table with this setting now reaches as far right as **Fill page width** does (before, it stopped 26px short of the text's right edge in every theme).

## [0.17.3] - 2026-11-16

### Fixed
- In Live Preview, when a theme, CSS snippet or older Obsidian made blocks in the editor scroll sideways, an extra, useless horizontal scrollbar showed under tables (reported in GitHub PR #18). The wrapper around the table no longer scrolls, matching Reading view: a wide table scrolls only inside itself.

## [0.17.2] - 2026-11-16

### Changed
- Long, wide tables (suggested on Bilibili): when a table's own horizontal scrollbar is below the visible area, a horizontal scrollbar floats at the bottom of the view and scrolls the table with it, so you don't have to scroll to the end of the table first. It goes away once the table's bottom edge is in view.

### Fixed
- Middle-click autoscroll (click the middle button, then move the mouse to scroll in any direction) was blocked over tables; it works again, as with Obsidian's own tables.

## [0.17.1] - 2026-11-16

### Changed
- Total row (suggested on Bilibili): when every column sums, it's still called "Total"; when columns mix average, max or count, the first cell is renamed "Summary" and each number gets a small label (Sum, Max, Count…). The label is display only: the cell still holds just the number, so it copies into Excel as a number. Hovering a total cell tells you how it's worked out. A name you typed yourself is left alone.

## [0.17.0] - 2026-11-16

### Added
- Calculated columns (asked for on Bilibili and Xiaohongshu): column menu → **Make calculated column…** and write a formula that uses other columns' names in braces, such as `{Price} * {Qty}` or `SUM({Jan},{Feb},{Mar})`. Every row is calculated, and the results are written into the cells, so the note still reads as a plain Markdown table everywhere. Type `{` to pick a column name, or click one of the names below the box. The first row is previewed as you type, and a broken formula is explained and can't be saved. Formulas support `+ − × ÷`, parentheses, `SUM`, `AVG`, `MIN`, `MAX` and `ROUND`, and decimals can be set to Auto or 0–3. Calculated cells can't be typed into; paste and fill skip them. Renaming a header updates the formulas, and a formula whose column was deleted marks the column's **ƒx** in red and leaves the column empty. Hovering a calculated cell shows a small **ƒx** in its corner; click **ƒx** in the header to edit the formula. **Stop calculating this column** keeps the last results as ordinary text. Saved as `"fx"` (and `"fxd"` for decimals) in the table's comment.

### Fixed
- The + above the table (add a row below the header) and the + on its left couldn't be clicked: there's a small gap between them and the table, and moving the mouse across it counted as leaving the table, so the button stopped taking clicks before the pointer reached it. It now waits 0.4 seconds after the pointer leaves the table.
- The header row can be deleted (#17): tables pasted in from elsewhere often have an empty first row. Right-click a header cell → **Delete header row (the next row becomes the header)**; it's greyed out when only one body row is left. In a multi-row header, deleting the first row makes the header one row shorter.
- With glass-style themes such as OnePage, the right-click menu, table menu, format bar and link suggestions were see-through and the table text showed behind them. They now sit on a solid layer, blurred like Obsidian's own menus; opaque themes look the same as before.

## [0.16.0] - 2026-11-15

### Added
- Fold a table (suggested on Bilibili): "Fold table (header only)" in the table's corner menu shows just the header plus a "▸ Show N rows" bar, saved as `"fold":1` in the comment so it stays folded when you reopen the note. Click the bar to unfold (the fold is removed); in Reading view the click only unfolds it there, without changing the file. While folded, the keyboard can't move into hidden rows, there are no row handles, add-row buttons or fill handle, and a search that jumps to a hidden row unfolds the table on the spot.

### Changed
- "Header rows" in the table's corner menu is now one row of 1 / 2 / 3 buttons, so the menu is shorter and fits short windows without scrolling.

## [0.15.2] - 2026-11-15

### Fixed
- After right-clicking a link or image in a cell, clicking another cell didn't close the menu; you had to click outside the table (#9). Clicking anywhere in the table now closes it, and the cell you clicked is selected as usual.

## [0.15.1] - 2026-11-15

### Fixed
- Search matches inside tables were hard to see (#15): they were marked with a pale yellow background, the same color as ==highlights==, so text that was already highlighted or sat in a colored cell looked unmarked. The match now gets an accent-colored outline drawn over the text, cell color and highlights, the same way Obsidian marks the current match in the rest of the note. Works for Find in file, global search and Omnisearch.
- Closing Find in file (Esc or ×) left the match marked in the table; the mark now goes away with it.

## [0.15.0] - 2026-11-14

### Added
- Setting "Cell side padding" (#14): how far text sits from a cell's left and right borders — 4, 6, 8 or 10; the default 10 is unchanged, and Compact tables use at most 8.

### Fixed
- Tables in Canvas cards with rich cell editing on: clicking inside the cell you were editing saved and left it, so you couldn't move the cursor and had to retype the cell. Canvas builds the card's editor in the main window and then moves it into the card, and the cell editor kept acting as if it were still in the main window; it now follows the document it's actually in.

## [0.14.0] - 2026-11-14

### Added
- Add buttons on all four sides: hovering a table now also shows a + on the left (adds a column at the start) and on top (adds a row below the header — Markdown tables need the header as the first row), like the ones on the right and bottom. These two sit outside the table and only take clicks once the pointer is inside the table, so clicking the line above doesn't add a row. Not shown on phones.

### Fixed
- Pressing Space on a selected cell replaced everything in it with a space, the same as typing. Space now starts editing with the content kept and the cursor at the end; on a checkbox cell it still ticks the box.

## [0.13.3] - 2026-11-14

### Changed
- With "Scale column widths to fit" on, dragging a column so the table becomes wider than the page used to shrink it straight back to the page width when you let go. Now the table keeps the width you dragged it to and scrolls sideways: the table remembers this (`"wide":1` in its comment) and is no longer scaled, even when the page gets narrower. Drag it back within the page width, or use "Fit to page width", and it scales to fit again. Other tables still shrink to fit when a sidebar opens.

## [0.13.2] - 2026-11-14

### Changed
- Pressing Esc while editing a cell now saves and leaves the cell, like Obsidian's own tables (#15). It used to cancel the edit and throw away what you had just typed; use ⌘Z / Ctrl+Z to undo.

### Fixed
- On iPhone and iPad (#15): tables that don't scroll sideways showed only their header, with the body missing. iOS's browser engine stretched the backdrop behind the header over the whole table and covered the body; that backdrop is no longer drawn on iOS (the header cells are opaque themselves).
- Searching for text inside a table in Live Preview (pressing Enter in Find in file, or clicking a result in global search) jumped there but didn't show which occurrence (#15). The occurrence is now marked in its cell and scrolled into view, and the mark goes away when the search moves outside the table or you click elsewhere.

## [0.13.1] - 2026-11-14

### Fixed
- If you changed the hotkeys for Obsidian's bold, italic, strikethrough, highlight or insert link, pressing them in a table cell did nothing (only the default ⌘B, ⌘I and so on worked). Your own hotkeys now work too: while editing they format the selected text, and with cells selected they format whole cells.
- On iPhone and iPad (#15): in wide tables that scroll sideways, the sticky header turned transparent while scrolling, its text overlapping the rows with the header colors left behind, and sometimes the body disappeared. iOS's browser engine moved the header row's text but not its backgrounds; the header's cells are now moved one by one instead.

## [0.13.0] - 2026-11-14

### Added
- Text size: "Table text size" in the table menu and "Text size" in the cell menu, with five steps (smallest, small, normal, large, largest); a selection can be set at once. The table and cell sizes multiply, so a wordy table can be shrunk as a whole. Stored in the comment below the table (fs for the table, fz per cell), follows its cells when rows and columns are inserted, deleted or moved, and applies in Reading view and when copying to Word.

### Fixed
- With a plugin that adds items to right-click menus (such as adjustable-media) and "Native menus" on, right-clicking a link or image in a cell did nothing in Live Preview (#9): that plugin popped up a second menu that replaced the table's. A right-click now opens a single menu that includes the other plugin's items (such as "Wrap in a layout"); on a plain cell, those items are added at the end of the table's own menu instead of opening a second one.

## [0.12.2] - 2026-11-14

### Fixed
- Some themes add large cell padding to tables with !important, on top of the table's own padding: cells get wide empty margins, left- and right-aligned text in narrow columns looks centered, and when the theme pads cells differently in Reading view and Live Preview, column widths differ between the two (#14). With "Table style over theme" on (the default), cell padding now follows the plugin too, so alignment is visible and both views have the same column widths.

## [0.12.1] - 2026-11-14

### Fixed
- Exporting a note with the Export Image plugin (#7): tables came out as plain Obsidian tables, losing merged cells, colors, column widths and styles. Tables in the exported image (whole note, selection, or a folder) now look the same as in the note (read-only), and tables with dragged column widths shrink to the image width instead of being cut off.

## [0.12.0] - 2026-11-14

### Added
- Setting **Table style over theme** (on by default, #12): themes such as OnePage, Minimal, Blue Topaz, Border and phycat restyle table borders, header backgrounds, text colors and corners with !important, overriding this plugin. On, tables keep this plugin's look in all four styles, and cell colors still apply; off, the theme's table style wins.
- On phones and tablets, editing a cell shows the table's own toolbar above the keyboard: Done, Undo, Redo, Bold, Italic, Strikethrough, Highlight, Insert link, Checkbox, New line in cell, Previous cell and Next cell. With nothing selected, a format button inserts a pair of markers with the cursor between them, so what you type next gets that format. (Obsidian's own mobile toolbar hides while a cell is being edited, and its buttons only act on the note text.)
- Column widths can be changed on touch screens: tap a cell and a round handle appears on that column's right edge; drag it to resize, double-tap it to go back to automatic width.

### Fixed
- Empty lines in a cell (Shift+Enter) disappeared once you left the cell (#13). They now take up a line; the file is unchanged.
- With themes whose page background is translucent (phycat with a wallpaper, for example), the table menu, suggestions, format bar and color palette were see-through and hard to read. They now use Obsidian's menu background, like Obsidian's own menus.

## [0.11.0] - 2026-11-13

### Added
- Setting **Scale column widths to fit** (on by default): when a table with set column widths is wider than the page (say, after opening a sidebar or the file list), its columns shrink in proportion to fit instead of scrolling sideways, and grow back when there's room. Display only — your notes keep the original widths; tables with too many columns still scroll. Dragging a column border while scaled stores the width scaled back up (#10).
- Vertical alignment: right-click a cell or open the column menu for **Align top / Center vertically / Align bottom**, per column; the table menu can set it for the whole table. Stored in the comment below the table (`va`); top is the default and isn't written. Kept when copying to Word or Feishu. Alignment in the menus (left / center / right, top / middle / bottom) is now one row of icons with names on hover, so menus are a few rows shorter and fit short windows without scrolling.

### Changed
- The format bar's text color and highlighter (setting **Format bar when selecting text in a cell**) are now split buttons like gogoga Mind Map's: click the left half to reuse the last color, or ▾ for a palette with frequent colors, a 60-color grid, recent colors, opacity and a custom picker, so any color works. The last and recent colors are kept in settings and shared by all tables. The separate Highlight button moved into the highlighter palette (Highlight (==text==)).

### Fixed
- Some themes force a background on table headers and cells (Blue Topaz, Border and others, sometimes with !important), hiding the background and text colors you set on cells so they looked unapplied. Cell colors now win over the theme, and colored cells in a sticky header or frozen column stay opaque.
- In the format bar, No highlighter didn't remove a plain ==highlight== (only colored ones), and picking a highlighter color on ==highlighted== text stacked two highlights. Both now replace it.
- Inline code in cells had no background or monospace font in Live Preview, unlike inline code elsewhere in the note (Reading view was fine). It now matches.

## [0.10.0] - 2026-11-13

### Added
- Setting **Read-only tables in Reading view** (on by default): like the rest of Reading view, tables are view-only — clicking a cell doesn't start editing, there are no handles or add buttons, and links still work. Tables used to be editable in Reading view; turn this off to get that back.
- Typing 【【 with a Chinese input method in a cell now opens link suggestions too: 【【 becomes [[ and 】】 closes it as ]], so you don't have to switch input methods (same as gogoga Mind Map).
- Double-click an image in a cell to view it enlarged (click or Esc to close; in Reading view a single click opens Obsidian's own image viewer) (#9).
- Right-click an image in a cell: Copy image, open in a new tab, rename, move, open in default app, reveal in Finder, and **Delete image** (Obsidian's delete confirmation first; after the file is deleted the image is removed from the cell too, and Mod+Z brings the cell text back). Read-only tables don't offer Delete image (#9).
- Right-click a link in a cell for the same native link menu as in notes (#9).
- Setting **Tables fill the page width** (off by default): tables whose column widths you haven't set stretch to the page width, with columns sized by their content; tables with set widths keep them. Display only — nothing is written to your notes.

### Fixed
- On Windows (or macOS with scroll bars always shown), the horizontal scroll bar of a wide table sat under the add-row button and couldn't be dragged or clicked. The button now sits below the scroll bar.

## [0.9.1] - 2026-11-12

### Added
- Paste images into cells (#9): with a cell selected or being edited, Ctrl/Cmd+V a screenshot or copied image; it is saved per Obsidian's attachment settings and `![[image]]` is inserted. When the cell is only selected, the image is appended after its content instead of replacing it. Images in cells are at most 320 px wide so they don't blow up the column; write `![[image|100]]` to set a width.

### Fixed
- `[[links]]` in cells did nothing when clicked (#9). A click now opens the note in the current tab, Ctrl/Cmd-click or middle-click in a new tab, and hovering with Ctrl/Cmd shows a preview.
- Copying to Word (#8): in a dark theme, header, background and status colors came along dark and looked bad on white paper. Colors are now always taken from the light theme, and translucent ones are flattened onto white.
- **Copy as Markdown table** pasted into Word as plain text, not a table (#8). It now also carries a plain table without colors, so Word and email get a table; pasting into Obsidian still gives the plain Markdown table.

## [0.9.0] - 2026-11-12

### Added
- Copying a table to another note keeps its look (#8). Select cells and press Ctrl/Cmd+C, then paste into another note: cell colors, text colors, column widths, merged cells, alignment, status columns and the header column come along. Copying part of a table makes a new table from it (if the header isn't included, the first copied row becomes the header). Pasting into Excel, Word and other apps works as before.
- Two items in the table menu: **Copy whole table** (with its styles, no need to select it first) and **Copy as Markdown table (no styles)** (a plain Markdown table without the settings comment).

### Fixed
- Clicking an option in the status column's dropdown now fills it into the cell (#6). Before, the click ended editing and the cell stayed as it was; only the arrow keys and Enter worked. Clicking a `[[` link or `#` tag suggestion had the same problem and is fixed too.

## [0.8.4] - 2026-11-12

### Fixed
- With the first column frozen in the **Zebra** style, every other row of the frozen column was see-through: columns scrolled underneath showed through it and the text overlapped. The frozen column is now opaque in every row.
- When a selected range doesn't include the first column, its blue box now goes under the frozen column instead of lying on top of it.

## [0.8.3] - 2026-11-12

### Changed
- Adjusted how the PDF export sets column widths so the plugin passes the community plugin review. No change in behavior.

## [0.8.2] - 2026-11-12

### Fixed
- **Export to PDF** now prints tables the way they look in the note: cell colors, column widths, merged cells, the table style and alignment. Before, the PDF showed Obsidian's plain table. Handles, buttons and selection are not printed.
- In the PDF, a table whose set column widths add up to more than the page is shrunk to the page width, keeping the columns' proportions, instead of being cut off on the right.

## [0.8.1] - 2026-11-11

### Fixed
- When a table (with its comment) is the last thing in a note, clicking below it now puts the cursor on a new line under the table. Before, the cursor landed at the end of the table's last row, and pressing Enter split the table from its comment: the `<!-- gogoga-table … -->` line showed up as text and the table lost its colors and column widths (#5).
- When a table is at the end of a note and the file is changed from outside (sync, another plugin) starting at the table's end, the editor now picks up the change. Before, it could be mistaken for Obsidian reformatting the table and dropped, leaving the editor out of step with the file.

## [0.8.0] - 2026-11-10

### Added
- Two new items in the table's corner menu, **Indent (under the list item above)** and **Outdent (move out of the list)**. In Live Preview the table is drawn over its lines, so Tab can't indent it; now the whole table (with its comment) can be moved under the nearest list item above, becoming that item's note (in gogoga Mind Map, that node's note), or moved out after the list. ⌘Z undoes it.

### Fixed
- In reading view, an indented table written right below a list item (the way gogoga Mind Map stores node notes) is now drawn as a table instead of showing `| a | b |` source. Before, this only worked with a blank line between them.
- Copying part of a colored text while editing a cell no longer pastes as a half `<span …>` tag, and Shift+Enter inside colored text keeps each line complete.

## [0.7.0] - 2026-11-10

### Added
- **Show formatting while editing a cell** setting (off by default): the cell editor becomes a CodeMirror editor like gogoga Mind Map's node editor — bold, italic, text colors, highlighter colors and underline show as formatted while you type, tags like `<span style=…>` stay hidden and are kept paired when you delete text, and long colored text no longer turns into a wall of tags. Typing or using an input method on a selected cell still starts editing right away. The editor is only created for a table when you first select one of its cells.

### Changed
- Drag handles work like native tables (#2): the row handle appears when the mouse is in the first column, the column handle when it's on the header row, instead of on every hovered cell. Handles hide while scrolling and come back when the mouse moves, so they no longer jump with the sticky header or lag behind the row under the mouse.

### Fixed
- The sticky header no longer shakes when scrolling quickly with a trackpad (#2), for example when scrolling up from a table further down into a long table. Tables that don't scroll sideways now use the browser's native sticky positioning, which stays put while the editor redraws content during the scroll; wide tables move the header in whole device pixels. With the header stuck to the top, the column handle shows fully inside the header instead of being cut in half.
- In reading view, the table menu button and the row handle are no longer cut in half on the left: Obsidian's table wrapper used to clip everything outside the table border. Tables that don't scroll sideways now also stick their header natively in reading view.
- Reading view tables are taken over again when Obsidian passes an empty note text to plugins (seen in a real vault after reloading): the text is read from the open note instead, so tables don't silently stay native.
- A table inside a list item could lose its indent in Live Preview and line up with the left margin instead of the list text, when the same spot had held a top-level table before (for example after switching notes).
- In reading view, tables far down a long note (rendered before Obsidian attaches them to the page) now get a sticky header too; before, the header stayed put once you scrolled to them.
- When scrolling quickly, the sticky header no longer lets the text underneath show through along its top edge or between two header rows: headers of tables that can stick now always have an opaque background.

## [0.6.0] - 2026-11-09

### Added
- **Format bar when selecting text in a cell** setting (off by default): while editing a cell, selecting text shows the same bar as gogoga Mind Map — bold, italic, strikethrough, underline, highlight, text colors, highlighter colors and clear. It works in Live Preview and reading view. Mod+U now underlines the selected text while editing (`<u>…</u>`).

### Changed
- Deleting rows and columns follows the selection (#4): after selecting several cells, the right-click menu (and the row / column handle menus) offers **Delete 2 rows** / **Delete 3 columns** and so on, instead of greying out Delete row and Delete column. The header row still can't be deleted, and at least one data row and one column are kept.

### Fixed
- With crosshair highlight on, the row highlight now grows with the cell when the text wraps while editing, instead of covering only the first line.

## [0.5.1] - 2026-11-09

### Fixed
- In notes with tables, clicking text below the tables could land on the next line, for example clicking the paragraph right above a heading selected the heading instead. Each table's top and bottom margin wasn't counted in its height, so every table shifted the lines after it by 18 px.

## [0.5.0] - 2026-11-08

### Added
- Paste a table copied from Excel, WPS, Numbers, Feishu, Google Sheets or a web page into your note and it becomes a table, with the first row as the header (#1). Only content that is just a table (at least 2 rows and 2 columns) is converted; inside code blocks, math and frontmatter it pastes as before. Undo once to get back.

### Fixed
- Long tables no longer jitter while scrolling: the sticky header used to trail one step behind every scroll and snap back. On desktop the browser now moves the header in the same frame as the scroll; older environments keep the previous behavior. (#2)
- The sticky header now works in Reading view too; it used to stay at the top of the table there.

## [0.4.1] - 2026-11-08

### Changed
- Big tables are much faster: plain-text and number cells skip Markdown rendering, and selecting, arrow keys and the crosshair only update what changed. On a 1000 × 20 table, opening goes from 1.6 s to 0.4 s, undo from 9 s to 0.5 s, moving the selection from about 0.2 s to under 0.1 s, and switching to Reading view from 2.4 s to 0.6 s.
- Editing a cell in a big table is much faster: writing back changes only the characters that changed instead of replacing the whole table, so Obsidian's own native table updates just that cell instead of rebuilding it. On a 1000 × 20 table, editing a cell goes from about 3 s (over 10 s at worst) to about 0.1 s.

## [0.4.0] - 2026-11-08

### Added
- Multi-row headers: in the table's top-left menu, set **Header rows** to 2 or 3. Those rows are drawn as the header and stick together at the top, and sorting, totals and fill skip them, which suits grouped headers such as "Q1" over "Jan Feb Mar". Inserting or deleting rows inside the header adjusts the count, and merges can't cross the line between header and body. The file keeps the first row as the Markdown header and stores the count in the comment below the table; without the plugin the other rows show as ordinary rows.
- Freeze the header column: with **First column as header** on, the menu gains **Freeze header column**, which keeps the first column pinned on the left with a shadow along its edge while the table scrolls sideways. Turning the header column off removes the freeze too.
- Crosshair highlight (in settings, off by default): selecting a cell tints its whole row and column so large tables are easier to follow; **On selected and hovered cells** follows the mouse as well.

### Changed
- When a wide table scrolls sideways, the cut-off side now fades out. The old grey shadow sat a little inside the actual edge, leaving part of a column showing past it, which looked unfinished.

## [0.3.0] - 2026-11-07

### Added
- **Delete table** in the menu of the table button (top-left corner): removes the whole table along with its comment line; ⌘Z brings it back in Live Preview.

## [0.2.0] - 2026-11-07

### Added
- Tables indented under a list item (how gogoga Mind Map stores a table under a node) now become gogoga tables too. Obsidian doesn't render them in Live Preview, only the source, and in Reading view a table written right under the list item shows as plain text; now both views show a table aligned with the list item's text that you can edit, and write-back keeps each line's indentation.

### Fixed
- Giving header cells a background (click the header row's handle → **Background**, or select header cells) had no effect: the header's default light gray covered it, also with the Minimal and Three-line styles and while the header was stuck to the top. Header colors now show, sticky header included.
- After scrolling a wide table sideways, the row handle and the table button in the top-left corner scrolled out of sight with it. They now stay at the visible left edge, and hide when their row or column is scrolled out.

## [0.1.0] - 2026-11-06

### Added
- First version: Markdown tables in Live Preview and Reading view become Notion-style tables. Click a cell to edit, Enter / Tab to move, add rows and columns, row and column handles plus a right-click menu, drag to resize columns, seven cell backgrounds, three styles and two row spacings; on mobile, tap to edit and long-press for the menu. Select a range to color, align or clear it at once; copy and paste with Excel, Feishu and the web; merge cells; drag row and column handles to reorder; sticky headers on long tables and scroll hints on wide ones. Fill handle; a per-table corner menu (style, three-line style, header column, align all, distribute or fit widths); sort by column; duplicate rows and columns and insert many at once; checkboxes; text colors; total rows; status columns; formatting keys plus [[ link and # tag completion while editing; Insert table and Convert text to table commands. Styled HTML copy. Coexists with Advanced Tables formulas and block ids. Files stay plain Markdown tables, with widths, colors, merges and more in one comment below the table.

[Unreleased]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.69.1...HEAD
[0.69.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.69.0...0.69.1
[0.69.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.68.0...0.69.0
[0.68.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.67.2...0.68.0
[0.67.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.67.1...0.67.2
[0.67.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.67.0...0.67.1
[0.67.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.66.0...0.67.0
[0.66.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.65.0...0.66.0
[0.65.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.64.3...0.65.0
[0.64.3]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.64.2...0.64.3
[0.64.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.64.1...0.64.2
[0.64.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.64.0...0.64.1
[0.64.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.63.0...0.64.0
[0.63.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.62.0...0.63.0
[0.62.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.61.1...0.62.0
[0.61.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.61.0...0.61.1
[0.61.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.60.0...0.61.0
[0.60.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.59.1...0.60.0
[0.59.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.59.0...0.59.1
[0.59.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.58.0...0.59.0
[0.58.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.57.0...0.58.0
[0.57.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.56.0...0.57.0
[0.56.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.55.0...0.56.0
[0.55.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.54.0...0.55.0
[0.54.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.53.0...0.54.0
[0.53.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.52.2...0.53.0
[0.52.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.52.1...0.52.2
[0.52.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.52.0...0.52.1
[0.52.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.51.1...0.52.0
[0.51.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.51.0...0.51.1
[0.51.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.50.2...0.51.0
[0.50.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.50.1...0.50.2
[0.50.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.50.0...0.50.1
[0.50.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.49.0...0.50.0
[0.49.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.48.0...0.49.0
[0.48.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.47.0...0.48.0
[0.47.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.46.0...0.47.0
[0.46.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.45.0...0.46.0
[0.45.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.44.1...0.45.0
[0.44.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.44.0...0.44.1
[0.44.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.43.0...0.44.0
[0.43.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.42.0...0.43.0
[0.42.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.41.0...0.42.0
[0.41.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.40.0...0.41.0
[0.40.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.39.1...0.40.0
[0.39.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.39.0...0.39.1
[0.39.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.38.0...0.39.0
[0.38.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.37.0...0.38.0
[0.37.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.36.1...0.37.0
[0.36.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.36.0...0.36.1
[0.36.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.35.0...0.36.0
[0.35.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.34.2...0.35.0
[0.34.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.34.1...0.34.2
[0.34.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.34.0...0.34.1
[0.34.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.33.2...0.34.0
[0.33.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.33.1...0.33.2
[0.33.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.33.0...0.33.1
[0.33.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.32.2...0.33.0
[0.32.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.32.1...0.32.2
[0.32.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.32.0...0.32.1
[0.32.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.31.3...0.32.0
[0.31.3]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.31.2...0.31.3
[0.31.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.31.1...0.31.2
[0.31.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.31.0...0.31.1
[0.31.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.30.1...0.31.0
[0.30.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.30.0...0.30.1
[0.30.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.29.0...0.30.0
[0.29.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.28.0...0.29.0
[0.28.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.27.1...0.28.0
[0.27.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.27.0...0.27.1
[0.27.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.26.0...0.27.0
[0.26.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.25.0...0.26.0
[0.25.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.24.1...0.25.0
[0.24.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.24.0...0.24.1
[0.24.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.23.4...0.24.0
[0.23.4]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.23.3...0.23.4
[0.23.3]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.23.2...0.23.3
[0.23.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.23.1...0.23.2
[0.23.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.23.0...0.23.1
[0.23.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.22.1...0.23.0
[0.22.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.22.0...0.22.1
[0.22.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.21.0...0.22.0
[0.21.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.20.0...0.21.0
[0.20.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.19.3...0.20.0
[0.19.3]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.19.2...0.19.3
[0.19.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.19.1...0.19.2
[0.19.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.19.0...0.19.1
[0.19.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.18.0...0.19.0
[0.18.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.17.5...0.18.0
[0.17.5]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.17.4...0.17.5
[0.17.4]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.17.3...0.17.4
[0.17.3]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.17.2...0.17.3
[0.17.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.17.1...0.17.2
[0.17.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.17.0...0.17.1
[0.17.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.16.0...0.17.0
[0.16.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.15.2...0.16.0
[0.15.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.15.1...0.15.2
[0.15.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.15.0...0.15.1
[0.15.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.14.0...0.15.0
[0.14.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.13.3...0.14.0
[0.13.3]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.13.2...0.13.3
[0.13.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.13.1...0.13.2
[0.13.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.13.0...0.13.1
[0.13.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.12.2...0.13.0
[0.12.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.12.1...0.12.2
[0.12.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.12.0...0.12.1
[0.12.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.11.0...0.12.0
[0.11.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.10.0...0.11.0
[0.10.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.9.1...0.10.0
[0.9.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.9.0...0.9.1
[0.9.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.8.4...0.9.0
[0.8.4]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.8.3...0.8.4
[0.8.3]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.8.2...0.8.3
[0.8.2]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.8.1...0.8.2
[0.8.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.8.0...0.8.1
[0.8.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.7.0...0.8.0
[0.7.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.6.0...0.7.0
[0.6.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.5.1...0.6.0
[0.5.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.5.0...0.5.1
[0.5.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.4.1...0.5.0
[0.4.1]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.4.0...0.4.1
[0.4.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.3.0...0.4.0
[0.3.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.2.0...0.3.0
[0.2.0]: https://github.com/JackWeiGogoga/gogoga-table/compare/0.1.0...0.2.0
[0.1.0]: https://github.com/JackWeiGogoga/gogoga-table/releases/tag/0.1.0
