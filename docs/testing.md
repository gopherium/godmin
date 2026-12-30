---
title: Testing
description: The test setup a design system app needs, and how to assert what it announces.
---

The design system expects a real browser, and the simulated one
most test runners use, jsdom, is missing pieces it calls. Without
help, otherwise fine component tests throw in confusing places.
`@gopherium/godmin/testing` fills the gaps. Call it once from your
test setup file:

```ts
import { installTestEnvironment } from '@gopherium/godmin/testing'

installTestEnvironment()
```

`@testing-library/react` and `vitest` are optional peer
dependencies, needed only for this entry point.

## What it installs

Three browser APIs a component may call. jsdom leaves some of them
out, and a component that calls a missing one throws:

- `window.matchMedia`, used by any component that reads a media
  query. godmin always installs its own, even over one the test
  environment brings, so that `setViewport` decides every answer.
  The environment's own comes back after the last test of the file.
- `CSS.supports`, called while a dialog locks body scroll.
- `ResizeObserver`, the element resize API.

The last two are installed only when the environment has none, so
an environment that brings its own keeps it.

It also clears the rendered tree after each test. A runner
configured without globals never registers that cleanup itself, so
trees would pile up and a test could find an element some earlier
test rendered.

## Announcements

The design system talks to screen readers through `@wordpress/a11y`,
which adds two live regions and an intro paragraph to the page
body. In a test this breaks two things. A query for text that was
also announced finds two elements instead of one. And the last
announcement of one test is still in the DOM during the next.

`installTestEnvironment` fixes both. Queries skip the announcement
elements, and they are emptied after each test.
`WPDS_IGNORE_SELECTOR` is the selector used for the skipping,
exported in case you configure queries of your own.

Since queries can no longer see announcements, read them directly
when a test needs one:

```ts
import { getAnnouncement } from '@gopherium/godmin/testing'

speak('Draft saved')
expect(getAnnouncement()).toBe('Draft saved')
```

`getAnnouncement()` reads polite announcements, and takes
`'assertive'` for urgent ones. `clearAnnouncements()` empties both,
for a test that must assert nothing was announced.

