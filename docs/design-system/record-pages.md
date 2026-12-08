---
title: Record pages
description: How a page that shows one record sets its header, its main work and its details, which part grows, when the details move under the main work, what scrolls, and what shows while the record loads.
---

A record page shows one thing, such as one invoice, on a page of its
own. Its main work takes the room and its details sit in a fixed
column at the end, as on WordPress's newer screens.
[Page](../screens.md#page) shows how to set one up. This page gives
every value of how it looks.

## What goes where

- The main work is what grows and what the reader came to do, such as
  the lines of an invoice, its history or its notes. A long text the
  reader writes, such as a description, goes here too.
- The details are the record's own short fields and facts, such as
  its customer, its dates and its status.
- From 782px in a frame with a bar, the title, the trail and Save sit
  in the bar's title box, and the page starts with its subtitle.
  Below that, or in a frame with no bar, one header runs across both
  columns, on one surface. No line, box or shadow marks the details.
  The space between the columns sets them apart.

## The page header

The page draws this header below 782px, and at every width in a
frame with no bar. From 782px in a frame with a bar the title, the
trail and the actions sit in
[the title box](./admin-bar.md#the-title-box) instead.

- The title row is at least `--wpds-dimension-size-md` (32px) tall,
  even with no actions, so the title sits in the same place on every
  page. A compact button is as tall as the row. A button of the
  default size makes the row taller.
- The title shows the edited value, so it follows the field as the
  reader types. When the field is empty, fall back to a word such as
  "Untitled".
- The subtitle is `body-md` in
  `--wpds-color-foreground-content-neutral-weak`, with
  `--wpds-dimension-padding-xs` (4px) under it.
- Breadcrumbs sit before the title, on its line. The title is the
  trail's last item and the `h1`. Each link is `body-lg`. A slash in
  `--wpds-color-stroke-surface-neutral` follows it,
  `--wpds-dimension-gap-sm` (8px) from the text on each side. In the
  box the slash takes the weak text color instead.
- Beside breadcrumbs the title stays on one line and ends in an
  ellipsis when it does not fit. The links and the actions keep their
  width.
- The title keeps half of `--wpds-dimension-surface-width-xs` (240px),
  which is 120px. A trail that leaves it less wraps, as the WordPress
  Forms trail does, and the title moves under it. Actions that leave
  it less move under the title.
- A breadcrumb link breaks a long word, with `overflow-wrap: anywhere`,
  so a record number with no spaces stays inside the row.
- Every page opened from a list takes breadcrumbs, a create page too.
- Save comes first among the actions, in the header and in the box.
  A menu with Delete, named "More options", follows it. Its trigger is
  a minimal, neutral, compact `IconButton` holding `moreHorizontal`.

## The two columns

- The main work takes all the room the details leave. It has no cap.
  Beside the details its content is never narrower than
  `--wpds-dimension-surface-width-md` (400px), and its box adds
  `--wpds-dimension-padding-xs` (4px) at each side.
- The details are `--wpds-dimension-surface-width-md` (400px) wide, at
  the end of the page, which is the right in English. Their box adds
  `--wpds-dimension-padding-xs` (4px) at each side, so it measures
  408px.
- The columns sit `--wpds-dimension-gap-xl` (24px) apart, from the
  content of one to the content of the other. The
  `--wpds-dimension-padding-xs` (4px) at each side is part of that gap.
- Each column keeps `--wpds-dimension-padding-xs` (4px) of room at
  each side, inside its box, since a box that scrolls clips what
  draws past its edge and a focus ring would lose its sides. On a
  padded canvas its content still meets the edges of the page's text.
- Inside each column the parts sit `--wpds-dimension-gap-lg` (16px)
  apart.
- Both columns break a long word, with `overflow-wrap: anywhere`, so
  it cannot push the page wider. A `godmin-table` keeps its words
  whole, but in its list look a value breaks a long word too.
- A column clips what runs past its sides, so a table goes in a
  `godmin-table-scroll`. In a column under 640px wide its rows draw as
  a list, as
  [tables that stay custom](./lists.md#tables-that-stay-custom) gives.
  In a wider column the table scrolls sideways when it does not fit.
- A row of such a table that opens under its row keeps its open part
  inside the column while the table scrolls, since the open part is
  `sticky`, as
  [tables that stay custom](./lists.md#tables-that-stay-custom) gives.
- A `godmin-list` in a column stays inside it, so a row and its focus
  ring stay whole. DataViews keeps its own padding, as a list in the
  main work does.

## When both do not fit

- The columns sit side by side while the page is at least 824px wide,
  which is both columns and their gap. No breakpoint decides this,
  only the page's own width.
- Below that the details move under the main work,
  `--wpds-dimension-gap-xl` (24px) apart, and both fill the page. The
  reading order stays the same.
- A bleed canvas has no gutter for the room at each side of a column
  to sit in, so that room stays inside the page. The columns fold at
  832px there, and their content sits 4px in from the title.
- The page does not narrow steadily as the window does. At
  `EDGE_BREAKPOINT` the sidebar folds and the canvas drops its margin
  together, so a 781px window leaves a 733px page. A 782px window
  leaves 486px in a frame with a bar, and 478px in one with no bar.
  Both show one column. In a frame with a bar and the menu shown, the
  columns sit side by side from a window about 1120px wide.
- An `aside` that renders nothing takes no room, and the main work
  fills the page.
- On a narrow page the details come after everything in the main
  work. Show the first rows of a long list with
  [`LoadMore`](../screens.md#loadmore), so a reader can reach them.

## What scrolls

- The page header stays. From 782px in a frame with a bar the title
  stays in the bar instead. While the columns sit side by side each
  one scrolls on its own under it, with `overflow: hidden auto`, so
  the details stay beside the row a reader is on.
- A column stops at the room left in the page. A short column stops
  at its own end and shows no scrollbar.
- Once the details move under the main work, both scroll together as
  one box, and neither scrolls alone, so a phone reader meets one
  scrollbar and not two stacked ones.
- A line `--wpds-border-width-xs` (1px) wide in
  `--wpds-color-stroke-surface-neutral-weak` runs under the header to
  the canvas edges. Under page tabs their own line takes its place.
  From 782px in a frame with a bar, a page that opens with its columns
  draws no line above them, since no header sits there.
- While the columns sit side by side each one keeps
  `--wpds-dimension-padding-lg` (16px) above its content, inside the
  part that scrolls, so a row scrolls away at the line. Once the
  details move under the main work, only the main work does.
- The columns reach the foot of the canvas, and each keeps
  `--godmin-canvas-gutter-block` under its last line.
- A page with no `aside` scrolls the canvas, as
  [the canvas](./layout.md#the-canvas) says.
- The columns scroll on their own only when the `Page` sits directly
  in the canvas. Inside a wrapper of your own, or outside a frame, the
  record takes its full height and whatever holds it scrolls.
- A keyboard scrolls a column from a control inside it, so keep one
  there, such as a link or a field.

## What the details hold

- A section is a `SectionTitle` and what follows it, with no box
  around it and no line between sections.
- Fields sit one under the other with their label on top, in a
  `godmin-form`, as in WordPress's media editor.
- Facts follow the fields, as rows of a label and a value. A
  `DataForm` with the `panel` layout and `readOnly` fields draws them.
  Load the `@wordpress/dataviews` and `@wordpress/components`
  stylesheets. The label takes 38% of the row, and the value shows in
  the weak text color at the default weight.
- One fact alone, such as the day a record was made, is a muted
  sentence.
- A long list or a table goes in the main work.

## Forms on a page

- A stacked `godmin-form` stops at
  `--wpds-dimension-surface-width-lg` (560px), also in a wider main
  work column, and its fields sit `--wpds-dimension-gap-md` (12px)
  apart.
- In a `godmin-form__row` each field starts from two thirds of
  `--wpds-dimension-surface-width-xs` (240px), which is 160px, and
  the fields share the rest of the line.
- The fields of a `godmin-form__row` sit `--wpds-dimension-gap-lg`
  (16px) apart and line up at their top (`flex-start`), as the
  DataForm row does with `alignment: 'start'`. A message or a
  description under one field grows only that field, and the other
  boxes stay level.
- A submit button goes after a row of labelled fields, under it, as
  WordPress puts the submit of an add form under its fields. A button
  stays in a row only beside fields that hide their label, such as a
  search box.
- A settings page draws its settings with `SettingsForm` from
  `@gopherium/godmin/settings-form`, as WordPress's Settings Page
  pattern does. DataForm draws each field with its own control and sets
  the fields 16px apart, and a card holds them. It saves as
  [saving](#saving) says. [The settings form](../settings-form.md) shows
  the page around it.

## Saving

- Edits wait in a draft until Save sends them together, as on
  WordPress's settings pages. One Save serves every field of the
  record, in both columns.
- Save sits in the page actions on every record page, with an `aside`
  or without. It is solid and compact. It sits in the page header, or
  in the title box from 782px in a frame with a bar.
- It reads "Save changes" on a record that exists. On a create page it
  names what it adds, such as "Add invoice".
- Make it a `type="submit"` button that names the form by its `id`
  with `form`, as in `form="invoice-form"`, since the page actions sit
  outside the form. Enter in a field then saves too.
- It stays off while nothing changed and while the record saves, and a
  keyboard can still reach it. Say both, as in
  `disabled={!hasChanges || isSaving}`, since `loading` alone turns it
  off only when `disabled` is not given. Never explain an off Save in
  a tooltip, since a screen reader and a touch screen miss it.
- On a create page Save is on before the first edit, since there is
  nothing to compare against. A press on an empty form says what is
  missing.
- A field that fails its check never turns Save off. A press on Save
  shows each message under its field and moves the focus to the first
  field that failed, so it comes into view inside its column. Nothing
  is sent until every check passes.
- While the record saves, Save shows its loading state and says
  "Saving changes" to a screen reader, through `loadingAnnouncement`.
- The fields stay as they are while the record saves, so the reader
  can keep typing. Never turn them off or make them read only for a
  save.
- An edit made while the record saves stays unsaved once the save
  ends. Keep your draft after a save, and drop from it only the edits
  that still hold what the save sent, so Save turns on again for the
  rest.
- An on or off field is a checkbox, never a switch, since nothing
  takes effect until Save.
- A save that worked shows a toast that names what saved, such as
  `Invoice saved.`, as
  [what goes in a toast](../loading-and-feedback.md#what-goes-in-a-toast)
  says.
- A save that failed keeps the draft. A notice at the top of the main
  work says so, with the server's words and a Try again button, such
  as `Your changes couldn’t be saved.` over `The customer is closed.`
- Try again sends the form again, so the checks run first and a field
  that fails one takes the focus. When the focus is still on Try again
  after it sends, move it to Save, since a retry that works takes the
  notice and its button away.
- A save that worked only in part shows one notice that says what
  saved and what still needs a look, and no toast.
- A server message about one field shows under that field, as
  [a server message under a field](../screens.md#a-server-message-under-a-field)
  shows.
- A part that saves on its own, such as a list of notes with its own
  Add button, stands apart under its own `SectionTitle` and holds no
  field that waits for Save.
- While the record holds unsaved work, ask before a link in the app
  leaves the page, such as a breadcrumb, as
  [leaving with unsaved work](./dialogs.md#leaving-with-unsaved-work)
  says. A move while the record saves waits for the save, then asks
  only if something is still unsaved.

## While a record loads

- While nothing of the record is known, the page shows its title and
  one `LoadingScreen`, with no `aside`.
  [A screen](./loading.md#a-screen) gives how it looks. Breadcrumbs
  stay, and the title names the kind of record. From 782px in a frame
  with a bar the box reads that kind, such as "Contacts / Contact".
- Make that `LoadingScreen` the `Page`'s own child, not one inside a
  wrapper. Only then does the page hold its title while the record
  loads, so a screen reader hears the record's name once it loads, or
  the kind of record when it takes too long, as
  [what a screen reader hears when the screen changes](./frame.md#what-a-screen-reader-hears-when-the-screen-changes)
  says.
- A part that loads on its own shows its `LoadingScreen` in its
  column, at the top and centred across that column.
- Show one `LoadingScreen` at a time, since each one speaks.
- A record that could not load shows the not found screen where the
  record would be, inside the frame, as
  [the not found screen](./frame.md#the-not-found-screen) says. It has
  no breadcrumbs and no `aside`.
- A create that failed shows the same screen with its own heading,
  such as "Add Contact", the reason in an `ErrorNotice` and a link
  back to the list.

## What a screen reader hears

- `asideLabel` makes the details a named region, as
  [landmarks and names](./accessibility.md#landmarks-and-names)
  lists.
- `PageBreadcrumbs` is a navigation region named by its `label`. The
  title is its last item and the `h1`. The slash is hidden.
- The main work comes first in the reading order at every width.
