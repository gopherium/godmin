---
title: Accessibility
description: The rules godmin keeps for people who use a keyboard or a screen reader, from the focus ring and landmarks to what is spoken and how text may grow.
---

Some people never touch a mouse. They move through a page with the
keyboard, or listen to it with a screen reader. A screen reader is
software that reads the page aloud and lets its user jump between
headings, landmarks and controls. This page lists the rules godmin's
parts keep for those readers. A screen of your own keeps the same
rules when it draws with those parts and the design tokens.

## Contrast

Text has to stand out from what sits behind it. The stylesheet paints
text with design tokens, such as
`--wpds-color-foreground-content-neutral`. The theme works out those
tokens from the seed colors a product passes in. Only one part keeps
fixed colors for its text, the initials avatar.
[Contrast](./color.md#contrast) explains the contrast ratio, the
minimums godmin's tests hold and the parts they check.
[Avatars](../lists.md#avatars) gives the contrast of the avatar
letters.

## The focus ring

Focus marks the control the keyboard acts on. The reader moves it
with Tab, and Enter presses the control that holds it. godmin draws
its own rings only when the reader uses the keyboard, the state CSS
calls `:focus-visible`. A mouse click draws none of them. A checkbox
or a button from `@wordpress/components` draws WordPress's own focus
style on any focus, a mouse click included.

Menu and the places of the bar, New and Account, are buttons from
`@wordpress/ui`. They ring the way `@wordpress/ui` does, on any focus
except while they are pressed. So a browser that focuses a button on a
click leaves the button ringed after one. Safari and Firefox do not
always focus a button on a click, so no ring shows there.
[Menu](./admin-bar.md#menu) and
[the places](./admin-bar.md#the-places) on the admin bar page say
where each button sits.

Except on the list a run focuses, every ring godmin draws is the
same line,
`outline: var(--wpds-border-width-focus) solid var(--wpds-color-stroke-focus)`.

- `--wpds-border-width-focus` (2px) sets the width. On a high density
  screen, one that packs two or more device pixels into each CSS
  pixel, it is 1.5px.
- `--wpds-color-stroke-focus` sets the color. The theme works it out
  from the accent seed.

| Part | Where the ring sits |
| --- | --- |
| A sidebar row, and Back on a sidebar screen | Outside the part, as far out as the ring is wide. A row's ring sits in the 4px gap to the next row |
| Menu and the places of the bar | Outside the button from `EDGE_BREAKPOINT` (782px). Below it, inside the button's slot, as far in as the ring is wide |
| Menu in the top bar of a frame with no bar | Inside its slot, as far in as the ring is wide |
| The canvas, once it takes the focus as the screen changes, or with Tab on a screen taller than the canvas, in Chrome when it holds only text, in Firefox always, in Safari never | Around its edge from `EDGE_BREAKPOINT` (782px). Below it, inside its edge, as far in as the ring is wide. There a part that reaches the edges, such as a list, can cover the ring beside it |
| The title link of a `godmin-table` and the label that opens one of its rows | Outside the part, as far out as the ring is wide |
| A `godmin-table-scroll` box and a row of `RepeatRows` | 2px outside the part |
| A page tab | Around its label, not around the whole height of the tab |
| A toast | Around the action, as far out as the ring is wide. Inside the edge of a toast with no action, as [keyboard](./toasts.md#keyboard) on the toasts page shows |
| The list a run focuses | Inside its edge, twice as wide, the ring WordPress draws on a region it focuses, as [after a write of your own](./lists.md#after-a-write-of-your-own) shows. The browser's ring is off, as in wp-admin |

godmin turns the browser's own ring off in four places only. A page
tab draws its own ring around the label instead. Back draws none on a
mouse focus. The toast region draws none. Tab never stops on it, and
only a toast that leaves or a click on a toast focuses it. A list
draws the WordPress region ring instead, as wp-admin turns the
browser's ring off on every `div`. Draw a ring of your own with the
same line, on `:focus-visible`, so it matches. That rule is for the
controls of your screens. The bar follows `@wordpress/ui` instead, as
said above.

## Where focus goes

In the sidebar menu, a drilldown row is a row that opens a sub menu.
The drawer is the panel that holds the sidebar on a small screen. On
a wide screen, Menu on the bar hides the menu and shows it again. The
frame moves focus in these cases only:

| The reader | Focus goes to |
| --- | --- |
| Opens a sub menu with a drilldown row | Back. On a screen with no Back, the first control the Tab key reaches. On a screen with no control, the screen itself, so focus stays in the sidebar |
| Presses Back | The drilldown row that opened the sub menu, even after the reader opened pages inside it. When that row is gone, or the sub menu opened another way, the first control of the screen Back lands on |
| Opens another page any other way, such as with a link, a button or the browser's Back | It stays on a control that stays. When the control leaves with the old screen, its sub menu or the drawer, the focus goes to the canvas, which holds the new screen, in a frame given `shownPath` |
| Is on a record as the not found screen takes its place on the same path | It stays on a control that stays. When the control leaves with the record, the focus goes to the canvas, in a frame given `shownPath` |
| Logs in again after a log out | It stays on a field the screen focuses as it opens. With no such field, the focus goes to the canvas, in a frame given `shownPath` |
| Shows the hidden menu with Enter or Space on Menu | The first link or button of the menu that is not disabled, such as Back on a sub menu |
| Shows the hidden menu with a click or a tap, or hides the menu | It stays on Menu |
| Closes the drawer with Escape, its close button or a tap on the backdrop | Menu. After a tap, Chrome on Android and Samsung Internet give it back to nothing |
| Presses Escape in the popup of New or Account, or picks a row in it, even one that opens a page | The place that opened the popup |
| Widens the window to `EDGE_BREAKPOINT` or more with the drawer open | Menu in a frame with a bar. Nowhere in a frame with no bar. The drawer shuts and the sidebar takes its place |
| Resizes the window across `EDGE_BREAKPOINT` with the focus on an action of the page header or the title box | It stays on the action, which moves between the two |
| Resizes the window across `EDGE_BREAKPOINT` with the focus on a breadcrumb of the page header or the title box | Nowhere in a frame with a bar. The breadcrumbs are drawn again in the other place, so the link that held the focus is gone. In a frame with no bar it stays on the link |

[Hiding the menu](./admin-bar.md#hiding-the-menu) on the admin bar
page shows how Menu hides the menu, and
[the title box](./admin-bar.md#the-title-box) shows where the actions
sit.

The frame never moves the focus to the title of a screen, in the
sidebar or in the canvas. A screen reader hears the title of each new
screen instead, as
[what a screen reader hears when the screen changes](./frame.md#what-a-screen-reader-hears-when-the-screen-changes)
says.
[Where the focus goes when the screen changes](./frame.md#where-the-focus-goes-when-the-screen-changes)
says when the canvas takes the focus, on the not found screen too.

Tab stops on a screen that holds only text and is taller than the
canvas, so the keyboard can scroll it. Safari does not stop there, so
give such a screen a link or a button.

Some parts go away, or turn inert, while they hold focus. godmin then
moves focus to a part that stays, so the keyboard reader keeps their
place:

- A toast that leaves, as [keyboard](./toasts.md#keyboard) on the
  toasts page says.
- A list row that a run moved. The list takes the focus and the
  screen does not scroll, as
  [running an action over the picked rows](../lists.md#running-an-action-over-the-picked-rows)
  says.
- The table, the bulk bar or the footer of a list, with its rows and
  the busy bulk action button, which turn inert as a run reloads the
  list. The list takes the focus at once, where WordPress drops it to
  the page, and the screen does not scroll either, as
  [after a write of your own](./lists.md#after-a-write-of-your-own)
  says. While the list reloads, the next Tab from the list goes to its
  first control, such as its search field.
- A row of `RepeatRows` that the reader removed, as
  [RepeatRows](../screens.md#repeatrows) says.

Once a list reloaded after a run, while it still holds the focus, the
focus goes back to the control the reader pressed, or to
the one that opened the confirm or the row's actions menu. When that
control left with its row, the focus goes to the first control of the
row now in its place, its checkbox in a list with bulk actions. It
stays on the list when no such control is left, or when that control
is a primary action from `actions`. DataViews names that checkbox
"Select" and the view's `titleField`, so a screen reader says "Select"
and the title of the row now in that place, then checkbox and its
state, checked or not checked, and a second Enter does nothing. The
next Tab then goes on from that control, as
[running an action over the picked rows](../lists.md#running-an-action-over-the-picked-rows)
says.

A list with no bulk actions draws no checkbox. Its title takes the
focus when the title opens the item, and a screen reader says the
title of that row. The row's actions menu button takes it when that
comes first, since Enter there only opens a menu. The button of a
primary action, such as a Trash, says the action and not the row,
so a screen reader would say "Trash, button", and a second Enter
would act on a row the reader never picked. So the list keeps the
focus there. The focus does not move, so a screen reader has no new
name to say. A second Enter writes nothing, and the next Tab goes to
the first control of the list, such as its search field.

WordPress leaves the focus on the page, where nothing shows and no
control is named. godmin goes beyond it so a keyboard reader sees
where they are and a screen reader has a control to name, or stays on
the list when that control is a primary action.

Dialogs move focus as they open and close, as
[keyboard and focus](./dialogs.md#keyboard-and-focus) on the dialogs
page and [a form dialog](../lists.md#a-form-dialog) explain. When the list
drew the row a dialog opened from anew while the dialog was open,
`useFocusBack` puts the focus back on that row, or on the list once
the row left it, as
[putting the focus back on a row](../lists.md#putting-the-focus-back-on-a-row)
explains.

A row of a `godmin-table` that opens under its row keeps the focus on
its toggle, the label button that opens it, as it opens and closes.
The WAI-ARIA disclosure pattern moves no focus, and WPDS `Collapsible`
moves none either, so the focus stays on the button the reader
pressed. When the row closes while the focus sits inside its open
part, such as from a close button there, put the focus on the row's
toggle first, or it falls to the page.
[Rows that open under a row](../screens.md#rows-that-open-under-a-row)
shows the code.

When the control that opens a part leaves the screen as the part
opens, such as an Edit button whose row turns into a form, move the
focus to the first control of that part, the first field, select or
button the Tab key reaches.

## Landmarks and names

A landmark is a part of the page with a role, such as `navigation`,
and often a name. A screen reader lists the landmarks, so its user can
jump straight to one.

| Part | Role | Name |
| --- | --- | --- |
| The bar `Frame.Bar` draws | `banner` | None, as the page's one banner |
| The screen, in `Frame.Canvas` | `region` | The screen's title, at every width. With no title, the canvas has no role and no name |
| The sidebar on a wide screen | `navigation` | "Admin", or the `label` of `Frame.Sidebar` |
| The drawer on a small screen | `dialog` | "Admin", or the `label` of `Frame.Sidebar` |
| The tabs of a page | `navigation` | The `label` of [`PageTabs`](../screens.md#pagetabs) |
| The details of a record page | `region` | The `asideLabel` of [`Page`](../screens.md#page), when given |
| The trail of a page, which ends in its title | `navigation` | The `label` of [`PageBreadcrumbs`](../screens.md#pagebreadcrumbs), or "Breadcrumbs" when the screen passes none |

The sidebar menu draws no landmark of its own, and the drawer holds
no region. So a screen reader meets the sidebar under one name only.
[The sidebar](../framing-an-application.md#the-sidebar) shows how to
pass `label`.

`Page` draws the list its `listLabel` names as a group, not a
landmark. A named group has the role `group` and a name. A screen
reader never lists it with the landmarks, but one that names groups
says the list's name as the focus enters it. Mark up a `godmin-table-scroll`
box as a named group too, as
[stylesheet helpers](../screens.md#stylesheet-helpers) shows, so a
screen reader hears its name when Tab stops on it. The notices band
and the toasts are no landmarks either.

Every `Page` draws a trail, even with no breadcrumbs. From
`EDGE_BREAKPOINT` (782px) in a frame with a bar, the trail of the
screen sits in the title box, inside the bar's banner. Below that
width, or in a frame with no bar, it sits in the page header, inside
the screen region. When one `Page` sits inside another, each draws its
own trail. So a screen reader meets two trails, both named Breadcrumbs
when neither `Page` is given breadcrumbs.
[The title box](./admin-bar.md#the-title-box) on the admin bar page
shows what the box holds.

The not found screen is no `Page`. It claims no title box and draws
no trail, so a screen reader meets the screen region with no
Breadcrumbs nav. A create that failed draws the same screen, as
[the not found screen](./frame.md#the-not-found-screen) says.

godmin draws no skip link and no `main`. Classic wp-admin and the
block editor put each screen in an unnamed `main`. godmin follows
WordPress's new admin, which has none.

Every control godmin draws is named in words. A glyph, a small
picture such as an icon, is never the name:

- Every icon godmin draws itself, such as a row icon, a chevron, the
  Back glyph, the menu glyph or a glyph of the bar, is hidden from
  screen readers. The control around it carries the name.
- The initials avatar is hidden, because the name beside it already
  says who it is.
- The avatar in Account is hidden too, the picture and the initials
  alike. The button says "Account".
- While Account shows initials, such as MP, its name is still
  "Account". Someone who works the page by voice says "Account", not
  the letters they see. [Account](./admin-bar.md#account) says what an
  axe check reports.

The current page carries `aria-current="page"`. A sidebar row turns
bold from that mark, so what the eye sees and what a screen reader
hears always match. A drilldown row never carries it, as
[the sidebar marks](./frame.md#the-sidebar-marks) says. A page tab
draws its underline from its
`current` prop, which sets the same mark. A router link can set the
mark on its own too, so [PageTabs](../screens.md#pagetabs) says how
to keep the underline and the mark in step. A breadcrumb never carries
the mark, and [PageBreadcrumbs](../screens.md#pagebreadcrumbs) says how
to keep a router link from setting it.

Some screen readers stop treating a list with no bullets as a list.
So the sidebar rows, the page tabs and a log list keep
`role="list"`. Each section of the sidebar menu is a group named by
its label, Content, Design or Manage, with its rows in a list of its
own. So a screen reader says the section's name as the focus enters
it, and its list of headings skips the label.

## What a screen reader hears

godmin gives a sentence for the ear wherever the eye gets a shape, a
glyph or a bare number. A list that loads is the one exception, as
in WordPress. Visually hidden text is text on the page that
only a screen reader meets. Some things appear without the reader
moving to them, such as a toast or a loading screen. A screen reader
learns of those through a live region, a part of the page it reads
aloud when it changes.

| Part | What a screen reader hears | Set up in |
| --- | --- | --- |
| A new screen | Its title, assertively, once the path changes, and after a log out and a log in on the same path too. Nothing on the first load | [What a screen reader hears when the screen changes](./frame.md#what-a-screen-reader-hears-when-the-screen-changes) |
| Menu | "Menu, button", with your `menuLabel` in place of Menu when you pass one, and whether it is expanded or collapsed. From `EDGE_BREAKPOINT` (782px) that says whether the menu shows. Below it, whether the drawer is open | [Menu](./admin-bar.md#menu) |
| A toast | Its message, politely. Never its action | [What a screen reader hears](./toasts.md#what-a-screen-reader-hears) |
| A loading screen | The `label` sentence, from a visually hidden status. The spinner is hidden | [What a screen reader hears](./loading.md#what-a-screen-reader-hears) |
| A list that loads | Nothing on its first load, as in WordPress. A table or a grid is marked busy on a later load | [What a screen reader hears](./loading.md#what-a-screen-reader-hears) |
| A named list | A group. A screen reader that names groups says its `listLabel` as the focus enters it | [Page](../screens.md#page) |
| A list after a run | The control the focus went back to. After the pressed row left, the checkbox of the row now in its place, by "Select" and that row's title. With no checkbox, the first control of that row, such as its title, a "Show more" button or its actions menu button, and nothing new when the list keeps the focus | [Where focus goes](#where-focus-goes) |
| A count beside a row | The `label` sentence, in place of the bare number | [A count beside a row](../framing-an-application.md#a-count-beside-a-row) |
| An `ErrorNotice` | Its message, at once, as an alert | [ErrorNotice](../screens.md#errornotice) |
| A notice that shows in a `Notice.List` | Its title and its message, once. An `alert` at once, any other severity politely. Never its action or its close button. A reader who moves to it hears its kind first, such as "Warning notice" | [What a screen reader hears](./notices.md#what-a-screen-reader-hears) |
| A server message under a field | The server's words, at once, as the focus moves to the first field that fails | [A server message under a field](../screens.md#a-server-message-under-a-field) |
| A `CopyButton` after a press | "Copied to clipboard", or "Couldn't copy to clipboard.", politely. The focus stays on the button | [CopyButton](../screens.md#copybutton) |
| A list whose order saved | The app's `successMessage`, politely, once the last save worked. Nothing when the app passes none | [useRowOrder](../screens.md#useroworder) |

Polite means the screen reader first finishes what it is saying. An
alert breaks in at once, and so does an assertive title. Keep
`ErrorNotice` for a failure that has to
stay on screen until the reader acts, as
[what goes in a toast](../loading-and-feedback.md#what-goes-in-a-toast)
explains. [Announcements](../testing.md#announcements) shows how a
test reads what was spoken.

## Headings

A heading is a title marked up as one, from `h1` down. A screen reader
can list a screen by its headings and jump between them, so every
title godmin draws is a real heading, `h1` to `h4`.
[The heading outline](./typography.md#the-heading-outline) gives the
level each title takes. A title keeps its size when its level
changes.

## Reduced motion

A reader can ask the system for less motion. Every animation in the
godmin stylesheet then gets shorter or stops.
[Reduced motion](./motion.md#reduced-motion) says what each one does.
The crossfade between screens that `routerDefaults()` starts does not
play at all, as
[the crossfade between screens](./frame.md#the-crossfade-between-screens)
says.

## Text length and language

godmin draws a few words of its own, such as Back and Admin, and
translates them.
[godmin's own words](../framing-an-application.md#godmins-own-words)
lists them and the languages they ship in. The props `label`,
`menuLabel` and `backLabel` put your own words in their place. One
default stays in English: the hint a toast with no action gives a
screen reader, until you pass `dismissLabel`, as
[what a screen reader hears](./toasts.md#what-a-screen-reader-hears)
says. Every other word comes from your app, such as the `label` of a
loading screen or a count. Pass each one through your translations.

A translated label may be longer than the English one, so godmin
gives no label a fixed width:

- A sidebar row label takes the room its icon, count and chevron
  leave. A longer label wraps, and the row grows, since the row sets
  only a smallest height.
- The app name and the address under it each stay on one line. A long
  one ends in an ellipsis.
- A long title on a sidebar screen breaks onto the next line.
- A toast grows with its message, then wraps, as
  [size](./toasts.md#size) on the toasts page shows. Both columns of
  a record page and a log list break a long word the same way.
- The actions of a page header move under the title once they no
  longer fit beside it. Beside breadcrumbs the title ends in an
  ellipsis first, and they move once it reaches its smallest width.
  A form row and the header line of a log list wrap the same way.
- The title box keeps its trail on one line. Only the title shrinks,
  and a long one ends in an ellipsis. The actions keep their room.
  Links too long for the box are cut before the actions, and the
  reader scrolls to them.
  [The title box](./admin-bar.md#the-title-box) says how.
- The page tabs keep each label on one line. A tab row too long for
  its page scrolls and fades the edge it cuts.

In a right-to-left language the chevrons, the sub menu slide, the
phone drawer and the fade of the tab row turn around, as
[right-to-left languages](./layout.md#right-to-left-languages)
explains. The bar turns around too. Menu sits at the right end and the
places at the left. The hidden menu moves to the right as it goes, and
the title box mirrors.
