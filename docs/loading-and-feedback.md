---
title: Loading and feedback
description: What a list, a screen and a preview show while their data loads, and toasts for messages.
---

While a screen waits for its data, it shows that it is loading, the
way WordPress does. A list leaves that to DataViews. Any other screen
shows `LoadingScreen`, a spinner. godmin also ships the toast region
for short messages. [Loading](./design-system/loading.md) in the
Design System gives how long each one waits, where it sits and what a
reader sees.

## A list that loads

Pass the loading state of a DataViews list to its `isLoading`.
DataViews then shows the loading itself.
[A list that loads](./lists.md#a-list-that-loads) says which flag to
pass.

A list that is not DataViews, such as a `godmin-table`, shows
`LoadingScreen` in its place until its first rows arrive.

## A screen that loads

`LoadingScreen` stands in for a screen, or for the part of a screen
whose data has not arrived:

```tsx
if (report.isPending) {
	return (
		<Page title="Report">
			<LoadingScreen label="Loading the report." />
		</Page>
	)
}
```

Render it from the pending flag of your request. Where you put it
decides how it shows:

- Inside the `Page`, when you know the title. The title stays while
  the data loads, in the page header or, from 782px in a frame with a
  bar, in the bar. The spinner shows at once at the top of the page
  content, as on a WordPress screen.
- Inside a dialog, when nothing of the dialog body is known yet. It
  shows at once there too.
  [When to ask first](./design-system/dialogs.md#when-to-ask-first)
  says when an action opens a dialog at all.
- Alone, when nothing of the screen is known yet, such as while the
  session loads before the frame is drawn. It then waits a moment, so
  a fast load shows nothing, and fades in, in the middle of the space
  it gets. The wait lives in the stylesheet, so your code needs no
  timer.

Before your script runs, the browser shows only your `index.html`.
[Before the script runs](./design-system/loading.md#before-the-script-runs)
says what it holds.

Inside a `Page` a load that is often fast can show the spinner for a
moment. To keep the old page on screen instead, let the route loader
wait for the small data the screen needs, as
[a list that loads](./lists.md#a-list-that-loads) shows. Data the
page already holds can go to TanStack Query as `initialData`.

`label` is required. Write the sentence you would have shown as text,
like `Loading the report.` A screen reader hears it, as
[what a screen reader hears](./design-system/loading.md#what-a-screen-reader-hears)
says. Pass it through your translations.

Show the content as soon as it arrives. It replaces the spinner at
once.

## A preview whose shape is known

When a part knows its size before its data arrives, such as an image
whose width and height you hold, it may show the `Skeleton` of
`@wordpress/ui` in its place until the image arrives:

```tsx
const [loadedUrl, setLoadedUrl] = useState<string>()
const loaded = loadedUrl === coverUrl

return (
	<figure className="cover" aria-busy={!loaded}>
		{loaded ? null : <Skeleton style={{ inlineSize: 320, blockSize: 180 }} />}
		<img
			src={coverUrl}
			alt=""
			width={320}
			height={180}
			className={loaded ? undefined : 'is-loading'}
			onLoad={() => setLoadedUrl(coverUrl)}
			onError={() => setLoadedUrl(coverUrl)}
		/>
	</figure>
)
```

The image is in the page from the start, so the browser loads it.
Until then your own `is-loading` class lays it over the skeleton,
out of the flow and transparent, as WordPress does:

```css
.cover {
	position: relative;
}

.cover .is-loading {
	position: absolute;
	inset-block-start: 0;
	inset-inline-start: 0;
	opacity: 0;
}
```

The skeleton goes when the image loads, or fails, so it never pulses
for good. It comes back for a new `coverUrl` until that image loads.

Keep it for such a preview. A list or a screen shows a spinner, as
above. When the image arrives you may fade it in, the one fade
WordPress gives loaded content.
[A preview whose shape is known](./design-system/loading.md#a-preview-whose-shape-is-known)
says how to size the skeleton, how to hide the image and fade it in,
and what a screen reader needs.

## Moving between pages

A router can draw a loading screen while the next page loads.
WordPress's new admin draws none. To do the same, spread
[`routerDefaults()`](./framing-an-application.md#routes-and-the-frame)
into your router, and give it no `defaultPendingComponent` and no
route a `pendingComponent`. The old page then stays until the route
loader is done, so let the loader wait only for the small data the
screen needs, as [a list that loads](./lists.md#a-list-that-loads)
shows.
[Moving between pages](./design-system/loading.md#moving-between-pages)
says what the reader sees then.

## Toasts

A toast is a short message that says how something went, then
removes itself. godmin draws it like the WordPress snackbar.
[Toasts](./design-system/toasts.md) in the Design System gives where
it sits, how it looks, how long it stays and how a reader clears it.

`Toaster` renders the region that holds the toasts. Wrap your tree
once:

```tsx
<Toaster>
	<YourApp />
</Toaster>
```

Then raise messages from any component inside it:

```tsx
const toaster = useToaster()

toaster.show('Post moved to trash.', { label: 'Undo', onAct: restore })
```

The second argument is optional and adds one action, given as a
`label` and an `onAct` callback. It shows as a link after the
message. That covers undo, the main reason to offer an action at
all. The handle's type is exported as `ToasterHandle`, for holding
one in a context or a test.

Offer the same action somewhere else on the screen too, such as a
Restore row action in the trash. The toast leaves on its own, and a
keyboard reader may not reach its action in time. WordPress asks the
same of its snackbar.

`@wordpress/a11y` is a peer dependency, so install it next to
godmin. `godminDedupe` lists it, which makes `godminSingleCopy` stop
the build if a second copy slips into your bundle. One copy means
one live region on the page.

`Toaster` takes four props.
[How long a toast stays](./design-system/toasts.md#how-long-a-toast-stays)
gives the defaults of the first three, and
[what a screen reader hears](./design-system/toasts.md#what-a-screen-reader-hears)
gives the default of the last:

- `dismissAfter`, how many milliseconds a toast with no action stays.
- `actionDismissAfter`, how many milliseconds a toast with an action
  stays.
- `limit`, how many toasts stay on screen at once.
- `dismissLabel`, the hint a screen reader reads after the message of
  a toast with no action, to say a click clears it. It is the only
  text godmin puts in a toast, so set it if your application is not
  in English.

### What goes in a toast

Use a toast to confirm a change that worked and could otherwise go
unnoticed: a record saved, a task completed, a file uploaded. Keep
the message short and in the past tense, like `Post moved to trash.`

Some changes show only after the page loads again, such as a new
language for the reader. Their toast goes on the new page. Load the
page again with a flag in the address, such as `?updated=1`, and
call `useAddressNotices` from `@gopherium/godmin/router` on the
screen it opens. List the flags in the order their toasts should
show:

```tsx
useAddressNotices([
	{ searchKey: 'updated', message: 'Profile updated.' },
	{ searchKey: 'settings-updated', message: 'Settings saved.' },
])
```

It reads the address once, when the screen first draws. It raises
one toast for each flag there, whatever the flag's value, then drops
those flags from the address. So a later reload shows no toast.
WordPress shows `Settings saved.` the same way after it loads its
settings page again. A page in a new language does not say what was
saved, so the toast is still needed there. The type of each item is
exported as `AddressNotice`.

Name an item in straight double quotes and in full, like
`"Hello" moved to the trash.` WordPress never cuts a name in its
snackbar, and godmin does not either.
[Size](./design-system/toasts.md#size) says how a long one wraps.

Use a toast for a write that failed in a run over list rows too.
WordPress shows those in its snackbar, never above the list, and
godmin's list runs do the same. A dialog that closes says how its
write went in a toast too. A dialog that stays open says why inside,
as [a failed write](./design-system/dialogs.md#a-failed-write) says.
A record page whose save failed says why in a notice at the top of
its main work, as [saving](./design-system/record-pages.md#saving)
says. Say what failed, in the words your server sent when it sent
some. A server message about one field goes under that field.
[A failure from a dialog](./lists.md#a-failure-from-a-dialog)
shows how to raise one from a dialog.
[Running an action over the picked rows](./lists.md#running-an-action-over-the-picked-rows)
raises it for you after a run over a list.

Keep an [`ErrorNotice`](./screens.md#errornotice) for a failure
that has to stay on the screen until the user acts, such as a list
or a part of a screen that failed to load. Show the notice where the
content would be. A record screen that fails to load shows
[`RouteNotFound`](./framing-an-application.md#routes-and-the-frame)
instead.

Skip the toast in four more cases:

- The next screen already says what happened.
- The user still has to act on the result, like copying a link.
  Keep that on the screen.
- The change happens right under the pointer and repeats fast, like
  moving a row up. A toast for every press piles up.
- The result already shows on the control, like the check of a
  `CopyButton`.
