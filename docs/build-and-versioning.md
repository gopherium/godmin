---
title: Build configuration and versioning
description: The Vite config godmin needs and the design system versions it supports.
---

Most of what godmin needs from your build is this config:

```ts
import { godminDedupe, godminSingleCopy, godminStylesheetFirst } from '@gopherium/godmin/vite'

export default defineConfig({
	resolve: { dedupe: godminDedupe },
	plugins: [godminSingleCopy(), godminStylesheetFirst()],
})
```

This page explains what each part does, then covers stylesheet
linting and versioning.

## One copy of each shared package

Your bundle must contain exactly one copy of React and of each
package `godminDedupe` lists. Two copies of React crash on the first
hook. Two copies of these fail with no error:

- `@wordpress/theme` renders components unthemed.
- `@wordpress/i18n` renders English. [One copy of the
  runtime](https://docs.gopherium.org/translations/health/#one-copy-of-the-runtime) explains why.
- `@wordpress/date` leaves the DataViews date filters in English, on
  the wrong clock. The [list dates](./lists.md#dates-in-a-list)
  set up one copy, and the filters read the other.
- `moment` writes byline dates in English. The dates entry sets the
  language of one copy, and `@wordpress/date` reads the other.
- `@gopherium/react-auth` keeps a
  [configured transport](https://docs.gopherium.org/authentication/react-integration/#one-setting-for-the-whole-module)
  that half the app cannot see.

`godminDedupe` lists godmin itself too, since two workspace packages
of your app can install it twice, and a `useToaster` in one copy then
finds no `Toaster` from the other.

The config handles this twice:

- `godminDedupe` makes Vite resolve each listed package once.
- `godminSingleCopy()` fails the build, naming the package and both
  paths, if a duplicate got through anyway.

## Paint sooner

Nothing renders until your stylesheet arrives, and bundlers request
it after the JavaScript. `godminStylesheetFirst()` moves it first.

How much that helps depends on how much JavaScript competes with it.
In one app with eight preloads it cut the blank page from 1.9s to
1.3s. In another with two preloads it changed nothing, because
nothing was queueing. It costs nothing at runtime, so leave it on
and let it matter as your bundle grows.

godmin marks only its stylesheets as having side effects, so your
bundler leaves out every part you do not import, such as the dialogs
on a screen that opens none.

On a bundler that is not Vite or Rollup, the underlying functions
`duplicateCopies` and `hoistStylesheet` are exported so you can wire
both checks into whatever hooks it offers.

## Lint your stylesheets

`@wordpress/theme-build-tools` ships three stylelint rules. Add it
to your `devDependencies`, next to `stylelint`. Then this turns the
rules on:

```js
export default { extends: ['@gopherium/godmin/stylelint'] }
```

They catch design tokens that do not exist (a typo renders nothing,
with no error), redefined `--wpds-` properties, and hand-typed
fallback values. The rule on tokens that do not exist reads its list
from the `@wordpress/theme` your app installs.

## Design system versions

Each godmin release supports one design system window, written out
in full in its peer ranges as the first version it accepts and the
first one it rejects, such as `>=0.29.1 <0.30.0`. The window moves
forward with the design system and never widens, so no release
accepts two incompatible generations at once.

The window is exported for your tests:

```ts
import { SUPPORTED_WPDS } from '@gopherium/godmin'
```

`SUPPORTED_WPDS` names the `@wordpress/ui` and `@wordpress/theme`
windows only. The other design system peers, `@wordpress/icons`,
`@wordpress/a11y`, `@wordpress/compose`, `@wordpress/is-shallow-equal`
and `@wordpress/style-runtime`, have their windows in the peer ranges
of godmin's `package.json`.

`@wordpress/i18n` is a required peer, because the main entry
translates godmin's own words. `@wordpress/compose` is a required peer
too, because `CopyButton` copies through its `useCopyToClipboard`.
`@wordpress/is-shallow-equal` is a required peer, in the window
`>=6.4.1 <7.0.0`, because `useRowOrder` compares two orders with it.
Every app already installs both through `@wordpress/ui`.
`react-dom` is a required peer too, in the same window as `react`,
because a `Page` uses it to draw its title box into the bar.
`@wordpress/date` is an optional peer, needed only by
`@gopherium/godmin/dates`. Install it next to godmin when you use
that entry. Its window is in the same peer ranges.
`moment` is an optional peer too, in the window `>=2.31.0 <3.0.0`,
the one `@wordpress/date` asks for. The dates entry sets the language
it speaks, so install it next to `@wordpress/date`. godmin never
imports `@wordpress/components`.

`@wordpress/theme-build-tools` is an optional peer too, needed only
by `@gopherium/godmin/stylelint`. Its window is in the same peer
ranges.

`@wordpress/dataviews` is an optional peer as well, in the window
`>=22.3.1 <23.0.0`. Only `@gopherium/godmin/settings-form` imports it,
and `offeredView` follows the filter rules of that DataViews release.
Install it next to godmin when you use that entry, and load its
stylesheet and the one of `@wordpress/components`, as a DataViews list
already does. A list built on another release gets a peer warning when
it installs godmin.

## Upgrading from godmin 0.37.0

`FileButton` can show its icon alone. Change your code in these
places, TypeScript points at each:

- Give a `FileButton` children that are never `undefined`, `null` or
  a boolean. To show the icon alone, leave them out and pass `icon`
  and `label`, as [an upload button](./lists.md#an-upload-button)
  shows.
- `FileButtonProps` is a union type. Where an interface of yours
  extends it, write a type that joins the two with `&`. Where a type
  of yours takes props out of it with `Omit`, take `children` out too
  and name your own, such as
  `Omit<FileButtonProps, 'onChoose' | 'children'> & { children: string }`.

## Upgrading from godmin 0.36.0

This release adds an admin bar and folds the menu into the drawer
below 782px. The menu takes WordPress's rows, can sort them into
sections, and opens with your app's name. A `godmin-table` looks as
the DataViews 22.2 table does, and the Spanish and French catalogues
hold the words WordPress writes today. Change your code in these
places:

- `react-dom` is a required peer now, in the same window as `react`.
  Add it next to `react` in every package of yours that installs
  godmin, such as one that holds shared screens.
- `SIDEBAR_BREAKPOINT` is gone. A rule that changed at 1024px now
  changes at `EDGE_BREAKPOINT`, where the menu folds into the drawer,
  and `SMALL_VIEWPORT` reads `(max-width: 781px)`.
- `--godmin-nav-sidebar-width` is 240px and sizes the sidebar only. A
  stylesheet that widened the drawer through it sets
  `--godmin-nav-drawer-width`, 300px by default.
- Drop `footer`, `footerNote` and `brand` from `Frame.Sidebar` and
  `title` from `Navigation`. Pass `appName` to `Frame.Root`, which
  heads the menu and the drawer with your app's name over the host the
  admin is served at. Keep `Frame.Sidebar` inside a `Frame.Root`,
  since it throws outside one. Put the account in `Frame.Bar`'s
  `account`. The menu shows no version, so show yours on a screen of
  your own. A test that read `.godmin-sidebar__footer` or
  `.godmin-sidebar__footer-note` finds neither now.
- In a frame given `appName`, the tab title goes back to the app name
  alone when the frame leaves the page, such as after a log out. A test
  that found the last screen's title in the tab there finds your app's
  name.
- In a frame given `shownPath`, the last title spoken leaves the live
  region with the frame, such as after a log out. A test that found the
  last screen's title with `getAnnouncement('assertive')` there finds
  an empty string.
- Render `Frame.Bar` first, straight inside `Frame.Root`, to draw the
  admin bar, as
  [the admin bar](./framing-an-application.md#the-admin-bar) shows.
  Without it, the frame keeps the top bar below 782px and shows no
  account anywhere.
- Fill the `newMenu` of `Frame.Bar` with `Menu.Item` rows whose press
  navigates, never `Menu.LinkItem`, so every pick closes its menu. The
  bar stays in place as the screen changes, so a menu left open stays
  open, on Back and Forward too.
- Give a menu row `group: 'content'`, `'design'` or `'manage'` to set
  it under that section's label, as
  [sections](./framing-an-application.md#sections) says. A menu with
  no section draws one list, as before.
- A test finds the menu as the navigation "Admin", the drawer as the
  dialog "Admin" and the menu button as "Menu", the default of
  `menuLabel`, in place of the "Navigation" region and dialog and the
  "Open navigation panel" button. The `label` of `Frame.Sidebar` now
  names the drawer too. The menu button carries `aria-expanded` and no
  `aria-haspopup`. The menu no longer takes `tabIndex={-1}`, so your
  code cannot move the focus to it.
- If your app loads a `default` domain catalogue of its own for another
  language, translate godmin's new words there: "Admin", "Menu", "New",
  "Account", "Content", "Design", "Manage", and "Breadcrumbs" in the
  context `aria label`. "Navigation" and "Open navigation panel" are
  gone.
- In a frame with a bar, Menu shows at every width. A test that
  checked a wide window has no menu button finds Menu there now, the
  button that hides and shows the menu.
- The menu button paints and rings as a design system button does. It
  rings on any focus except while it is pressed, so a test that
  expected its ring for the keyboard only meets it after a click too.
- The root screen of the menu draws no heading. A test that found your
  app's name as the `h1` reads the identity block over the menu. The
  menu's root screen no longer holds the `h1` in any frame, so drop the
  `headingLevel={2}` a `Page` had for that reason, and the `level={2}`
  of a `PageTitle` outside a `Page`. A `Page` inside another keeps its
  own in a frame with no bar.
- In a frame with a bar, the screen's title is the `h1` at every width
  and its sections start at `h2`. Neither `headingLevel` nor a
  `PageTitle`'s `level` changes that. A `PageTitle` inside a `Page` is
  an `h2`, and so is one of a single string beside a `Page`.
- `RouteNotFound`, the not found screen that `routerDefaults()` gives,
  is no `Page`. Its title is an `h1` in a header band in every frame,
  so a test that found "Route not found" at level 2 finds it at
  level 1. It claims no title box, so the bar's title box stays empty
  there and no "Breadcrumbs" navigation shows. The main entry exports
  it, and it takes `title`, `children` and `backLink`. Draw it for a
  record that is missing or failed to load, and for a create that
  failed, as [the not found screen](./design-system/frame.md#the-not-found-screen)
  shows.
- Menu rows are 32px tall, where they were at least 40px, and sit 4px
  apart. The `godmin-navigation-item--with-suffix` class is gone. The
  current row has no fill, so a test reads its weight and
  `aria-current`.
- When the control that holds the focus leaves with the old screen,
  such as a link in the trail or in a row of a list, a frame given
  `shownPath` moves the focus to the canvas, the region named after
  the new screen. A test that found the focus on the page body then
  finds it on the canvas, as
  [where the focus goes when the screen changes](./design-system/frame.md#where-the-focus-goes-when-the-screen-changes)
  says.
- A page picked in the phone drawer no longer gives the focus back to
  the menu button. A test that waited for it there finds it on the
  canvas once the drawer has left, or on the page body in a frame
  given no `shownPath`. Escape, the close button and a tap on the
  dimmed page still give it back to the menu button, but after a tap
  Chrome on Android and Samsung Internet give it back to nothing. A
  window that widens past 781px closes an open drawer, and in a frame
  with a bar it puts the focus on Menu.
- Every `Page` title is the last item of a navigation named
  "Breadcrumbs". A `Page` with no `breadcrumbs` draws one too, holding
  its title alone. A test that counts navigation landmarks finds one
  more, and finds the title inside that list. `PageBreadcrumbs` and
  `PageBreadcrumb` keep their props. The `godmin-page__heading` box is
  gone, so a test or a style that read the title beside the trail
  reads `.godmin-page__title` inside the trail's last item,
  `.godmin-page__current`.
- The frame draws no `main`. `Frame.Canvas` is a `region` named after
  the screen's title, and has no role on a screen with no title. A test
  that found `main` finds the canvas by its class,
  `.godmin-layout__canvas`, or the region by the screen's title. The
  `Page` header is a `div`, so a test or a style that read its `header`
  element reads `.godmin-page__header`.
- A list named by `listLabel` is a `group`, no longer a `region`, so a
  test that found it by the region role looks for a group of that name.
  `useListRun` hands out its ref as `listRef`, where it was `region`,
  and its reload flag as `isRefreshing`, where it was `refreshing`. The
  ref points at that group. Name a `godmin-table-scroll` box of your
  own as a `group` too, as the examples now do.
- In a frame with a bar, from 782px, a `Page` draws no header. Its
  title, its trail and its `actions` show in the bar's title box, and
  its `subtitle` becomes the first line of the page. Pass
  `PageBreadcrumbs` straight to `breadcrumbs`, with no element of your
  own around it, or the trail loses its look in the box.
- The title box sits outside any form in the page, so a submit button
  in `actions` names its form with `form`, the `id` of that form, as
  [saving](./design-system/record-pages.md#saving) says.
- Put the main action first and every other action in a More options
  menu after it. On a record page Save comes first, then More options.
  Move a control that is not an action, such as a day pager, into the
  page.
- Pass `isList` in place of `list` to a `Page` whose content is a
  list.
- In a frame with a bar, from 782px, a `PageTitle` outside any `Page`
  names the title box and draws nothing where it stands. Give it one
  string. A title that holds an element, or text beside a value as in
  `Conversation {number}`, stays in place and names no box. Pass
  `isRecordLoading` while the record it names still loads. A header of
  your own that held only the title is then empty, so hide it when
  empty, for example with `:empty`.
- `FileButton` is outline, neutral and compact by default. A
  `FileButton` that should stay solid passes `variant="solid"` and
  `tone="brand"`. Pass `label` for its full name, and name its hidden
  input through `inputLabel` after the file it takes, so a lookup by
  label finds one element, as
  [an upload button](./lists.md#an-upload-button) shows. Pass
  `loading` in place of `busy` while an upload runs, the name the
  `@wordpress/ui` Button gives it.
- The canvas paints `--wpds-color-background-surface-neutral` at every
  width and draws no shadow, and a DataViews list inside it follows. A
  part of your own painted with
  `--wpds-color-background-surface-neutral-strong` to match the old
  canvas moves to the plain role.
- In a frame with a bar, from 782px, the canvas sits right under the
  bar, 8px from the window's end and bottom. `--godmin-canvas-margin`
  sets the space around the canvas only in a frame with no bar, so
  check again anything you lined up with the canvas through it.
- Between 782px and 1023px the menu was a drawer and now sits beside
  the canvas, so your screens are narrower there. Look at each one at
  782px and 820px, and check that no part is squeezed.
- From 782px the menu sits beside the canvas, so a table in a
  `godmin-table-scroll` box can draw its rows as a list on a wide
  window. While the menu shows in a frame with a bar, it does so on a
  list page with no `aside` from 782px to 887px wide, and in the main
  column of a record page with an `aside` from 782px to 935px and from
  1120px to 1359px. In a frame with no bar, each of these widths but
  782px is 8px more. Hiding the menu gives the canvas its width back,
  so the table takes its columns as the menu hides. A test that reads a
  table's columns opens a wider window.
- A wide list keeps its checkbox and title frozen only while the list
  itself is wider than 750px. While the menu shows in a frame with a
  bar, that is from a 999px window on a list page with no `aside`, and
  from 1047px to 1119px and from 1471px on one with an `aside`. In a
  frame with no bar each of these widths is 8px more. A test that
  reads a frozen column opens one of these windows.
- `routerDefaults()` crossfades the page between screens, as
  [the crossfade between screens](./design-system/frame.md#the-crossfade-between-screens)
  says. A press made while it plays, 250ms in current browsers, lands
  on the page root, the `html` element, and reaches no control. A
  browser test that presses right after a move waits for the new
  screen, then for the crossfade to end, for example until the `html`
  element no longer matches `:active-view-transition`. A wait until
  `document.getAnimations()` is empty can time out, because a spinner,
  or the fade of a `LoadingScreen`, can stay in that list for as long
  as it shows.
- The actions column of a `godmin-table` keeps 36px at its start,
  where it kept 12px, and its header and its cells set what they hold
  at their end. A `Stack` of buttons fills its cell, so give it
  `justify="flex-end"`. A column whose width your app sets keeps its
  `RowControls` where they were, and needs 24px more to show that
  space.
- A test or a shot of a `godmin-table` meets the new look. The title
  link and the label that opens a row are underlined under the pointer
  and no longer blue. Their focus ring has small round corners and sits
  as far out as it is wide. A list page's table with no actions column
  ends its rows 32px from its edge. In a right-to-left language the
  text of every cell but those of the actions column starts at the
  right.
- A test that reads the Spanish or the French words meets the new
  ones. In Spanish the label of a required or an optional field ends
  with "(obligatorio)" or "(opcional)", in lower case. The view options
  say "Relación de aspecto original", and the content of a dialog that
  scrolls is named "Sección con desplazamiento". A `boolean` field in a
  list no longer reads "Verdadero" or "Falso". It reads "True" or
  "False", the words WordPress keeps in Spanish. In French the label of
  a required field ends with "(Obligatoire)", a date ahead reads
  "Dans 2 jours", a no-break space stands before "ans", a short weekday
  name is in lower case, such as "lun", the content of a dialog that
  scrolls is named "Section défilante", and the line of the not found
  screen reads "La page que vous recherchez n’existe pas". A `boolean`
  field in a list no longer stays in English. It reads "Vrai" or
  "Faux".

TypeScript points at `SIDEBAR_BREAKPOINT`, `footer`, `footerNote`,
`brand`, `Navigation`'s `title`, `Page`'s `list`, `FileButton`'s
`busy`, and the `region` and `refreshing` of `useListRun`. The rest
changes what the reader sees and what a test meets.

## Upgrading from godmin 0.35.0

This release moves godmin to the WordPress packages of 16 December.
Change your code in these places:

- Move the `@wordpress` packages your app installs to the releases of
  16 December: `@wordpress/dataviews` 22.3.1, `@wordpress/icons`
  21.2.1, `@wordpress/style-runtime` 0.18.1, `@wordpress/theme` 5.2.1
  and `@wordpress/ui` 0.29.1, with `@wordpress/components` 45.2.1,
  which DataViews 22.3 asks for. Move `@wordpress/a11y` to 5.4.1 or
  later, `@wordpress/compose` to 9.4.1 or later, `@wordpress/date` to
  6.4.1 or later, `@wordpress/i18n` to 7.4.1 or later and
  `@wordpress/is-shallow-equal` to 6.4.1 or later too, since ui 0.29,
  compose 9.4 and DataViews 22.3 ask for them. Each package came out
  twice that day, and only the second release, the one ending in .1,
  matches what the others ask for.
  [Design system versions](#design-system-versions) gives each window.
- If you lint your stylesheets, move `@wordpress/theme-build-tools` in
  your `devDependencies` to 1.3.1 or later, which takes theme 5.
  godmin now accepts `stylelint` 16, 17 or 18, as that release does.
  `stylelint` 18 runs on Node 22 from 22.22.2, Node 24 from 24.15.0,
  and Node 26 or later.
- DataViews 22.2 changes what a test of a list meets. A row checkbox
  is named "Select" and the row's title, such as "Select Report 2", or
  "Select (no title)" with no `titleField`, so find it by that name.
  The checkbox of a row that takes no bulk action is off again, so it
  looks greyed out and Tab skips it. A table media button draws a
  focus outline on any focus, a mouse click included. A selected row
  is tinted grey. The two classes of the actions column are gone. A
  rule that read `dataviews-view-table__actions-column--sticky`, which
  every actions cell had, reads `dataviews-view-table__actions-column`
  now. A rule that read
  `dataviews-view-table__actions-column--stuck`, which marked columns
  still to scroll to, reads
  `.dataviews-view-table.has-columns-after .dataviews-view-table__actions-column`
  now.
- DataViews 22.3 clamps a long value in a table to three lines, with a
  Show more button under it once the value runs past them. A test in
  a real browser that reads such a value meets the clamp and the
  button.
- The label of a required or an optional field is now one message
  with its mark, "%s (Required)" or "%s (Optional)", in ui 0.29 and
  DataViews 22.3. godmin's Spanish and French catalogues hold both. If
  your app loads a `default` domain catalogue of its own for another
  language, translate those two messages where it translated
  "Required" and "Optional".
- Apart from a date field and a number field, a required DataForm
  field the reader empties before first leaving it shows its message
  only once the form is sent. The `@wordpress/ui` fields that check
  their value do the same. A DataForm field the reader once left
  filled shows its message as soon as it is emptied. A test that
  emptied such a field before leaving it and read its message sends
  the form first, such as with a press on Save.
- `@wordpress/theme` 5.0 moves its default greys a step. The chrome
  is `#1f2325` in place of `#1d2428`, and on the canvas the muted text
  is `#6e6e6e` in place of `#707070`. A test or a shot that reads a
  grey meets the new one.
- A toast draws as the snackbar of `@wordpress/components` 45.2 does,
  on the theme surface with a 1px line round it, its text in the
  content color and its action in the link color, where it was a
  see-through black box with white text. Its corners now follow the
  `cornerRadius` of `AdminRoot`. A test or a shot that reads the
  colors or the corners of a toast meets the new ones.
- A tooltip of `@wordpress/ui` 0.29 draws on the theme surface with a
  line round it, in the colors of `AdminRoot`, where it was dark. A
  neutral `Link`, such as a breadcrumb of `PageBreadcrumbs`, draws its
  underline in its text color. A shot that shows either meets the new
  look.
- `installTestEnvironment` from `@gopherium/godmin/testing` installs
  its own `window.matchMedia` over any your test setup or jsdom
  brings, as the Gutenberg test setup does, and gives that one back
  after the last test of the file. jsdom 31 brings one that answers
  for a fixed screen 1024px wide. A test that set its own
  `matchMedia` before the install meets godmin's, so set the width
  with `setViewport` instead.

Nothing here renames a godmin name, so TypeScript points at nothing.
Each change is in what the reader sees, what a test meets and what
your app installs.

## Upgrading from godmin 0.34.0

godmin 0.35.0 asks for packages next to godmin that 0.34.0 did not
need, lines up the fields of a form row at their top, and keeps a
record page editable while it saves. Change your code in these places:

- If you import `@gopherium/godmin/dates`, install `moment` next to
  `@wordpress/date`, 2.31.0 or newer, the version `@wordpress/date`
  already brings.
- List `@wordpress/compose` next to godmin, 9.1.0 or a later 9.x
  release. `CopyButton` copies through its `useCopyToClipboard`. Your
  app already installs it through `@wordpress/ui`, so nothing new
  lands in your bundle.
- List `@wordpress/is-shallow-equal` next to godmin, 6.1.0 or a later
  6.x release. `useRowOrder` compares two orders with it. Your app
  already installs it through `@wordpress/compose`.
- Pass `index`, `isMovable` and `isRemovable` to `RowControls` where
  you passed `at`, `movable` and `removable`, and `newRow` to
  `RepeatRows` where you passed `blank`.
- If a `godmin-form__row` holds a submit beside labelled fields, move
  the submit after the row. A button beside fields that hide their
  label can stay.
- Keep the fields of a record page editable while it saves. After a
  save, drop from your draft only the edits that still hold what the
  save sent, so an edit made meanwhile stays unsaved. Pass `isSaving`
  to `UnsavedChangesDialog`, so a move during the save waits for it.
  [Saving](./design-system/record-pages.md#saving) gives the rest:
  "Save changes" in the page actions, Save on while a field fails its
  check, and a failed save in a notice at the top of the main work. A
  test that saved and left with no `ignoreBlocker` and met the confirm
  now finds the next page.
- Pass `isDirty` to `UnsavedChangesDialog` where you passed `when`.
- Call `startDates` where you called `startListDates`. It takes the
  same arguments.
- Import `defaultDomainCatalogFor`, `DEFAULT_TEXT_DOMAIN` and the
  type `DefaultDomainCatalog` where you imported
  `listChromeCatalogFor`, `LIST_CHROME_DOMAIN` and `ListChromeCatalog`.
  They load and name the same catalogue.

TypeScript points at each old name these bullets rename. The rest
changes what the reader sees, what a test meets and what your app
installs.

## Upgrading from godmin 0.33.0

godmin 0.34.0 sets the body cells of a table at the top of their row,
as the classic WordPress list table and the DataViews table do, and
draws a narrow table as a list. Change your code in these places:

- A body cell of a `godmin-table` sits at the top of its row, and a
  header cell stays in the middle. Wrap the first line of each body
  cell in a `div` marked `godmin-table__cell`, such as
  `<td><div className="godmin-table__cell">{field.name}</div></td>`.
  The box is as tall as a compact button and centres its line down
  it, so a row of one line whose buttons are compact looks as it did
  in 0.33.0. Draw a default button of a row with `size="compact"`, or
  the text beside it sits 4px higher. A cell you leave without the
  box sits at the top, its text above a button in the next cell.
  [Lists that stay custom](./lists.md#lists-that-stay-custom) says
  what goes in the box.
- In a `godmin-table-scroll` box narrower than 640px, such as on a
  phone or in a column of a record page, a `godmin-table` no longer
  scrolls sideways with its actions pinned. Each row draws as an item
  of the DataViews list: the first cell and the cell marked
  `godmin-table__actions` on the first line, the other cells under
  them. Keep the name of the record in the first cell, and mark the
  cell of the row's buttons `godmin-table__actions`, or its buttons
  sit with the small text under the first line. The box now measures
  its own width, so set it in a block or a parent that stretches it,
  as [rows that open under a row](./screens.md#rows-that-open-under-a-row)
  says.

## Upgrading from godmin 0.32.0

godmin 0.33.0 gives the write a busy dialog waits on a time limit, and
moves to the WordPress packages of 4 November. Change your code in
these places:

- `AdminRoot` takes a required `writeTimeout`, how long in
  milliseconds a busy dialog waits on its write before it gives up.
  Read it from your app's own settings and pass it where you render
  `AdminRoot`, such as
  `<AdminRoot writeTimeout={settings.writeTimeout}>`. godmin sets no
  limit of its own. Pass `Infinity` for no limit. The value may change
  after the first render, such as `Infinity` while your settings still
  load, and each write takes the value in force when it starts. 0, a
  negative number, `NaN` or more than 2147483647 makes `AdminRoot`
  throw as it renders. Once a write runs past it, the dialog stops
  waiting, shows WordPress's words for a write with no answer and
  frees Cancel, the close icon and Escape, as
  [while a write runs](./design-system/dialogs.md#while-a-write-runs)
  says.
- `onConfirm` and `onSubmit` get an `AbortSignal` as their last
  argument, and the `onSubmit` of `RenameDialog` gets it after the
  name. It fires once the limit runs out. Pass it to the write the
  dialog waits on, such as `fetch(url, { signal })`, so the request
  stops too. The server may still finish a write it already received,
  so make a write safe to send twice. A wrapper around your writes
  that turns a failure into `{ error }` shows its own words even when
  the limit ran out. Have it reject once `signal.aborted` is true, so
  the dialog shows WordPress's words for the time-out. A wrapper that
  rejects gets them already.
- The write that `useDialogRun` hands out takes the dialog's signal as
  its fourth argument, as `write(items, call, words, signal)`. A call
  still running when the signal fires counts as failed. The run does
  not hand the signal to `call`, so pass it on to each write yourself.
- `renderAdmin` from `@gopherium/godmin/testing` takes `writeTimeout`
  too, and sets no limit when you leave it out. A test harness of your
  own that renders `AdminRoot` passes one.
- A test that waits on a write that never ends, such as to read a busy
  dialog, now meets the time-out once the limit runs out. The words
  show, and Escape and Cancel close the dialog again. Leave
  `writeTimeout` out of `renderAdmin`, give your own harness a limit
  longer than the test, or read the busy dialog before the limit runs
  out. A test on fake timers that moves its clock past the limit meets
  the time-out too.
- Move the `@wordpress` packages your app installs to the releases of
  4 November: `@wordpress/dataviews` 22, `@wordpress/icons` 20,
  `@wordpress/style-runtime` 0.15, `@wordpress/theme` 4 and
  `@wordpress/ui` 0.26. Move `@wordpress/a11y` to 5.1 or later,
  `@wordpress/date` to 6.1 or later and `@wordpress/i18n` to 7.1 or
  later too, since DataViews 22 and ui 0.26 ask for them.
  [Design system versions](#design-system-versions) gives each window.
  DataViews 22 asks for an action label with no ellipsis, so write
  "Delete" in place of "Delete…".
- DataViews 22 changes what a test of a list meets. The bulk actions
  sit in `.dataviews-bulk-actions__actions`, and at 782px and below
  they all move into an Actions menu. Sort by is no longer a native
  `select`, and ArrowDown opens its list. The count reads "1 item
  selected", in lowercase. A row checkbox is a `span` with the
  checkbox role, so read its `aria-checked`, not `checked`. An idle
  bulk button carries `aria-disabled="false"`, and the spinner draws
  on a 24 `viewBox`. On screen, the footer drops its select all
  checkbox and reads "N items", or "20 of 45 items" when the list has
  more than one page. A grid gains a Select all row above its cards,
  and the checkbox of a row that takes no bulk action no longer looks
  greyed out. godmin keeps each of these as WordPress draws it.
- `@gopherium/godmin/stylelint` loads its rules from
  `@wordpress/theme-build-tools`, a new optional peer. Add it to your
  `devDependencies`, next to `stylelint`, as
  [lint your stylesheets](#lint-your-stylesheets) shows.
- `@wordpress/theme` 4 no longer exports its Vite plugin. An app that
  imports `vite-ds-token-fallbacks` from `@wordpress/theme` imports it
  from `@wordpress/theme-build-tools/vite-plugins/vite-ds-token-fallbacks`
  now, with `@wordpress/theme-build-tools` in its `devDependencies`.
  The old path stops the build.
- `DrilldownItem` no longer takes `activeProps` or `activeOptions`,
  since a drilldown row is never current. Drop them. A row that points
  at the sub menu already shown is a `NavigationItem`, as
  [sub menus](./framing-an-application.md#sub-menus) says.
- Back draws its chevron in place of anything inside the `back` link
  you pass, so drop any icon or words you put there. Name it with
  `backLabel`, or with an `aria-label` on the link, as
  [`NavigationScreen`](./screens.md#navigationscreen) says.

TypeScript points at each `AdminRoot` without `writeTimeout`, each
`write` of `useDialogRun` with three arguments, and each `activeProps`
or `activeOptions` on a `DrilldownItem`. A handler that takes no
signal still type checks, so find each write a dialog waits on
yourself. The rest changes what the reader sees, what a test meets and
what your app installs.

## Upgrading from godmin 0.31.0

godmin 0.32.0 draws `ConfirmDialog` on the alert dialog of the design
system and `FormDialog` on its dialog, a confirm or a form on a list
becomes a dialog your screen renders, and the dialogs move to the main
entry. Change your code in these places:

- `@gopherium/godmin/dialogs` is gone. Import `ConfirmDialog`,
  `FormDialog`, `DialogAnswer` and their props types from
  `@gopherium/godmin`. godmin no longer has `@wordpress/components` as
  a peer. An app that draws DataViews keeps it, since DataViews needs
  it.
- `ConfirmDialog` takes the question as `title` and what will happen
  as `description`, in place of `children`. `size` is gone, since a
  confirm has one width and is a card at every width. Pass
  `intent="irreversible"` for an action that cannot be undone, which
  draws its button red.
- `RunConfirm`, `ConfirmBody`, `RunConfirmProps` and
  `ConfirmBodyProps` are gone. Give the list action a `callback` that
  stores the rows, drop its `RenderModal`, `hideModalHeader` and
  `modalFocusOnMount`, and render a `ConfirmDialog` from your screen
  whose `onConfirm` returns the run, as
  [running an action over the picked rows](./lists.md#running-an-action-over-the-picked-rows)
  shows.
- `FormBody`, `FormKind`, `RenameBody`, `useCloseWhileOpen`,
  `FormBodyProps` and `RenameBodyProps` are gone. Give the row action a
  `callback` that stores the rows, drop its `RenderModal`,
  `modalHeader`, `modalSize` and `modalFocusOnMount`, and render a
  `FormDialog` or a `RenameDialog` from your screen whose `onSubmit`
  returns the write of `useDialogRun`, as
  [renaming an item](./lists.md#renaming-an-item) shows. Stop closing
  the dialog before its write.
- A rename keeps Save on with a blank field, and the browser refuses
  the send. A test that read Save off reads that a press on it sends
  nothing.
- A confirm is now an `alertdialog`. A test that finds it by the role
  `dialog` finds it by `alertdialog`.
- A confirm has no close button now, even with a `title`. A test that
  pressed its close button presses Cancel instead.
- `onClose` runs once the card has left the page, not at the press.
  A test that reads the dialog gone, or `onClose` called, right after
  a press waits for it, such as with `waitFor`.
- Escape and Cancel close nothing while the write runs, and a click on
  the dimmed page never closes a confirm. A test that dismissed a busy
  confirm, or clicked outside one, lets the write end or presses
  Cancel instead. Give a write that can hang a timeout.
- A promise that rejects, or a handler that throws, leaves the confirm
  open, and the error still goes on to your app. To close it, catch
  the failure inside `onConfirm` and show it in a toast, as
  [a failure from a dialog](./lists.md#a-failure-from-a-dialog) shows.
- A handler that returns, or a promise that ends with, an object
  whose `error` holds words, or whose `close` is `false`, now keeps
  the confirm open. Turn such an answer into one that closes when your
  app wants it to close.
- Any object with a `then` method now counts as a promise, so the
  confirm waits for it. Before, it waited only for a real `Promise`
  and closed at once for anything else.
- A stylesheet that styles `.godmin-modal-body`, its `--copy` and
  `--create` forms, or `.godmin-modal-body__question` styles nothing
  now.
- `FormDialog` has no `kind` and no `size`. It has one width, it is a
  card at every width, and its footer sets the space above its
  buttons.
- `FormDialog` closes itself. Return nothing from `onSubmit` to close
  at once, or the write's promise to close when it ends, and stop
  closing it from your handler. Take it away in `onClose`, which runs
  once the card has left the page.
- A form write that fails shows inside the dialog. Answer `{ error }`
  with words from `onSubmit`, in place of a toast, as
  [a failure from a dialog](./lists.md#a-failure-from-a-dialog) shows.
  A promise that rejects, or a handler that throws, leaves the form
  dialog open, and the error still goes on to your app.
- Cancel, the close icon, Escape and a click on the dimmed page close
  nothing while a form writes. A test that dismissed a busy form
  dialog lets the write end instead.
- The close button of a form dialog is now a close icon named "Close"
  beside the title, and Cancel draws an outline.
- The send button of a form dialog sits in the footer, outside the
  form, and names it. user-event in jsdom finds no send button for
  Enter there, so a test that typed Enter in a field presses the send
  button instead, or runs in a browser.

TypeScript points at `children`, `size`, `kind`, `RunConfirm`,
`ConfirmBody`, `FormBody`, `RenameBody`, `useCloseWhileOpen` and each
import from `@gopherium/godmin/dialogs`. The rest changes what the
reader sees and when `onClose` runs.

## Upgrading from godmin 0.27.0

godmin 0.28.0 draws toasts as WordPress's new admin draws its
snackbars. Change your code in these places:

- `useToaster().name` and the `nameLength` prop of `Toaster` are gone.
  Put the name in the message as it is. A long name wraps.
- `dismissAfter` now times only a toast with no action. Pass
  `actionDismissAfter` to time a toast with an action. It stays 10
  seconds when you pass nothing.
- A toast with an action has no close button. A click anywhere on it
  clears it, so a test that pressed the close button clicks the toast
  instead. A stylesheet that styles `.godmin-toast__dismiss` styles
  nothing now.
- `dismissLabel` is now only the hint of a toast with no action, and
  its default is `Dismiss this notice`, WordPress's words. A test that
  reads the old hint, `Dismiss`, reads the new one.
- A toast now sits in a `.godmin-toasts__item` element inside
  `.godmin-toasts`. A selector such as `.godmin-toasts > .godmin-toast`,
  or code that reads the children of the region as toasts, reaches the
  toast through that element.
- A toast now rises into place as it arrives, as
  [Motion](./design-system/toasts.md#motion) shows. A browser test that
  measures where a toast sits waits for that motion to end, or runs
  with a reduced motion preference.

TypeScript points at each call to `name` and at `nameLength`. The rest
changes only what the reader sees.

## Upgrading from godmin 0.24.0

godmin 0.25.0 gives the sidebar parts the names WordPress gives them.
TypeScript points at each old name, and
[the changelog](https://github.com/gopherium/godmin/blob/main/CHANGELOG.md)
lists every new one. Change your code in these places too:

- Install `@wordpress/i18n` next to godmin, and take
  `@tanstack/react-router` 1.170.44 or a newer 1.x release.
- `NavigationScreen` draws its title as an `h1` and no longer moves
  the focus to it. Pass `headingLevel={2}` to every `Page` beside it,
  as [heading levels](./screens.md#heading-levels) explains.
- The sidebar and the drawer have no padding of their own. A sidebar
  screen pads its rows.
- A stylesheet that reads the sidebar width reads
  `--godmin-nav-sidebar-width`.
- A stylesheet that styles the sidebar slot or a sidebar screen reads
  `.godmin-layout__sidebar` and the `.godmin-navigation-screen`
  classes.
- The phone menu button is named "Open navigation panel" by default.
  A test that finds it by its old name, "Open navigation", finds it by
  the new one.
- `PageTabs` draws its tabs as a `ul` list, one `li` per tab, and its
  `.godmin-page-tabs` class sits on that list. A stylesheet that
  styles the tabs by the `nav` reads the list.
- `useUnsavedText` and `markLatest` came in 0.24.1 and come back in
  0.27.0. 0.25.0 and 0.26.0 do not have them, so an app that uses them
  on 0.24.1 moves straight to 0.27.0 or later.

## Upgrading from godmin 0.22.0

godmin 0.23.0 shows every failed write in a toast, never inside a
dialog or above the list, as WordPress does. Take 0.23.1 or later,
which lets a dialog take a write's promise whether the write
succeeds or fails. Change your code in these places:

- `ConfirmDialog`'s `onConfirm` no longer answers a failure to show.
  To close the dialog at once, make it a plain function that returns
  nothing, and drop the `async` your old handler needed. An `async`
  function always returns a promise. Return the write's promise to
  keep the dialog busy until the write ends. Escape, a click outside
  it and its close button now close it even while it works.
- `ConfirmBody` and `RenameBody` no longer take `failure`, and
  `RenameBody` no longer takes `busy`. Close a rename when the reader
  presses Save, then write. `RenameBody` also sends a name left as it
  was, and stops only a blank one.
- `useListRun` no longer answers `failure`, so drop the notice you
  showed above the list. The function that `run.onStart()` answers
  now takes only whether a row moved.
- `useBulkRun` toasts your `failed` words when a row failed, in place
  of the `done` words.

TypeScript points at each prop and field that went away, at an
`onConfirm` that answers a failure and at a run settled with a
failure. The rest changes only what the reader sees. In each case,
show the failure in a toast, as
[a failure from a dialog](./lists.md#a-failure-from-a-dialog)
shows.

## Upgrading from godmin 0.19.0

`startListDates` and `listDate` left the main entry. Import them from
`@gopherium/godmin/dates`:

```ts
import { listDate, startListDates } from '@gopherium/godmin/dates'
```

Keep `@wordpress/date` and `@wordpress/i18n` installed next to godmin
while you use them.

## Upgrading from godmin 0.7.0

godmin 0.7.0 and older asked you to copy a patch for
`@wordpress/element`. Newer releases support design system versions
that bring `@wordpress/element` 8.7.0 or newer, which needs no patch.

Delete the patch file, its `patchedDependencies` entry and any build
step that copies it. If your `package.json` lists
`@wordpress/element`, move it to 8.7.0 too. A leftover entry makes
`pnpm install` stop with `ERR_PNPM_UNUSED_PATCH`.

## License

godmin is Apache-2.0. The design system packages are
GPL-2.0-or-later and are peer dependencies: your application
installs them, godmin never redistributes them. Your built bundle
combines both and is conveyed under the WordPress packages' terms.
