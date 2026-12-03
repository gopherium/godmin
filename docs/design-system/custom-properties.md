---
title: Custom properties
description: godmin's own custom properties in base.css, where each one is set, and which ones an app may read or change.
---

A CSS custom property is a named value, such as
`--godmin-canvas-margin`, that one rule sets and other rules read
with `var()`. Some people call it a CSS variable.

`base.css` sets a few of its own. The public ones are yours to read.
The ones set on `:root`, the top element of the page, are also yours
to change, all but `--godmin-bar-height`. That one is yours to read
only. The internal ones are not yours to read or change.

## Public custom properties

The canvas is the panel that shows the current screen.
[The frame](./layout.md#the-frame), [the canvas](./layout.md#the-canvas)
and [the admin bar](./admin-bar.md) give the seven sizes below, and
[the sidebar slide](./frame.md#the-sidebar-slide) gives the two slide
values. This table says where each one is set and what it changes.

| Name | Set on | What it changes |
| --- | --- | --- |
| `--godmin-nav-sidebar-width` | `:root` | The width of the sidebar, 240px |
| `--godmin-nav-drawer-width` | `:root` | The width of the drawer that takes the sidebar's place on a small screen, 300px |
| `--godmin-bar-height` | `:root` | The height of the bar `Frame.Bar` draws across the top of the frame, 64px, and 46px below `EDGE_BREAKPOINT`. Yours to read only |
| `--godmin-bar-box-width` | `:root` | The width of the box in the middle of the bar that names the screen, `min(480px, 40vw)` |
| `--godmin-canvas-margin` | `:root` | The space around the canvas in a frame with no bar |
| `--godmin-canvas-gutter` | the canvas | The canvas padding left and right. A `Page` with `isList` and no `aside` reaches out by it to the canvas edges. A record page's columns reach out by it too |
| `--godmin-canvas-gutter-block` | the canvas | The canvas padding above and below. The band of notices above the screen keeps this space under it. A `Page` with `isList` and no `aside` reaches down by it to the canvas bottom. A record page's columns reach down by it too |
| `--godmin-navigation-slide-distance` | `:root` | How far a sidebar screen moves as it slides in, on a window `EDGE_BREAKPOINT` wide or wider |
| `--godmin-navigation-slide-duration` | `:root` | How long that slide takes, on the same windows |

## Where each one is set

A value set on `:root` reaches every element on the page.

Six of the properties on `:root` are yours to change. To change one,
write a plain rule in your own stylesheet. For example, a wider
sidebar:

```css
:root { --godmin-nav-sidebar-width: 320px }
```

Your rule wins over godmin's, as
[changing the page appearance](../overview.md#changing-the-page-appearance)
explains. The drawer keeps its own width, which
`--godmin-nav-drawer-width` changes the same way.

The canvas sets its two gutters on itself. So a gutter set on `:root`
changes nothing inside the canvas. Read them inside the canvas, for
anything that has to line up with the canvas edge.

## Internal custom properties

These serve godmin's own rules. They can change in any release, so
do not read or set them in your app.

- `--godmin-menu-count-size` sizes the count `MenuCount` draws. It is
  set on the count itself.
- `--godmin-bar-tip-background` and `--godmin-bar-tip-foreground` hold
  the chrome surface and text colors the bar's tooltips paint with,
  those of Menu, New and Notifications. They are set on the frame, so
  they take the chrome theme's values.
- `--godmin-page-tabs-start`, `--godmin-page-tabs-end`,
  `--godmin-page-tabs-fade-width`, `--godmin-page-tabs-fade` and
  `--godmin-page-tabs-fade-both` fade an end of a `PageTabs` row where
  more tabs sit out of view. They are set on the row itself.
- `--godmin-list-frozen-start` holds where the frozen title of a wide
  list table starts, after the start gutter and the checkbox column.
  It is set on the table.
- `--godmin-page-stacked` tells the columns of a record page whether
  they sit side by side. It stays far below zero while they fit and
  rises far above the height of any record once they do not. It is
  set on the box that holds them.
