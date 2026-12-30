---
title: Typography
description: The font, the type scale godmin sets its titles and body text in, and the heading outline of a screen.
---

godmin sets its text with the design system's typography tokens. A
token is a named value that the design system ships as a CSS custom
property, such as `--wpds-typography-font-size-md`. CSS reads it with
`var()`. This page names each token and gives its value in brackets.
[Which token paints each part](./color.md#which-token-paints-each-part)
gives the color of each text.

## The font

The `body` rule in `base.css` sets the whole page in
`--wpds-typography-font-family-body`. The design system draws its
headings in `--wpds-typography-font-family-heading`. Both tokens hold
the same system font stack. That is a list of fonts the browser tries
in order, starting with the font the device uses for its own menus
and windows. Every rule in `base.css` that names a font names the
body font.

## The type scale

Each text has a size, a line height and a weight. The line height is
the height of one line of text. godmin's titles and body text follow
five styles.

| Style | Size | Line height | Weight |
| --- | --- | --- | --- |
| Sub menu title | `--wpds-typography-font-size-lg` (15px) | `--wpds-typography-line-height-xl` (32px) | Emphasis |
| `heading-lg`, for a page title in the page header, a section title or an empty list title | `--wpds-typography-font-size-lg` (15px) | `--wpds-typography-line-height-sm` (20px) | Emphasis |
| `heading-md`, for a section title inside a section | `--wpds-typography-font-size-md` (13px) | `--wpds-typography-line-height-sm` (20px) | Emphasis |
| `body-md`, for body text, a menu row, and the trail and title in the title box. The app name over the menu takes it at emphasis | `--wpds-typography-font-size-md` (13px) | `--wpds-typography-line-height-sm` (20px) | Default |
| `body-sm`, for small text such as the time of a log item or the address under the app name. A group label of the menu takes it at emphasis | `--wpds-typography-font-size-sm` (12px) | `--wpds-typography-line-height-xs` (16px) | Default |

`heading-lg`, `heading-md`, `body-md` and `body-sm` are variants of
`Text`, the design system's text component. A variant sets the size,
the line height and the weight together. `Text` takes `body-md` when
it is given none. `base.css` sets the sub menu title itself. It also
gives a menu row and the links of the title box the `body-md` values.

A page title takes `heading-lg` in the page header and `body-md` in
the title box, the size of the links beside it there.

The design system has two weights.
`--wpds-typography-font-weight-default` (400) is for body text.
`--wpds-typography-font-weight-emphasis` (600) is for titles and for
what stands out, such as the sidebar row of the page on screen. The
table calls them default and emphasis.

The smallest size, `--wpds-typography-font-size-xs` (11px), is for
small labels such as the count beside a sidebar row.

Some parts give the size of their text on their own page:
[the menu](./frame.md#the-menu),
[the title box](./admin-bar.md#the-title-box),
[the page subtitle](./record-pages.md#the-page-header),
[the page tabs](../screens.md#pagetabs),
[the title and description of a list row](./lists.md#rows),
[a table that stays custom](./lists.md#tables-that-stay-custom),
[a toast](./toasts.md#text) and
[the letter of an avatar](../lists.md#avatars).

## The heading outline

The heading outline is the list of headings a screen reader offers to
jump between, from `h1` down. A `NavigationScreen`, the screen of a
sub menu, draws its title as an `h1`, as WordPress's new admin does.
The main menu draws no heading, and neither does the identity block
over it.

The screen's title is the title of the deepest `Page`, or of a
`PageTitle` with no `Page` around it. In a frame with a bar it is the
`h1` at every width, in the title box or in the page header. There,
`headingLevel` on `Page` and `level` on `PageTitle` change nothing.
Anywhere else, in a frame with no bar or outside any frame, they
decide the level. Both are 1 when absent, so the page title is the
`h1`.

[The not found screen](./frame.md#the-not-found-screen) is no `Page`.
Its title is the screen's title and always an `h1`, in a frame or
outside one. Its sections start from `h2`, also when a `Page` holds
it.

| Title | In a frame with a bar | Anywhere else, at the default level |
| --- | --- | --- |
| Sub menu title | `h1` | `h1` |
| The main menu | No heading | No heading |
| The screen's title | `h1` | `h1` |
| Title of the not found screen | `h1` | `h1` |
| Section title | `h2` | `h2` |
| Section title inside a section | `h3` | `h3` |
| Empty list title | `h2` | `h2` |
| Title of a `Page` that holds a deeper `Page` | `h2`, with its sections and empty list from `h3` | `h1` |
| A `PageTitle` inside a `Page`, or one of a single string beside a `Page` | `h2` | `h1` |

Anywhere else, a `Page` at `headingLevel` 2 moves its own sections and
empty lists one level down, and a `PageTitle` at `level` 2 is an `h2`.
Only the element changes. Each title keeps its size, so a section
looks the same at every level.
[Heading levels](../screens.md#heading-levels) shows the code.

Give each screen one title, from a `Page` or from a `PageTitle`.

On a small screen the title box gives way to the page header. In a
frame with a bar the page header's title stays the screen's `h1`, so
the screen has its `h1` while the drawer is shut. When one `Page` sits
inside another, the outer `h2` comes before the inner `h1` in the
page. The sidebar sits in the drawer, and while the drawer is open a
sub menu's title is an `h1` too.