A frame given `shownPath` speaks the title of each new screen
assertively, so a test that moves to another screen and then reads
`'assertive'` meets that title, as
[what a screen reader hears when the screen changes](./design-system/frame.md#what-a-screen-reader-hears-when-the-screen-changes)
says. When the control the test pressed left with the old screen, the
focus is on the canvas then, the region named after the new screen, as
[where the focus goes when the screen changes](./design-system/frame.md#where-the-focus-goes-when-the-screen-changes)
says.

On the way back from a screen drawn with no frame, such as a full page
editor, and after a log out and a log in, the frame speaks and moves
the focus only when the browser says the reader has used the page.
jsdom never says so. A test of that says it first:

```ts
Object.defineProperty(navigator, 'userActivation', {
	configurable: true,
	value: { hasBeenActive: true },
})
```

A notice in a `Notice.List` is not spoken through `@wordpress/a11y`,
so `getAnnouncement()` never holds it. The list speaks through two
hidden regions of its own. Read the `status` role for a notice
spoken politely and the `alert` role for one spoken at once, as
[what a screen reader hears](./design-system/notices.md#what-a-screen-reader-hears)
says:

```tsx
await waitFor(() =>
	expect(screen.getAllByRole('status').map((region) => region.textContent)).toContain(
		'Storage space is running low. Free up space to keep new files.',
	),
)
```

A screen can hold other `status` regions, such as the one of a
`LoadingScreen`, so read them all and look for the notice among them.

The list joins the title and the message with a full stop and a
space, unless the title already ends a sentence.

## Rendering inside the host

`renderAdmin` renders a tree wrapped in `AdminRoot`, so components
that read design tokens behave like they do in the application. It
accepts the usual testing library options plus the host theme
settings, and returns the normal render result. It supplies the
wrapper itself, so do not pass a `wrapper` of your own.

It also takes `writeTimeout`, the time limit `AdminRoot` gives a
busy dialog's write. Leave it out and the test has no limit, so a
write that never ends keeps its dialog busy for as long as the test
reads it. Pass a short limit to check what a dialog shows once its
write runs past it:

```tsx
import { renderAdmin } from '@gopherium/godmin/testing'

const SHORT_LIMIT = 20

test('says the server gave no answer when the rename never ends', async () => {
	renderAdmin(<RenamePostDialog post={post} rename={() => new Promise(() => {})} />, { writeTimeout: SHORT_LIMIT })
	await user.click(screen.getByRole('button', { name: 'Save' }))
	expect(await screen.findByText('Could not get a valid response from the server.')).toBeVisible()
})
```

The limit runs on the real clock, so keep it short. A test on fake
timers moves its clock past the limit instead.
[While a write runs](./design-system/dialogs.md#while-a-write-runs)
says what the dialog shows and frees.

## Simulating a small screen

godmin's media queries match nothing at first, so a component asking
"is this a small screen?" hears no. `setViewport` changes the answer:

```ts
import { setViewport } from '@gopherium/godmin/testing'

setViewport({ matches: true })
```

Every media query now matches, listeners are told, and components
re-render. That is how a test renders
[the narrow shell](./framing-an-application.md). The setting
resets itself before the next test.

## Simulating a width

`{ matches: true }` gives every query the same answer, so a test
cannot sit between two breakpoints with it. Give `setViewport` a
width instead, and each width query is answered by that number:

```ts
import { SHEET_BREAKPOINT, TITLE_BREAKPOINT } from '@gopherium/godmin'
import { setViewport } from '@gopherium/godmin/testing'

setViewport({ width: 500 })

window.matchMedia(`(max-width: ${SHEET_BREAKPOINT - 1}px)`).matches // true
window.matchMedia(`(max-width: ${TITLE_BREAKPOINT - 1}px)`).matches // false
```

At 500 the test sits between 404 and 599, and at 700 it sits
between 600 and 781. Listeners are told and components re-render,
as with `{ matches: true }`.

The width answers `min-width` and `max-width` in pixels, the bound
itself included, as a browser does. A query may join them with
`and`, and a list of queries parted by commas matches when any of
them does. The test stands in for a screen, so the media types
`screen` and `all` hold, with or without `only`. That way the
queries the WordPress packages ask, such as
`screen and (max-width: 782px)`, get the answer a browser gives.
Anything else, such as `print`, `not`, a width in `em` or
`prefers-reduced-motion`, reports no match while a width is set. The
width resets before the next test, like the yes or no.

At exactly 782 the WordPress packages call the screen narrow, since
they ask `(max-width: 782px)`, while godmin's breakpoints call it
wide. A browser shows the same split, so a test at 782 sees it too.

A helper of your own can name what it hands on with the
`TestViewport` type:

```ts
import { setViewport } from '@gopherium/godmin/testing'
import type { TestViewport } from '@gopherium/godmin/testing'

const PHONE: TestViewport = { width: 390 }

setViewport(PHONE)
```

## Giving elements a layout box

jsdom lays nothing out, so no element has a size or a place on the
screen. The `Modal` of `@wordpress/components`, such as one your app
draws itself or one DataViews opens for an action with a
`RenderModal`, takes the focus itself, in a browser and in jsdom.
Give it `focusOnMount="firstContentElement"`, or the action
`modalFocusOnMount: 'firstContentElement'`, and a browser moves the
focus to the first part of its content that Tab reaches. That is the
first field, unless a link or a button comes before it. jsdom finds no
element on screen, so there the modal itself takes the focus, and a
test that checks the field fails. godmin's own dialogs need no box for
that. `stubLayout` gives every element one small box, as a browser
does for an element on screen:

```ts
import { stubLayout } from '@gopherium/godmin/testing'

test('puts the cursor in the note field when the export modal opens', async () => {
	stubLayout()
	await user.click(screen.getByRole('button', { name: 'Export' }))
	await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Note' })))
})
```

The box lasts until the test ends. `installTestEnvironment` takes it
away after each test, so the next one starts with no layout again.
Call it only in the tests that check where the focus goes.

## Checking a design system look

The design system class names change between releases, so a test
should not type them. `textClasses`, `badgeClasses` and
`buttonClasses` draw a text, a badge or a button and answer the
classes it got. Compare your element with them:

```ts
import { badgeClasses, buttonClasses } from '@gopherium/godmin/testing'

expect([...badge.classList]).toEqual(badgeClasses('none'))
expect([...button.classList]).toEqual(buttonClasses('solid', 'compact'))
```

They take the variant, the intent, and for a button the size and the
tone.

## Checking the element package on React 19

`@wordpress/element` 8.4.0 and older do not load on React 19. The
design system versions godmin supports install a newer one. This
test fails if an old copy comes back:

```ts
import { assertElementPatched } from '@gopherium/godmin/testing'

test('element works on React 19', async () => {
	await assertElementPatched()
})
```

The assertion checks that the APIs React 19 removed are gone and
that `createRoot` and `createPortal` are still there. By default it
imports `@wordpress/element` itself. Pass a loader to point it at a
specific copy. The name comes from when a patch was needed.
