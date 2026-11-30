# Frame and Controls Plan

Status: proposed, revised 2026-11-25 (second revision: edit mode, inventory navigation, page widths, alerts that scroll away). Not started. Replaces the page header, table header, sticky header, page menu, settings menu and alert tray described in [views-and-renderers-plan.md](views-and-renderers-plan.md) once built; update that file as each step lands.

Demo: [docs/frame-demo.html](../frame-demo.html), served at `http://127.0.0.1:5500/docs/frame-demo.html`. It is a standalone mock-up with fake data, it imports no app code, and it is deleted when step 5 lands.

**Goal: harmony.** The measure is a smaller codebase and a shorter header. Each old system below is removed and replaced by one simpler system, not kept alongside it.

## Research

Guidance from design systems and usability research that shaped the rules below:

- **Position shows scope, one level per row.** Global navigation sits above local navigation; deep structures produce local navigation that takes too much of the screen, and deeper hierarchies disorient. ([NN/g, local navigation](https://www.nngroup.com/articles/local-navigation/); [NN/g, flat vs deep](https://www.nngroup.com/articles/flat-vs-deep-hierarchy/))
- **Sticky bars cost space on every screen.** Keep them minimal and question each one. Under about 100px of fixed chrome on phones. ([NN/g, sticky headers](https://www.nngroup.com/articles/sticky-headers/); [Adobe XD](https://xd.adobe.com/ideas/process/ui-design/best-practices-designing-fixed-elements))
- **One page header: breadcrumb, title and actions together.** Atlassian, SAP Fiori, Carbon and Wix all draw one page-header component, not a breadcrumb bar above a title bar. ([Atlassian](https://atlassian.design/components/page-header); [Fiori](https://www.sap.com/design-system/fiori-design-web/v1-145/page-types/page-layouts/page-header/usage))
- **Header content scrolls away; the title and actions stay.** Fiori's dynamic page. ([Fiori, dynamic page](https://www.sap.com/design-system/fiori-design-web/v1-139/page-types/page-layouts/dynamic-page-layout/usage))
- **Don't hide navigation on desktop.** In NN/g's study, hidden navigation was used less and found more slowly on desktop as well as on mobile. Tools may go in a menu; links to other pages may not. ([NN/g, hamburger menus](https://www.nngroup.com/articles/hamburger-menus/))
- **Breadcrumbs supplement navigation, never replace it.** ([NN/g, breadcrumbs](https://www.nngroup.com/articles/breadcrumbs/))
- **Don't mix navigation and in-page view controls in one control.** ([NN/g, tabs used right](https://www.nngroup.com/articles/tabs-used-right/))
- **Edits are a draft you can leave and come back to.** In Fiori's draft handling, changes are kept as a draft while you move between pages, the draft is the edit lock, and edit mode shows its finalizing actions (Save, Discard draft) in a footer bar. ([Fiori, draft handling](https://www.sap.com/design-system/fiori-design-web/v1-148/foundations/best-practices/global-patterns/object-handling/draft-handling); [Fiori, object page footer bar](https://www.sap.com/design-system/fiori-design-web/v1-142/discover/frameworks/sap-fiori-elements/object-page/object-page-footer-bar-sap-fiori-elements))
- **About three quick filters, the rest behind one control; filters that are on are always visible.** ([WPP toolbar](https://developers.os.wpp.com/docs/design-system/components/selection-and-input/toolbar); [Genesys Spark](https://spark.genesys.com/latest/patterns/table-filtering/overview-QwBXFv4E))

## Header budget

The rules every page follows:

1. **Two bars on top at most: the app bar and the page bar.** On phones and on the dashboard the app bar scrolls away when you scroll down and comes back when you scroll up; the page bar stays.
2. **The page bar never hides and never changes with the mode.** It holds navigation (the breadcrumb, related links) and what you work with: search, the view's controls, the Edit toggle, the page's alert button and ☰. So navigation is always one click away, editing or not.
3. **Header content scrolls with the body.** The page note and page banners sit at the top of the body, as one stack. Once they have scrolled out of view, the page bar shows the ⚠ button with their count. Nothing collapses.
4. **Nothing pops into a bar.** A control that comes and goes (the page's and the app's alert buttons, a dashboard card's "N unsaved" chip) grows in and out sideways, so its neighbours slide instead of jumping. One CSS transition, nothing measured: its wrapper's single grid column goes from `minmax(0, 0fr)` to `minmax(0, 1fr)`, the control's own width, while a negative margin the size of the bar's gap goes to 0. The `minmax(0, …)` matters: with a plain `0fr` the control's padding holds the column open, and the bar jumps by that much at both ends.
5. **Navigation stays visible on desktop.** Related pages are links beside the title. They move into the menu only at narrow width.
6. **Tools go in the menu.** Print, bookmark, share, add to dashboard, page note, preferences and domain tools live in ☰.
7. **Edit is a mode you switch on and off in one place,** the page bar's Edit toggle, at its far right beside ☰. Its tools are a bar at the bottom of the frame, present only in edit mode, built like the page bar: state on the left, the frequent actions inline, the rest in its own tools menu (a wrench, not ☰).
8. **State replaces the control it blocks.** While someone else holds the lock, the Edit toggle becomes 🔒 Locked, and pressing it opens a modal that says who holds the lock, with the lock controls (Remove lock, or Claim this device when it's your own on another device). "Refresh to edit" disables the toggle with its reason. There is no lock banner or lock card.
9. **A view control hidden in a menu and not at its default shows as a card in the page bar.** A filter that's on is never invisible, and it says what it is: "Next 90 days ×", "Show: History ×", "Groups hidden ×". The card opens ☰ (where the control is); its × puts the control back to its default. Several join as one bar, and they grow in and out (rule 4). There are no notification dots anywhere: a dot only says something differs, so the spec uses cards that say what.
10. **Width decides placement, not measuring.** The frame's container size tier (`wide`, `medium`, `narrow`, the existing thresholds) picks what is inline and what is in the menu. Nothing measures the bar's contents.
11. **Pages are page-width.** A frame is at most `--page-width-large` (1000px) wide, centred, like today's `.container`. Only the schedule and the design queue are wide (today's `.wide-table`): their tables are the work. A narrower page's wide table scrolls sideways inside its frame.
12. **Related things join into bars and stacks.** Controls that belong together form one joined group, a bar across (`.button-bar`) or a stack down (`.stack`): members 2px apart, only the group's outer corners round. In the page bar, search and the filters are one bar, the view switch another, and the Edit toggle with ☰ a third (the page's actions). Lists are stacks: the page note and banners, every alert list, the dashboard notices, and each section of a menu. Separate groups keep the bar's normal gap between them.

| Tier | Title | Related links | View controls | Edit toggle | Edit bar |
|---|---|---|---|---|---|
| `wide` (≥ 1000px) | full breadcrumb | inline | inline (search, filter, Show ▾, view switch) | labelled | ✎ "Editing · N changes", Undo, Redo, Save, 🔧 |
| `medium` (600–999px) | current page with ← to its parent | inline | search and view switch inline, the rest in ☰ View | labelled | the same |
| `narrow` (< 600px) | current page with ← | in ☰ Navigate | search inline, the rest in ☰ View | icon only | ✎ "N changes", Undo, Redo, Save, 🔧 |

Dashboard cards and phones get these rules through the same tier. A dashboard card is always `narrow` (see Frame), and a page frame is measured on its own container. This replaces the compact-page special case (`compactPage`) and the viewport check for page chrome. `viewportChrome.compact` keeps driving only the app bar.

## Frame

```
app bar        [logo] [Dashboard Inventory Packlists Schedule Reports] … [app alerts] [Logout | ⋮]
critical strip (only while signed out or outdated)
┌ page bar     [Inventory / Furniture] [Proposals] … [search|Show ▾] [⚠ 2] [✎ Edit|☰]
│ body         page note · page banners      ← one stack; scrolls away, then ⚠ shows in the page bar
│              the view                      ← the body is its scroller, both ways
└ edit bar     (edit mode only) [✎] Editing · 3 changes … [↶ ↷] [Save] [🔧 New Item, Discard, edit tools]
```

- **The app bar sits outside the scroller.** `#app-content` starts below the app bar instead of running underneath it. Sticky elements then stick at `top: 0`, and the navbar offset plumbing (`--navbar-sticky-offset`, the `getBoundingClientRect` reads in `useStickyHeader`) goes.
- **The app bar scrolls away on compact viewports and on the dashboard** (`scrollHider`'s steps: hide after a scroll down, show after a scroll up or at the top). It follows the page's scroller: a page frame's body, or the dashboard itself when its cards don't fit the screen (always on a phone, where cards stack). Scrolling inside a dashboard card doesn't move it. The frame grows into the space.
- **The page bar sits outside the body**, so it needs no sticky logic. The edit bar does too, at the bottom.
- **Header content is the top of the body.** It keeps the body's width while the view scrolls sideways (`position: sticky; left: 0; width: 100cqi`, the same rule as the details panel). The body's one scroll listener (which also draws the sideways cue, see Tables) shows the page bar's ⚠ button once the header content is above the top. This replaces the first revision's collapse, its guard against collapse loops, and every banner component's scroll listener.
- **The page bar has two groups,** the title (breadcrumb, related links) and the tools. When both don't fit on one line, the tools take a second line, whole, and the title keeps the first; a title is never cut short with an ellipsis (a very long one wraps). This matters most on phones and dashboard cards.
- **A page's theme is its primary and secondary colour.** Views already declare a theme (inventory purple; pack lists and the design queue gray; reports blue), which colours their table headings and buttons today. The frame passes it on as two colours: the primary for the page's links (breadcrumb, related links, link rows and cards, "Pack list ›" in cells) and its plain buttons and chosen options, and the secondary, a lighter shade, for the selected link (the breadcrumb's current page). No stripe and no tinted header: the colour lives in what you click. The app bar is outside every frame, so primary navigation is always blue and light blue. Gray means no colour, so gray pages stay blue. Colours with a meaning keep it on every page: green saves, red deletes and marks edits, and severity colours (orange, blue info) stay as they are.
- **The view is the scroller.** In a frame that holds one view (most pages), the body *is* the view's scroll box in both directions. See Tables.
- **Frames with several blocks** (pack list details) keep a plain page bar. Each table there keeps its own in-flow `ContentHeaderComponent` with non-sticky headings, as pack list crate tables have today.
- **Dashboard cards are phone-sized frames.** A card frame is always `narrow`, whatever its width, so it looks and works like the page on a phone: title, search, ⚠, ☰ (with its tools), expand, and the header content at the top of its body. Two differences:
  - **No editing on the dashboard.** The card's Edit toggle opens the page full size in edit mode.
  - **Drafts show on the card**: an "N unsaved" chip beside the title, which opens the page.
  The `showDashboardHeaders` setting, the arrange bar's Show/Hide Headers button and the header-less card variant go. The notices card stays bare.
- **Print is unchanged.** The print frame (`.print-frame`, landed in fdf597a) keeps drawing the print header as a repeated table heading. It wraps the body; the page bar and edit bar are hidden in print. Folding it into the screen frame would only move the `display: contents` trick, since a body that scrolls on screen can't be a table.

## Controls

| Category | Page scope | App scope |
|---|---|---|
| **Navigate** | Breadcrumb as the title; related pages as links after it (Proposals, Design Queue); category cards on the inventory page | Section links |
| **View** | Search; one filter (schedule filter); `Show ▾` for the page's `ParamToggles`; the view switch | Dark mode, analysis level |
| **Tool** | ☰: print, bookmark, share, add to dashboard, page note, preferences, domain tools | ⋮: arrange dashboard, log out |
| **Edit** | Edit toggle in the page bar; edit bar at the bottom in edit mode (Undo, Redo, Save; its tools menu, 🔧, for the rest); the selection bubble | Drafts in the app alerts |
| **Alert** | Page banners at the top of the body; the page bar's ⚠ button once they've scrolled away | App alert button; critical strip |

- **One `Dropdown` draws every menu:** ☰, ⋮, the mobile section menu, `Show ▾` and both alert buttons. It's built on the `popover` attribute (top layer, closes on an outside click or Esc) and placed under its button by a few lines of JS. Menus stop being modals, and the selection bubble's "More" uses it too.
- **`Show ▾`:** a page's on/off URL toggles in one dropdown of checkboxes. The button names what's on ("Show: Pending, History"). It stays a `ParamToggles` declaration, drawn differently. When it's in ☰ (medium and narrow), what's on shows as a card in the page bar instead (rule 9).
- **Applied cards** come from the same URL state as the controls: each page view control knows its default (`ParamToggles` defaults, the schedule filter's default), so the frame draws a card for every one that differs while it's in ☰, with no wiring per page.
- **Navigation and view never share a control.** Related links look like links; the view switch is an icon toggle; categories are pages, not a filter (see Inventory).
- **No measuring:** the tier table in the header budget decides inline vs menu.

**How pages give the frame their controls.** The frame (`ContainerComponent`) provides a reactive `frame` object, and the page sets its parts in its own computed state:

```js
inject: ['frame'],
created() {
    this.frame.use(this, {
        links: () => [{ label: 'Design Queue', to: 'schedule/design-queue' }],
        tools: () => [{ label: 'Manage Transshipments', icon: 'local_shipping', fn: this.openTransshipments }],
        edit: () => this.editState   // { editing, changes, canUndo, canRedo, blockedBy, setEditing, newRow, tools, save, discard, undo, redo } or null
    });
}
```

- The frame adds the shared tools (print, bookmark, share, dashboard, page note, preferences).
- **View controls need no wiring.** Search (`searchTerm`), the view (`?view=`), filters and toggles are already URL state, so the page bar draws them bound to the URL, and the view reads the same parameters. The only value going up is the search match count, which the view reports to `frame`.
- `DataView` takes `headerInFrame`. When it's set, it draws no `ContentHeaderComponent`; the frame sets it on single-view frames.
- This replaces `HamburgerMenuRegistry`, a global registry keyed by container type, with a per-frame object. Each dashboard card gets its own.

**Where today's controls go:**

| Today | Becomes |
|---|---|
| Container header: breadcrumb, ☰, print/bookmark/share, compact X | Page bar title; ☰ Tools; the X goes (← to parent on narrow) |
| `ContentHeaderComponent` on single-view pages | Page bar (`headerInFrame`) |
| `ContentHeaderComponent` on multi-block pages | Unchanged, in flow |
| Search with match count, next/previous, hide-rows toggle | Page bar search, unchanged |
| Refresh / Discard (red when dirty) | Refresh in ☰ Tools; Discard in the edit bar |
| `ScheduleFilterSelect` | The page's one filter (View) |
| `InventoryCategoryFilter`, the all-items overview table | Removed: category cards navigate to category pages |
| Inventory: Pending, Proposals toggles | `Show ▾` |
| Inventory: See Edit History / Back to Table | `Show ▾` History |
| Inventory: Clear Filter | Removed: the search box clears itself |
| Inventory: View Proposals button | Related link |
| Inventory category card: "Unsaved changes" and Save | "N unsaved changes" on the card; saving happens on the page, where the changes show |
| Schedule menu: Design Queue | Related link |
| Schedule menu: Manage Transshipments | ☰ Tools |
| Pack list menu: Create / Duplicate | ☰ Tools |
| Pack list table menu: Refresh | ☰ Tools |
| Pack list table menu: Show / Hide All Groups | ☰ View |
| Pack list table menu: Clear All Alerts | The edit bar's tools menu (🔧) |
| Pack list Edit / View buttons | The Edit toggle |
| Table Save, Undo, Redo | Edit bar, inline |
| Table New Item, Discard | The edit bar's tools menu (🔧) |
| Lock banner ("Locked for edit by"), lock removal in ☰ | The Edit toggle becomes 🔒 Locked; it opens the lock modal: who holds it, Remove lock |
| "Claim this device" lock banner | Claim this device in the lock modal |
| Page note, preferences, dashboard toggle | ☰ Tools |
| Settings modal: dark mode, analysis level, arrange dashboard | ⋮ |
| Settings modal: Open Page Menu | Removed |
| Sign out | Logout beside ⋮, as today; in the app bar's ☰ on compact viewports |
| Mobile nav panel | ☰ Dropdown in the app bar: sections, then app controls |
| Pack list row selection bubble | Still vertical and row-anchored, in the edit look: ✎ block, the count, then Delete, Group, the wrench 🔧 (row tools: add a row, hide alerts, highlight), clear as one stack |
| Schedule and pack list list "Pack list" buttons, other `to` row actions | Links ("Pack list ›") |
| The ☷ symbol: the default row action icon (`resolveAction`'s details, a `to` action without an icon), the reports' details buttons, the pack list's "View Packlist Details" | A chevron symbol button: › to go to or open more about the row, turned down (⌄) while a row's details are open inline; the pack list's becomes the related link "Details ›" |
| Breadcrumb segments (gray text) | Links; the current page in the selected light blue, underlined |
| Active section link (light blue) | Kept, and underlined |
| Corner tray (`NotificationBubbleOverlay`) | Page bar ⚠ button |

## Visual language

**What a control does decides how it looks, everywhere:** the app bar, breadcrumbs, related links, menus, cards, table cells and banners. Four kinds:

| Kind | Element | Look | Examples |
|---|---|---|---|
| **Navigate** (go somewhere) | `<a href>` | Bold text in the page's primary colour (blue, or its theme), underlined on hover. **Selected** in a set of links is the secondary colour (light blue, `--color-primary-light`, or the theme's lighter shade), and in a row (the full-width app bar, a breadcrumb trail) it is also underlined, a little heavier. A **lone title** (a dashboard card, the page bar on a phone or tablet, the compact app bar's section) is plain black | Section links, breadcrumb, related links |
| — in a box | `<a>` in a white box | Blue text ending in **›**. Hover gives a stronger bottom border instead of an underline; selected is the lighter blue with a stronger bottom border in that blue. The box never fills | Dropdown rows (☰ Navigate, the phone section menu), inventory category cards, schedule cards |
| — on a coloured ground | `<a>` | The text colour (black; light in dark mode) ending in **›**, so links in banners and the edit look don't fight their background | "Open ›" in an alert, "View ›", a card's "1 unsaved ›" |
| — standing alone in a cell | `<a>` | Blue text ending in **›** | "Pack list ›" in a table cell |
| — related links | `<a>` | Beside the breadcrumb, past a 2px divider with a little more room on either side than between crumbs; each ends in **›**, so they read as other places to go, not as part of the trail | "Design Queue ›", "Proposals ›", "Details ›" |
| — icon only | `<a class="button-symbol white">` | White symbol button with a **black** icon (a tool's icon is gray) | ← to the parent, a card's expand, the item timeline |
| **Act** (do something) | `<button>` | Filled: the primary colour, green to save, red to delete. Tools: white symbol buttons with a gray icon. Never underlined | Save, Resolve, Delete, ☰, print |
| **Choose** (change what you see) | `<button>` group | White buttons; the chosen one filled in the primary colour | View switch; the Edit toggle (pressed while editing, filled red) |
| **Edit** (unsaved work, edit tools) | `.edit-flag` | Light red ground, a normal 1px red border all around, and a red block with the editing sign ✎ at its start (on the left; on top in the vertical row bubble) | Edit bar, selection bubble, draft alerts, "N unsaved" chips, the unsaved-changes prompt |

- **Heights match across a header or panel row, by the app's current method** (styles.css and global.css today): every text control (button, field, select) has the same padding (`.375rem .5rem`) and font size (`1rem`), so they come out the same height; symbol buttons are at least 28px square and, inside a `.button-bar`, stretch to the row (`height: auto; min-height: 28px`); bars take their top and bottom padding from `--bar-padding-block`, which the short tier reduces; and the view menu stretches between a symbol's height and `--control-height`. The frame's page bar, edit bar, selection bubble, banners' action bars and menus follow it. The demo does not: its symbol buttons are a fixed 28px beside taller fields, so its rows don't line up exactly. Build to the app's method, not the demo's.
- **One symbol for "more about this": the chevron.** ☷ goes everywhere. A symbol button that goes to a row's page, or opens its details in a modal, shows `chevron_right` (›); one that opens the row's details inline shows the same chevron turned down (`expand_more`) while they're open, the usual disclosure pattern. The default action icon in `resolveView` becomes `chevron_right` (a material symbol name, which renderers already accept). Like other navigating symbols, a chevron that navigates is an `<a>` with a black icon.
- **The › is never underlined.** It is an inline block after the text, so a link's underline (on hover, or where you are) stops at the text instead of running on with a gap.
- **A primary, a secondary and black.** The primary colour for every link, the secondary for the selected one in a set of links, and black for a lone title. In the app bar they are always blue and light blue (as today); on a themed page they are its theme (see Frame). A title that stands alone isn't a choice among links, so it doesn't take the selected colour.
- **Bars and stacks** (header budget rule 12): related controls join into one group, across or down, the way `.button-bar` and the selection bubble already do. A dropdown's menu is never counted as a member, so a dropdown can sit inside a bar.
- **Why links are `<a>`:** a real `href` (the hash route) gives middle-click, open in a new tab and copy link for free, and the element alone decides the look, so no class can make a link look like a button or the reverse.
- **Row actions need no new data.** The views plan's `ActionDef` already says which it is: an action with `to` draws as a link ("Label ›"), one with `run` as a button. Banner and alert actions follow the same rule.
- **The primary colour means two things only in a filled box:** an action button, or the chosen option of a switch. Link text is never filled.
- **Red is shared** with delete buttons and critical alerts. The edit look stays apart by its ✎ block and its lighter ground (the transparent red of an unsaved cell, where a critical banner has the stronger red background); it is never a filled bar.
- **In styles.css:** the link rule replaces `nav #navbar a` and the breadcrumb's gray segments, reading two custom properties (`--link`, `--link-selected`) that a themed frame sets; boxed links reuse `.card` and the `Dropdown` row (`a.card`, `a.item`); `.edit-flag`, `.edit-sign` and `.stack` are new shared classes with one job each, and `.button-bar`'s corner rules skip a dropdown's menu. The changed-cell tint (`td.cell-unsaved`) is already the edit ground.

## Edit

**One pattern for every page that edits through a store:** inventory categories, proposals and pack lists. The design queue stays `instant` (each tick is written at once) with no Edit toggle and no edit bar. Page notes are edited from ☰ in their own modal.

- **The Edit toggle** enters and leaves edit mode. It sits at the far right of the page bar, joined with ☰ as the page's actions, apart from the view controls. It is one button labelled Edit (its icon alone at narrow width): white while off, filled red with a white ✎ while on (pressed), so it takes little room and the mode shows at the top as well as in the edit bar. Edit mode is in the URL, `?{"edit":true}`, as pack lists have it today.
- **Every edit surface has the edit look** (see Visual language): the edit bar, the selection bubble, draft alerts and chips, and the unsaved-changes prompt's header. The Edit toggle is filled red while on, so the mode reads at the top and the bottom of the frame.
- **The edit bar** sits at the bottom of the frame in edit mode. It follows the page bar's rules: state on the left (✎, "Editing · N changes"), the frequent actions inline (Undo, Redo, Save), and everything else in its own tools menu, which opens upward from a wrench button (the `build` symbol), so it never reads as the page menu ☰: New Item, the page's edit-only tools (Clear all alerts on pack lists) and Discard changes. Discard sits in the menu so it is never next to Save. The bar is reachable by thumb on a phone, and it leaves the page bar, with its breadcrumb, links and view controls, exactly as it was. Search, filters and `Show ▾` keep working while editing. Save keeps edit mode on, for the next change; pressing Edit again leaves it.
- **Pages give the frame their edit tools** through `edit().tools`, as they give it page tools through `tools`.
- **Unsaved changes are a draft.** You can leave the page with changes, from any link, and they stay. This is what the stores already do: a modified store keeps its edits in memory and backs them up to user data (reactive store auto-save), which also carries them across a reload or to another device.
- **A page with a draft stays in edit mode.** It opens in edit mode whatever the URL says, and its toggle can't be turned off until the draft is saved or discarded: pressing Edit again asks "Save your N changes?" with Save, Discard and Keep editing. That is the only unsaved-changes prompt; navigation never asks.
- **Where drafts show:**
  - in the app's notifications: an alert per draft ("Furniture: 3 unsaved changes", Open ›) in the app alert button, which counts them, and on the dashboard's notices card;
  - "N unsaved changes" on the inventory category card;
  - an "N unsaved" chip on a dashboard card.

  The primary navigation carries no unsaved marker: section links stay plain navigation, and the app's notifications are the one place that lists every draft.
- **The draft is the lock**, as today. Entering edit mode changes nothing on the server; the first change takes the lock behind it (`editWithLock`), so an idle edit mode blocks no one. The lock is held until the draft is saved or discarded, and others see 🔒 Locked in place of their Edit toggle. It opens the lock modal: who holds the lock, Remove lock (which warns that the holder may have unsaved changes), and Claim this device when the holder is you on another device.
- **Undo and redo** come from `undoRegistry`, which is per route, so the edit bar can call them without reaching into the table.
- **The pack list's row edit bubble stays vertical**, as it is today (`.selection-action-bubble`, beside the first selected row), and takes the edit look turned on its side: the red ✎ block on top, the number of selected rows under it, then its buttons as one joined stack (Delete, Group, the wrench 🔧 for the row tools: add a row, hide alerts, highlight; clear), on the light red ground inside the edit look's red border. Its buttons keep their colours (Delete red, the rest white symbols). Like the edit bar's, its menu is a wrench, not ☰: ☰ is only ever the page menu. Where it sits is covered under Tables.
- **Outdated or signed out:** the Edit toggle is disabled with "Refresh to edit" (`isAppOutdated`) or "Sign in to edit" beside it. A page that already has a draft stays in edit mode, and its Save reads "Refresh to save" or "Sign in to save"; the draft is kept.

## Tables

**The view is the scroller.** In a single-view frame, the body is the table's scroll box (`overflow: auto` both ways) and the table has no `.table-wrapper` of its own. So:

- `thead` sticks natively at `top: 0`, frozen columns at `left`, and end columns at `right`. A sideways box catching vertical sticking is no longer a problem, because there's only one box.
- The sideways scrollbar is at the bottom of the frame (above the edit bar), always on screen. It no longer sits under a long table, so no extra scrollbar above the headings is needed.
- **Sideways scrolling shows on every browser.** Firefox on Windows follows the system's "Always show scrollbars" setting; with it off, scrollbars are overlays that hide until hovered, and no CSS turns that off. So the table draws its own cue: the frozen column casts a shadow while there's more to the left, and the end column while there's more to the right. The body's scroll listener (and its resize observer) sets two classes, more left and more right, so it costs one check per scroll. The body's scrollbar uses the standard `scrollbar-color` and `scrollbar-width`, so it looks the same in Chrome (121+) and Firefox.
- The details panel sticks left at the box's width with `container-type: inline-size` on the body and `width: 100cqi`, so `tableWrapperWidth` goes. The header content uses the same rule.
- **No other JS.** The first draft's `useTableHeadings` (copied widths, a synced headings row, an extra scrollbar) is dropped.
- **Cards and calendar** use the same rule: the body is their scroller, and their headers stick natively.
- **Multi-block frames** (pack list details) work the same way: their one table's headings stick to the body like any page's. A nested table (inside a cell) keeps its own box.
- **Modals** hosting one view apply the same rule to the modal body.
- **Print** opens the scroll boxes (the print stylesheet already sets `overflow: visible`).

**What stays: the table styling and the pack list table, as built.** This plan changes only where a table scrolls and how its headings stick. The demo's table is a simplified stand-in, not a design.
- **Table styling** (styles.css) stays as it is: cell borders and padding, the heading row (gray, or the view's theme colour), row and value colours and decorations, the row details panel, the editable cell states (`cell-unsaved`, `cell-failed`, the original-value hint), search highlights, drag handles, the row add buttons, marked-for-deletion rows, the selection overlay, row groups, thumbnails and the number-cell calculation.
- **The pack list table** stays as it is: one outer crates table (`packlist-crates`) whose rows each hold a nested items table with no heading row of its own; Piece #; drag and drop and cut and paste between crates; the row add buttons; item groups (`MetaData`); the print-only Pack and Check columns. The demo flattens crates into group rows only to keep the mock-up short. In the frame, the body becomes the outer table's scroller, so the outer heading row sticks as any table's does. Its header-area buttons move to the page bar: Edit and View become the Edit toggle, and the ☷ details button becomes the related link "Details ›".
- **The pack list's row edit bubble** keeps its vertical shape and its actions (restyled as under Edit). Today it sits to the left of the table, beside the drag handles; inside a frame's scroller that spot is clipped, so in a frame it sits just inside the table, past the drag handles, beside the first selected row.

**Deleted:**
- `useStickyHeader.js`.
- The table's fixed-position headings copy: activation, spacer, measured left and width, peak-height cache, container-bottom checks, `cloneDetailsStickyTransform`, the 360px rule.
- `--navbar-sticky-offset` and the card offset plumbing; the short-screen hide mode.
- The same spacer and fixed-position setup in `cardsComponent` and `calendarComponent`.
- `tableWrapperWidth`.

## Alerts

| Level | Source | Shown | Once scrolled away |
|---|---|---|---|
| **App** | `appBanners` (app.js), bookmarks, drafts | App bar alert button with a count, coloured by the worst; the notices card | — |
| **App, the strip** | Signed out, outdated version (marked to show as the strip) | A strip under the app bar, until resolved | Never: it's a state and rare. Other critical app alerts (a shortage) stay in the alert button |
| **Page** | `$notify` banners for the page, index issues, conflicts | At the top of the body, in one stack under the page note | The page bar's ⚠ button (count, worst colour), which lists them as a stack |
| **Row** | View `decorations`, pack list item alerts | On their row | Not in this plan |

**Every alert follows the app's colour guide**, the severity scale (`data_management/utils/severity.js`, coloured in `application/utils/severity.js`): one meaning, one colour, everywhere.

| Severity | Colour | Means | Symbol | Dismiss |
|---|---|---|---|---|
| critical | red | wrong now: a shortage, a write conflict, a broken link | ⚠ | no (a state) |
| warning | orange | at risk or needs action: no spare, offline, an update to load | ⚠ | yes |
| attention | yellow | incomplete: not in inventory, an undeclared variant | ⚠ | yes |
| review | purple | differs: a description that doesn't match | ℹ | yes |
| note | white | minor: a close match, low but sufficient stock | ℹ | yes |
| info | blue | information | ℹ (bookmarks: 🔖) | yes |
| neutral | gray | settled or inactive status | ℹ | yes |
| success | green | done | ℹ | yes |

- **A banner is drawn as the app's:** a card on the colour's light ground with the colour's border (yellow and white keep the plain border), the symbol, the message, then the action and Dismiss joined in a bar in the same colour (the action filled, as `button.<colour>`). An action that only navigates is a link ending in › instead (see Visual language).
- **The alert buttons** (page ⚠ and the app bar's) are filled in the worst severity's colour, with its symbol and the count.
- **Drafts are not a severity.** They take the edit look (see Edit) and can't be dismissed; they go when the draft is saved or discarded.
- **The page note is a white card** (its Normal colour), the first member of the page's stack, above its banners. A note saved with a colour or size (the note editor's Color and Size, stored with the note) keeps it, so existing notes don't change. It isn't an alert, so it never folds into ⚠.

- **Removed:** `NotificationBubbleOverlay`; the bus's scrolled-out reports (`setScrolledOut`, `getAllScrolledOutBanners`); each banner component's scroll listener. The frame body's one scroll listener replaces them.
- **The lock banner goes** (rule 8), and "Claim this device" moves into the lock modal. The conflict banner stays, because it needs an action.
- **Moving pack list row alerts onto `decorations`** (and the row-alert summary) is a separate refactor. Nothing in the header depends on it.

## Inventory

**Categories are navigation; filters are view.** Today the inventory mixes the two: a category dropdown that filters one table, beside toggles that filter rows. Now a category is a page you go to, and the page bar's controls only change what you see on it.

- **`inventory`: the category cards.** One card per category, opening `inventory/<category>`. Each card shows the item count and its state: "Locked by *name*" or "N unsaved changes". The page has no table and no view switch.
  - **Search finds items across categories:** the cards narrow to the categories with matches and show the match count, and a card opens its category with the search applied. It reads `getAllInventoryData`, which the overview table reads today.
- **`inventory/<category>`: one category**, a single view with the Edit toggle.
  - **`Show ▾`:** Pending and Proposals (today's toggles) and History. History is a toggle (`?{"history":true}`) that replaces the edit-history page; `inventory/<category>/edit-history` stays as a one-line alias.
  - **History is one table.** Deleted items join the history rows as gray rows, and their date, user and note go in the history columns. In edit mode they get Restore (admins). The page stays single-view.
  - **Related link:** Proposals. **Row action:** the item timeline, as today.
  - Another category is two clicks away, through the breadcrumb and its card.
- **Removed:** the all-items overview table, its Category column and view switch, and `InventoryCategoryFilter`.
- **No category-specific columns.** `DEFAULT_INVENTORY_MAPPING` is fixed; they'd need a definition home (a `ColumnTypes` entry keyed `INVENTORY/<tab>`) and a mapping change. That's their own plan, when a category needs one.
- **Data:** unchanged. The cards and their search read `getAllInventoryData` and the category list; a category reads its tab store.

## Pages

| Page | Width | Frame | Related links | View controls | Edit |
|---|---|---|---|---|---|
| Dashboard | full | cards (narrow frames) | — | — | on the page |
| Inventory | page | single view (cards) | Proposals | search (across categories) | — |
| Inventory / category | page | single view | Proposals | search, Show ▾ | Edit toggle |
| Item timeline | page | single view | — | search, schedule filter, view switch | — |
| Proposals, a proposal | page | single view | — | search | Edit toggle |
| Pack lists | page | single view | — | search, schedule filter, view switch | — |
| Pack list | page | single view | Details | search, Show/Hide groups (☰ View) | Edit toggle |
| Pack list details | page | several blocks | — (its parent is in the breadcrumb) | per block | — |
| Schedule | wide | single view | Design Queue | search, schedule filter, view switch | — |
| Design queue | wide | single view | — (its parent is in the breadcrumb) | search, schedule filter | instant |
| Reports, each report | page | single view | — | search, the report's filter | — |

## Removals ledger

| Old system | Replaced by |
|---|---|
| `useStickyHeader.js`; the headings copy and spacers in table, cards, calendar; navbar offsets | The view is the scroller (native sticky) |
| `ContainerComponent` header + `ContentHeaderComponent` on single-view pages | The page bar |
| `compactPage`, the page-actions-in-menu case, the compact X | The tier table |
| `HamburgerMenuRegistry`, per-domain menu components (Inventory, Packlist, PacklistTable, Schedule, Proposal) | The `frame` object + `Dropdown` |
| `SettingsMenuComponent` modal, the mobile nav panel | ⋮ and the app bar's ☰ `Dropdown` |
| `NotificationBubbleOverlay`, scrolled-out reports, banner scroll listeners | The page bar ⚠ button, shown from the body's scroll listener |
| The lock banner, the claim banner, lock removal in ☰ | 🔒 Locked in place of the Edit toggle, and its lock modal |
| Edit in place on the first change; the pack list's Edit/View buttons and disabled View | The Edit toggle and the edit bar |
| `showDashboardHeaders`, the header variants of `DashboardCell` | Card frames |
| The all-items inventory table, `InventoryCategoryFilter`, the inventory view switch | Category cards |
| Inventory edit-history page, inventory menu, the overview's View Proposals button | `Show ▾` History, related link |
| Placeholder `header-area` slots (the hidden empty `button-bar` in `InventoryTable`) | The `frame` object |

## Backwards compatibility

- No sheet or preference structure changes. Drafts are the stores' existing auto-save backups.
- Inventory and pack list paths are unchanged; `inventory/<category>/edit-history` stays as an alias. A saved `inventory` dashboard card shows the category cards instead of the all-items table.
- `?{"edit":true}` keeps its meaning on pack lists and gains it on inventory categories and proposals.
- Dropping `showDashboardHeaders` only ignores a local setting.

## Order of work

Each step ships on its own, with the full suite, before/after screenshots, and Chrome and Firefox print checks.

1. **Layout:** the app bar outside the scroller (scrolling away on compact viewports and the dashboard); page-width and wide frames; the frame as page bar + body (+ edit bar); header content at the top of the body as a stack; the view as the scroller with native sticky and the edge shadows; delete the sticky system and the navbar offsets.
2. **Page bar and controls:** the `frame` object, `Dropdown`, the tier table, `headerInFrame`, `Show ▾`, related links, ☰ and ⋮, narrow card frames; the visual language's link rule (breadcrumb, section links, link rows and cards, `to` actions as links, the chevron in place of ☷) with theme colours on frames; bars and stacks (`.stack`, the dropdown-aware `.button-bar`); delete the menu registry, the menu components, the settings modal, `compactPage` and `showDashboardHeaders`.
3. **Edit mode:** the edit look (`.edit-flag`, `.edit-sign`); the Edit toggle and edit bar, with its tools menu (🔧), on pack lists, inventory categories and proposals; the selection bubble in the edit look; drafts in the app alerts and on the cards; lock state beside the Edit toggle; the leave-edit-mode prompt.
4. **Alerts:** the ⚠ button once the header content has scrolled away, the app alert button, the critical strip; delete the tray.
5. **Inventory:** category cards with cross-category search, `Show ▾` History in one table; delete the all-items table and the category filter. Delete the demo page.

## Changes from earlier drafts

| Earlier | Now | Why |
|---|---|---|
| Table header block, `useTableHeadings`, a scrollbar above the headings | The view is the scroller: native sticky, no JS | One box removes the sideways/vertical conflict, and its scrollbar is always on screen |
| Merged vs separate table header, chosen per page | Single-view frames put the view's controls in the page bar; multi-block tables keep today's header | View state is already URL state, so the page bar needs no wiring to the table |
| Five collapse behaviours, plus fitting controls by measurement | The page bar never hides; the tier decides placement | One rule, nothing measured (Fiori dynamic page) |
| Header content collapses when the body scrolls, with a guard | It scrolls with the body; ⚠ appears once it's out of view | No animation, no layout jump, no guard |
| Related links fold into ☰ when scrolled | Inline except at narrow width | Hidden navigation is used less on desktop (NN/g) |
| Edit in place for inventory; edit mode for pack lists; the edit bar replaced the page bar | One Edit toggle everywhere; the edit bar at the bottom; the page bar unchanged | Edit is clearly entered and left; navigation stays while editing (Fiori footer bar) |
| Leaving with unsaved changes asks to save or discard | Leaving keeps the draft; only leaving edit mode asks | The stores already keep and back up drafts (Fiori draft handling) |
| Every edit tool inline in the edit bar, in a red-edged tint | Undo, Redo, Save inline, the rest in the edit bar's tools menu (🔧); one edit look on every edit surface | The edit bar follows the page bar's rules; edit state is recognisable wherever it shows |
| Links, link-like buttons and gray breadcrumbs side by side | One visual language: links are blue `<a>`s, actions are buttons, choices are switches, edits are red | A control's look says what it does; `ActionDef` already tells `to` from `run` |
| Inventory: one page, a category dropdown that navigates, an all-items table | Category cards, then category pages; no all-items table | A category is navigation, not a filter; search across categories moves onto the cards |
| Frames full width | Page-width, except the schedule and the design queue | Today's page width; wide only where the table is the work |
| Notification dots on ☰ (a hidden filter that's on; drafts on the phone's app menu) | Cards that name what's on, with × to reset; drafts counted by the app alert button | A dot says something differs; a card says what, and undoes it in one click |
| Three made-up alert levels (critical, warning, info) | The app's eight severities and colours, its banner layout and Dismiss; the page note a white card | One colour guide for the whole app |
| Banners and menu rows as separate cards with gaps | Joined bars and stacks, as `.button-bar` and the selection bubble already are | Related things read as one group; less space between them |
| Views' theme colour on table headings and buttons only | Also the page's link and selected colours; no stripe or tinted header; the app bar stays blue | The colour lives in what you click on that page, and primary navigation is the same everywhere |
| Long titles cut short with an ellipsis | The tools wrap to a second line; the title stays whole | Phones and dashboard cards keep their names readable |
| Dashboard cards: page bar only, banners through ⚠ | Always narrow: the phone layout, tools included; no editing | One layout for cards and phones; edit mode opens the page |
| The browser's scrollbar as the only sideways cue | Edge shadows on the frozen and end columns | Firefox hides overlay scrollbars unless Windows says otherwise |
| Category-specific columns from the start | Out of scope | The data has none (`DEFAULT_INVENTORY_MAPPING` is fixed) |
| Deleted items under the history table | One history table | Keeps the page single-view, with sticky headings |
| Page note and parameters in a menu "Edit" section | ☰ Tools | They're edited without edit mode; "Edit" now means one thing |
| Print folded into the frame | Unchanged | A scrolling body can't be a table; print just landed and is tested |
| Pack list row alerts onto decorations, row-alert summary | Separate refactor | Independent of the header |
| "Locked by Sam" beside the Edit toggle; Remove lock in ☰ | 🔒 Locked in place of the toggle, opening a modal with the holder and the lock controls | One control, no extra card in the page bar; the lock controls sit with the lock |

## Implementation status (branch `frame-and-controls`)

Built in four commits on the branch, against the full suite (530 passing) and headless screenshots. Where the build differs from the spec above, it kept existing code that already did the job:

| Spec | Built | Why |
|---|---|---|
| The `frame` object's `use(links, tools, edit)` replaces `HamburgerMenuRegistry` | The frame provides a reactive `frame` (`edit`, `card`, `editBarTarget`, `theme`). The registry stays: its menu components render inside the page ☰ `Dropdown`, and a menu config may declare `links(path)` for related links | The registry already keys menus per page and reaches cards; moving every menu component would change code without changing what users see |
| Page alerts from the body's own scroll listener; the bus's scrolled-out reports removed | The page ⚠ (`AlertMenu`) lists the bus's scrolled-out reports for the page; only the corner tray (`NotificationBubbleOverlay`) is removed | The banners already report themselves; the ⚠ button just reads them |
| The edit bar drawn by the frame from `edit()` | The table draws its edit bar and `<Teleport>`s it into the frame's slot under the body; `frameEditMixin` (`utils/frameEdit.js`) gives a page `isEditing`, the toggle state, the leave prompt and the lock modal | The table already owns save, undo, redo and New Item |
| Theme colours on frames | `DataView` sets `frame.theme` from its view's theme; the frame sets `--link` and `--link-selected` | The theme is view data already |

**Not built yet:**
- `headerInFrame`: the table's own header (`ContentHeaderComponent`) still draws search and view controls in the body, under the page bar.
- `Show ▾` and the applied cards (rule 9); `Show ▾` History and the one-table history.
- Category cards' item counts, "N unsaved changes" and cross-category search; a dashboard card's "N unsaved" chip.
- The Edit toggle on proposals; "Refresh to edit" and "Sign in to edit" on the toggle (it is only disabled while the lock is checked).
- The app bar's ☰ dropdown on phones (the mobile nav panel stays); removing `showDashboardHeaders`.
- Styling of the critical strip (it draws as ordinary app banners above the page).
- Chrome and Firefox print checks of the frame.

## Open questions

1. The critical strip under the app bar: keep it, or show critical app alerts only through a red alert button?
2. Switching categories now goes through the cards (two clicks). If that's missed, the breadcrumb's last segment could open a menu of the sibling categories ("Inventory / Furniture ▾"): still navigation, still in the title.
3. A draft holds its lock until it's saved or discarded, even while its editor is on another page or offline. Should the lock expire after a while (as Fiori's draft locks do), leaving the draft to its owner but letting others edit?
4. Gray-themed pages (pack lists, the design queue) keep blue links, since gray links read as disabled. Should they get a colour of their own, or is "gray means no colour" right?
