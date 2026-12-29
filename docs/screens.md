---
title: Screens and the page kit
description: Components for the layout every admin screen repeats, a title, some actions, and the content below.
---

Almost every admin screen has the same top: a title on the left,
maybe a button or two on the right, and the content below. From 782px
in a frame with [the admin bar](./design-system/admin-bar.md), the
title and the main action show in the bar's title box instead. The
page kit is that layout as components, so you stop re-typing it.

Each component's props interface is exported under its own name,
such as `PageProps` and `NavigationScreenProps`, for when you wrap
one in a component of your own.

## Page

```tsx
<Page
	title="Reports"
	actions={
		<Button variant="outline" tone="neutral" size="compact" aria-label="Add report">
			Add
		</Button>
	}
>
	<ReportTable />
</Page>
```

`title` is required and becomes the page's heading, at the size of a
WordPress page title. It is also what a screen reader hears when the
screen opens, as
[what a screen reader hears when the screen changes](./design-system/frame.md#what-a-screen-reader-hears-when-the-screen-changes)
says. In a frame with a bar it is the `h1` at every width. Elsewhere
it is an `h1` unless you pass `headingLevel`, as
[heading levels](#heading-levels) explains.

Where the top of the page shows depends on the frame:

- From 782px in a frame with a bar, the title, the breadcrumbs and the
  actions show in the bar's title box, and the page draws no header.
  [The title box](./design-system/admin-bar.md#the-title-box) gives
  how it looks.
- Below 782px, in a frame with no bar, or outside any frame, the
  page draws its own header. The trail ends with the title, and the
  actions sit at the end of the row.
- When one `Page` holds another, the inner one names the screen and
  takes the box. The outer one keeps its header in the page.

`actions` renders at the end of the header or of the box, and
`className` and `children` do what they always do. When the actions
no longer fit beside the title in the header, on a phone for example,
they move to a line of their own under it. Beside breadcrumbs the
title gives way first, and the actions move only once it reaches its
smallest width.

Give a screen one main action, then a More options menu with every
other action, as
[actions in the box](./design-system/admin-bar.md#actions-in-the-box)
shows. On a record page Save is the main action. A control that is
not an action, such as a pager, goes in the page.

From 782px the actions sit in the bar, outside the page. Two things
follow from that:

- A submit button in `actions` sits outside any `form` around the
  `Page`. Name its form with `form`, as in
  `<Button type="submit" form="invoice-form">Save</Button>`.
- The box is drawn through a portal, React's way to draw a part
  somewhere else in the document. React still passes the box's events
  to the components around the `Page`, such as an `onKeyDown` on a
  wrapper of yours. But a `form` element around the `Page` holds none
  of its buttons.

When the window crosses 782px, the actions move between the box and
the header as they are. They keep their state and their focus, and a
menu or a dialog one of them opened stays open.

`subtitle` renders as one grey line under the title and the actions,
the way WordPress sets the sentence under a page title. From 782px in
a frame with a bar it is the page's first line. The title row keeps
its height even with no actions, so the title and the subtitle sit in
the same place on every page. Give the page compact buttons,
`size="compact"`, to match the buttons of a WordPress page header and
of the title box. In the header a button of the default size makes
the row taller.
[The page header](./design-system/record-pages.md#the-page-header)
gives the values.

`tabs` renders a row of tabs under the title and the subtitle. See
[PageTabs](#pagetabs) below.

`breadcrumbs` renders links back to what a record belongs to. They
lead the title in one trail, in the box from 782px. See
[PageBreadcrumbs](#pagebreadcrumbs) below.

`aside` adds the details of a record in a fixed column at the end of
the page. `asideLabel` names that column for a screen reader:

```tsx
<Page title="Invoice 1042" aside={<InvoiceDetails />} asideLabel="Invoice details">
	<InvoiceLines />
</Page>
```

Put what grows, such as the invoice lines or a history, in the
content, and the record's own short fields and facts in the aside.
When the page is too narrow for both, the aside moves under the
content. An aside that renders nothing takes no room. A page with an
aside keeps its title in view while the content scrolls under it, in
the page header, or in the bar from 782px.
[Record pages](./design-system/record-pages.md) gives every value, and
what goes where.

`isList` marks a page whose content is a list, such as a DataViews
table. The content then reaches out to the canvas edges, so the
list's row lines run from edge to edge and its own padding lines up
with the page's text. A page with an `aside` keeps its list inside
the main column. [Lists with DataViews](./lists.md) shows it in full.

```tsx
<Page title="Users" isList>
	<UserList />
</Page>
```

`listLabel` names the list group, so a screen reader that names
groups says that name as the focus enters the list. A group is no
landmark.
`listRef` hands your code the list, so it can move the focus there.
With either one, the list can take the focus but stays out of the
Tab order.
[Running an action over the picked rows](./lists.md#running-an-action-over-the-picked-rows)
uses both to move the focus back to the list once a row moved,
while the reader is still with the run.
[Putting the focus back on a row](./lists.md#putting-the-focus-back-on-a-row)
hands the same ref to `useFocusBack`, which puts the focus back on
the row a dialog opened from.

A screen that fills the canvas edge to edge builds its own layout
and uses `PageTitle` directly, so the page still gets its heading.
Give it one string, since that text is also what a screen reader
hears when the screen opens:

```tsx
<PageTitle>Conversations</PageTitle>
<PageTitle>{`Conversation ${number}`}</PageTitle>
```

It draws the large heading by default. Pass `variant` to change the
text size. In a frame with a bar:

- From 782px a `PageTitle` outside any `Page` names the screen in the
  bar's title box and draws nothing where it stands. Below 782px it
  draws in place.
- On a screen with no `Page` it is the `h1` at every width, whatever
  `level` says. Inside a `Page` it is an `h2`, since the title of that
  `Page` is the `h1`.
- A title that is not one string reports nothing, so it stays in the
  page and claims no box. That is one that holds an element, or text
  beside a value, as in `Conversation {number}`.
- Beside a `Page` a title of one string claims no box and is an `h2`
  in the page, so the screen shows two titles. Draw one or the other.

In a frame with no bar, or outside any frame, `level` sets the
heading level, 1 by default.

Pass `isRecordLoading` while the screen loads and only knows the
kind of record. The spoken title and the tab title then wait for the
record's name, as
[what a screen reader hears when the screen changes](./design-system/frame.md#what-a-screen-reader-hears-when-the-screen-changes)
and [the tab title](./design-system/frame.md#the-tab-title) say.

From 782px a header of your own that holds only the `PageTitle` is
empty, since the title moved to the bar. Hide it with a `:empty` rule,
so it takes no room.

## PageTabs

`PageTabs` and `PageTab` split a page into sections that each have
their own address, like the Subscribers and Settings tabs of a
WordPress page:

```tsx
<Page
	title="Users"
	isList
	tabs={
		<PageTabs label="User sections">
			<PageTab render={<Link to="/users" activeOptions={{ exact: true }} />} current>
				Users
			</PageTab>
			<PageTab render={<Link to="/users/tokens" activeOptions={{ exact: true }} />}>
				API tokens
			</PageTab>
		</PageTabs>
	}
>
	<UserList />
</Page>
```

Each tab is a link. Pass your router's link element as `render`, or
a plain address as `href`. godmin does not know your router, so it
renders whatever link you give it and adds its own class. `current`
marks the tab of the page on screen, and a screen reader hears it as
the current page.

`current` alone decides which tab is underlined. A router link can
still mark itself as the current page for screen readers. TanStack
Router counts a link to `/users` as active on `/users/tokens` too,
so without `activeOptions={{ exact: true }}` a screen reader would
hear both tabs as the current page. Pass it on every tab link, as the
example does.

`label` names the tab row for assistive technology. The row is a
navigation region, and a screen reader lists it beside the menu's
"Admin" navigation and the trail, so the name tells them apart.

Give a tab's own screen its own title, with the screen above it as a
trail link, such as "Users / API tokens".

The tabs look like the WordPress tabs: 13px labels 16px apart, the
current one underlined by a 2px dark line as wide as its label, and a
1px light line under the row that runs to the canvas edges. A tab
under the pointer or the keyboard gets a soft shade that reaches 4px
past its label. The current tab keeps its plain look under the pointer.

They are links and not the design system `Tabs` component on
purpose. `Tabs` switches panels inside one page and moves between
tabs with the arrow keys. A tab here opens another page, so it is a
link, reached with Tab and marked with `aria-current`, which is how
assistive technology expects page navigation to work. godmin copies
the look of the WordPress tabs and keeps the behavior of links.

## PageBreadcrumbs

`PageBreadcrumbs` and `PageBreadcrumb` lead the title of a record with
links back to what it belongs to, like `Contacts / Maria Perez`, the
way a WordPress record page names its list:

```tsx
<Page
	title="Maria Perez"
	breadcrumbs={
		<PageBreadcrumbs label="Breadcrumbs">
			<PageBreadcrumb render={<Link to="/contacts" activeOptions={{ exact: true }} />}>Contacts</PageBreadcrumb>
		</PageBreadcrumbs>
	}
	aside={<ContactDetails />}
>
	<ContactTasks />
</Page>
```

The trail is one navigation, and the title is its last item and the
`h1`. Each breadcrumb before it is a link. Pass your router's link
element as `render`, or a plain address as `href`, as with `PageTab`.
Leave the page on screen out of the list, since the `Page` adds its
title there itself.

Pass `PageBreadcrumbs` straight to `breadcrumbs`, with no element of
your own around it. The styles of the header and of the box find the
trail only there, so a wrapper loses them. When what you pass draws no
`PageBreadcrumbs`, as while a component of yours still loads, the page
draws the title itself after it.

No breadcrumb is the current page, yet a router link can mark itself
as one for screen readers. TanStack Router counts a link to
`/contacts` as active on `/contacts/42` too, so without
`activeOptions={{ exact: true }}` a screen reader would hear the
breadcrumb as the page on screen. Pass it on every breadcrumb link, as
the example does.

`label` names the trail for assistive technology. It is a navigation
region, and a screen reader lists it beside the menu's "Admin"
navigation and any tabs, so the name tells them apart. Translate it.
From 782px in a frame with a bar the trail sits in the box, so a
screen reader lists it inside the bar.

A `Page` with no breadcrumbs draws a trail too, named "Breadcrumbs",
which holds only its title. godmin translates that name. When one
`Page` holds another, each draws its own trail, so a screen reader
lists two navigations named "Breadcrumbs".

Every page opened from a list takes breadcrumbs, a create page too,
as in `Contacts / Add Contact`. The links never shrink, only the
title. Beside breadcrumbs it stays on one line, so a long one ends in
an ellipsis.
[The page header](./design-system/record-pages.md#the-page-header)
gives the values, and
[the title box](./design-system/admin-bar.md#the-title-box) gives
those of the box.

## SectionTitle

`SectionTitle` heads a section inside a page, one size step above
the field labels, so a section never reads like another label:

```tsx
<SectionTitle>Identities</SectionTitle>
```

It renders an `h2`. Pass `level={3}` for a section inside a section,
which renders an `h3` a size smaller. `id` and `tabIndex` pass through
to the heading, so a screen can name a list after it or move focus to
it.

## Heading levels

In a frame with a bar, the title of the `Page` that names the screen
is the `h1` at every width, and its sections start at `h2`. Neither
`headingLevel` nor the `level` of a `PageTitle` changes that. When one
`Page` holds another, the inner one names the screen. The outer one's
title is then an `h2`, and its own sections sit one level under it.

In a frame with no bar, or outside any frame, `headingLevel` and
`level` set the level, 1 by default. The root screen of
[the sidebar menu](./framing-an-application.md#the-sidebar-menu)
draws no heading in any frame, so the screen's title is the `h1`
there too. A sub menu's title is also an `h1`, as WordPress's new
admin draws it.

So leave both at their defaults, except on a `Page` inside another
one. Pass that one `headingLevel={2}`, so the screen keeps one `h1`:

```tsx
<Page title="Settings">
	<Page title="General" headingLevel={2}>
		<GeneralFields />
	</Page>
</Page>
```

Every section title and empty list title that belongs to a `Page`
whose title is an `h2` moves down one level. A deeper `Page` or the
not found screen inside it sets its own levels.
[The heading outline](./design-system/typography.md#the-heading-outline)
gives the level each title takes.

## NavigationScreen

`NavigationScreen` draws one sub menu of
[the sidebar menu](./framing-an-application.md#the-sidebar-menu),
the way WordPress's new admin draws it: a title row with Back, then
the content.

```tsx
<NavigationScreen title="Chats" description="Conversations waiting for a reply.">
	<ChatList />
</NavigationScreen>
```

- `title` is the `h1` of the sub menu, in the style
  [the type scale](./design-system/typography.md#the-type-scale)
  gives. The root screen has no title row, since the identity block
  heads the menu.
- Back is a chevron link at the start of the title row. Inside
  `Navigation` it goes to the app's `home`. Pass `back`, a link
  element from your router, to send it somewhere else. The root
  screen has no Back.
- Back draws the link you pass with the chevron in place of anything
  the link holds. Its own class comes first and the link's class
  after it. The link's `onClick` runs first, and Back records its
  move only when that click did not call `preventDefault()`. The
  link's `style` and data attributes stay.
- `backLabel` names Back for assistive technology. It defaults to
  "Back", translated by godmin. An `aria-label` on the link you pass
  wins over it.
- Back is your router's own link, so it carries the mark of the
  current page, which a screen reader hears, while a slow `home`
  loads. Let the loader of `home` answer fast, as
  [the sidebar marks](./design-system/frame.md#the-sidebar-marks)
  says.
- `description` renders above the content, and `actions` at the end
  of the title row.
- `footer` stays at the bottom of the screen while the rest scrolls.

A part you leave out renders nothing, not even empty spacing. The
title row scrolls away with the content.

The title takes no focus when the screen opens. `Navigation` moves
the focus itself: to Back when a sub menu opens, and to the row the
reader came from after Back.

## ErrorNotice

```tsx
<ErrorNotice>Reports could not be loaded.</ErrorNotice>
```

It renders the design system's error notice and announces the
message to screen readers. Use it wherever you would otherwise
render a bare error string, such as a list or a part of a screen
that failed to load, and show it where the content would be. A
record screen that fails to load shows `RouteNotFound` instead, as
[routes and the frame](./framing-an-application.md#routes-and-the-frame)
shows. A record page whose save failed draws the design system's
`Notice` with a Try again action instead, as
[saving](./design-system/record-pages.md#saving) says. A write that
fails in a run over list rows goes in a toast, as
[what goes in a toast](./loading-and-feedback.md#what-goes-in-a-toast)
explains. A dialog that stays open draws its own notice, as
[a failed write](./design-system/dialogs.md#a-failed-write) says.

## LoadMore

`LoadMore` renders a load more button for a paginated list, and
nothing at all once every page is loaded:

```tsx
<LoadMore query={reports}>Load more reports</LoadMore>
```

`query` needs three members, `hasNextPage`, `isFetchingNextPage`
and `fetchNextPage`, a shape exported as `LoadMoreQuery`. That is
what a TanStack Query infinite query looks like, but nothing here
imports TanStack Query, so any object with those three works. The
button disables itself while a page is loading.

## MoreItemsSeparator

`MoreItemsSeparator` stands for items a page leaves out, such as the
older messages in the middle of a long thread. It draws a button
between two thin rules, the row Gutenberg's Notes shows for the
replies it hides:

```tsx
<MoreItemsSeparator onClick={() => setIsEveryMessageShown(true)}>
	{sprintf(_n('%s older message', '%s older messages', hiddenCount), hiddenCount)}
</MoreItemsSeparator>
```

- Give the words as children, with your own translation and its
  plural, the way WordPress writes "%s more replies". godmin adds no
  words here, since only your page knows what it leaves out.
- `onClick` gets the click event. Stop it there when the row sits in
  something that answers a click too.
- The button is a compact minimal button in the accent colour, 32px
  tall, its words 13px at the emphasis weight. Each rule is 1px,
  `--wpds-border-width-xs`, in `--wpds-color-stroke-surface-neutral`.
  The two rules share the room beside the button, so it sits in the
  middle.
- The row adds no space around itself. Set it in a column with a gap,
  such as a WPDS `Stack` with `gap="lg"`.
- It is a real button. Tab reaches it, and Enter or Space presses it.

The button leaves the page once your page shows the items. Move the
focus to the first control that showed, such as the toggle of the
first card, as [where focus goes](./design-system/accessibility.md#where-focus-goes)
says. Otherwise the focus falls to the page. `useFocusOnMount` from
`@wordpress/compose` does it. Put its ref on the element that holds
the items that showed:

```tsx
function Thread({ messages }: { messages: Message[] }) {
	const [isEveryMessageShown, setIsEveryMessageShown] = useState(false)
	const focusFirstControl = useFocusOnMount('firstElement')
	const middleMessages = messages.slice(1, -1)
	const hasHiddenMessages = !isEveryMessageShown && middleMessages.length > 0
	return (
		<Stack direction="column" gap="lg">
			<MessageCard message={messages[0]} />
			{isEveryMessageShown && (
				<Stack ref={focusFirstControl} direction="column" gap="lg">
					{middleMessages.map((message) => (
						<MessageCard key={message.id} message={message} />
					))}
				</Stack>
			)}
			{hasHiddenMessages && (
				<MoreItemsSeparator onClick={() => setIsEveryMessageShown(true)}>
					{sprintf(_n('%s older message', '%s older messages', middleMessages.length), middleMessages.length)}
				</MoreItemsSeparator>
			)}
			<MessageCard message={messages[messages.length - 1]} />
		</Stack>
	)
}
```

The focus moves after a zero delay timer, and the hook skips an
element with no layout box. So a jsdom test calls `stubLayout` from
`@gopherium/godmin/testing` first and waits for the focus.

The example takes a thread of two messages or more. Two messages
show both, with no row between them.

## LogList

`LogList` shows items one under the other, such as the dated notes
kept on a record. Each `LogItem` has a header line, with a label at
the start and room for actions at the end, then its text, then
anything else you add:

```tsx
<h3 id="notes-heading">Notes</h3>
<LogList aria-labelledby="notes-heading">
	{notes.map((note) => (
		<LogItem
			key={note.id}
			aria-label={`Note from ${note.shownAt}`}
			label={<LogTime dateTime={note.at}>{note.shownAt}</LogTime>}
			actions={
				<Button
					variant="minimal"
					size="compact"
					aria-label={`Edit the note from ${note.shownAt}`}
					onClick={() => edit(note.id)}
				>
					Edit
				</Button>
			}
			body={note.text}
		/>
	))}
</LogList>
```

`aria-labelledby` takes the id of the heading above the list, and
a screen reader names the list after that heading.

`LogTime` shows a date or time as small muted text inside a `time`
element. Give it the value in machine-readable form as `dateTime`,
and the words your reader sees as children. godmin formats nothing.

The list keeps your order and never sorts, so pass the newest item
first when the log reads that way. `body` is plain text and keeps its
line breaks. Put anything richer, such as small "Label: value" lines,
in the children under it.

In a narrow column the actions move under the label and stay at the
end of the line. No breakpoint decides this, so the list looks right
in an aside and in the main column alike.

A list with no items takes no room, so show your own empty sentence
beside it. An item with no label and no actions has no header line,
so you can swap a form in as its only child while someone edits it.

An item's `aria-label` names the item, not the buttons inside it. A
screen reader that lists the buttons on the page still shows every
one of them as just Edit. So give each action its own name that says
which item it acts on, as the example does.

The list holds no state. Which item is being edited or waiting for a
confirmation is yours to track, and so is focus.

## FileRowList

`FileRowList` shows files one under the other, such as the files of a
message. Each `FileRow` has a round tile with an icon for the type of
the file, the file name, a line with its size and type, and a
Download link at the end:

```tsx
<h3 id="files-heading">Files</h3>
<FileRowList aria-labelledby="files-heading">
	{files.map((file) => (
		<FileRow
			key={file.id}
			name={file.name}
			fileSize={file.sizeLabel}
			mimeType={file.mimeType}
			downloadUrl={file.url}
		/>
	))}
</FileRowList>
```

- `mimeType` picks the icon the way WordPress does, from a type in
  lower case such as `image/png`: an image, a video, a sound, or a
  plain file for anything else.
- `fileSize` is the size as your reader reads it, such as "694 B".
  godmin adds the extension of the name in capitals, so the line
  reads "694 B, PDF". A name with no extension, or one that ends in a
  dot, shows the size alone.
- The Download link saves the file under its name. Give it an
  address on your own site. A browser ignores the save on an address
  of another site and opens the file instead.
- Pass `unavailableReason` in place of `downloadUrl` for a file you
  no longer have. The row shows your words in bold grey and no link.
- `previewUrl` makes the name a link that opens in a new tab.
- `actions` takes your own controls, drawn after the Download link.

The tile is 32px (`--wpds-dimension-size-md`) with an 18px icon,
8px below the top of the row, up to 782px wide. From 783px it is
40px (`--wpds-dimension-size-lg`) with a 24px icon, level with the
top. It is painted `--wpds-color-background-surface-neutral-weak`
(#f3f3f3). Rows sit 12px apart (`--wpds-dimension-gap-md`).

A long name with no spaces wraps, so the Download link always stays
in the row.

## CopyButton

`CopyButton` puts a text on the clipboard, such as an email address
a reader wants to paste elsewhere. Set it right beside the text:

```tsx
<Stack direction="row" gap="sm" align="center">
	<Link href="mailto:sender@example.com">sender@example.com</Link>
	<CopyButton text="sender@example.com" />
</Stack>
```

It is WordPress's copy to clipboard pattern: a compact, minimal,
neutral `IconButton` named "Copy", with the `copy` icon. It copies
through `useCopyToClipboard` from `@wordpress/compose`. After a copy
the icon turns to a check for two seconds, or to the `error` icon
when the copy fails. A second press starts the two seconds again,
and a new `text` brings the `copy` icon back at once. A screen reader
hears "Copied to clipboard", or "Couldn't copy to clipboard.",
through `speak` from `@wordpress/a11y`. The words follow the language
your app loaded, from the Spanish and French catalogues.

The name stays "Copy" whatever the button copies, so keep the button
beside its text. Raise no toast for the copy. The button already
shows how it went.

The Clipboard API works only on a secure page, `https:` or
`localhost`. On plain `http:` from another host, the copy goes
through a hidden text area instead.

In a jsdom test, press the button through `userEvent.setup()`, which
gives the page a clipboard, as WordPress's own tests do. jsdom has
neither the Clipboard API nor `execCommand`, so a press without it
shows the error icon.

## RepeatRows

`RepeatRows` edits a list of rows, such as visits with a date and a
note each. Every row sets its inputs on one line with a move up
arrow, a move down arrow and a trash icon at the end, and an add
button sits under the list. In a narrow list the arrows and the
trash drop under the inputs, still at the end. Wrap a row's inputs
in a `godmin-form__row` to set them side by side as well.

```tsx
<RepeatRows
	rows={visits}
	onChange={setVisits}
	newRow={() => ({ date: '', note: '' })}
	renderRow={(visit, update) => <VisitFields visit={visit} onChange={update} />}
	rowLabel={(index) => `Visit ${index + 1}`}
	labels={{ add: 'Add visit', empty: 'No visits yet.', moveUp: 'Move up', moveDown: 'Move down', remove: 'Remove' }}
	max={10}
/>
```

The list stays yours. The editor shows `rows` and hands every change
to `onChange` as a new array. `min` and `max` only limit remove and
add. They never trim or pad the rows you pass in.

Set the new array right away, not inside `startTransition`. A click
that lands before your render builds on the rows still shown, so the
change before it would be lost.

Keep each row object `onChange` gives you. The editor tells rows apart
by identity, so a row rebuilt as a new object counts as a new row and
its inputs start over.

When a keyboard user removes a row, focus moves to the row that took
its place, or to the row before it when the last row goes. When the
only row goes, focus moves to the add button. When the add button
makes a row, focus moves into it.

`RowControls` is the move and remove buttons alone, and `useRowKeys`
is the hook underneath, for a list that needs its own add step. The
trash sits a little apart from the arrows, so a press that lands
slightly off does not remove a row.

`RowControls` with `isMovable={false}` draws the trash alone, for a
list whose order means nothing, such as the rules of a condition. It
then needs only the `remove` word in `labels` and `onRemove`, and its
props are `RowControlsWithoutMoveProps`. Name each trash after its
row, such as Remove rule 2. Wrap the row in `godmin-rows__line` and
its inputs in `godmin-rows__inputs`, so the trash drops under the
inputs on a narrow row, and move the focus after a remove as
`RepeatRows` does. When the arrows are off, the trash keeps no extra
gap.

## useRowOrder

`useRowOrder` is for a list the server saves on every move, such as
the fields of a form. A move shows at once, and the hook saves the
ids of every row in their new order, one save at a time.
`RepeatRows` and `useRowKeys` stay the pick for a list the screen
keeps until its form is saved.

```tsx
import { RowControls, useRowOrder, useToaster } from '@gopherium/godmin'

interface FieldTableProps {
	fields: Field[]
	reload: () => void
}

function FieldTable({ fields, reload }: FieldTableProps) {
	const toaster = useToaster()
	const order = useRowOrder(fields, {
		getItemId: (field) => field.key,
		saveOrder: saveFieldOrder,
		onSuccess: reload,
		onError: () => {
			toaster.show('Could not save the new order.')
			reload()
		},
	})
	return (
		<div className="godmin-table-scroll" role="group" aria-label="Fields" tabIndex={0}>
			<table className="godmin-table">
				<tbody>
					{order.rows.map((field, index) => (
						<tr key={field.key}>
							<td className="godmin-table__title">
								<div className="godmin-table__cell">{field.label}</div>
							</td>
							<td className="godmin-table__actions">
								<div className="godmin-table__cell">
									<RowControls
										index={index}
										count={order.rows.length}
										labels={{
											moveUp: `Move ${field.label} up`,
											moveDown: `Move ${field.label} down`,
											remove: `Remove ${field.label}`,
										}}
										onMove={(offset) => order.move(field.key, offset)}
										onRemove={() => removeField(field)}
									/>
								</div>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}
```

- Pass the rows as the server answered them, a new array after each
  read. While no save is on its way, a new array shows in the order
  it comes in.
- `getItemId` returns the id a row is saved under. Leave it out when
  each row has a string `id`, as DataViews does.
- `saveOrder` gets every id in the order shown. It fails when it
  rejects, throws or answers with an error, as `runEach` counts a
  call.
- One save at a time: moves made while a save is on its way only
  show. Once that save worked, the hook saves the order shown once
  more when it changed, and runs `onSuccess` after the last save.
  Read the rows again there.
- Pass `successMessage` with your words, such as "The order was
  saved.", and a screen reader hears them once the last save worked.
- A failed save puts the rows back in the order before it, drops the
  moves made meanwhile and runs `onError` with the error. Say so in a
  toast. Read the rows again after any failed save, since a failed
  save may still have reached the server. A `fetch` can reject after
  the server stored the order, when the connection drops on the way
  back.
- Rows that arrive while a save is on its way keep the order the
  reader set. A new row goes last and a row that left drops out.
- `move(id, offset)` takes the id of the row, so a press always moves
  the row it names. A move past either end, by no places, or of an id
  no row holds does nothing.
- Keep the focus on the pressed arrow as its row moves, as WordPress
  does on the boxes of its dashboard.

## keyFromLabel

`keyFromLabel` turns a label someone typed into a key for code.
`keyFromLabel('Birth date', { style: 'camel' })` answers `birthDate`,
and `kebab` style answers `birth-date`. Accents are dropped, and
letters such as ß and ø are spelled in plain a to z. When the key is
already in `taken`, the first free number is added, so `birthDate`
becomes `birthDate2`.

## A server message under a field

Some values only the server can reject, such as an email address
another account already uses. Its words then go under the field they
are about, the way a check made before sending would.
`useRejectedField` holds those words for one field.

Here `invite` answers the server's words about the email, or nothing
when it worked.

```tsx
const [email, setEmail] = useState('')
const rejectedEmail = useRejectedField(email)
const toaster = useToaster()
const send = async () => {
	const sent = email
	const words = await invite(sent.trim())
	if (words === undefined || rejectedEmail.reject(words, sent)) {
		return
	}
	toaster.show(`Could not send the invitation. ${words}`)
}

return (
	<form
		className="godmin-form"
		onSubmit={(event) => {
			event.preventDefault()
			void send()
		}}
	>
		<ValidatedInputControl
			ref={rejectedEmail.ref}
			label="Email"
			type="email"
			value={email}
			onChange={(event) => setEmail(event.target.value)}
			customValidity={rejectedEmail.validity}
		/>
		<Button type="submit">Send</Button>
	</form>
)
```

- Pass what the words are about. In most forms that is the value of
  the field, as the field holds it. Trim only what goes to the
  server. When the answer also depends on another field, join both
  into one string, such as `${kind}:${value}`, and send the same
  string to `reject`.
- Hand `ref` to the field's `ref` and `validity` to its
  `customValidity`. Both fit the WPDS validated fields. The hook finds
  the form through the field.
- `reject(message, sent)` puts the words under the field and answers
  `true`. It answers `false` when there are no words, when the field
  changed while the send was on its way, or when the field is not on
  the page inside a form. Say it another way then, such as in the
  notice of a failed save on a record page.
- The focus moves to the first field that fails, and a screen reader
  hears the server's words at once.
- The words go at the first edit. Typing the rejected value again does
  not bring them back, so the reader may send it again.
- While the words stand, the browser holds the form back from
  sending. A form with `noValidate` sends anyway, and the words are
  spoken again when the server rejects the value again.
- Give each field its own hook. When one answer rejects several, the
  focus goes to the first, and only one set of words is spoken.
- Call `reject` once the answer came, never while rendering, and never
  in an answer that also leaves the screen.
- In a `FormDialog`, answer `{ close: false }` when `reject` answers
  `true`, so the dialog stays open on the words, and
  `{ error: words }` when it answers `false`.

[Announcements](./testing.md#announcements) shows how a test reads
what was spoken.

## Stylesheet helpers

`base.css` ships a few classes for layout jobs every admin screen
runs into:

| Name | For |
| --- | --- |
| `godmin-form` | A single column form |
| `godmin-form--inline` | A form that is one row, filling its column |
| `godmin-form__row` | Short fields side by side inside a form |
| `godmin-form__grow` | The field of a row that takes most of the free room |
| `godmin-empty` | A centered empty state with breathing room |
| `godmin-table` | A full width table with collapsed borders, drawn like the DataViews table |
| `godmin-table__cell` | The box around the first line of a body cell, as tall as a compact button, its line centred down it |
| `godmin-table__actions` | The narrow trailing cell holding row actions, which sit at its end |
| `godmin-table__title` | The cell naming the record, bold, its link with no underline until the pointer is over it |
| `godmin-table__toggle` | The label button that opens a row under its row, drawn as the title link |
| `godmin-table__toggle-icon` | The chevron inside that label, turned while the row is open |
| `godmin-table__detail` | The row that opens under a row |
| `godmin-table__detail-body` | The open part inside that row's one cell, drawn as the WPDS card |
| `godmin-table__detail-motion` | The box around the open part, with a plain `div` inside it, that grows and shrinks it as the row opens and closes |
| `godmin-table-scroll` | The box a table sits in, which scrolls a wider table sideways and draws its rows as a list when it is narrower than `DENSE_BREAKPOINT` |
| `godmin-list` | The box around a DataViews list inside a page section, lining its search and cells up with the text around it |
| `godmin-list-overlay` | An element laid over a list, such as a drop zone, set after the list |
| `godmin-rows__line` | A repeated row's inputs and its `RowControls` on one line, the controls at the end, dropping under the inputs on a narrow row |
| `godmin-rows__inputs` | The inputs of that line, taking the room the controls leave |

`base.css` also sets a few custom properties, named values such as
the canvas gutter and the sidebar width.
[Custom properties](./design-system/custom-properties.md) lists them
and says which ones your app may read or change.

A form row puts short fields on one line, and its submit goes under
it:

```tsx
<form className="godmin-form godmin-form--inline">
	<div className="godmin-form__row">
		<InputControl className="godmin-form__grow" label="Title" />
		<InputControl label="Due date" type="date" />
	</div>
	<Button type="submit">Add</Button>
</form>
```

Each field takes a share of the line. When the line is too narrow,
the fields wrap onto the next line. The fields line up at their top,
so a message under one field moves no other field. A button stays in
a row only beside fields that hide their label, such as a search box,
and then keeps its own width at the end of its line. A form that is
only one row takes `godmin-form--inline`, so it fills its column instead
of stopping at its width. In a stacked form, a button keeps its own
width instead of stretching across the form.
[Forms on a page](./design-system/record-pages.md#forms-on-a-page)
gives the values.

`godmin-table` and `godmin-table-scroll` are a pair. On its own, a
table wider than its place drags the whole page sideways or loses the
end of its rows. Wrapped like this, the table stays in its own box
instead:

```tsx
<div className="godmin-table-scroll" role="group" aria-label="Reports" tabIndex={0}>
	<table className="godmin-table">…</table>
</div>
```

When the box is narrower than `DENSE_BREAKPOINT`, on a phone, in a
column of a record page or nested in a row that opens, each row draws
as an item of the DataViews list, the layout WordPress picks for a
narrow place.
The first cell and the cell marked `godmin-table__actions` share the
first line, and the other cells sit under them as small text, so keep
the name of the record in the first cell.
[Tables that stay custom](./design-system/lists.md#tables-that-stay-custom)
gives the values. In a wider box the table keeps its columns, and it
scrolls sideways inside the box when it does not fit, as a DataViews
table does.
The box measures its own width, so set it in a block or a parent that
stretches it, as [where the box sits](#rows-that-open-under-a-row)
says.
Otherwise the wrapper only draws a focus ring when a keyboard user
reaches it, so you can mark up every table this way.

Every `godmin-table` row takes a light tint under the pointer and
while keyboard focus is inside it, so a reader can tell which row a
button belongs to. What the actions cell holds sits at its end, so
the buttons stay put when the column widens. A `Stack` of buttons of
your own fills that cell, so give it `justify="flex-end"`. A body cell
sits at the top of its row, and its first line goes in a
`godmin-table__cell` box, as
[lists that stay custom](./lists.md#lists-that-stay-custom) shows.

Three details in that snippet matter:

- `tabIndex={0}` makes the box focusable, so a keyboard user can
  scroll to the columns that are out of view. Without it they
  cannot reach them at all.
- `role="group"` and `aria-label` make the box a group with a name,
  which a screen reader says when Tab stops on it. A group is no
  landmark, so the box stays out of the landmark list.
- The rule gives the box `position: relative`. Without that,
  absolutely positioned content inside the table escapes the box
  and widens the page, which is the exact bug the wrapper prevents.

### Rows that open under a row

A row of a `godmin-table` can open its details in a second row under
it, such as the settings of one field in a list of fields. godmin
ships no component for it. Build each row on the WPDS `Collapsible`,
as below, and godmin's classes draw it.
[Tables that stay custom](./design-system/lists.md#tables-that-stay-custom)
gives every value.

```tsx
import { RowControls } from '@gopherium/godmin'
import { chevronDown } from '@wordpress/icons'
import { Badge, Button, Collapsible, Icon, InputControl, Stack, VisuallyHidden } from '@wordpress/ui'
import { useRef, useState } from 'react'

interface Field {
	key: string
	label: string
	kind: string
	name: string
	help: string
}

interface FieldRowsProps {
	field: Field
	rowIndex: number
	count: number
	open: boolean
	onOpenChange: (key: string, isOpen: boolean) => void
	onMove: (rowIndex: number, offset: number) => void
	onRemove: (rowIndex: number) => void
}

function focusToggleFrom(part: HTMLDivElement | null, toggle: HTMLButtonElement | null) {
	if (part?.contains(document.activeElement)) {
		toggle?.focus()
	}
}

function FieldRows({ field, rowIndex, count, open, onOpenChange, onMove, onRemove }: FieldRowsProps) {
	const toggleRef = useRef<HTMLButtonElement>(null)
	const detailBodyRef = useRef<HTMLDivElement>(null)
	const setRowOpen = (isOpen: boolean) => {
		if (!isOpen) {
			focusToggleFrom(detailBodyRef.current, toggleRef.current)
		}
		onOpenChange(field.key, isOpen)
	}
	const labels = {
		moveUp: `Move ${field.label} up`,
		moveDown: `Move ${field.label} down`,
		remove: `Remove ${field.label}`,
	}
	return (
		<Collapsible.Root render={<tbody />} open={open} onOpenChange={setRowOpen}>
			<tr>
				<td className="godmin-table__title">
					<div className="godmin-table__cell">
						<Collapsible.Trigger ref={toggleRef} className="godmin-table__toggle">
							<Icon icon={chevronDown} className="godmin-table__toggle-icon" />
							{field.label}
						</Collapsible.Trigger>
					</div>
				</td>
				<td>
					<div className="godmin-table__cell">
						<Badge intent="stable">{field.kind}</Badge>
					</div>
				</td>
				<td>
					<div className="godmin-table__cell">
						<code>{field.name}</code>
					</div>
				</td>
				<td className="godmin-table__actions">
					<div className="godmin-table__cell">
						<RowControls
							index={rowIndex}
							count={count}
							labels={labels}
							onMove={(offset) => onMove(rowIndex, offset)}
							onRemove={() => onRemove(rowIndex)}
						/>
					</div>
				</td>
			</tr>
			<Collapsible.Panel render={<tr />} className="godmin-table__detail" hiddenUntilFound>
				<td colSpan={4}>
					<div className="godmin-table__detail-motion">
						<div>
							<div ref={detailBodyRef} className="godmin-table__detail-body">
								<Stack direction="column" gap="md">
									<form className="godmin-form" onSubmit={(event) => event.preventDefault()}>
										<InputControl label="Help text" defaultValue={field.help} />
									</form>
									<div>
										<Button variant="outline" size="compact" onClick={() => setRowOpen(false)}>
											Close field
										</Button>
									</div>
								</Stack>
							</div>
						</div>
					</div>
				</td>
			</Collapsible.Panel>
		</Collapsible.Root>
	)
}
```

How the parts fit:

- Each field is a `tbody` of its own, `Collapsible.Root` drawn as one
  through `render`. A table may hold many. Its first row is the
  field's own row.
- Each cell of the field's row holds its first line in
  `godmin-table__cell`, so the row lines up as a DataViews row does.
  The one cell of the row that opens takes no box.
- The label is `Collapsible.Trigger`, a button that tells a screen
  reader whether its row is open, with `aria-expanded`.
  `godmin-table__toggle` draws it as the title link. Keep that state
  on the button, since WAI-ARIA does not allow `aria-expanded` on a
  table row.
- The chevron, `godmin-table__toggle-icon`, is hidden from screen
  readers, so the label alone names the button. Add no verb such as
  Open to it.
- The row that opens is `Collapsible.Panel` drawn as a `tr` with
  `godmin-table__detail`. Its one cell spans every column. CSS cannot
  span columns, so give `colSpan` the count of your own columns.
- The open part is the `godmin-table__detail-body` card. The two `div`
  around it, `godmin-table__detail-motion` and the plain one inside
  it, grow and shrink the part as the row opens and closes, as
  [rows that open](./design-system/motion.md#rows-that-open) gives.
- `hiddenUntilFound` keeps a closed part in the page, hidden. So what
  the reader typed survives a close, and a link to a place inside a
  closed row opens it. Without the prop a closed part leaves the page,
  so keep every draft in your own state then.
- The `ref` goes on the `godmin-table__detail-body` div, which holds
  every control of the open part. When the part closes while the focus
  sits inside it, such as from Close field, `focusToggleFrom` puts the
  focus on the toggle first, as
  [where focus goes](./design-system/accessibility.md#where-focus-goes)
  says.
- A form with one field sends itself when the reader presses Enter in
  it, so its `onSubmit` keeps the page where it is.

The table keeps the open rows in page state, as a set of keys, so any
number of them stay open:

```tsx
interface FieldTableProps extends Pick<FieldRowsProps, 'onMove' | 'onRemove'> {
	fields: Field[]
}

function FieldTable({ fields, onMove, onRemove }: FieldTableProps) {
	const [openKeys, setOpenKeys] = useState<ReadonlySet<string>>(() => new Set())
	const onOpenChange = (key: string, isOpen: boolean) =>
		setOpenKeys((previousKeys) => {
			const nextKeys = new Set(previousKeys)
			if (isOpen) {
				nextKeys.add(key)
			} else {
				nextKeys.delete(key)
			}
			return nextKeys
		})
	return (
		<div className="godmin-table-scroll" role="group" aria-label="Fields" tabIndex={0}>
			<table className="godmin-table">
				<thead>
					<tr>
						<th scope="col">Label</th>
						<th scope="col">Kind</th>
						<th scope="col">API name</th>
						<th scope="col" className="godmin-table__actions">
							<VisuallyHidden>Actions</VisuallyHidden>
						</th>
					</tr>
				</thead>
				{fields.map((field, rowIndex) => (
					<FieldRows
						key={field.key}
						field={field}
						rowIndex={rowIndex}
						count={fields.length}
						open={openKeys.has(field.key)}
						onOpenChange={onOpenChange}
						onMove={onMove}
						onRemove={onRemove}
					/>
				))}
			</table>
		</div>
	)
}
```

Where the box sits, and what it holds:

- A table nested in an open part goes in its own `godmin-table-scroll`
  box with its own name, such as "Sub fields of Team", so a keyboard
  reader can scroll it. Each level steps in by the frame of the card
  around it and needs no class of its own.
- Put a table whose rows open in its `godmin-table-scroll` box.
  Without one the open part measures against something wider, such as
  the window, and runs past the page on a phone.
- A box measures its rows and its open parts against its own width.
  Set it in a block or a parent that stretches it, such as a page
  section, a record page column or a WPDS column `Stack` with no
  `align`. In a parent that sizes it to its content, such as an inline
  block, a `max-content` box, a WPDS row `Stack` or a WPDS `Dialog` of
  size `auto`, the box shrinks to almost nothing.
- godmin hides a closed row with a plain rule in its layer, as
  WordPress does. A rule of your own that sets how the rows of a
  `godmin-table` display wins over it when it sits outside a layer, or
  in a layer after `godmin`, such as `my-app` in the order
  `@layer wp-ui, godmin, my-app`. A closed row then shows again. Put
  such a rule in a layer before godmin's, as in the order
  `@layer wp-ui, my-rows, godmin, my-app`, or keep it off a closed
  row with `tr:not([hidden])`.
