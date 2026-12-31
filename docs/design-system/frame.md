---
title: Frame
description: The menu, and how the frame changes as the reader moves between screens, with the sidebar slide, the drawer, the crossfade between screens, what a screen reader hears, the not found screen, the frame on a phone, and why there is no full canvas.
---

The frame is the outer layout of a godmin admin: the bar across the
top, the sidebar and the canvas. [Layout](./layout.md#the-frame) gives
its areas and their sizes. [Admin bar](./admin-bar.md) gives every
value of the bar. [Framing an application](../framing-an-application.md)
shows how to set it all up. This page gives every value of the menu,
of how the frame changes as the reader moves between screens and of
the not found screen, and where godmin differs from WordPress on
purpose.

## The menu

The menu fills the sidebar, and the drawer on a small screen. It opens
with the identity block, then the rows of the screen it shows. Its
rows and their sizes copy the menu of WordPress's new admin. The
identity block and the groups are godmin's own.

- The identity block heads the menu. It shows the `appName` of
  `Frame.Root` over the host the admin is served at, such as
  example.com. The host has no protocol, no leading `www.` and no
  path. A port stays. Without `appName` the block shows the host alone.
  Both lines are plain text, not links.
- The block is padded `--wpds-dimension-padding-md` (12px) above and
  below and `--wpds-dimension-padding-lg` (16px) at each side, with
  `--wpds-dimension-gap-xs` (4px) between its two lines. So it is 64px
  tall, or 40px without `appName`. It stays put while the menu under it
  scrolls.
- The app name takes the `body-md` style at
  `--wpds-typography-font-weight-emphasis` (600).
- The host takes the `body-sm` style in
  `--wpds-color-foreground-content-neutral-weak`.
- The name and the host never wrap. Either one ends in an ellipsis
  when it does not fit.
- On the root screen, which holds the main rows, the rows start 20px
  under the identity block. The root screen has no title.
- A sub menu opens with its title row, which scrolls away with the
  rows, so it never covers a row that has the focus. The row is 52px
  tall, with 12px of space above and 8px below. Back is 24px wide,
  16px from the menu's edge. The title starts at 48px, 8px after Back.
  It is the sub menu's `h1`, in the sub menu title style that
  [the type scale](./typography.md#the-type-scale) gives.
- Rows can sit in groups. A group's label takes the `body-sm` style,
  12px on a 16px line, at `--wpds-typography-font-weight-emphasis`
  (600) in `--wpds-color-foreground-content-neutral-weak`. Its text
  starts 16px from the menu's edge, and the group's first row sits
  4px under it.
- A group starts 16px under the row above it. So a root screen that
  opens with a group shows its first label 36px under the identity
  block. A group with no row the reader may open is hidden.
- Each row is at least 32px tall, with 4px between one row and the
  next. It sits 12px in from each side of the sidebar and of the
  drawer, so it is 216px wide in the sidebar and 276px in the drawer.
  It keeps 4px of padding at each end and has no border.
- A row's 24px icon sits 16px from the menu's edge, and its label
  starts at 48px. The label is 13px on a 20px line.
- A row is in `--wpds-color-foreground-interactive-neutral` at rest. It
  turns `--wpds-color-foreground-interactive-brand-active` under the
  pointer and on focus, the current row too.
- The current row rests in `--wpds-color-foreground-interactive-brand`,
  at `--wpds-typography-font-weight-emphasis` (600), with no fill.
  [The sidebar marks](#the-sidebar-marks) says which row is current.
- A row that opens a sub menu ends in a chevron, a 24px glyph in a
  32px box at the row's end.
- The menu keeps no space for a scrollbar. It scrolls with the
  browser's own scrollbar.

[The frame](./layout.md#the-frame) gives the widths of the sidebar and
the drawer.

## The sidebar slide

The sidebar menu shows one screen at a time. The root screen holds
the main rows, and each sub menu has a screen of its own. A
drilldown row is a row with a chevron that opens a sub menu. Back is
the link in the title row of a sub menu. When a drilldown row or Back
changes the screen, the new screen slides in:

- It starts `--godmin-navigation-slide-distance` (50px) to one side
  and moves into place. As it moves, it fades from transparent to
  fully visible.
- It takes `--godmin-navigation-slide-duration` (140ms). Its speed
  follows the CSS `ease-in-out` curve, which starts slow and ends
  slow. It plays once, with no delay.
- A sub menu comes in from the side the text ends on. That is the
  right in a left-to-right language and the left in a right-to-left
  one. Back brings the screen in from the other side.
  [Right-to-left languages](./layout.md#right-to-left-languages) says
  where godmin reads the direction from.
- It plays on a window `EDGE_BREAKPOINT` (782px) wide or wider. On a
  narrower window a sub menu shows at once, as the WordPress Site
  Editor holds its sidebar still on a phone.

The distance, the time and the curve are the ones the WordPress Site
Editor uses for its own sidebar slide. The Site Editor also holds
still at exactly 782px, since its script tests `max-width: 782px`.
godmin follows the Site Editor's stylesheets, which count 782px as
wide.

The slide plays only after a drilldown row or Back in the menu. It
does not play on the first load, after a row that keeps the same
screen, after a link elsewhere on the page, or after the browser's
Back and Forward buttons. Those buttons still
[crossfade](#the-crossfade-between-screens) the page. A drilldown row
or Back changes the page too, so the slide plays inside the
crossfade. A sub menu whose code loads late slides in once that code
has arrived.

A drilldown row whose address sends the reader on to another one,
such as `/settings` sending on to `/settings/general`, plays no
slide. Back takes no focus then, and on a small screen the drawer
closes, since the frame looks for the exact address the row opened.
Point such a row at the address its sub menu lands on.

Only the screen moves. The identity block stays still above it, and
the sidebar hides anything that slides past its sides.
[Where focus goes](./accessibility.md#where-focus-goes) says where
the focus lands after the slide. You may change the slide through
its two custom properties.
[Where each one is set](./custom-properties.md#where-each-one-is-set)
shows how.

## The drawer

Below `EDGE_BREAKPOINT` (782px) the sidebar folds into a drawer, a
panel that Menu opens. Menu sits at the start of the bar. In a frame
with no bar it stands alone in the top bar. The drawer runs from the
top of the window, over the bar, so it covers Menu. It is a dialog
named by the sidebar's `label`, "Admin" by default, and it opens with
[the identity block](#the-menu).
[The frame](./layout.md#the-frame) gives its size, and
[elevation](./radius-and-elevation.md#elevation) its shadow.

- It slides in from the start edge over `--wpds-motion-duration-md`
  (200ms). Its speed follows the CSS `ease-out` curve, which starts
  fast and ends slow. It leaves the same way.
- The dark backdrop under it fades in and out over the same time, on
  the same curve.
- The reader can swipe the drawer back to its edge. While the finger
  drags, the drawer and the backdrop follow it at once, since the
  backdrop's fade takes `0ms` then.
- When the finger lets go, the drawer ends its move as fast as the
  finger went. It takes `--wpds-motion-duration-md` times the swipe
  strength, a number from 0.1 for a fast flick to 1 for a slow drag.
  So a flick ends in about 20ms, and a slow drag in 200ms at most.
- In a right-to-left language the drawer opens at the right edge,
  over Menu, and leaves to the right. It reads the direction from the
  `dir="rtl"` your app sets on the page, as the stylesheet does.
- Escape and the close button close it while the focus is inside it,
  and so does a tap on the backdrop. The focus then goes back to Menu.
  After a tap, Chrome on Android and Samsung Internet give no focus
  back, since they cannot move the focus without scrolling the page.
- It closes when the reader opens another page. The focus does not go
  back to Menu then. It goes to the new screen once the drawer has
  left, as
  [where the focus goes when the screen changes](#where-the-focus-goes-when-the-screen-changes)
  says. The drawer stays open when a drilldown row or Back changes the
  sidebar screen, so the reader can pick a row in it.
- It shuts when the window widens to `EDGE_BREAKPOINT` or more, where
  the sidebar takes its place, and it stays shut when the window
  narrows again. In a frame with a bar the focus then goes to Menu. In
  a frame with no bar no Menu shows on a wide window, so the focus goes
  nowhere.
- Inside the drawer a sub menu always shows at once, since the drawer
  shows only below `EDGE_BREAKPOINT`, as
  [the sidebar slide](#the-sidebar-slide) says.

These are the times and the curve of the phone sidebar in WordPress's
new admin. That sidebar has no swipe. The swipe comes from the
`@wordpress/ui` drawer godmin draws.

## The crossfade between screens

When the reader moves to another screen, the old screen fades out as
the new one fades in. This is the crossfade. `routerDefaults()` turns
it on through view transitions, the browser's own way to fade from one
picture of the page to the next, as WordPress's new admin does.
[Routes and the frame](../framing-an-application.md#routes-and-the-frame)
shows how to pass it.

- The page fades as one picture, the bar and the menu included. A
  toast, an open popup and a dialog are part of that picture, so they
  stay over the canvas while the page fades.
- It plays on every move to another path, after the browser's Back
  and Forward buttons too.
- Nothing plays on the first load, or on a move that keeps the same
  path, such as one that changes only the search or the hash. So a
  search, a filter, a sort or another page of a list never fades.
- Nothing plays when the reader asks for less motion, as
  [reduced motion](#reduced-motion) says, or in a browser without view
  transitions or without their types, such as Firefox 146. The new
  screen then shows at once.
- godmin sets no length and no curve, so the browser's default runs.
  That is 250ms in current browsers.
- The phone drawer and its backdrop take pictures of their own that
  never fade. So a page picked in the drawer shows the drawer sliding
  out over the fading page.
- A press made while the crossfade plays lands on the page root, the
  `html` element, and reaches no control, as in WordPress's new admin.

## Reduced motion

A reader can ask their system for less motion, as
[reduced motion](./motion.md#reduced-motion) explains. The frame then
changes three things:

- The sidebar slide lasts 0s, as in the WordPress Site Editor, even
  when you set your own slide duration. The new screen shows at once
  in its place.
- The drawer and its backdrop open and close at once.
- No [crossfade](#the-crossfade-between-screens) plays between
  screens. The new screen shows at once.

## What a screen reader hears when the screen changes

A single page app swaps the screen without loading a new page, so a
screen reader hears nothing unless the app speaks. The frame speaks
the title of each new screen, as WordPress's new admin does, once your
app passes `shownPath` to `Frame.Root`.
[Routes and the frame](../framing-an-application.md#routes-and-the-frame)
shows how.

- When the path changes, a screen reader hears the new screen's
  title. That is the `title` of its `Page`, or the text of a
  `PageTitle` drawn outside any `Page`. When one `Page` holds
  another, the inner one wins. The path is the part of the address
  before any `?` or `#`, such as `/contacts`.
- The same title names the canvas, a region a screen reader lists
  among the landmarks, as
  [landmarks and names](./accessibility.md#landmarks-and-names) says.
  That name changes at once, so while a record loads it is the kind of
  record. From 782px in a frame with a bar, the title of every screen
  but the not found one also names the bar's title box, as
  [the title box](./admin-bar.md#the-title-box) says.
- It is spoken assertively, so it breaks in at once. It comes two
  animation frames after the new screen shows. An animation frame is
  one turn of the browser's drawing. The wait lets a toast from the
  same click show first.
- Nothing is spoken on the first load. The first load lasts until the
  first screen shows a title. So a landing screen inside the frame
  that shows a `LoadingScreen` and then sends the reader on stays
  silent, and so does a route that checks access and sends the reader
  home.
- A move the reader makes before the first screen shows a title is
  silent too. The next move speaks.
- A screen drawn with no frame, such as a full page editor or a log in
  page with a route of its own, takes the frame off the page. On the
  way back a screen reader hears the title of the screen the frame
  shows. It hears it too when a screen shows a `LoadingScreen` with no
  frame and then draws a frame of its own, if a frame showed a title
  before.
- When your app draws its log in page in place of the router, the
  screen after a log in is silent if no frame showed a title before,
  as on the first load. If one did, such as before a log out, a screen
  reader hears the title of the screen, also when it is the one the
  reader left.
- Nothing is spoken when only the search or the hash changes, such as
  a search, a filter, a sort or another page of a list. A move that
  ends on the same path is silent too.
- A page tab whose address changes the path, such as `/users/tokens`,
  counts as a new screen.
- A record page that loads after it opens holds its title while its
  `Page` holds nothing but one `LoadingScreen`, as its own child, and
  has no `aside`. A screen reader then hears the record's name once
  the `LoadingScreen` leaves. When that takes longer than 1 second, it
  hears the title the page shows by then, such as the kind of record,
  and the name that comes later is not spoken.
  [While a record loads](./record-pages.md#while-a-record-loads) shows
  that layout.
- A `PageTitle` drawn outside any `Page` holds its title the same way
  when you pass it `isRecordLoading`. Pass it while its text names
  only the kind of record.
- A `LoadingScreen` inside a wrapper of your own, or beside other
  content, holds nothing, so that page's title is spoken at once.
- A screen with no `Page` of its own says the title of the `Page`
  around it, if there is one, and nothing more once its own `Page`
  shows. With no `Page` around it, it says nothing until its own
  `Page` shows. A bare `LoadingScreen` has no title to give, so a
  screen that loads draws its `Page` with the `LoadingScreen` as its
  own child, as above.
- The [not found screen](#the-not-found-screen) says its title. That
  is "Route not found" at an address no route serves and for a record
  that is missing or failed to load. A create that failed says its own
  title, such as "Add Post". It is spoken also when the screen takes
  the place of one whose title was spoken already, such as a record
  that fails after that 1 second.
- Two screens that show less than two animation frames apart, such as
  after two fast presses of the browser's Back button, say only the
  second. Two screens further apart are each spoken, in order.
- A title that is not spoken yet when the reader leaves its screen
  stays silent, such as the name of a record that arrives while the
  next screen loads. It is spoken if the reader comes back before that
  screen shows.
- The same title on two paths is spoken twice, since the path
  changed.
- The last title spoken stays in a live region, a part of the page
  only a screen reader meets, until another message takes its place.
  When the frame leaves the page, such as after a log out, the frame
  takes that title out. So the sign-in page does not keep the title of
  the last record there. A new screen whose title is empty or only
  spaces takes it out too, and says nothing. A message spoken after
  that title stays, such as a toast's. When a title already spoken
  changes while its screen stays, the new one is not spoken, so the
  old one stays there.
- When the focus moves to the canvas, a screen reader also says the
  canvas's name. That is the same title, or the kind of record while a
  record loads. The next section says when the focus moves there.

## Where the focus goes when the screen changes

A link in the trail or in a row of a list leaves the page with the old
screen, and the browser then leaves the focus on nothing. After a link
in the title box, the next Tab would walk through the rest of the bar
and the whole menu before it reached the new screen. So the frame
moves the focus to the canvas, as WordPress's new admin does, once
your app passes `shownPath` to `Frame.Root`. The canvas is the region
named after the new screen.

- The next Tab reaches the first control of the new screen. The
  actions in the title box come before the menu, so Shift and Tab go
  back through the menu, Account and New before they reach them.
- The focus moves only when nothing on the page holds it. A link that
  stays keeps it, such as a row of the menu on a wide window. So does
  a field the new screen focuses as it opens. A link React hides while
  the new screen loads, as a `Suspense` does, counts as gone.
- The not found screen counts as a new screen also when it takes the
  place of a record on the same path, such as one that failed to load.
- A row picked in the phone drawer leaves with the drawer. The focus
  moves once the drawer has left, also when the row changed only the
  search.
- A move that ends on the path it started from moves a lost focus too,
  such as a link to a screen that sends the reader back.
- No focus moves before the reader first uses the frame. So the first
  load moves none, and neither does a landing screen inside the frame
  that sends the reader on.
- On the way back from a screen drawn with no frame, such as a full
  page editor or a log in page with a route of its own, a lost focus
  moves too, since the reader has used the page.
- After a log in page drawn in place of the router, and when a screen
  loads with no frame and then draws one, a lost focus moves if a
  frame showed a title before. If none did, no focus moves until the
  reader uses the frame.
- Away from the drawer, no focus moves when only the search or the
  hash changes. After a run a list places the focus itself, as
  [where focus goes](./accessibility.md#where-focus-goes) says.
- The canvas draws a focus ring for a keyboard reader and none after a
  click or a tap, as
  [the focus ring](./accessibility.md#the-focus-ring) says.

## The tab title

With `appName` on `Frame.Root`, the frame sets the browser tab title
to the screen title, then `‹`, then the app name, such as "Contacts ‹
MyApp". It is the shape the WordPress admin gives its tab title,
without the word WordPress at the end.

- It is set on the first load too, unlike the spoken title.
- It follows the title a screen reader hears. While a screen shows no
  title yet, or its title waits for its record, the tab keeps the
  last one. After 1 second the tab takes the title the page shows
  then, such as the kind of record.
- When the frame leaves the page, such as after a log out, the tab
  goes back to the app name alone. So the sign-in page never shows the
  name of the last record in the tab. A sign-in page that sets a tab
  title of its own keeps it.
- godmin translates the pattern `%1$s ‹ %2$s`, so a right-to-left
  translation can turn it around.
- Without `appName` godmin leaves the tab title alone.
- The same `appName` heads the menu and the drawer, in
  [the identity block](#the-menu).

## The sidebar marks

A sidebar row turns bold in the brand colour, with no fill, from
`aria-current="page"`, the mark of the current page, as
[landmarks and names](./accessibility.md#landmarks-and-names) says.
WordPress's new admin marks its current row the same way.

- A plain row carries the mark on its own address and on every
  address under it.
- A drilldown row never carries the mark, not even on its own
  address, as in WordPress. Draw a row that points at the sub menu
  already shown as a plain row, a `NavigationItem`.
- While a slow sub menu loads, the old page and the root list stay on
  screen, and no row is current until the sub menu shows. WordPress's
  new admin marks its rows the same way. The Site Editor keeps the old
  row current instead.
- Back is your router's own link. While a slow `home` loads, Back
  carries the mark until the root screen shows. godmin paints nothing
  for it, but a screen reader hears Back as the current page. So let
  the route loader of `home` answer fast.
- Back draws its focus ring for the keyboard only, as
  [the focus ring](./accessibility.md#the-focus-ring) says. A mouse
  click draws none.

## The not found screen

`RouteNotFound` draws the not found screen of WordPress's new admin.
`routerDefaults()` shows it at an address no route serves. Your app
draws it too, for a record that is missing or failed to load and for
a create that failed.
[Routes and the frame](../framing-an-application.md#routes-and-the-frame)
shows how.

- It shows in the canvas, with the bar and the menu around it, when
  the root route draws your frame. For a record, the menu row of its
  list stays current, as [the sidebar marks](#the-sidebar-marks) says.
- It claims no title box, so the bar's title box stays empty, and it
  draws no trail.
- Its title heads a band across the top of the canvas. The band
  reaches both sides of the canvas and stays at the top as the screen
  scrolls. When the canvas shows
  [notices](../framing-an-application.md#notices-for-the-whole-application),
  the band starts below them. Inside a `Page` it starts below what
  that `Page` draws above it.
- The canvas scrolls the screen when the screen is taller than it. A
  bleed canvas hides what overflows it for every other screen, but it
  scrolls the not found screen with `overflow-y: auto`, as a padded
  canvas does, also when a `Page` or an element of your own holds that
  screen.
- The band is padded `--wpds-dimension-padding-lg` (16px) above and
  below and `--wpds-dimension-padding-2xl` (24px) at each side.
- The row of the title is at least `--wpds-dimension-size-md` (32px)
  tall. The title is the screen's `h1`, in the `heading-lg` style that
  [the type scale](./typography.md#the-type-scale) gives. It stays on
  one line and ends in an ellipsis when it does not fit.
- A line runs under the band, `--wpds-border-width-xs` (1px) of
  `--wpds-color-stroke-surface-neutral-weak`.
- Behind the band is `--wpds-color-background-surface-neutral-strong`.
- Under the band, the content is padded `--wpds-dimension-padding-lg`
  (16px) above and below and `--wpds-dimension-padding-2xl` (24px) at
  each side. It holds the line "The page you're looking for does not
  exist", or the `children` your app passes, then the `backLink` as a
  line of `body-md` text, the body style
  [the type scale](./typography.md#the-type-scale) gives.

## The frame on a phone

- The frame is `100dvh` tall, the height the browser leaves for the
  page right now. On a phone that is the screen less the browser's
  own bars, so the canvas ends where the screen ends, and the list
  footer stays in view.
- The page itself never scrolls. The canvas and the menus scroll
  inside the frame, so the browser bar stays where it is, and every
  part that sticks to the canvas edge stays put.
- Put nothing in the page above or below `Frame.Root`, or the page
  scrolls by that much.
- WordPress's frames take `100vh`, the height with the browser bar
  hidden, so on a phone their bottom sits under the bar. Its newer
  dialogs and drawers take `100dvh`, as the frame does here.
- godmin writes no fallback for a browser without `dvh`, as
  `@wordpress/ui` writes none. Every browser WordPress supports today
  has it.

## No full canvas

godmin has no full canvas. In WordPress a full canvas is the mode
where an editor takes all the room under the admin bar. The sidebar
goes, and the canvas loses its margin, its corners and its shadow.
godmin offers the `padded` and `bleed` canvas modes only, as
[two canvas modes](../framing-an-application.md#two-canvas-modes)
says. A screen that needs more room takes `bleed`.

A frame drawn without `Frame.Sidebar` is not a full canvas either.
With no bar, its canvas keeps its margin on every side, as
[the canvas](./layout.md#the-canvas) says. With a bar, the canvas sits
right under the bar and keeps 8px from the window's other edges, as
[the canvas under the bar](./admin-bar.md#the-canvas-under-the-bar)
says.

## Where godmin differs from WordPress

godmin follows WordPress's new admin and the Site Editor, and parts
from them on purpose in these places:

- The identity block heads the menu. WordPress's new admin heads its
  menu with a link to the Dashboard, and draws an empty heading over
  the rows of its root screen.
- Rows can sit in groups, each a list of rows under its own label.
  WordPress's new admin has no groups.
- Browser Back and Forward play no slide. WordPress slides such a
  move the way the last click went, so half of them slide the wrong
  way, and the Site Editor also pulls the focus into the sidebar.
  godmin slides only after a drilldown row or Back, where it knows
  the way.
- Escape closes the drawer from inside it. In WordPress's new admin
  Escape closes the drawer only from its backdrop, which the keyboard
  never reaches, so a keyboard reader cannot close it.
- Nothing is spoken on the first load. The Site Editor and
  WordPress's new admin both mean to stay silent there, and speak
  anyway.
- Nothing is spoken when only the search or the hash changes.
  WordPress's new admin speaks on every change of the address.
- Only the new screen's title is spoken. WordPress's new admin speaks
  the old screen's title first, as a move starts, then the new one.
- The title waits two animation frames, so a toast from the same
  click shows first. In WordPress's new admin the title replaces the
  toast before the browser draws it.
- A screen reader hears the screen's heading alone. The Site Editor
  speaks a trail, such as "Index ‹ Template". WordPress's new admin
  speaks the title alone, and a godmin record page already names its
  kind in its breadcrumbs.
- After a page picked in the phone drawer, the focus goes to the
  canvas once the drawer has left. WordPress's new admin looks for a
  lost focus only as the new screen shows. When the pressed row still
  slides out then, the focus is lost as that row leaves.
- No focus moves before the reader first uses the frame, but for the
  way back from a screen drawn with no frame. Away from the drawer,
  none moves when only the search or the hash changes. WordPress's new
  admin moves a lost focus on every change of the address after the
  first load.
- The not found screen says its title, also for a record that is
  missing or failed to load. WordPress's new admin draws the same
  screen but speaks nothing there, or the last screen's title, since
  it speaks only a title its route loader gives. The Site Editor
  speaks an error at an address it does not know, and godmin is
  closer to that.
- A create that failed stays on its own screen, with a heading, the
  reason and a link back. WordPress's new admin goes back to the list
  and shows the reason in a snackbar.
- Under reduced motion no crossfade plays. WordPress's new admin still
  crossfades its screens then.
- A move that changes only the search or the hash never fades.
  WordPress's new admin fades on every change of the address after
  the first load.
- The canvas fades with the rest of the page. WordPress's new admin
  gives its canvas a picture of its own above 782px.
- A record holds its title for 1 second at most. The Site Editor and
  WordPress's new admin wait as long as the record takes, so a request
  that hangs leaves the reader in silence, or with the last screen's
  name.
- While a slow `home` loads, Back carries the mark of the current
  page. WordPress's Back is never marked, since it is not a link.
  godmin's Back is your router's own link.
