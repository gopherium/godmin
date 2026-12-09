---
title: Motion
description: The sidebar slide, the phone drawer, hiding the menu, the crossfade between screens, the toast motion, the fade of a loading screen and a table row that opens in a godmin admin, the design tokens that time them, and what changes when a reader asks for less motion.
---

godmin's own motion is short and small. The sidebar slides a new
menu screen in, and the drawer on a small screen slides in and out.
On a wide window, the Menu button of the admin bar slides the sidebar
out of sight and back. A move to another screen crossfades the page.
`routerDefaults()` starts that fade, not the stylesheet, as
[the crossfade between screens](./frame.md#the-crossfade-between-screens)
gives. Toasts grow in and fade, and the toasts around them slide
along. A loading screen that fills the canvas or stands
outside the frame waits a moment, then fades in. A row that opens
under a table row grows and fades, and the chevron of its label turns,
as [rows that open](#rows-that-open) gives. godmin's stylesheet
animates nothing else. Besides the drawer, the menu as it hides and
that row, only the shade and the focus ring of a page tab fade, over
0.1s. Every other hover and focus look changes at once.

godmin times the drawer and hiding the menu itself, as
[the drawer](./frame.md#the-drawer) on the frame page and
[hiding the menu](./admin-bar.md#hiding-the-menu) on the admin bar
page give. Other parts that WordPress packages draw keep the motion
those packages give them, such as the spinners, the pulse of a list
that loads and the short color change of a `@wordpress/ui` button.
The dialogs move as [motion](./dialogs.md#motion) on the dialogs page
says.

## The tokens

A design token is a value the WordPress Design System names, written
as a CSS custom property. A custom property is a CSS variable. A
duration is how long an animation takes. An easing is the curve its
speed follows from start to end. godmin times its motion with five
design tokens:

| Token | Value | What it times |
| --- | --- | --- |
| `--wpds-motion-duration-lg` | 300ms | Toast motion, see [Motion](./toasts.md#motion) |
| `--wpds-motion-duration-md` | 200ms | The phone drawer and hiding the menu, see [The drawer](./frame.md#the-drawer) and [Hiding the menu](./admin-bar.md#hiding-the-menu) |
| `--wpds-motion-duration-sm` | 100ms | Toast motion, see [Motion](./toasts.md#motion) |
| `--wpds-motion-duration-xs` | 50ms | Toast motion, see [Motion](./toasts.md#motion) |
| `--wpds-motion-easing-balanced` | `cubic-bezier(0.4, 0, 0.2, 1)` | Hiding the menu, see [Hiding the menu](./admin-bar.md#hiding-the-menu) |

Some values have no token: the sidebar slide, the curve of the
drawer, the curve of the menu's fade as it hides, the wait and the
fade of a loading screen, the motion of a row that opens, and the rest
of the toast motion. The sections below cover them. The crossfade
between screens runs for the browser's default length, which godmin
does not set.

## The sidebar slide

When a drilldown row or Back in the sidebar changes the menu screen,
the new screen slides in from one side and fades in, as in the
sidebar of the WordPress Site Editor. It plays on a
wide window only, and never after the browser's Back button.
[The sidebar slide](./frame.md#the-sidebar-slide) on the frame page
gives how far it moves, how long it takes, its curve and when it
plays.

You may change the slide through its two custom properties.
[Where each one is set](./custom-properties.md#where-each-one-is-set)
shows how.

## The phone drawer

On a small screen the sidebar sits in a drawer. It slides in from
the start edge and back out, and its backdrop fades with it. A swipe
ends as fast as the finger let go.
[The drawer](./frame.md#the-drawer) on the frame page gives its time
and its curve.

## Hiding the menu

On a wide window, the Menu button at the start of the admin bar hides
the sidebar and shows it again. A hide slides the sidebar toward the
start edge as it fades out. A show slides it back. The start of the
canvas moves with it.
[Hiding the menu](./admin-bar.md#hiding-the-menu) on the admin bar
page gives how far it moves, how long it takes, its curves and when
it plays.

## Between screens

A move to another screen fades the old page out as the new one fades
in. Nothing fades on the first load, on a move that changes only the
search or the hash, such as a search in a list, or for a reader who
asks for less motion.
[The crossfade between screens](./frame.md#the-crossfade-between-screens)
on the frame page says what fades and when.

## Toasts

Toasts move as the WordPress snackbar does. An arriving toast grows
its space in the column and fades in. A leaving toast fades out, then
its space closes. So the other toasts slide instead of jumping.
[Motion](./toasts.md#motion) on the toasts page gives every duration
and curve, and says what a leaving toast does.

## Loading

A spinner turns while a list or a screen loads, and the old rows of a
list pulse while the next ones load. Both come from WordPress
packages. A loading screen that fills the canvas or stands outside
the frame waits, then fades in. [Loading](./loading.md) gives how
long each one waits and how it moves.

## Rows that open

A row of a `godmin-table` can open its details in a second row under
it, as
[rows that open under a row](../screens.md#rows-that-open-under-a-row)
shows. Its open part grows and its chevron turns as in the WPDS
`CollapsibleCard`, the WordPress card that opens, and the row fades
too:

- The chevron of its label turns over 0.15s on `ease-out` as the row
  opens, and turns back the same way as it closes.
- The open part grows from no height to its full height over 150ms on
  `ease-out`, and the row fades in over the same 150ms. As the row
  closes, the part shrinks and fades out the same way, and the row
  hides once the fade ends.
- A table row cannot be shorter than its cells, so the open part grows
  inside two wrappers in the cell, `godmin-table__detail-motion` and a
  plain `div` inside it. The row itself only fades, and `Collapsible`
  waits for that fade before it hides the row.
- While a row fades out it is still drawn. A link to a place inside it,
  followed in those 150ms, scrolls to the row, and then the row hides.
  Only a link followed in that short time does this, so it is rare.

Under reduced motion the chevron turns at once, and the row opens and
closes at once, with no growth and no fade, so that short time is
gone.

## Reduced motion

A reader can ask their system for less motion. The browser then
reports `prefers-reduced-motion: reduce` to CSS, and godmin changes
eight things:

- A loading screen that fills the canvas or stands outside the frame
  shows at once when its wait ends, with no fade. Its wait stays, so
  a fast load still shows nothing.
- Every toast animation lasts 1ms and starts at once, with no wait.
  It still runs and still ends, so a leaving toast still goes. A toast
  shows in its place at once and goes at once, and the toasts above
  move in one step, as in WordPress.
- The sidebar slide lasts 0s, as in the WordPress Site Editor, even
  when you set your own slide duration. It does not play, and the new
  screen shows at once in its place.
- The phone drawer and its backdrop open and close at once.
- No crossfade plays between screens, as
  [the crossfade between screens](./frame.md#the-crossfade-between-screens)
  says. The new screen shows at once.
- The shade and the focus ring of a page tab show at once.
- A row that opens under a table row opens and closes at once, and the
  chevron of its label turns at once, as
  [rows that open](#rows-that-open) says.
- Hiding and showing the menu happen at once. The start of the canvas
  moves with them in one step.

[Reduced motion](./frame.md#reduced-motion) on the frame page says
what the frame does.
[Reduced motion](./admin-bar.md#reduced-motion) on the admin bar page
says what the bar does. Loading keeps its spinners turning, and a list
holds its old rows still. [Reduced motion](./loading.md#reduced-motion) on the loading
page says what loading does.
