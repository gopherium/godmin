# Changelog

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versioning follows [Semantic Versioning](https://semver.org/). While at 0.x,
minor releases may break. Releases are tagged `vX.Y.Z` and publish from CI.

## [Unreleased]

### Added

- `FileButton` shows its `icon` alone when it has a `label` and no children, with the `label` in a tooltip.

### Changed

- `--godmin-bar-box-width`, the width of the title box, is 480px, in place of `clamp(340px, 40vw, 480px)`.
- **Breaking.** `FileButtonProps` is a union type, and the children of a `FileButton` can no longer be `null` or a boolean, or `undefined` without an `icon` and a `label`.

### Fixed

- `keyFromLabel` spells ĸ, ɑ and ǝ as k, a and e, where each of them split the word it was in.

## [0.37.0] - 2026-12-31

### Added

- `Frame.Bar` draws an admin bar across the frame: Menu at its start, the screen's title box in its middle, and New and Account at its end.
- `Frame.Bar` takes `logo`, `newMenu` and `account`, typed by `FrameBarProps` and `FrameBarAccount`.
- Menu hides and shows the menu from 782px, and the menu stays hidden until the page reloads.
- Account shows the account's picture or its initials, and opens the menu the app passes.
- From 782px, a `Page` in a frame with a bar shows its title, breadcrumbs and actions in the bar's title box.
- From 782px, a `PageTitle` outside any `Page` names the title box in a frame with a bar.
- `PageTitle` takes `isRecordLoading`, which holds the spoken and tab title while its screen loads.
- `FileButton` takes `label`, its full name.
- `docs/design-system/admin-bar.md` gives every value of the admin bar.
- The Spanish and French catalogues translate "New", "Account" and "Breadcrumbs".
- The menu and the phone drawer open with the app name over the host the admin is served at.
- `MenuItem` takes `group`, typed `MenuGroup`, which sets a row under the Content, Design or Manage label.
- `--godmin-bar-height`, `--godmin-bar-box-width` and `--godmin-nav-drawer-width` size the bar, its title box and the phone drawer.
- Menu and New show their names in a tooltip.
- The Spanish and French catalogues translate "Admin", "Menu" and the three section labels.
- A frame given `shownPath` moves the focus to the new screen when the control that held it leaves with the old one, as WordPress's new admin does.
- `useAddressNotices` shows the toast a flag in the address names, once, then drops the flag, for a change only a new page load can show.
- `RouteNotFound` is in the main entry and takes `title`, `children` and `backLink`, typed by `RouteNotFoundProps`.
- `routerDefaults()` crossfades the page between screens, and plays nothing on the first load, on a move that changes only the search or the hash, or under reduced motion.
- `docs/build-and-versioning.md` lists every change an app upgrading from 0.36.0 makes.

### Changed

- The phone menu button paints with the minimal neutral roles of `@wordpress/ui`, and rings inside its slot on any focus except while pressed.
- The phone menu button no longer tells a screen reader that it opens a dialog.
- The phone drawer closes when the window widens past 781px.
- The phone drawer casts the same shadow on every side, as WordPress's new admin does.
- A sub menu's title row has a 24px Back and a 15px title, and scrolls away with the rows, as WordPress's new admin draws it.
- The menu keeps no space for a scrollbar.
- The canvas paints the plain surface role at every width and draws no shadow, as WordPress's new admin does.
- From 782px with a bar, the canvas sits right under it, 8px from the window's end and bottom.
- A record page puts Save before More options.
- `react-dom` is a required peer, in the same window as `react`, since a `Page` uses it to draw its title box into the bar.
- **Breaking.** `SIDEBAR_BREAKPOINT` is gone and `SMALL_VIEWPORT` reads `(max-width: 781px)`, so the menu folds into the drawer below 782px.
- **Breaking.** `--godmin-nav-sidebar-width` is 240px and no longer sizes the drawer.
- **Breaking.** `Frame.Sidebar` no longer takes `footer`, `footerNote` or `brand`, and throws outside a `Frame.Root`.
- **Breaking.** `Navigation` no longer takes `title`, and the main menu screen draws no title row.
- **Breaking.** `Frame.Sidebar` draws the menu as a navigation named "Admin" and the drawer as a dialog of that name, in place of "Navigation".
- **Breaking.** `menuLabel` names the menu button "Menu" by default, in place of "Open navigation panel".
- **Breaking.** Menu rows are 32px tall and 4px apart in the neutral text role, the current row is bold in the brand text role with no fill, and `godmin-navigation-item--with-suffix` is gone.
- **Breaking.** A `Page` title is the last item of a navigation named "Breadcrumbs", which a `Page` with no breadcrumbs draws too, and `godmin-page__heading` is gone.
- **Breaking.** In a frame with a bar, the screen's title is the `h1` at every width, whatever `headingLevel` or a `PageTitle`'s `level` says.
- **Breaking.** From 782px in a frame with a bar, a submit button in `actions` names its form with `form`.
- **Breaking.** `FileButton` is outline, neutral and compact by default.
- **Breaking.** `Page` takes `isList` in place of `list`.
- **Breaking.** `FileButton` takes `loading` in place of `busy`, the name the `@wordpress/ui` Button gives it.
- **Breaking.** The frame draws no `main`. `Frame.Canvas` is a region named after the screen, and the `Page` header is a `div`.
- **Breaking.** A list named by `listLabel` is a `group`, no longer a `region`.
- **Breaking.** `useListRun` hands out `listRef` and `isRefreshing` in place of `region` and `refreshing`.
- **Breaking.** `RouteNotFound` is no `Page`. Its title is an `h1` in a header band, and it claims no title box.
- **Breaking.** The actions column of a `godmin-table` keeps 36px at its start and sets what it holds at its end, as the DataViews 22.2 actions column does. A `Stack` of buttons fills its cell, so give it `justify="flex-end"`.
- The title link of a `godmin-table` and the label that opens one of its rows are underlined under the pointer, no longer blue, as DataViews 22.2 draws its titles.
- The focus ring of both sits as far out as it is wide, with `--wpds-border-radius-sm` corners, as DataViews 22.2 draws it.
- A wide list freezes its checkbox and title only when the list itself is wider than 750px, so a narrower one, such as beside the menu in an 820px window, keeps room for its other columns.
- A list page's own `godmin-table` with no `godmin-table__actions` cell keeps 32px at the end of its rows, as DataViews 22.2 does in a table with no row actions.
- A narrow `godmin-table` draws the values of the row under the pointer in `--wpds-color-foreground-interactive-neutral-active`, as the DataViews 22.2 list does.
- The action of a toast takes a press 12px past its words on every side, as the snackbar of components 45 does.
- In forced colours the line of the current page tab is 2px thick, not 4px, and takes `CanvasText`, not the link colour, as the line of the ui 0.28 tabs does.

### Fixed

- A page picked in the phone drawer no longer gives the focus back to the menu button.
- The French line of the not found screen is the one WordPress shows.
- The tab title goes back to the app name when the frame leaves the page, so a sign-in page no longer shows the name of the last record there.
- The last title spoken leaves the live region when the frame leaves the page, so a screen reader no longer finds the title of the last record on a sign-in page.
- On the way back from a screen drawn with no frame, such as a full page editor, and after a log out and a log in, a screen reader hears the title of the screen the frame shows, where it heard nothing.
- A title not spoken yet when the reader leaves its screen stays silent, where it was spoken while the next screen loaded.
- The text of a `godmin-table` starts at the right in a right-to-left language, as in the DataViews table.
- The Spanish and French catalogues hold the words WordPress writes today, such as "(obligatorio)" in lower case after the label of a required field in Spanish, and "Dans 2 jours" for "2 days from now" in French.
- A yes or no field reads "Vrai" or "Faux" in French, where it stayed in English, and "True" or "False" in Spanish, as in WordPress.
- A move `UnsavedChangesDialog` holds during a save goes on when the page turns into its error page, where the reader had to press the link again.
- A wide list unfreezes its checkbox and title as soon as every column has room without the freeze, such as once the menu hides, where it kept them frozen and the last column cut.

## [0.36.0] - 2026-12-23

### Added

- `docs/build-and-versioning.md` lists every change an app upgrading from 0.35.0 makes.

### Changed

- **Breaking.** The peer windows move to the `@wordpress` packages of 16 December: dataviews 22.3.1, icons 21.2.1, style-runtime 0.18.1, theme 5.2.1 and ui 0.29.1.
- **Breaking.** `@wordpress/a11y` starts at 5.4.1, `@wordpress/compose` at 9.4.1, `@wordpress/date` at 6.4.1, `@wordpress/i18n` at 7.4.1 and `@wordpress/is-shallow-equal` at 6.4.1, as ui 0.29, compose 9.4 and DataViews 22.3 ask.
- **Breaking.** `@wordpress/theme-build-tools` starts at 1.3.1, a release that takes theme 5.
- **Breaking.** `installTestEnvironment` installs godmin's `window.matchMedia` over any one the test setup or jsdom brings, and gives it back after the file's tests, so `setViewport` decides every media query.
- The `stylelint` peer takes 18 too, as `@wordpress/theme-build-tools` 1.3 does.
- `godminDedupe` lists `@wordpress/compose`, so `godminSingleCopy()` catches a second copy.
- The sidebar count badge fills with `--wpds-color-background-indicator-brand`, which gives the same colour as the handle token it replaces.
- `PageTabs` draws the hover shade and the focus ring of the ui 0.28 tabs, both 32px tall and 4px past each side of the label.
- The default chrome is `#1f2325` in place of `#1d2428`, and the canvas greys move a step, such as muted text `#6e6e6e` in place of `#707070`, as theme 5.1 draws them.
- A table media button that takes the focus back after a run draws the focus style DataViews 22.2 gives it, as a grid card's media button does.
- A required setting the reader empties before first leaving it shows its message only once Save is pressed, as DataForm does since DataViews 22.1.
- A toast draws on the theme surface with a 1px line, its text in the content colour and its action in the link colour, as the snackbar of components 45.2 does.
- A toast and the ring of its action take the corner preset of `AdminRoot`, as the snackbar of components 45.2 does.
- A focused toast with no action draws the focus ring inside its edge, as the snackbar of components 45.2 does.

### Fixed

- A wide list's frozen checkbox and title stay in place as the rows scroll, after the 24px gutter DataViews 22.2 keeps at the start of each row, and paint over its fade.
- A cell drawn with `opacity` scrolls under a wide list's frozen columns, no longer over them.
- A selected row of a wide list tints its frozen cells grey, as DataViews 22.2 tints the row.
- The Spanish list chrome translates "Select %s", the name DataViews 22.2 gives a row checkbox, so a Spanish list no longer says it in English.
- The Spanish list chrome translates "Show more" and "Show less", the button DataViews 22.3 puts under a long table value.
- The Spanish and French catalogues translate "%s (Required)" and "%s (Optional)", the labels ui 0.29 and DataViews 22.3 give a required and an optional field.
- A server's rejection of a list setting describes its token input, so a screen reader reads the message when the focus lands, as DataViews 22.1 does.
- `godminSingleCopy()` catches a watched package installed inside another watched one, such as a second `@wordpress/element` under `@wordpress/compose`.

## [0.35.0] - 2026-12-13

### Added

- `bylineDate` writes a moment as a WordPress byline does, such as "2 days ago" or "hace 2 días" under 30 days and "October 31, 2026" from then on.
- The Spanish and French catalogues translate the WordPress relative time words and the `F j, Y` date format.
- `CopyButton` puts a text on the clipboard, shows a check or an error icon for two seconds and speaks how the copy went, as WordPress's copy to clipboard pattern does.
- The Spanish and French catalogues translate "Copy", "Copied to clipboard" and "Couldn't copy to clipboard.".
- `FileRowList` and `FileRow` show files one under the other, each with a round type tile, its name, its size and type, and a Download link or the reason there is none.
- The Spanish and French catalogues translate "Download" and "Download “%s”".
- `MoreItemsSeparator` draws a button between two thin rules that stands for the items a page leaves out, such as the older messages of a thread.
- `useRowOrder` moves a row of a list at once and saves the whole order one save at a time, putting the rows back in the order before a save that fails.
- `UnsavedChangesDialog` takes `isSaving`, so a move away while a save runs waits for it, then asks only if work is still unsaved, as WordPress's settings pages do.
- `@gopherium/godmin/settings-form` draws the settings a server describes through DataForm as it ships, each of seven setting types with DataForm's own control, in a form that a Save outside it names.
- A setting the server's environment sets is turned off with a note in place of its help, and a secret never shows its value.
- A server's rejection of one setting shows under it and takes the focus, through DataForm's own validity.
- `formValues`, `settingChanges` and `canShowRejection` give the values a settings form starts from, what Save sends, and whether a rejection can show under its setting.
- The Spanish and French catalogues hold WordPress's words for the DataForm controls the settings form draws.
- `docs/build-and-versioning.md` lists every change an app upgrading from 0.34.0 makes.
- `ConditionNoticeView`, from `@gopherium/godmin/router`, draws a notice from one `ConditionNotice` record and names its kind to a screen reader first, `useNoticeDismissal` keeps a reader's close of it in the browser, and `wpdsNoticeIntent` answers the WPDS intent for its severity, with the types `NotificationChannel`, `NotificationIntent`, `NotificationSurface`, `NotificationSeverity`, `ConditionNoticeSeverity`, `ConditionNotice` and `NoticeDismissal`.
- The Spanish and French catalogues translate "Dismiss", the name of the close button of a notice, and "Error notice", "Warning notice", "Information notice" and "Notice", the words that name its kind.

### Changed

- `startDates` also hands `@wordpress/date` the relative time words and the date format of the loaded catalogue, and sets the language moment speaks, as WordPress does.
- `godminDedupe` lists `moment`.
- A list item of a narrow `godmin-table` has a 24px first line and 24px buttons, 85px with one line of values, as a DataViews list item, with the small WPDS button size.
- A `godmin-table` draws its body cells in the weak text colour, as the DataViews table does.
- A move `UnsavedChangesDialog` holds goes on with no question once the page holds no unsaved work.
- The record page rules keep the fields editable while a record saves, and an edit made meanwhile stays unsaved, as WordPress's settings pages do.
- The record page rules put "Save changes" in the page actions of every record page, keep it on while a field fails its check, and show a failed save in a notice with Try again.
- **Breaking.** The `UnsavedChangesDialog` prop `when` is now `isDirty`, since WordPress's unsaved changes guard gives it that name.
- **Breaking.** The dates entry imports `moment`, so an app that imports `@gopherium/godmin/dates` installs `moment` next to `@wordpress/date`.
- **Breaking.** `@wordpress/compose` is a required peer, since `CopyButton` copies through its `useCopyToClipboard`.
- **Breaking.** `@wordpress/is-shallow-equal` is a new required peer, in the window `>=6.1.0 <7.0.0`. Add it next to godmin.
- **Breaking.** The `RowControls` props `at`, `movable` and `removable` are now `index`, `isMovable` and `isRemovable`, and the `RepeatRows` prop `blank` is now `newRow`, since each new name says what its prop holds.
- **Breaking.** The fields of a `godmin-form__row` line up at their top and sit 16px apart, as the DataForm row draws them, so a message under one moves no other. A submit beside labelled fields now sits at their top, so put it after the row.
- **Breaking.** `startListDates` is now `startDates`, since it starts every date the dates entry writes.
- **Breaking.** `listChromeCatalogFor`, `LIST_CHROME_DOMAIN` and the type `ListChromeCatalog` are now `defaultDomainCatalogFor`, `DEFAULT_TEXT_DOMAIN` and `DefaultDomainCatalog`, since the catalogue holds every word godmin speaks.

### Fixed

- On a list page the open part of a `godmin-table` row lines up with the 24px outer edge of its rows in a `godmin-table-scroll` box 640px or wider, and a table nested in it keeps its own cell padding.
- In a `godmin-table-scroll` box under 640px wide, a note after the `godmin-table__cell` box of a value takes a line of its own and no longer widens its cell.

## [0.34.0] - 2026-11-26

### Added

- A `godmin-table` row can open its details in a second row under it, on WPDS `Collapsible`, with `godmin-table__toggle`, `godmin-table__detail` and `godmin-table__detail-body`.
- An open row stays inside the visible width of a table that scrolls sideways, and its padding drops a step in a narrow region.
- `RowControls` takes `movable={false}` and then draws the trash alone, for a list whose order means nothing.
- `godmin-table__cell` holds the first line of a body cell in a box as tall as a compact button, its line centred down it, as DataViews draws its cells.
- `docs/build-and-versioning.md` lists the change an app upgrading from 0.33.0 makes.

### Changed

- **Breaking.** A body cell of a `godmin-table` sits at the top of its row, as in WordPress, and a header cell stays in the middle. Wrap the first line of each body cell in `godmin-table__cell`, and draw the buttons of a row compact, to keep a row of one line as it was.
- **Breaking.** In a `godmin-table-scroll` box under 640px wide, a `godmin-table` draws each row as an item of the DataViews list, its first cell and `godmin-table__actions` on the first line, and no longer scrolls sideways. Every such box measures its own width, so it needs a parent that stretches it.

### Fixed

- The Spanish and French catalogues translate "(opens in a new tab)", what a screen reader says for the arrow of a `@wordpress/ui` `Link` with `openInNewTab`.
- `useListRun` puts the focus back on the pressed control when a reload ends before the list shows busy, and a later reload no longer moves it.
- A `godmin-table` wider than a `godmin-table-scroll` box 640px or wider scrolls sideways inside it, so the end of a row on a list page is no longer cut off.

## [0.33.0] - 2026-11-17

### Added

- A busy dialog stops waiting on its write once the time limit `AdminRoot` sets runs out, frees Cancel, the close icon and Escape, and shows WordPress's words for a write with no answer, in Spanish and French too.
- `onConfirm` and `onSubmit` get an `AbortSignal` as their last argument, which fires at the time limit, to pass to the write.
- `renderAdmin` takes `writeTimeout`, and sets no limit when it is left out.
- `docs/build-and-versioning.md` lists every change an app upgrading from 0.32.0 makes.
- `docs/design-system/frame.md` gives every value of the frame: the sidebar slide, the phone drawer, what a screen reader hears when the screen changes and the frame on a phone.
- `Frame.Root` takes `shownPath` and speaks the new screen's `Page` title when the path changes, never on the first load or a list change.
- `useShownPath` in `@gopherium/godmin/router` gives `Frame.Root` the path the router has finished showing.
- `Frame.Root` takes `appName` and sets the tab title to the screen title and that name.
- `routerDefaults()` gives a not found screen, a `Page` titled "Route not found", as WordPress's new admin does.
- The Spanish and French catalogues translate the tab title and the not found screen.
- `AdminRoot` writes Notifications, the hidden text `@wordpress/a11y` puts before the live regions of godmin's announcements, in the loaded language, and the Spanish and French catalogues translate it.
- `useRejectedField` puts a server's message under the field it rejected, moves the focus to the first field that fails and speaks the message, until the reader edits the field.

### Changed

- The sidebar shows a sub menu at once below 782px, as the Site Editor holds its phone sidebar still.
- The phone drawer and its backdrop move in and out over 200ms `ease-out`, and a swipe ends as fast as the finger let go.
- In a right-to-left language the phone drawer opens at the right, under its menu button, with its shadow turned.
- The frame and a loading screen outside it are `100dvh` tall, so on a phone the canvas no longer ends under the browser bar.
- **Breaking.** `DrilldownItem` no longer takes `activeProps` or `activeOptions`.
- **Breaking.** Back draws its chevron in place of any content of the `back` link it renders through.
- **Breaking.** The peer windows move to the `@wordpress` packages of 4 November: dataviews 22, icons 20, style-runtime 0.15, theme 4 and ui 0.26. `@wordpress/a11y` starts at 5.1.0, `@wordpress/date` at 6.1.0 and `@wordpress/i18n` at 7.1.0, as DataViews 22 and ui 0.26 ask.
- **Breaking.** `@gopherium/godmin/stylelint` loads its rules from `@wordpress/theme-build-tools`, a new optional peer. Add it to your `devDependencies` next to `stylelint`.
- **Breaking.** `AdminRoot` takes a required `writeTimeout`, how long in milliseconds a busy dialog waits on its write, or `Infinity` for no limit, and throws as it renders on 0, a negative number, `NaN` or more than 2147483647. Read it from your app's own settings.
- **Breaking.** The write of `useDialogRun` takes the dialog's signal as its fourth argument, and a call still running when it fires counts as failed.
- An action label carries no ellipsis, as DataViews 22 asks. `docs/design-system/dialogs.md` says so, and the examples in `docs/lists.md` read "Delete" and "Rename".
- `godminDedupe` lists `@gopherium/godmin`, so an app whose workspace packages install godmin twice bundles one copy, and `godminSingleCopy()` catches a second.

### Fixed

- A drilldown row never shows as current, also while its sub menu loads.
- Back draws its focus ring for the keyboard only, with rounded corners.
- A dialog breaks only a word too long for its card, so the labels of a grid or a row of fields keep their words on a phone.
- The package marks only its stylesheets as having side effects, so a bundler leaves out the parts an app does not import, such as the dialogs.
- `focusedTrigger()` reads `bulk` for an action from the DataViews 22 bulk bar, its Actions menu at 782px and below included, so the focus goes back to the list and not to a row's actions menu.
- The Spanish list chrome translates the lowercase item counts of DataViews 22, so a Spanish list no longer shows them in English.
- A wide list's frozen checkbox column is 40px, as DataViews 22 draws it, so the frozen title no longer sits 8px past it and lines up with a list that fits.

## [0.32.0] - 2026-11-08

### Added

- `docs/design-system/dialogs.md` gives every value of a confirm and a form dialog, when to ask first and where a failure shows.
- `BulkWords` takes `undo`, the action a done toast offers once every item finished.
- `DialogAnswer` types what `onConfirm` and `onSubmit` may answer to stay open.
- `useDialogRun` runs a dialog's write on a list: one item that failed keeps the dialog open and says why, several close and report in a toast.
- `FormDialog` takes `description`, and a function as its children to read `busy`.
- The French list catalogue speaks `Close`.
- `RenameDialog` asks for a new name: Save stays on, and a blank name is refused.
- `UnsavedChangesDialog` in `@gopherium/godmin/router` asks before a link leaves a page with unsaved work.

### Changed

- **Breaking.** `ConfirmDialog` draws the WPDS `AlertDialog`: a required `title`, a `description`, `intent` for a red button, one width, a neutral Cancel with no border, no close button, and a card at every width.
- **Breaking.** `ConfirmDialog` ignores Escape and Cancel while a write runs, and a click on the dimmed page never closes it.
- **Breaking.** `onClose` of `ConfirmDialog` runs after the card has left.
- **Breaking.** `onConfirm` may answer `{ error }`, at once or through its promise, to stay open and say why. A rejected promise leaves the dialog open, and any object with a `then` method is waited for as a promise.
- **Breaking.** `RunConfirm`, `ConfirmBody` and their props types go. A list confirm is a `callback` that stores the items and a `ConfirmDialog` the screen renders.
- `ConfirmDialog` ignores the second click of a double click, so a fast write is not sent twice and a confirm is not pressed unread.
- `ConfirmDialog` sends once while Enter is held down.
- An `onConfirm` that throws keeps the confirm open and hands the error on to the app, as a rejection does.
- **Breaking.** `FormDialog` draws the WPDS `Dialog`: a card at every width, a close icon, a pinned footer, an outline neutral Cancel and one width.
- **Breaking.** `FormDialog` closes itself when its write ends, and holds Cancel, the close icon, Escape and the dimmed page while a write runs.
- **Breaking.** `onClose` of `FormDialog` runs after the card has left.
- **Breaking.** `onSubmit` may answer `{ error }` to show the failure inside the dialog, or `{ close: false }` to stay open, and a rejected promise or a throw leaves it open.
- **Breaking.** `kind` and `size` go from `FormDialog`.
- A failed write in a dialog that stays open shows inside it. A dialog that closes keeps the toast.
- `FormDialog` sends nothing once it is closing, and ignores the second click of a double click on its send button.
- `docs/lists.md` leaves every confirm and form dialog value to the new page.
- **Breaking.** `ConfirmDialog` and `FormDialog` move to the main entry. `@gopherium/godmin/dialogs` goes.
- **Breaking.** `@wordpress/components` is no longer a peer. godmin no longer imports it.
- **Breaking.** `FormBody`, `FormKind`, `RenameBody`, `useCloseWhileOpen` and their props types go. A row form is a `callback` and a `FormDialog` the screen renders.
- Escape closes an idle dialog with the focus on a greyed button. During a write Escape stays refused, as the WPDS `AlertDialog` does.

### Fixed

- After a run that moved an item, `useListRun` moves the focus to the list from the control that opened a WPDS dialog, as it does for a `Modal`, and leaves the focus on a control the reader moved to out of a dialog.
- A run started from a toast, such as Undo, puts the focus on the list region, not on the toast region.
- A toast's action takes a press 8px past its words, and further past a very short label, so its press area is at least 24 by 24.
- The second click of a double click on a toast stays on that toast, and never presses what lies under it.

## [0.31.0] - 2026-11-02

### Added

- `Page` takes `asideLabel`, the name of its details column.
- `Page` takes `breadcrumbs`, drawn before the title, with `PageBreadcrumbs` and `PageBreadcrumb`.
- `docs/design-system/record-pages.md` gives every value of a record page.

### Changed

- **Breaking.** The peer windows move to the `@wordpress` packages of 20 October: a11y 5, components 43, dataviews 21, date 6, i18n 7, icons 19, style-runtime 0.14, theme 3 and ui 0.25. They need Node 22.13.0 or newer.
- **Breaking.** `PageTabs` draws the tabs of `@wordpress/ui` 0.25: a dark current line in a `godmin-page-tabs__line` element, a soft shade under the pointer and a focus ring 4px past the label.
- **Breaking.** The page title row is 32px tall in place of 40px, as a WordPress page header.
- **Breaking.** A `Page` with an `aside` grows its main work beside a 400px details column, in place of a 560px column beside an aside that grows.
- **Breaking.** A `Page` with an `aside` keeps its header in view and scrolls each column on its own, or both as one box once stacked, in place of the canvas.
- `useListRun` finds the same item again once a reload moved it, for a list that marks its cells with `data-item-id`, before it falls to the row in its place.
- The Spanish list footers read the `%s` messages of DataViews 21.
- `docs/screens.md` leaves every record value to the new page.
- `docs/loading-and-feedback.md` puts a failed write on a page in a toast, and a server message about one field under that field.

## [0.30.0] - 2026-11-01

### Added

- `Page` freezes the checkbox and title columns of a list table wider than its space, above 782px.
- `ListEmpty` takes `actions`, the buttons under its description.
- `ListNoResults` shows what a list says when a search or a filter finds nothing, in Spanish and French too.
- `useListRun` hands out `refreshing`, true while a run reloads its list, and moves a focus the reload makes inert to the list region.
- The list region draws the WordPress region focus ring in place of the browser's when a run started from the keyboard hands it the focus.
- `docs/design-system/lists.md` gives every value of a list page, a wide table, its rows and an empty list.

### Changed

- **Breaking.** `ListEmpty` takes `description` in place of `hint`.
- **Breaking.** `ListRun` has `onRefresh` beside `onStart`.
- **Breaking.** `useBulkRun` marks the list reloading as its first call works, shows its toast and resolves as the last call ends, then reloads the list, and a failed reload no longer rejects it.
- After a run, `useListRun` puts the focus back on the pressed control, or on the first control of the row that took its place unless it is a primary action, in place of the list region.
- Inside a DataViews list `ListEmpty` drops its 48px above and below.
- `docs/lists.md` and `docs/screens.md` leave every list value to the new page.
- The empty list titles in `docs/lists.md` end with no full stop.

## [0.29.1] - 2026-10-29

### Added

- `docs/design-system/loading.md` says what an app's `index.html` holds before its script runs: an empty root and no style of its own.

### Fixed

- `docs/framing-an-application.md` spells the capability of the Users row `manage_users`, with underscores as WordPress spells capabilities, in place of `users.manage`.

## [0.29.0] - 2026-10-28

### Added

- The README says how to run the unit tests, the stories in Storybook and the browser tests.
- `docs/design-system/loading.md` gives what a list, a screen and a preview show while they load, how long each waits and what a screen reader hears.
- `docs/lists.md` says which loading state to pass to DataViews as `isLoading`, what a route loader should wait for, and why DataViews keeps one key.

### Changed

- **Breaking.** `LoadingScreen` draws the design system `Spinner` in place of grey bars, as WordPress shows a screen that loads, and still announces its `label`. The classes `godmin-loading-screen__ghost`, `godmin-loading-screen__title` and `godmin-loading-screen__stroke` are gone.
- **Breaking.** Inside a `Page`, a sidebar screen or a dialog, `LoadingScreen` shows at once with no wait and no fade, as a WordPress screen shows the spinner under its title. Inside a `Page` it sits at the top of the content under the title.
- **Breaking.** Anywhere else, `LoadingScreen` stays hidden for 200ms, then fades in over 500ms, as the WordPress Site Editor shows its canvas loader, and shows at once after the wait for a reader who asks for less motion. It fills the space it gets and centres the spinner, and outside the frame it is at least as tall as the window.

### Removed

- **Breaking.** `LoadingRows` and its classes `godmin-loading-rows`, `godmin-loading-rows__ghost` and `godmin-loading-rows__row`. Pass the loading state of a DataViews list to `isLoading`, and show `LoadingScreen` in place of any other list while it loads.
- **Breaking.** The `godmin-arrival` class.

### Fixed

- `docs/design-system/toasts.md` says that in Chrome the browser's own dark ring mostly covers the focus ring of a toast with no action.

## [0.28.0] - 2026-10-25

### Added

- `Toaster` takes `actionDismissAfter`, how long a toast with an action stays, 10000 milliseconds by default, as the next `@wordpress/components` release keeps a snackbar with an action 10 seconds.
- `docs/design-system/toasts.md` gives where a toast sits, how it looks, how long it stays, how a reader clears it and what a keyboard or a screen reader meets.

### Changed

- Toasts centre on the whole window, the sidebar included, as WordPress's new admin centres its snackbars.
- The toast region sits `--wpds-dimension-size-md` above the bottom edge, still 32px, as WordPress writes it.
- The toast action shows the design system focus ring in white in place of a dotted line, as the WordPress snackbar action does.
- Toasts move as the WordPress snackbar does. Each toast's space grows as it arrives and closes after it fades out, so the toasts above slide instead of jumping, and under a reduced motion preference a toast shows and goes at once.
- A toast keeps 4px corners and its action ring 2px corners at every `cornerRadius` preset, as WordPress fixes them on its snackbar.
- **Breaking.** `dismissLabel` defaults to "Dismiss this notice", WordPress's words, in place of "Dismiss", and is only the hint a screen reader hears on a toast with no action.
- **Breaking.** `dismissAfter` times only a toast with no action. A toast with an action stays `actionDismissAfter`.
- **Breaking.** A click anywhere on a toast clears it, with or without an action, and a toast with an action has no close button, so the `.godmin-toast__dismiss` class is gone. Only its action takes keyboard focus.
- **Breaking.** A toast now sits in `.godmin-toasts__item`, not directly in `.godmin-toasts`, so a selector such as `.godmin-toasts > .godmin-toast` no longer matches it.

### Removed

- **Breaking.** `useToaster().name` and the `nameLength` prop of `Toaster`. A toast shows a whole name and wraps it, as WordPress does, so put the name in the message as it is.
- The README browser note, since godmin no longer needs `Intl.Segmenter`.

## [0.27.0] - 2026-10-25

### Added

- `useUnsavedText` keeps what failed row writes left unsaved, by item id, for as long as the screen stays, and `markLatest` lets only the latest write to an item keep its text, so a row form opens again on what the reader typed.
- The docs ship in the package under `docs/`, the pages docs.gopherium.org shows, so an app reads the ones for the version it installs.
- Design System pages under `docs/design-system/` write down the color, layout, radius and elevation, typography, motion and accessibility rules of a godmin admin, checked against the code by tests.
- `--godmin-navigation-slide-distance` and `--godmin-navigation-slide-duration` are public custom properties, so an app may change the sidebar slide.
- `useCloseWhileOpen` returns a dialog's close that acts only while that dialog is on screen, so a row dialog an app writes never shuts a dialog opened on the row since.
- `focusInDialog` reports whether a dialog or an alert dialog holds the focus, for a write an app finishes outside a list run.
- `useFocusBack` puts a lost focus back on the title, media, phone row or actions menu a list dialog opened from, else on the list, in every layout, found through a `data-item-id` mark on the title cell. `focusedTrigger` reads which one, or the bulk bar, opened the dialog.
- `openOnTap` is in the main entry too, so a list drawn without TanStack Router opens the record a phone tap lands on. The router entry still hands it out.
- The list view types, such as `ListView` and `ListDefaults`, are in the main entry too, so a package without TanStack Router can type the list an app hands it.

### Fixed

- `RunConfirm` closes only itself once its run ends, never a dialog opened on the row after the confirm was dismissed while busy.
- `useListRun` focuses the list after a run moved an item only while the focus sits on the page, in the list, in the dialog the run started in, or, once that dialog closed, still where the focus first went outside it while it was open, so a dialog opened during a run and a control the reader moved to after that dialog closed keep the focus.

## [0.26.0] - 2026-10-24

### Added

- `MenuItem` takes an optional `count`, a number and the sentence a screen reader reads in its place, drawn as a `MenuCount` after the label.
- `DrilldownItem` takes a `suffix`, drawn before its chevron, as `NavigationItem` takes one, so a row that opens a sub menu shows its count there.

### Fixed

- `MenuCount` draws its pill in the brand blue of the scheme with a contrasting digit, at least 3:1 against the sidebar, the current row and the phone drawer, and centres it on the line so the label no longer moves.

## [0.25.0] - 2026-10-23

### Added

- `HUGE_BREAKPOINT`, 1440, the WordPress huge breakpoint.
- `routerDefaults()` in `@gopherium/godmin/router` returns the options a router spreads into `createRouter`: preload on intent and no pending screen, as WordPress's new admin sets them.
- The route static data takes `Sidebar`, the sidebar screen every page under the route shows, and `capability`, the capability a reader must hold to open the route.
- `NavigationList`, `NavigationItem` and `DrilldownItem` in `@gopherium/godmin/router` draw the rows of a sidebar menu as the Site Editor draws them: a list of links, each with an icon, a label and a count or a chevron.
- `NavigationItem` and `DrilldownItem` take the props of a TanStack `Link`, such as `className` and `onClick`, and draw the app's class after their own. A `DrilldownItem` takes its `id` from its address.
- `MenuItem` in `@gopherium/godmin/router` is a row of a sidebar menu as data, with an optional capability and a fallback row shown in its place.
- `useCanAccess(can)` in `@gopherium/godmin/router` tells whether a reader may open a row: its own capability and the capability of every route its address opens. A row that names a capability is hidden when no `can` is given.
- `Navigation` in `@gopherium/godmin/router` is the sidebar menu: the root screen from its `title` and `items`, or the `Sidebar` screen of the deepest matched route, which slides in from the end after a `DrilldownItem` and from the start after Back. It moves focus to Back going in and to the row coming out, hands every row its `can`, sends Back on a sub screen to the app's `home` and needs a `Frame.Root` above it.
- `Frame.Sidebar` takes `footer` and `footerNote`, drawn under the menu in the column and in the drawer, the note in 12px text on a 16px line in both.
- The sidebar screen scrolls with WordPress's scrollbar look, its thumb shown on hover, on focus and on touch screens.
- The phone drawer ends in a close button named "Close navigation panel", the name WordPress gives its phone backdrop, hidden from sight and the tab order so only a screen reader meets it.
- godmin translates "Back", "Navigation", "Open navigation panel" and "Close navigation panel" in the `default` text domain, as `@wordpress/ui` translates its own words, with Spanish and French in the catalogues `listChromeCatalogFor` returns.
- Back on a `NavigationScreen` draws the right chevron when the locale reads right to left, as WordPress picks it with `isRTL()`.
- `Page` takes `headingLevel`, 1 by default as in admin-ui's `Page`, and `PageTitle` takes the same `level`. A screen beside the sidebar passes 2, and a `SectionTitle` inside it renders one level deeper at the same size.

### Changed

- `useFrameLocation` returns the pathname followed by the search, so a phone drawer closes when only the search changes.
- The phone drawer stays open when a `DrilldownItem` or Back moves the sidebar, and closes on any other page change.
- The phone drawer takes the fill of the sidebar column, so the sticky title row and footer of a screen match it.
- The phone drawer is drawn as WordPress's new admin draws its phone sidebar: from the top of the screen, as wide as the sidebar column (300px, at most 85% of the screen), square, with no border and with its shadow.
- The phone drawer dims the page under it black at 0.5 with the pointer cursor, as WordPress's new admin dims it under its phone sidebar.
- The phone menu button draws WordPress's `menu` icon in the full chrome text colour, as the new admin's toggle does.
- The sidebar column is one region named "Navigation", its menu and footer inside, as the Site Editor's sidebar is. `Frame.Sidebar` takes `label` to name it, and `Navigation` draws no landmark of its own.
- `ListEmpty` draws its title one level under the title of the `Page` around it, an h3 inside a level 2 `Page`, at the same size.
- List titles are bold, as DataViews and the WordPress lists draw them, in a DataViews table and in a hand table on a list page.
- **Breaking.** `NavigationScreen` draws the Site Editor's screen: its `title`, now any node, in a 20px h1 at the 56px mark, Back as a 32px chevron box going to the app's `home` inside a `Navigation`, and no focus on mount.
- **Breaking.** The sidebar column and the drawer lose their 16px padding. The screen pads its rows instead.
- **Breaking.** The `@tanstack/react-router` peer starts at 1.170.44, whose route matching runs no route `context`.
- **Breaking.** `@wordpress/i18n` is a required peer, since the main entry translates godmin's own words.
- **Breaking.** `Frame.Sidebar` names its menu button "Open navigation panel" by default, WordPress's words, in place of "Open navigation", and names its drawer "Navigation" whatever the button is called.
- **Breaking.** `PageTabs` draws its tabs in a `ul role="list"`, each `PageTab` in its own `li`, and the `.godmin-page-tabs` class and its fade classes move from the `nav` to that list.
- **Breaking.** `Frame.Rail` is `Frame.Sidebar` and `FrameRailProps` is `FrameSidebarProps`, the names WordPress gives the part.
- **Breaking.** The sidebar slot class `.godmin-layout__rail` is `.godmin-layout__sidebar`.
- **Breaking.** The width custom property `--godmin-rail-width` is `--godmin-nav-sidebar-width`, as the Site Editor names it.
- **Breaking.** `RAIL_BREAKPOINT` is `SIDEBAR_BREAKPOINT`, still 1024.
- **Breaking.** `NavScreen` is `NavigationScreen`, `NavScreenProps` is `NavigationScreenProps` and the `.godmin-nav-screen` classes are `.godmin-navigation-screen`.

## [0.24.0] - 2026-10-22

### Added

- `MenuCount`, the count beside a menu label as WordPress draws it, hidden at zero.
- `Frame.Canvas` takes `notices`, drawn in a band above the screen.

## [0.23.1] - 2026-10-21

### Fixed

- `ConfirmDialog`'s `onConfirm`, `FormDialog`'s `onSubmit` and `RunConfirm`'s `run` take the promise of a write that ends with a value, such as the saved item, so a caller can return `save(values).catch(...)` as it is.

## [0.23.0] - 2026-10-21

### Added

- `FormBody` draws the body of a form modal: the fields, Cancel as accent text and the submit button, spaced as WordPress spaces an edit, a copy or a create.
- `FormDialog` in `@gopherium/godmin/dialogs` asks for a form from a button outside a list, as WordPress opens Add Page: a title, the first field focused, 400px or 560px wide, a bottom sheet below 600px.

### Changed

- **Breaking.** `ConfirmDialog` takes an `onConfirm` that returns nothing, to close at once, or a promise, to stay busy until it ends. Show a failure in a toast.
- **Breaking.** `ConfirmDialog` closes on Escape, a click outside it or its close button while it works.
- **Breaking.** `ConfirmBody` and `RenameBody` no longer take `failure`, and `RenameBody` no longer takes `busy`. Show a failure in a toast.
- **Breaking.** `RenameBody` sends an unchanged name and stops only a blank one.
- **Breaking.** `useListRun` no longer holds a failure, and `RunSettled` takes only whether an item moved.
- **Breaking.** `useBulkRun` shows one toast, the failure words when an item failed.
- `useListRun` hands the same `run` for as long as the screen stays, whichever list it shows.
- `ConfirmBody` and `RenameBody` leave 20px above their buttons, and `ConfirmBody` sets its question on the 1.4 line WordPress gives confirm text.

## [0.22.0] - 2026-10-18

### Added

- `SHEET_BREAKPOINT`, 600, the width below which a modal is a bottom sheet and a toast widens to the screen less a 16px gap on each side, as in WordPress.
- `TITLE_BREAKPOINT`, 404, the width below which an editor header drops its document title, as the WordPress editor does.
- `setViewport` in `@gopherium/godmin/testing` takes `{ width }` and answers `min-width` and `max-width` queries by it, `screen` ones included, so a test can sit between two breakpoints. `{ matches }` works as before, and the new `TestViewport` type names both.
- `ConfirmDialog` takes `size`, `small` for a 400px card or `medium` for the 560px default, as WordPress uses small for the Move to trash button of its editor and medium for the Trash action of its menus.

## [0.21.0] - 2026-10-17

### Added

- `useListRun` holds what a list does around an action on its rows: one failure notice, a run that is no longer the latest ignored, the ticked rows cleared when the list changes, and the list focused once an item moved.
- `useBulkRun` runs one call per picked row, refreshes the list, shows one toast and settles the run.
- `RunConfirm` is the body of a DataViews confirm that runs the action, keeps Cancel inert while it runs and closes once it settles.
- `Page` takes `listLabel` to name its list region and `listRef` to focus it.
- `viewNarrows` tells whether a search or a filter holding a value narrows a list.
- `offeredView` drops a sort or a filter the list fields do not offer, back to the opening order.
- `offeredSize` keeps a page size the list offers and falls back for one it does not, and `sizedView` leaves the size out while the sizes are unknown.
- `FileButton` takes `variant`, `tone` and `size`, still compact and solid by default.
- `ConfirmDialog` in the new `@gopherium/godmin/dialogs` entry asks before an action outside a list as WordPress does: no header on a confirm that removes something, Cancel focused, 560px wide and a bottom sheet below 600px.
- `stubLayout` in `@gopherium/godmin/testing` gives every element a layout box until the test ends.

### Changed

- `ConfirmBody` and `RenameBody` draw Cancel as accent text, as the WordPress Site Editor dialogs do, instead of the neutral tone.
- `@wordpress/components` is an optional peer dependency, needed only by the dialogs entry.
- `@wordpress/dataviews` is an optional peer dependency, `>=20.0.0 <21.0.0`, the release whose filter rules `offeredView` follows.
- The Spanish and French catalogues carry "Loading" and "Scrollable section", which the WordPress button and modal speak inside a dialog.

## [0.20.0] - 2026-10-16

### Changed

- **Breaking.** `startListDates` and `listDate` move to `@gopherium/godmin/dates`, so the main entry no longer loads `@wordpress/date`, moment and its time zone data. Import them from `@gopherium/godmin/dates`.
- `@wordpress/date` and `@wordpress/i18n` become optional peer dependencies, needed only by the dates entry.

## [0.19.0] - 2026-10-15

### Added

- `startListDates` hands `@wordpress/date` the month and weekday names, am and pm, the date and time formats and the first weekday of the loaded catalogue, and a time zone, the browser's own by default.
- `listDate` writes a moment in the abbreviated date and time WordPress lists show, such as "Oct 13, 2026 5:04 pm", or "13 Oct 2026 17:04" in Spanish.
- `listChromeCatalogFor` answers a French catalogue for `fr-FR` with the list date words.

### Changed

- The Spanish list chrome catalogue carries the list date words.
- `@wordpress/date` and `@wordpress/i18n` are peer dependencies, and `godminDedupe` lists `@wordpress/date`.

## [0.18.0] - 2026-10-14

### Added

- `InitialsAvatar` takes `src`, a picture shown in its round box, with the letter back when the address is empty or fails to load.

### Changed

- `InitialsAvatar` picks its colour and letter without the browser's locale, so every visitor sees the same avatar.

## [0.17.0] - 2026-10-11

### Changed

- The design system window moves to the `@wordpress/ui` 0.24 train: `@wordpress/ui` 0.24, `@wordpress/icons` 18, `@wordpress/style-runtime` 0.13, `@wordpress/theme` from 2.3.0 and `@wordpress/a11y` from 4.57.0. The suite runs on `@wordpress/dataviews` 20. Applications on the 0.23 train stay on GodMin 0.16.

## [0.16.2] - 2026-10-11

### Changed

- The `vitest` peer range also accepts vitest 5.

## [0.16.1] - 2026-10-09

### Fixed

- `ConfirmBody` and `RenameBody` draw Cancel in the neutral tone, so its focused fill is the grey of the WordPress alert dialog instead of a blue tint.
- `buttonClasses` in `@gopherium/godmin/testing` takes the button tone.

## [0.16.0] - 2026-10-09

### Added

- `useListView` in `@gopherium/godmin/router` holds a DataViews list view in the address, one layout on each side of 640px, and keeps the columns a reader picks in memory.
- `listSearch` keeps the parts of a list view an address may carry, for a route's `validateSearch`.
- `openOnTap` opens the record a tap lands on in the phone layout of a list.
- `ListEmpty` draws the empty state of a list: an icon, a title and an optional hint.
- `ConfirmBody` draws the body of a confirmation modal: the question, a failure notice, Cancel and the confirm button.
- `RenameBody` draws the body of a rename modal: the name field, a failure notice under it, Cancel and the submit button.
- `bulkNotes` turns a bulk outcome into one toast and one notice in your own words.
- `FileButton` draws a compact upload button over a hidden file input, with an optional icon.
- `useToaster().name` cuts a name longer than `nameLength` and ends it with an ellipsis. `Toaster` takes `nameLength`, 45 by default.
- `InitialsAvatar` takes `size`, its width and height in pixels.
- `godmin-list-overlay` lays an element such as a drop zone over a list region.
- `textClasses`, `badgeClasses` and `buttonClasses` in `@gopherium/godmin/testing` sample the classes of a design system text, badge and button.

### Changed

- `Frame.Root` paints the chrome `#26292b` and the canvas `#fcfcfc` when no colour is given, so an application passing none sees its frame change.
- The canvas no longer takes the chrome colour when only `chromeColor` is given.

### Fixed

- `ConfirmBody` and `RenameBody` grey Cancel out while `busy`, so it stays focusable but closes nothing.
- `PageTabs` fades the edge its row of tabs is cut at and scrolls the current tab into view, as the WordPress tabs do.
- The Spanish list chrome takes the WordPress words for the list filters, such as "Antes" and "es antes de:".
- A DataViews table title link wider than its column ends in an ellipsis instead of running into the next column.
- The Spanish list chrome translates the date filter's calendar and date field, and takes the WordPress words for the rest of the list, such as "Ver opciones" and "No hay resultados".

## [0.15.0] - 2026-10-04

### Added

- `pageWindow` turns a list view into the limit and offset to ask a server for, held under an optional cap.
- `paginationOf` turns a page the server served into the totals a DataViews list pages through.
- `useServerPaging` records the page size the server used for each request and steps the offset by it while the view asks that same size.
- `runEach` runs one call per item at once and answers how many were asked, how many finished and which failed, counting an answer that carries an error as a failure.

### Changed

- The design system window moves to `@wordpress/ui` 0.23, `@wordpress/icons` 17, `@wordpress/theme` 2.2, `@wordpress/style-runtime` 0.12 and `@wordpress/a11y` 4.56.
- The trash of `RowControls` draws with the stroke of `@wordpress/icons` 17.

## [0.14.1] - 2026-10-03

### Fixed

- The DataViews footer of a `godmin-list` rests on the canvas bottom, so no row shows below it.

## [0.14.0] - 2026-10-01

### Added

- `Toaster` takes `limit`, how many toasts stay on screen at once. Defaults to 3, and the oldest leaves first.
- `Page` takes `list`, which takes the content out to the canvas edges so a DataViews list lines up with the title.
- `godmin-table__title` marks the title cell of a table, drawn bold with a link that has no underline.
- `listChromeCatalogFor` and `LIST_CHROME_DOMAIN` load Spanish strings for the WordPress list chrome.
- The canvas names its side padding `--godmin-canvas-gutter`: 24px, 16px below 640px and none on a full bleed canvas.
- The canvas names its top and bottom padding `--godmin-canvas-gutter-block`: 16px, none on a full bleed canvas.
- The rail names its width `--godmin-rail-width`, 300px.
- The canvas names its margin `--godmin-canvas-margin`, 16px.
- `Page` takes `tabs`, set under the title block above a divider that runs to the canvas edges.
- `PageTabs` and `PageTab` draw page tabs as links, the current one underlined and marked as the current page.
- `InitialsAvatar` draws a round avatar with the first letter of a name, in the pale letter WordPress draws on its blue, raspberry and purple, or white on three more colours.
- `EDGE_BREAKPOINT`, 782px, where the canvas meets the screen edges.
- `godmin-list` lines a DataViews list nested in a page section up with the page text.
- DataViews title and media links draw without an underline, as WordPress does.

### Changed

- A toast looks like the WordPress snackbar: a 42px dark box at the bottom center of the canvas, or of the window when no rail is on screen.
- A toast is as wide as its message up to 560px, and spans the window below 600px.
- A toast stays 6 seconds instead of 10.
- A plain toast clears on a click anywhere on it. A toast with an action shows a close button instead.
- `dismissLabel` names that close button, and a plain toast gives it to screen readers as its hint, with no tooltip.
- The toast close button is the snackbar cross, and the action and the cross sit on the first line of a wrapped message.
- The toast action and a focused toast look like the snackbar ones: underline, hover, focus rings and the arrow pointer.
- Toasts fade in and out, with no fade under a reduced motion preference.
- `Toaster` announces each toast once with `speak` from `@wordpress/a11y`, now a peer dependency.
- `godminDedupe` now lists `@wordpress/a11y`.
- The canvas paints the strong surface, white like a WordPress page, and a DataViews list on it paints the same.
- A `godmin-table` matches the DataViews table: small capital headers, medium cell padding, taller rows and a weak line between rows.
- The actions of a `Page` move under the title when they no longer fit beside it, instead of breaking their labels.
- `PageTitle` defaults to the large heading, 15px.
- The subtitle of a `Page` sits under the title and the actions, at 13px.
- The canvas pads its screen 16px above and below instead of 24px.
- The canvas meets the screen edges below 782px instead of 640px.
- The top bar is 46px tall, and its menu button looks like the WordPress admin bar menu toggle, bars at 60% of the chrome text colour.
- Beside the rail the canvas has no start margin, so the rail padding alone parts them, 16px like its other edges.
- A list page fills the canvas: the DataViews footer rests on the canvas bottom and a long list scrolls inside.
- A DataViews row with a description is 64px tall, with a regular title and a 12px description.
- The outer cells of a `godmin-table` on a list page pad 24px, as DataViews does.
- A `godmin-table` sets its text at 13px on 20px lines, and its title cell is regular on a list page.
- A notice in a list region lines up with the title, 16px above the list.
- A notice or a `godmin-table` under page tabs sits 16px below the tabs.
- On a list page the media of a row sits in the middle of the row.
- An initials avatar in DataViews has no dark ring.

### Fixed

- Focus moves to the toast region, not the page body, when a focused toast leaves.
- `Toaster` forgets the timer of a toast once the toast is gone.
- A toast raised after its `Toaster` is gone does nothing, so it leaves no timer behind.
- A toast a screen raises as it mounts under strict mode leaves once its time is up.
- Only the tab `current` marks is underlined, even where a router link marks another tab active.

## [0.13.0] - 2026-09-30

### Added

- A `godmin-table` row tints its cells under the pointer and while keyboard focus is inside it.
- `RowControls` in a `godmin-table__actions` cell sit at the end edge of the cell.
- Below 640px the actions column of a `godmin-table-scroll` table stays pinned to the end edge.

### Changed

- `RowControls` draws its arrows and trash from `@wordpress/icons`, a new peer dependency.
- `RowControls` sets the remove button a medium gap apart from the arrows.

### Fixed

- A focused `godmin-table-scroll` shows the design system focus ring at every width.
- Text inside a `godmin-table__actions` cell stays on one line.
- The remove tooltip of `RowControls` lines up with the end of its button.

## [0.12.0] - 2026-09-29

### Added

- `SectionTitle` shows a section heading one size step above the field labels.
- `godmin-form__row` sets the short fields of a form side by side.
- `godmin-form--inline` lets a form that is one row fill its column.
- `godmin-form__grow` gives one field of a row three shares of the free room.

### Changed

- `Page` keeps its content column at 560px and gives the aside the rest of the width.
- `godmin-form` caps at 560px instead of 320px.
- A button in a `godmin-form` keeps its own width instead of stretching.
- `RepeatRows` sets a row's inputs and its controls on one line, and removes a row with a trash icon.

## [0.11.0] - 2026-09-26

### Added

- `LogList` and `LogItem` show a log, each item a header line with a label and
  actions over a body that keeps its line breaks.
- `LogTime` shows a small muted date or time inside a `time` element.

## [0.10.0] - 2026-09-26

### Added

- `Page` takes an optional `aside`, a column beside the content at the small
  surface width. It moves below the content on a narrow page, with no
  breakpoint, and an aside that renders nothing takes no room. The content
  keeps a readable width, so the aside stays beside it on a wide page.

## [0.9.0] - 2026-09-24

### Added

- `useRowKeys` gives each row of a list a key that stays with it through moves
  and removals.
- `RepeatRows` edits a list of rows with add, move up, move down and remove,
  optional `min` and `max`, and every label as a prop.
- `RowControls` shows the move up, move down and remove buttons of one row, for
  lists that need their own add step.
- `keyFromLabel` turns a label into a camel or kebab key and adds the first
  free number when the key is taken.

## [0.8.1] - 2026-09-18

### Fixed

- `AdminRoot` seeds the design system's own primary color when an application
  passes no `color`, so a stylesheet setting `--wp-admin-theme-color` cannot
  take the accent over.

## [0.8.0] - 2026-09-16

### Changed

- The design system window moves to `@wordpress/ui` 0.22, `@wordpress/theme`
  2.1 and `@wordpress/style-runtime` 0.11.
- Dialogs, menus, popovers and selects opened inside `Frame` take the
  `AdminRoot` color. The navigation drawer keeps `chromeColor`.
- `Frame.Canvas` content with a z-index paints under the toasts.
- `godminDedupe` now lists `@wordpress/i18n`.

### Removed

- `./patches` and the React 19 patch for `@wordpress/element`. Delete your copy
  and its `patchedDependencies` entry.

## [0.7.0] - 2026-08-08

### Added

- `godminStylesheetFirst`, a bundler plugin moving the stylesheet above the
  module script so a render-blocking sheet stops queueing behind JavaScript.
  `hoistStylesheet` is the transform, for a bundler the plugin shape does not
  fit.

### Changed

- `godminDedupe` now lists `@gopherium/react-auth`. Its configured
  transport is module state, so a second copy silently keeps its own.

## [0.6.0] - 2026-08-08

### Added

- `Toaster` takes `dismissLabel`, naming the control that clears a toast.
  Defaults to `Dismiss`.

### Fixed

- The ghosts and `godmin-arrival` no longer fade under
  `prefers-reduced-motion`. The delay still holds, so a fast load shows
  nothing.
- The package no longer ships the compiled `useLoadingGate`, removed in
  0.5.0. `build` now clears `dist` first.

## [0.5.0] - 2026-08-08

### Added

- `godmin-arrival` fades content in on mount. Give it to the element that
  replaces a loading ghost and the swap reads as one motion.

### Changed

- The ghosts fade in on their own again, after a 150ms delay, so a fast
  load shows none. Render them straight from the pending flag.

### Removed

- `useLoadingGate`. Holding a ghost on screen after its data arrived made
  fast applications feel slow, and the fade out through `godmin-arrival`
  removes the snap the hold existed to hide.

## [0.4.0] - 2026-08-07

### Added

- `useLoadingGate` decides when a loading ghost shows: nothing before
  200ms, and once shown it stays for 500ms. Gate the pending flag with it
  before rendering `LoadingScreen` or `LoadingRows`.

### Changed

- The ghosts no longer delay their own appearance through the stylesheet.
  A consumer rendering one without the gate shows it immediately, so wrap
  the pending flag in `useLoadingGate` when adopting this release.

## [0.3.0] - 2026-08-07

### Added

- `LoadingScreen` and `LoadingRows` stand in for a screen or a list while its
  data loads. Loading status was a contract applications hand-wrote as bare
  text, unstyled and sometimes unannounced. Each ghost is built from the
  design system skeleton, announces its label through a visually hidden
  status region, and appears only after a 200ms delay so a fast load never
  shows one.

## [0.2.2] - 2026-08-05

### Fixed

- The toast region is out of flow, so it sized itself to fit a notice that
  offers no width of its own and collapsed to a few pixels, breaking the
  message and its buttons mid word. It now has a width beside its max-width.

## [0.2.1] - 2026-08-02

### Fixed

- `Frame.Root` themes its chrome through a provider, which only sets custom
  properties, so the layout declaring no background of its own left
  `chromeColor` inert and the chrome rendered unthemed. It now paints the
  surface and foreground it is given.

## [0.2.0] - 2026-08-02

### Added

- `Frame` frames an admin application from the regions you render:
  `Frame.Root`, `Frame.Rail` and `Frame.Canvas`. Below 1024px the rail becomes
  a top bar and a drawer, and below 640px the canvas meets the screen edges.
  The core imports no router, so `Frame.Root` takes the location as a string
  and closes the drawer whenever it changes.
- `Page`, `PageTitle`, `ErrorNotice` and `LoadMore` give every screen the same
  shape, and `NavScreen` gives a drill-down its way back to the parent layer.
- `Toaster` and `useToaster` hold messages a screen raises, each with an
  optional action.
- `@gopherium/godmin/router` reads the canvas a route asks for through
  `useCanvas`, and the current pathname through `useFrameLocation`.
  `@tanstack/react-router` is an optional peer, needed only for this entry
  point.
- `setViewport` in the testing entry point controls what media queries report,
  so a test can render either shell.
- `useMediaQuery`, `RAIL_BREAKPOINT`, `DENSE_BREAKPOINT` and `SMALL_VIEWPORT`
  are exported for an application placing its own rules at the same widths.

### Fixed

- The testing entry point now clears the rendered tree after each test. A
  runner without globals never registers that itself, so trees accumulated and
  a query could find an element another test had rendered.

## [0.1.3] - 2026-07-31

### Fixed

- `CSS.supports` is now supplied on the environment's `CSS` object, which jsdom
  leaves without one. The library behind design system dialogs calls it while
  locking body scroll, so opening a menu that leads to a dialog threw.

## [0.1.2] - 2026-07-31

### Fixed

- The `window.matchMedia` stub now carries the deprecated `addListener` and
  `removeListener`, which the animation library behind design system popovers
  still calls. Without them opening a dropdown in a test throws.

## [0.1.1] - 2026-07-30

### Fixed

- `installTestEnvironment` now supplies `window.matchMedia`, which jsdom lacks
  and `@wordpress/ui` calls. Without it any test rendering a design system
  component that reads a media query throws.

## [0.1.0] - 2026-07-30

First release. The host layer only, since `@wordpress/admin-ui` is building the
application frame upstream.

### Added

- `AdminRoot`, the host element. Isolates the stacking context, enables the
  design system overlay slot, applies the theme.
- `useTokenDocument`, keeping an iframe or popup supplied with design system
  styles.
- `SUPPORTED_WPDS`, the design system window this build was tested against.
- `./base.css`, the host stylesheet. Cascade layer order, design tokens, and
  the page rules the design system asks for.
- `./testing` with `installTestEnvironment`, `renderAdmin`, `getAnnouncement`,
  `clearAnnouncements`, `assertElementPatched` and `WPDS_IGNORE_SELECTOR`.
- `./vite` with `godminDedupe` and `godminSingleCopy`.
- `./stylelint`, turning on the design system rules `@wordpress/theme` ships.
- `./patches`, the React 19 patch for `@wordpress/element` 8.4.0. Removed once
  the upstream fix ships.
