---
title: Notices
description: What counts as a notice, the record that describes one, how godmin draws it, where it sits, what a screen reader hears, and how a reader closes it.
---

A notice tells the reader about a lasting state of the workspace or
the site, one the reader did not just cause. A storage space that
runs low is a notice. So is an update that waits.

godmin follows the model of the notifications feature WordPress is
building. Every notice is one record of data with WordPress's field
names. godmin draws that record one way and closes it one way. So a
notice you build today can move later to a notifications list behind
a bell, with its rule and its words kept.

## What counts as a notice

A notice stays for as long as its state lasts. It does not answer
something the reader just did. These are not notices, and they stay
as they are:

- A message that answers the reader's own action, such as "Saved.".
  That is a toast, as
  [what goes in a toast](../loading-and-feedback.md#what-goes-in-a-toast)
  says.
- A list that failed to load. That is an
  [`ErrorNotice`](../screens.md#errornotice). A record that failed to
  load shows [the not found screen](./frame.md#the-not-found-screen).
- A save that failed on a record page, with its Try again button.
  [Saving](./record-pages.md#saving) covers it.
- An empty list, as [empty lists](../lists.md#empty-lists) shows.
- A message under a form field, as
  [a server message under a field](../screens.md#a-server-message-under-a-field)
  shows.

## The channel

A channel is the topic a notice is sent on. Declare each channel
once, as a `NotificationChannel`:

```ts
import type { NotificationChannel } from '@gopherium/godmin'

export const storageSpaceChannel: NotificationChannel = {
	name: 'storage/space',
	title: 'Storage space',
	intent: 'operational',
	surfaces: ['admin_notice'],
}
```

- `name` is `namespace/topic` in lowercase letters, digits and
  hyphens, at most 50 characters. Never rename it once anything is
  stored under it.
- `title` is a short label in the reader's language.
- `intent` is the one reason the channel speaks, typed
  `NotificationIntent`. `operational` means something changed or
  needs attention. `setup` means something is unfinished. The other
  three are `activity`, `feedback` and `promotional`. Two reasons
  need two channels.
- `surfaces` says where the channel shows, typed
  `NotificationSurface`. `admin_notice` is a notice on a screen.
  `hub` is a list of notifications behind a bell, which godmin does
  not draw yet. Always write the list out.

## The record

One function builds the notice of a reader as a `ConditionNotice`.
It returns `null` when the state does not hold, or when this reader
is not meant to see the notice.

| Field | What it holds |
| --- | --- |
| `noticeId` | `namespace/slug`, the same in every version of your app. It is the key of the reader's close. A worse state takes a new id |
| `channelName` | The `name` of the channel the notice is sent on |
| `severity` | How urgent the notice is: `alert`, `warning` or `info`, typed `ConditionNoticeSeverity`, or `null` for none |
| `title` | One plain line |
| `message` | Plain text, with no link inside it |
| `acceptLabel` | The label of the one action, or `null` for no action |
| `acceptLink` | The path in your app the action opens, starting with `/`, or `null` for no action |
| `dismissLabel` | The name of the close button. Leave it out to get "Dismiss" |
| `isDismissible` | Whether the reader can close the notice |

- The severity words are WordPress's. `NotificationSeverity` also
  holds `success`, for a later event. A notice never takes it, and
  TypeScript rejects it.
- `title` and `message` each fit 255 bytes of UTF-8, the encoding the
  web uses, in every language you ship. English takes one byte a
  character, and some scripts take three. Keep the English text near
  80 characters, so its translation fits too.
- A notice has at most one action. Set `acceptLabel` and `acceptLink`
  together, or set both to `null`. With either one `null`, no action
  is drawn.

## How a notice is drawn

`ConditionNoticeView` draws one record with the `Notice` parts of the
WordPress Design System, WPDS for short, as they ship. It adds no
style of its own.

```tsx
import { ConditionNoticeView } from '@gopherium/godmin/router'

<ConditionNoticeView notice={notice} onDismiss={dismiss} />
```

| Record | WPDS part |
| --- | --- |
| `severity` | The `intent` of `Notice.Root`, which sets the colors and the icon |
| `title` | `Notice.Title` |
| `message` | `Notice.Description` |
| `acceptLabel`, `acceptLink` | One `Notice.ActionLink` inside `Notice.Actions` |
| `isDismissible` | `Notice.CloseIconButton`, named by `dismissLabel` |

- WordPress says `alert` where WPDS says `error`.
  `wpdsNoticeIntent(severity)` gives the WPDS word: `error` for
  `alert`, `warning` and `info` as they are, and `neutral` for
  `null`. Use it when you draw a `Notice.Root` yourself.
- Before the title, a WPDS `VisuallyHidden` names the kind of the
  notice for a screen reader alone, in the words WordPress's own
  notices use: "Error notice" for `alert`, "Warning notice",
  "Information notice", and "Notice" for `null`. Nothing changes on
  screen.
- The title and the message are drawn as text. Markup in them shows
  as written and is never read as HTML.
- A press on the close button calls `onDismiss`. Pass it `dismiss`
  from [closing a notice](#closing-a-notice).

## The action

The action is a link of your router, so a press moves inside your
app and loads no page. That is why `ConditionNoticeView` comes from
`@gopherium/godmin/router`, the entry that needs TanStack Router. The
router adds its base path to `acceptLink`, as it does for a row of
the sidebar menu.

On the screen the action leads to, a screen reader hears the link as
the current page. Give the record no action there.

## Where a notice sits

A notice about one screen, or one area of your app, sits at the top
of that screen. Draw it inside a WPDS `Notice.List`, and keep that
list on the page while no notice shows:

```tsx
const isShown = notice !== null && !isDismissed

<Notice.List style={isShown ? undefined : { display: 'contents' }}>
	{isShown && <ConditionNoticeView key={notice.noticeId} notice={notice} onDismiss={dismiss} />}
</Notice.List>
```

- The list is what lets a screen reader hear a new notice, as
  [the next section](#what-a-screen-reader-hears) says.
- `display: contents` takes the box of the empty list away, so it
  takes no room. WordPress's own notices take the box of their list
  away the same way. Without it an empty list still takes one gap in
  a `Page`, which sets its parts a gap apart.
- Once a notice shows, the list keeps its box. So the notice sits
  where an `ErrorNotice` would, on a list page too, and two notices
  sit as far apart as WPDS sets them.
- Give each notice its `noticeId` as its `key`.

A notice about the whole application goes in `notices` of
`Frame.Canvas`, as
[notices for the whole application](../framing-an-application.md#notices-for-the-whole-application)
shows. Put the `ConditionNoticeView` there with no list around it.
The band draws only while it holds something, so a list kept in it
would hold its space open on every screen. A notice in the band is
not spoken when it shows. If a reader must hear it, call `speak()`
from `@wordpress/a11y` once, when it first shows. Pass one string that
joins its title and its message, and `'assertive'` as the second
argument for an `alert`. The design system's
own guide asks for this for a notice outside a list.

## What a screen reader hears

- A reader who moves through the page meets the kind of a notice
  first, such as "Warning notice", then its title and its message.
  The color and the icon show the kind to the eye, and this word
  gives it to the ear, as in WordPress.
- A notice that shows in a list already on the page is spoken once:
  its title, then its message. Its kind, its action and its close
  button are not spoken.
- An `alert` is spoken at once, and the screen reader stops what it
  was saying. Every other severity waits for the screen reader to
  finish, and so does a notice with none.
- A notice already there when the list first draws is not spoken.
  The reader meets it while reading the page.
- If the title or the message changes while the notice shows, it is
  spoken again. So keep a number that changes often out of them.
- Nothing is spoken when a notice goes away.
- The list never moves the focus. When a reader closes a notice with
  the keyboard, its close button leaves the page. Move the focus
  yourself, for example to the title of the screen.

What a new notice speaks follows the rules of the WPDS `Notice.List`.
godmin picks the urgency from the severity and draws the kind word,
as WordPress's own notices do.

## Closing a notice

`useNoticeDismissal(userId, noticeId)` keeps the close of one notice
by one reader. Only this hook reads or writes a close.

```ts
import { useNoticeDismissal } from '@gopherium/godmin'

const { isDismissed, dismiss, clearDismissal } = useNoticeDismissal(userId, 'storage/space-warning')
```

- `isDismissed` answers one question: did this reader close this
  notice?
- `dismiss` stores the close. Pass it to `ConditionNoticeView` as
  `onDismiss`.
- `clearDismissal` forgets the close.

The close lives in the browser, in `localStorage`. It is one
`NoticeDismissal` with `userId`, `noticeId` and `dismissedAt`, the
time of the close in Coordinated Universal Time (UTC), written as
RFC 3339, the internet standard for dates. Its key is
`godmin-notice-dismissal:`, then the notice id, a colon and the user
id.

- The close holds for that reader in that browser. Another browser,
  or another reader, still sees the notice.
- A close in one tab closes the notice in the other tabs too.
- Every part on the page that calls the hook for the same reader and
  the same notice changes at once.
- A browser may block its storage. Then the notice still closes, and
  it stays closed until the page loads again.
- A stored value godmin cannot read counts as no close.

Forget the close once the state is over. Then the same state is a
new event the next time it comes, and the reader sees its notice
again. Call `clearDismissal` each time your data loads and says the
state does not hold. It does nothing when no close is stored, so it
costs nothing for a reader who never closed the notice.

- Do not call it while the data still loads.
- When a worse state takes over with a notice id of its own, keep the
  close of the milder one. Forget it only when the state is gone.

## Words

The close button says "Dismiss", the word WPDS gives it. The kind
word says "Error notice", "Warning notice", "Information notice" or
"Notice", the words WordPress's own notices use. The Spanish and
French catalogues of godmin hold all five as WordPress translates
them, such as "Descartar" and "Aviso de advertencia" in Spanish and
"Ignorer" in French. So they read in the reader's language once your
app loads the catalogue, as
[the list chrome in Spanish](../lists.md#the-list-chrome-in-spanish)
shows. The title, the message and the label of the action are yours
to translate.

## An example

A storage space that runs low, for a reader who may free some:

```tsx
import { useNoticeDismissal } from '@gopherium/godmin'
import type { ConditionNotice } from '@gopherium/godmin'
import { ConditionNoticeView } from '@gopherium/godmin/router'
import { Notice } from '@wordpress/ui'
import { useEffect } from 'react'

const SPACE_WARNING_ID = 'storage/space-warning'

function spaceWarning(usage: StorageUsage, canFreeSpace: boolean): ConditionNotice | null {
	if (!canFreeSpace || usage.usedBytes < usage.warningBytes) {
		return null
	}
	return {
		noticeId: SPACE_WARNING_ID,
		channelName: storageSpaceChannel.name,
		severity: 'warning',
		title: 'Storage space is running low',
		message: 'Free up space to keep new files.',
		acceptLabel: 'Free up space',
		acceptLink: '/storage',
		isDismissible: true,
	}
}

function StorageNotices({ userId, usage, canFreeSpace }: StorageNoticesProps) {
	const { isDismissed, dismiss, clearDismissal } = useNoticeDismissal(userId, SPACE_WARNING_ID)
	const notice = usage === undefined ? null : spaceWarning(usage, canFreeSpace)
	const isUsageBelowWarning = usage !== undefined && usage.usedBytes < usage.warningBytes
	useEffect(() => {
		if (isUsageBelowWarning) {
			clearDismissal()
		}
	}, [isUsageBelowWarning, isDismissed, clearDismissal])
	const isShown = notice !== null && !isDismissed
	return (
		<Notice.List style={isShown ? undefined : { display: 'contents' }}>
			{isShown && <ConditionNoticeView key={notice.noticeId} notice={notice} onDismiss={dismiss} />}
		</Notice.List>
	)
}
```

`usage` is `undefined` while it loads, so nothing shows and nothing
is forgotten in that time. Once the space is fine again, the close is
forgotten, also a close made in another tab that still showed the
notice. The next time the space runs low, the reader sees the notice
again.
