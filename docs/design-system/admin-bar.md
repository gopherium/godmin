---
title: Admin bar
description: The strip across the top of the frame, with Menu, the screen's title box, New, Notifications and Account, how Menu hides the menu, the canvas under the bar, and the bar on a phone.
---

The admin bar is the strip across the top of every screen, drawn
when your app renders `Frame.Bar`. It copies the admin bar that
WordPress's new admin is trying out, which is still an experiment, so
WordPress may change it.

[Framing an application](../framing-an-application.md) shows how to
render it. This page gives every value of the bar, and where godmin
differs from WordPress on purpose. Other pages keep the rest:

- [Which token paints each part](./color.md#which-token-paints-each-part): the colors.
- [Accessibility](./accessibility.md): the rings and the landmarks.
- [Frame](./frame.md): the menu, the drawer, the crossfade between
  screens and the not found screen.
- [The heading outline](./typography.md#the-heading-outline): the headings.
- [Radius and elevation](./radius-and-elevation.md): the corners.
- [godmin's own words](../framing-an-application.md#godmins-own-words): the words the bar says.

A frame with no `Frame.Bar` has no bar. Its `Page` keeps a header of
its own. When it has a `Frame.Sidebar`, a top bar holds Menu below
782px, as [the frame](./layout.md#the-frame) says.

## The bar

- From 782px up the bar is `--godmin-bar-height` (64px) tall. Below
  782px it is shorter, as [on a phone](#on-a-phone) gives. Your
  styles may read `--godmin-bar-height`, but never set it.
- It is one banner with no name. A banner is the landmark a screen
  reader jumps to for the top of the page.
- It paints no surface of its own. The frame's chrome surface,
  `--wpds-color-background-surface-neutral-weak`, shows through, so
  the bar and the sidebar read as one surface. No shadow and no line
  run under it.
- It holds three parts in a row: Menu at the start, the title box in
  the middle and the places at the end. The places are New,
  Notifications and Account. No line separates the parts.
- The start is a square as wide as the bar is tall, with Menu in its
  middle.
- The title box is centred on the whole bar, not on the room between
  Menu and the places.
- The bar sets no `z-index`, so dialogs, menus and toasts sit above
  it.
- Render `Frame.Bar` once, first, straight inside `Frame.Root`.
  Outside a `Frame.Root` it throws an error.

## Menu

Menu is the button at the start of the bar. From 782px it hides and
shows the menu. Below 782px it opens the drawer.

- It is one button at every width.
- From 782px it is a WPDS button `--wpds-dimension-size-lg` (40px)
  square, at x 12 and y 12, with `--wpds-border-radius-sm` (2px)
  corners. Below 782px it fills a slot, as
  [on a phone](#on-a-phone) gives.
- Its glyph is 24px. It is the `logo` your app passes to `Frame.Bar`,
  or the menu glyph when it passes none.
- Its name is the `menuLabel` of `Frame.Sidebar`, "Menu" by default.
  A tooltip shows the same word at every width.
- It takes the WPDS minimal and neutral look, as
  [which token paints each part](./color.md#which-token-paints-each-part)
  gives.
- It rings the WPDS way, on any focus except while it is pressed. The
  ring sits outside it from 782px and inside its slot below, as
  [the focus ring](./accessibility.md#the-focus-ring) says.
- `aria-expanded` tells a screen reader whether the part Menu
  controls is open. From 782px that part is the sidebar, and
  `aria-controls` names it. Below 782px it is the drawer, and
  `aria-controls` names the drawer while it is open. Menu sets no
  `aria-haspopup`.
- A frame with no `Frame.Sidebar` draws no Menu, so the start of the
  bar stays empty.

## Hiding the menu

From 782px a press of Menu hides the sidebar, and the next press
shows it again. Below 782px Menu opens the drawer instead.

- A hide moves the sidebar 24px toward the start edge,
  `translateX(-24px)`, over `--wpds-motion-duration-md` (200ms) on
  `--wpds-motion-easing-balanced`. Over the same time it fades to 0 on
  `cubic-bezier(0.55, 0, 1, 0.45)`, a curve with no token that starts
  slow and ends fast. It turns hidden once the move ends.
- The sidebar is out of reach from the start of the hide. It turns
  `inert`, so Tab and a screen reader skip it while it still fades.
- The canvas start moves with it, from the sidebar's edge to 8px from
  the window's start edge, over `--wpds-motion-duration-md` on
  `--wpds-motion-easing-balanced`. The canvas sits above the sidebar,
  so the sidebar slides under it.
- A show makes the sidebar visible at once. It slides back over the
  same time and curve, and the canvas start slides back with it.
- A show from the keyboard puts the focus on the first link or button
  of the menu that is not disabled, which is Back on a sub menu. A
  pointer press, and every hide, put the focus on Menu.
- The menu stays hidden as the reader moves between screens, goes
  Back or Forward, or takes the window below 782px and back. A reload
  shows it again.
- The motion plays only after a press of Menu. Nothing moves on the
  first load, or when the window crosses 782px.
- In a right-to-left language the start edge is the right, so the
  sidebar moves 24px to the right.

## The title box

From 782px, in a frame with a bar, the title box names the screen in
the middle of the bar. It holds the trail and the actions of the
screen's `Page`, and the page draws no header. The trail is the row
of links that leads back from the screen, ending with its title.
Below 782px both stay in the page header, as
[on a phone](#on-a-phone) says.

- The box is `--godmin-bar-box-width` wide, `min(480px, 40vw)`. That
  is 480px, or 40% of the window when that is less.
- It is `--wpds-dimension-size-lg` (40px) tall, 12px from the top of
  the bar.
- Its border is `--wpds-border-width-xs` (1px) of
  `--wpds-color-stroke-surface-neutral`.
- Its corners are `--wpds-border-radius-lg` (8px).
- It pads `--wpds-dimension-padding-sm` (8px) at its start and
  `--wpds-dimension-padding-xs` (4px) at its end.
- It holds three columns `--wpds-dimension-gap-sm` (8px) apart: an
  empty start, the trail, and the actions at the end. The two outer
  columns share the room the trail leaves equally, each at least as
  wide as what it holds.
- Behind it is `--wpds-color-background-surface-neutral-weak`, the
  chrome surface the bar shows.
- The trail sits on one line. Its links and slashes take
  `--wpds-typography-font-size-md` (13px) at
  `--wpds-typography-font-weight-default` (400) on a
  `--wpds-typography-line-height-sm` (20px) line.
- Each slash paints `--wpds-color-foreground-content-neutral-weak`.
- Each slash keeps `--wpds-dimension-gap-sm` (8px) on each side, as
  in the page header.
- The title is the last item of the trail and the screen's `h1`, as
  [the heading outline](./typography.md#the-heading-outline) says. It
  takes the `body-md` style, the size, weight and line of the links.
- Only the title shrinks, with an ellipsis at its end. The links keep
  their whole width. Links too long for the box are cut before the
  actions. The reader scrolls the trail sideways to reach them, as
  with a swipe or a touchpad. A link the keyboard moves to scrolls
  into view by itself.
- No item of the trail sets its own `dir`, so the trail reads in the
  page's direction.
- The deepest title owns the box. That is the `title` of the
  innermost `Page`. When two `Page`s are as deep, the newer one takes
  the box.
- A `PageTitle` outside any `Page` names the box when no `Page` does.
  It then draws nothing where it stands.
- The not found screen claims no box, so the box stays empty there,
  as [the not found screen](./frame.md#the-not-found-screen) says.
- While a record loads, the box shows the title its `Page` has by
  then, such as the kind of record. A `PageTitle` takes
  `isRecordLoading` for the same case. The box shows its text at once,
  while the spoken title and the tab title wait, as
  [what a screen reader hears when the screen changes](./frame.md#what-a-screen-reader-hears-when-the-screen-changes)
  says.
- With no `breadcrumbs`, a `Page` draws a trail of its own, a
  navigation named "Breadcrumbs" that holds its title alone.
- Pass `PageBreadcrumbs` straight to the `breadcrumbs` of a `Page`,
  with no element of your own around it. The styles of the box find
  the trail only there, so a wrapper loses the box's look.

## Actions in the box

The `actions` of a `Page` show at the end of the box. With no bar, or
below 782px, the same actions show in the page header.

- Show one main action, then a More options menu with every other
  action. The screen builds that menu itself.
- The trigger of More options is a WPDS `IconButton`, minimal,
  neutral and compact, with the `moreHorizontal` glyph. Its `label` is
  "More options", which names it and fills its tooltip. Its menu opens
  at its end edge, through `<Menu.Positioner align="end" />`.
- More options sits `--wpds-dimension-gap-xs` (4px) after the main
  action.
- Every action is a compact button, `--wpds-dimension-size-md` (32px)
  tall.
- A list's add action is an outline, neutral, compact `Button`. It
  shows a short word and carries a longer name in sentence case in
  its `aria-label`, such as "Add" named "Add contact". Its press
  navigates to the create page.
- An upload is a `FileButton` that shows "Upload" with no icon. Its
  `label` gives the full name, such as "Upload media". A `FileButton`
  is outline, neutral and compact unless told otherwise.
- A record page with an aside shows its Save in the box, solid and
  compact. Save comes first, then More options.
- An action in the box sits outside the page's form. So a submit
  button there names its form with `form`, set to the `id` of the
  form it sends.
- An action keeps its state and its focus when the window crosses
  782px, as [across 782px](#across-782px) says.
- React draws the box into the bar through a portal, React's way to
  draw a part somewhere else in the document. So an event from
  an action still bubbles to the React parents of its `Page`, though
  the action sits in the bar.
- A control that is not an action, such as a pager, goes in the page.
- These stay in the page: the subtitle as its first line, the tabs,
  the aside, the list and the band of notices.

## The places

The places are New, Notifications and Account, at the end of the bar
in WordPress's order.

- There is no Search, and no space is kept for it.
- Each place is a WPDS button 40px square, minimal and neutral,
  `--wpds-dimension-gap-xs` (4px) from the next.
- The group of places pads `--wpds-dimension-padding-md` (12px) at
  each side, so the last place sits 12px from the window's end edge.
  Before the group sits a margin of `--wpds-dimension-padding-md` less
  `--wpds-dimension-gap-xs`, 8px.
- The end of the bar pads `--wpds-dimension-padding-md` (12px) at its
  start, before the group.
- With all three places, their start edges sit at x 1140, 1184 and
  1228 in a 1280px window, and at x 642, 686 and 730 in a 782px one.
  In a right-to-left language at 1280px they sit at x 100, 56 and 12.
- A popup opens 8px under its place. It takes the theme of
  `AdminRoot`, not the chrome theme.
- Escape closes a popup and puts the focus back on its place.
- An open popup stays open on Back, on Forward and when the window
  crosses 782px.
- Only your app fills the bar, through the props of `Frame.Bar`.

## New

- New shows when your app passes `newMenu` to `Frame.Bar`, and not
  when what it passes is `false`, `null` or empty. It shows the `plus`
  glyph and is named "New".
- Each row of `newMenu` is a WPDS `Menu.Item` whose press navigates to
  a create page. The press closes the menu.
- Never pass a `Menu.LinkItem`. It keeps its menu open after a click,
  and the bar keeps its popups open as the address changes, so the
  menu would stay open on the new screen.
- A row is a bare singular noun, such as Post.
- A row whose create page does not exist yet is a disabled
  `Menu.Item`. The arrow keys still reach it, and Enter does nothing.
- Leave out a row the reader has no right to use.
- The menu is at least 160px wide. It opens at New's end edge, since
  at its start edge it would cross the window's 12px margin.

## Notifications

- Notifications is a bell, in every frame with a bar. It shows the
  `bell` glyph.
- It opens a popover 280px wide at the bell's end edge.
- The popover is a dialog titled "Notifications" that says "You’re
  all caught up.", the placeholder WordPress's new admin shows today.
  Nothing fills it yet.
- Its title sits `--wpds-dimension-gap-xs` (4px) over that line.

## Account

- Account shows when your app passes `account` to `Frame.Bar`, with
  the reader's `name`, `avatarUrl` and `menu`.
- It is a button named "Account", with no tooltip.
- It holds a WPDS `Avatar` at its small size. The avatar is 27px wide,
  with a circle in its middle, 23px wide, or 24px on a high density
  screen. The circle shows the reader's picture.
- When there is no picture, or it fails, the circle shows WPDS's
  initials, such as "MP" for Maria Perez. While a picture loads, the
  initials wait 300ms before they show.
- WPDS fills the circle behind the initials with the color of the bar,
  so only the letters show, until the pointer or the focus reaches the
  button and fills it.
- The avatar is hidden from screen readers, so they hear the button's
  name alone.
- While the initials show, the button still says "Account", as in
  WordPress's new admin. So someone who works the page by voice says
  "Account", not the letters they see, to press it. An axe check
  reports this as `label-content-name-mismatch`. To check your own
  screens with axe, turn that rule off for this one button, found by
  its name in the reader's language. With a picture there are no
  letters to see, and axe reports nothing.
- Its menu holds the rows your app passes in `menu`, each a WPDS
  `Menu.Item`, with no head above them.
- The menu is at least 160px wide and opens at the button's end edge.
- A row that cannot be used yet is disabled, as in New.

## Tooltips

- Menu, New and Notifications each have a tooltip. Account has none.
- A tooltip says the name of its button.
- It would sit 4px above its button. The bar sits at the top of the
  window, so it flips to 4px under the button.
- It shows 600ms after the pointer rests on the button, the default
  delay of the `@wordpress/ui` tooltip.
- It paints `--wpds-color-foreground-content-neutral` on
  `--wpds-color-background-surface-neutral-strong`, read in the chrome
  theme. The frame sets both through `--godmin-bar-tip-foreground`
  and `--godmin-bar-tip-background`.
- It sits above the canvas.

## The canvas under the bar

- The canvas sits right under the bar.
- From 782px it keeps 8px from the window's end and bottom edges, and
  no space beside the sidebar. Below 782px it meets the window's
  edges.
- From 782px in a frame with no sidebar it keeps 8px from the start
  edge too.
- While the menu is hidden, its start sits 8px from the window's
  start edge, as [hiding the menu](#hiding-the-menu) gives.
- `--godmin-canvas-margin` changes none of this. It sets the canvas
  margin only in a frame with no bar, as
  [the canvas](./layout.md#the-canvas) says.
- It casts no shadow, and paints
  `--wpds-color-background-surface-neutral` at every width.
- It sits above the sidebar, so the sidebar slides under it as the
  menu hides.
- Its corners follow
  [corners from the tokens](./radius-and-elevation.md#corners-from-the-tokens).

## On a phone

Below 782px (`max-width: 781px`), the same bar takes its phone shape:

- The bar is `--godmin-bar-height` (46px) tall.
- Menu fills a slot at the start edge, and the places sit flush with
  the end edge. Each slot is 52px wide and 46px tall, with no gap
  between them.
- In a 390px window the places start at x 234, 286 and 338.
- Each glyph stays 24px, in the middle of its slot.
- The fill of a button covers its whole slot, with square corners.
  The ring sits inside the slot, as
  [the focus ring](./accessibility.md#the-focus-ring) says.
- The bar shows no app name.
- A popup opens 8px under its slot, at y 54.
- The page header shows under the bar, with the trail, the title and
  the actions. The title is the screen's `h1` there too.
- Menu opens the drawer, as [the drawer](./frame.md#the-drawer)
  gives.
- The canvas meets the window's edges under the bar, with square
  corners.
- In a frame with no sidebar the start of the bar takes no room.
- In a right-to-left language Menu sits at the right edge and Account
  at the left.

## Across 782px

When the window crosses 782px, either way:

- The bar and its buttons change their look at once, with no motion.
- Menu is one element at both widths, so it keeps the focus.
- An open popup of a place stays open and follows its place.
- The actions move between the box and the page header as they are, so
  they keep their state and their focus. An open More options menu
  stays open and follows its button. A file the reader picks after the
  crossing, such as on a phone turned on its side, still reaches the
  `onChoose` of its `FileButton`.
- The trail and its title are drawn again. A link of the trail that
  had the focus loses it.
- The drawer closes when the window widens past 781px. The focus goes
  to Menu when it sat in the drawer.
- A hidden menu stays hidden, and a shown one stays shown.

## Reduced motion

A reader can ask their system for less motion, as
[reduced motion](./motion.md#reduced-motion) explains. The bar then
changes two things:

- Hiding and showing the menu happen at once, and the canvas start
  moves with them in one step.
- The `@wordpress/ui` buttons drop their 0.1s color change, so Menu
  and the places change color at once.

## Where godmin differs from WordPress

godmin follows WordPress's new admin, and parts from it on purpose in
these places:

- The phone bar is 46px tall, with flush slots 52px wide and 46px
  tall, and the ring sits inside each slot. WordPress's new admin
  keeps its 64px bar and its 40px buttons at every width.
- Below 782px the title, the trail and the actions stay in the page
  header, in the canvas. WordPress keeps its title box in the bar at
  every width.
- Menu's `aria-expanded` follows the width, since the menu folds into
  the drawer below 782px.
- There is no Search until an app has a command palette, so New sits
  one place further toward the end.
- Menu shows the menu glyph until an app passes its `logo`. WordPress
  shows its logo there.
- The box's start column stays empty. WordPress shows the site icon
  there.
- While a record loads, the box names its kind. WordPress waits for
  the record before it shows the screen.
- Trail links match their address exactly, as
  [PageBreadcrumbs](../screens.md#pagebreadcrumbs) shows, so a parent
  link is never marked as the current page.
- "Upload" is a word WordPress's new admin never shows.
- There is no Save in the middle of the bar for unsaved edits. A
  record page with an aside shows its Save in the box.
- The Account menu holds the rows your app passes. WordPress's links
  to its profile page and to its log out page.
- The box title is a WPDS heading in the `body-md` style, where
  WordPress sizes its title with a rule of its own. No godmin rule can
  resize a WPDS heading. The title looks the same, at the size, weight
  and line of the links.
- A bar tooltip shows under an open bar popup. With the bell's
  popover open, New's tooltip shows under it, with only its top 4px in
  sight. WordPress's new admin paints the tooltip on top.
- The bar has no WPDS `Tooltip.Provider`, so each bar tooltip waits
  its own delay. WordPress's new admin wraps its whole frame in one, which
  shows the next tooltip at once after the first.
