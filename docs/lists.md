---
title: Lists with DataViews
description: Hosting a WordPress DataViews list in a godmin page, its view in the address, paging it on the server, empty states, runs over the picked rows, confirms, renames, forms in a dialog, the focus back on a row, bulk messages, uploads, its Spanish chrome, its dates, and the table look for lists that stay custom.
---

DataViews is the WordPress list component. It draws the search box,
the filters, the sort menus, the paging and the row actions you know
from the Posts screen. godmin never imports it. Your application
installs `@wordpress/dataviews` and loads its stylesheet, and godmin
makes the list sit well inside a page.

## A list page

Give `Page` the `isList` flag when its content is a list:

```tsx
import { Page } from '@gopherium/godmin'
import { DataViews, filterSortAndPaginate } from '@wordpress/dataviews'
import type { View } from '@wordpress/dataviews'
import { useState } from 'react'

export function UsersScreen({ users }: { users: User[] }) {
	const [view, setView] = useState<View>({ type: 'table', titleField: 'name', fields: ['email'] })
	const { data, paginationInfo } = filterSortAndPaginate(users, view, fields)
	return (
		<Page title="Users" isList>
			<DataViews
				data={data}
				fields={fields}
				view={view}
				onChangeView={setView}
				paginationInfo={paginationInfo}
				defaultLayouts={{ table: {} }}
			/>
		</Page>
	)
}
```

`fields` describes your columns, as the DataViews documentation
shows. DataViews needs `paginationInfo`, the item and page totals
its paging reads. For a list you hold whole, `filterSortAndPaginate`
searches, sorts and pages it, and answers the page of rows with those
totals. `defaultLayouts` names the layouts a reader may switch to.

`isList` takes the content out to the canvas edges, so the list's own
padding lines up with the page's text and its row lines run from edge
to edge, as they do in WordPress. The page's text is what the page
draws before the list, such as the title, a subtitle or a notice.
From `EDGE_BREAKPOINT` up, in a frame with a bar, the title sits in
the bar's title box, as [Page](./screens.md#page) says. Then a
subtitle is the page's first line, or the list starts the page.
[A list page](./design-system/lists.md#a-list-page) gives the values.

A page with an `aside` keeps its list inside the main column, because
the aside needs its own room.

The canvas names its side padding `--godmin-canvas-gutter` and its
top and bottom padding `--godmin-canvas-gutter-block`. Read them for
anything else that has to line up with the canvas edge.
[The canvas](./design-system/layout.md#the-canvas) gives their
values.

## The view in the address

`useListView` keeps the search, the filters, the sort and the page of
a list in the address. A reader who reloads or shares the page gets
the same rows. It comes from `@gopherium/godmin/router` and needs
TanStack Router:

```tsx
import { listSearch, useListView } from '@gopherium/godmin/router'

const usersRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: '/users',
	validateSearch: listSearch,
	component: UsersScreen,
})

function UsersScreen() {
	const list = useListView<View>({
		fields: ['email', 'role'],
		titleField: 'name',
		sort: { field: 'name', direction: 'asc' },
		perPage: 20,
	})
	const { data, paginationInfo } = filterSortAndPaginate(users, list.view, fields)
	return (
		<Page title="Users" isList>
			<DataViews
				data={data}
				fields={fields}
				paginationInfo={paginationInfo}
				view={list.view}
				onChangeView={list.onChangeView}
				defaultLayouts={list.defaultLayouts}
				selection={list.selection}
				onChangeSelection={list.onChangeSelection}
			/>
		</Page>
	)
}
```

`View` is the DataViews view type, so `list.view` and the controls
fit DataViews as they are. godmin itself never imports DataViews.

The object you pass is what the list opens on. The address holds
only what the reader changed, in the keys `search`, `page`,
`perPage`, `sort`, `order` and `filters`, so a fresh list has a bare
address. Other keys, such as a tab, stay as they are. A change
replaces the address instead of adding a history entry, so Back
leaves the list.

`listSearch` keeps those keys and drops anything malformed. When the
route holds a key of its own, add it:
`validateSearch: (raw) => ({ ...listSearch(raw), status: raw.status })`.

A list shows one layout at a time and no Layout menu: the table on a
wide screen and the list on a phone, as
[columns](./design-system/lists.md#columns) gives.
`layouts: { wide: 'grid', phone: 'list' }`
names others, and `layoutSettings` says what a layout opens on, such
as `{ grid: { layout: { previewSize: 230 } } }`. `phoneFields` names
the fields the phone list shows. The columns a reader picks stay in
memory while the list is open, one set for each layout. When the screen
moves to another list address, for example from one content type to
the next, the list forgets the picked columns and the ticked rows.

A tap on a phone list selects nothing. `openOnTap(list, open)` gives
you a handler that opens the record instead. Pass it as
`onChangeSelection`. `list.phone` tells you which side of
`DENSE_BREAKPOINT` the screen is on. `openOnTap` comes from
`@gopherium/godmin/router`, like `useListView`, and from the main
entry too, so a package that draws a list without TanStack Router can
call it with the `list` an app hands it. It reads only `phone` and
`onChangeSelection`. The list view
types, such as `ListView` and `ListDefaults`, come from the main entry
too, so such a package can type that `list` and its defaults without
the router. This needs godmin 0.27.0 or later.

Leave `perPage` out while you do not know it yet, for example while
your settings load. The list then shows every row.

## Keeping the view to what the list offers

An address can hold a sort or a filter the list never offers, from
an old link or one typed by hand. DataViews would show it, and your
server would get a request it cannot answer. `offeredView` keeps only
what the fields offer:

```tsx
import { offeredView } from '@gopherium/godmin'

const view = offeredView(list.view, fields, {
	opening: { field: 'date', direction: 'desc' },
	checks: { author: namesAccounts },
})
```

Hand `view` to DataViews and to your request in place of `list.view`.

A sort stays when a field with that id sorts. Any other sort, or
none, falls back to `opening`, the order the list opens in. As in
DataViews, a field sorts unless it says `enableSorting: false`, and a
field of type `media` or `password` sorts only when it says
`enableSorting: true`.

A filter stays when DataViews offers it. `offeredView` reads the
field as DataViews 22 does:

- The field does not say `filterBy: false`.
- The operator is one the field names in `filterBy.operators` and its
  type takes, or one of its type's defaults when it names none. A
  `text` field with no `filterBy` offers `isAny` and `isNone`, and a
  field with no type offers `is` and `isNot`.
- The field can draw the filter: it has `elements` or `getElements`,
  its type draws a control, or its own `Edit` gives one. A field of
  type `media` or `password` offers no filter, and neither does a
  field with no type, no elements and no `Edit`.

A filter still waiting for its value stays too. Otherwise its value
has to fit the field:

- For a field with `elements` or `getElements`, the value has the
  shape DataViews writes. When any operator of the field picks one
  value, such as `is`, every filter on it holds one value, `isAny`
  included. Otherwise it holds a list. A value of the other shape
  goes away.
- For a field with `elements` and no `getElements`, each value must
  be one of them. An empty `elements` list counts as none.
- For any other field, `checks` can name a function that takes or
  refuses the value, such as one that wants account ids. A field with
  `getElements` is one of them, since DataViews shows the values it
  loads in place of `elements`.
- Such a field with no check takes any value. Name a check for any
  value your server has to read, such as a date.

Everything else in the view, such as the search, the page and the
columns, comes back as it was. `filters` always comes back as a list,
empty when nothing stayed.

## The list fills the page

A list page fills the canvas from the title down to the bottom edge.
The DataViews footer, with the item count and the page buttons,
rests on the bottom edge of the canvas, the way the list already
reaches the side edges. With a few rows, the rows sit at the top,
the empty space sits under them, and no line closes the last row.
The next line is the footer's own, at the bottom.

The select all box and the bulk actions sit at the top of the list,
as [a list page](./design-system/lists.md#a-list-page) shows.

When the list is longer than the screen, only the rows scroll. The
title, the tabs, the search box and the column headers stay where
they are, and the footer stays on the bottom edge. A toast floats
over the footer, as
[where a toast sits](./design-system/toasts.md#where-a-toast-sits) shows.

A list that is not DataViews, such as a `godmin-table`, grows the
page instead, and the canvas scrolls as it does for any other page.

## Columns

Name the columns a list opens on in the view's `fields`, one set for
every width. Never hide a column because the window is narrow, as no
WordPress list does. A reader adds and removes columns in View
options.

When the columns need more room than the list has, the table scrolls
sideways inside the list. Where the list is wide enough, a table with
checkboxes keeps its checkbox and title columns frozen at the start
edge while the other columns scroll under them, as
[a wide table](./design-system/lists.md#a-wide-table) shows. You add
nothing for it.

Draw a muted cell with a weak text color, such as
`--wpds-color-foreground-content-neutral-weak`. The frozen columns
paint over the cells that scroll under them, a cell drawn with
`opacity` included.

At `EDGE_BREAKPOINT` and below, DataViews puts the bulk actions in
one Actions menu, each by its label. A bulk action needs no `icon`.

## Tabs above a list

Give the page `tabs` to show [page tabs](./screens.md#pagetabs)
above the list. On a list page the tab labels line up with the page's
text, the light line under them runs from edge to edge, and the
search box sits under that line as on a WordPress list. A notice
or a `godmin-table` right under the tabs keeps the same space from
that line. [A list page](./design-system/lists.md#a-list-page) gives
the values.

## Notices above a list

Anything you put in a list page before the list itself, such as an
`ErrorNotice` for a list that failed to load, lines up with the
page's text rather than the canvas edge, and keeps the page gap
between itself and the list, as
[a list page](./design-system/lists.md#a-list-page) gives:

```tsx
<Page title="Users" isList>
	{loadFailure === undefined ? null : <ErrorNotice>{loadFailure}</ErrorNotice>}
	<DataViews {...props} />
</Page>
```

A write that fails from a row action goes in a toast instead, as
[what goes in a toast](./loading-and-feedback.md#what-goes-in-a-toast)
explains.

## A drop zone over a list

Give an element the `godmin-list-overlay` class and put it after the
list. It then covers the whole list, toolbar and footer included,
without the margin a notice takes. A WordPress `DropZone` is the
usual one:

```tsx
<Page title="Media" isList>
	<DataViews {...props} />
	<DropZone className="godmin-list-overlay" label="Drop files to upload" onFilesDrop={upload} />
</Page>
```

DataViews stays the first child of the list, so its footer stays on
the canvas bottom. The class works the same in the main column of a
page with an `aside`, and inside a `godmin-list`.

## Empty lists

`ListEmpty` is what a list shows when it has no rows. Pass it to
DataViews as `empty`:

```tsx
import { ListEmpty } from '@gopherium/godmin'
import { people } from '@wordpress/icons'
import { Button } from '@wordpress/ui'

<DataViews
	{...props}
	empty={
		<ListEmpty
			icon={people}
			title="No users yet"
			description="Users you add show up here."
			actions={
				<Button variant="outline" tone="neutral" aria-label="Add user" onClick={addUser}>
					Add
				</Button>
			}
		/>
	}
/>
```

It draws the design system empty state, centred: the icon, the title
as a heading, the description under it and the buttons under that.
`description` and `actions` are optional. Put the list's add action in
`actions`, with the same short word, hidden name and press as the one
in [the list header](#buttons-in-the-list-header), at its default size
rather than compact. The title is one short phrase with no full stop,
and the description a sentence that ends with one, as
[an empty list](./design-system/lists.md#an-empty-list) gives.

When a search or a filter finds nothing, show `ListNoResults` in its
place. It says "No results found" and "Try adjusting your search or
filters to find what you're looking for." under the search icon, in
[godmin's own words](./framing-an-application.md#godmins-own-words),
and holds no button, since the DataViews filters already offer Reset.
`viewNarrows(view)` tells you whether a search, or a filter holding a
value, narrows the list. Use it to pick between the two:

```tsx
import { ListEmpty, ListNoResults, viewNarrows } from '@gopherium/godmin'

const empty = viewNarrows(view) ? (
	<ListNoResults />
) : (
	<ListEmpty
		icon={people}
		title="No users yet"
		description="Users you add show up here."
		actions={
			<Button variant="outline" tone="neutral" aria-label="Add user" onClick={addUser}>
				Add
			</Button>
		}
	/>
)
```

A filter with an empty pick, or one still waiting for its value,
narrows nothing. A status tab narrows nothing either. A tab that holds
nothing, such as Trash, shows words of its own and no add button:

```tsx
import { trash } from '@wordpress/icons'

<ListEmpty icon={trash} title="Trash is empty" />
```

## A list that loads

Pass the loading state of the list to DataViews as `isLoading`.
DataViews then shows what every WordPress list shows: nothing at
first, a spinner while the first rows load, and the old rows, dimmed,
while the next ones load. [A list](./design-system/loading.md#a-list)
gives how long each step waits.

Pass true while the list waits for rows it does not hold yet: from
the first render until the first answer, even while the request still
waits for something else, while a new page, search or sort waits
for its answer, and while the list reloads after a write of your
own. With TanStack Query:

```tsx
const { run, listRef, isRefreshing } = useListRun('orders', list.onChangeSelection)

<DataViews
	{...props}
	data={orders.data?.items ?? []}
	isLoading={orders.isPending || orders.isPlaceholderData || isRefreshing}
/>
```

`isRefreshing` comes from `useListRun`, as
[running an action over the picked rows](#running-an-action-over-the-picked-rows)
shows. It is true while a run reloads its list after its own write,
which the query's own flags leave false.

Do not pass `isFetching`. TanStack Query sets it on the very first
render of a list whose stored rows are stale, and DataViews then hides
those rows behind its spinner until the fetch ends.

With urql, pass
`result.fetching || (result.data === undefined && result.error === undefined) || isRefreshing`.
A rerun of the list's query that something else starts marks the
result `stale` and leaves `fetching` false. So after a write of your
own, reload the list with an awaited network-only query inside
`run.onRefresh()`:

```tsx
const ended = run.onRefresh()
try {
	await client.query(ContactsQuery, variables, { requestPolicy: 'network-only' }).toPromise()
} finally {
	ended()
}
```

Never pass `stale` as the flag. A `cache-and-network` query sets it
on every reopen that finds rows in the cache.

A write of your own outside a run, such as a rename, looks the same
as a run over one row: show its toast as the call ends, then call
`run.onRefresh()` around its awaited reload.

When the page already holds the first rows, such as data the server
put in the page, give them to TanStack Query as `initialData`. The
list then shows them at once, with no spinner, as WordPress does with
the data it preloads.

The flag has to be true on the very first render. DataViews decides
on that render whether the list has loaded. A list that starts with
`false` never shows the spinner. It shows its empty state, which dims
after a moment until the rows arrive.

Keep DataViews on screen while it loads, and never swap it for
`LoadingScreen`. DataViews keeps the search box and the filters in
place, and keeps the old rows during a later load.

Never give DataViews a `key` that changes with the view, such as the
layout, a status or a category. A new key mounts a new DataViews.
When the new view then loads, it starts over as on a first load: the
rows go, nothing shows for a moment, then the spinner, where a later
load would keep the rows on screen.

In a route, let the loader wait only for the small data the screen
needs before it can draw, and start the rows without waiting. The old
page then stays only that long, and the list shows its own loading.
With TanStack Query, `ensureQueryData` waits and `prefetchQuery`
with no `await` starts:

```tsx
loader: () => {
	void queryClient.prefetchQuery(ordersQuery)
	return queryClient.ensureQueryData(orderStatusesQuery)
},
```

## Paging on the server

`filterSortAndPaginate` needs every row in the browser. A long list
asks the server for one page at a time instead. The server needs two
numbers: the limit, how many rows to send, and the offset, how many
rows to skip first. `useServerPaging` works both out from the view:

```tsx
import { Page, paginationOf, useServerPaging } from '@gopherium/godmin'

export function OrdersScreen() {
	const [view, setView] = useState<View>({ type: 'table', page: 1, perPage: 20, fields: ['total'] })
	const paging = useServerPaging(view, 100)
	const { page, asked, loading } = useOrderPage(paging.window)
	paging.record(page, asked)
	return (
		<Page title="Orders" isList>
			<DataViews
				data={page?.items ?? []}
				paginationInfo={paginationOf(page)}
				fields={fields}
				view={view}
				onChangeView={setView}
				defaultLayouts={{ table: {} }}
				isLoading={loading}
			/>
		</Page>
	)
}
```

`useOrderPage` stands for your own request. On page 3 with 20 rows a
page, `paging.window` is `{ limit: 20, offset: 40 }`. The second
argument is the largest page your server sends. A bigger page size
is held under it. Leave it out when your server has no such limit.

The server answers with the rows, `total`, how many rows match in
all, and `limit`, the page size it used. Hand that page to
`paging.record` and to `paginationOf`, or `undefined` while it has
not arrived. `paginationOf` turns it into the totals DataViews shows.

`useOrderPage` also gives back `asked`, the limit of the request that
got this page. With urql, that is `result.operation?.variables.limit`.
Call `paging.record(page, asked)` in the same component, right after
your request, as the example does. It also gives back `loading`, true
until its first answer and while a new page waits for its answer, as
[a list that loads](#a-list-that-loads) asks.

`paging.record` remembers the page size the server used for that
request. When the server used another size than you asked for, the
next pages step by the size it used, and no row goes missing or shows
twice. An answer to an older request, with another page size, never
changes the step. A view with no `perPage` asks with a `null` limit.
The server then picks the size, and the pages step by it once the
first one arrives.

`pageWindow(view, last, cap)` is the plain function behind the hook,
for code outside a component. `last` is the size the server last sent
together with the size it was asked for, or `undefined` before the
first page.

### Page sizes from your settings

When your settings name the page sizes a reader may pick, an address
can still hold a size they do not offer. `offeredSize` keeps a size
the settings offer and falls back to the opening size for any other.
`sizedView` leaves the size out of the request while the settings are
on their way, so the server serves its own size:

```tsx
import { offeredSize, sizedView, useServerPaging } from '@gopherium/godmin'

const sizes = settings.data?.pageSizes
const view = { ...list.view, perPage: offeredSize(list.view.perPage, sizes, settings.data?.pageSize) }
const paging = useServerPaging(sizedView(view, sizes), 100)
const { page, asked } = useOrderPage(paging.window, { pause: settings.isPending })
```

While the sizes are unknown, `offeredSize` keeps the size the view
asks for. Hold the request back while the settings load, with your
query library's own flag, such as `pause` in urql or `enabled` in
TanStack Query. If the settings fail to load, the sizes stay unknown,
so the request goes without a size and the server serves its own.
godmin never picks a query library for you.

## Bulk actions

A bulk action runs on every row the reader picked. `runEach` makes one
call per row, all at once, and counts how they went:

```tsx
import { runEach, useToaster } from '@gopherium/godmin'
import type { Action } from '@wordpress/dataviews'

export function useArchiveAction(): Action<Order> {
	const toaster = useToaster()
	return {
		id: 'archive',
		label: 'Archive',
		supportsBulk: true,
		callback: async (orders) => {
			const { asked, done, failures } = await runEach(orders, (order) => archiveOrder(order.id))
			if (failures.length > 0) {
				toaster.show(`Could not archive ${failures.length} of ${asked}.`)
			} else {
				toaster.show(`Archived ${done} of ${asked}.`)
			}
		},
	}
}
```

The action lives in a hook, because `useToaster` only works inside a
component.

`asked` is how many rows `runEach` got and `done` is how many calls
worked. `failures` holds each row that failed with its error, in the
order of the rows. A call fails when its promise rejects, when it
throws, or when it answers an object whose `error` holds an error. An
`error` of `null` or `undefined` counts as done. Many GraphQL clients
report an error that way, so a call can hand back the client's result
as it is. `runEach` itself never fails, so one bad row
never hides the others.

Show one toast. When a row failed, it says what failed, because that
is what the reader has to act on. Otherwise it says what worked. The
WordPress Trash action does the same, and
[what goes in a toast](./loading-and-feedback.md#what-goes-in-a-toast)
explains why a failure goes there.

## Bulk messages

`bulkNotes` turns the outcome into those messages, in your own words:

```tsx
const notes = bulkNotes(orders, outcome, {
	done: (count, only) => (only === undefined ? `${count} orders archived.` : `"${only.title}" archived.`),
	failed: (failures, asked) => `${failures.length} of ${asked} orders could not be archived.`,
})
const message = notes.notice ?? notes.toast
if (message !== undefined) {
	toaster.show(message)
}
```

Pass the rows you gave `runEach` and its outcome. `done` runs when at
least one row worked, with how many did, and fills `toast`. `only` is
the row itself when the reader picked exactly one, so the message can
name it. `failed` runs when at least one row failed, with every
failure and its error, so it can count them or join their reasons,
and fills `notice`. A message nothing calls for is `undefined`.

Toast `notice` in place of `toast` when both are there, as the
example does, so the reader sees one toast.

## Running an action over the picked rows

Every list action that changes rows does the same things around the
calls: the list marked reloading as the first call that works ends,
with the focus moved to the list from a part that turns inert, one
toast as the last call ends, the focus moved back to the list once a
row moved, while the reader is still with the run, then the list
reloaded, and the focus put back on the control the reader pressed,
on the same item when the reload moved it, or on the first control of
the row that took its place, unless that control is a primary action.
`useListRun` and `useBulkRun` hold those
things for you:

```tsx
import { ConfirmDialog, Page, useBulkRun, useListRun } from '@gopherium/godmin'

function OrdersScreen() {
	const client = useQueryClient()
	const list = useListView<View>(defaults)
	const { run, listRef } = useListRun('orders', list.onChangeSelection)
	const refresh = useCallback(() => client.invalidateQueries({ queryKey: ['orders'] }), [client])
	const bulkRun = useBulkRun<Order>(run, refresh)
	const [ordersToDelete, setOrdersToDelete] = useState<Order[]>()
	const actions = useMemo<Action<Order>[]>(
		() => [{ id: 'delete', label: 'Delete', supportsBulk: true, callback: setOrdersToDelete }],
		[],
	)
	return (
		<Page title="Orders" isList listLabel="Orders" listRef={listRef}>
			<DataViews {...props} actions={actions} />
			{ordersToDelete ? (
				<ConfirmDialog
					intent="irreversible"
					title={
						ordersToDelete.length === 1
							? `Delete "${ordersToDelete[0].name}"?`
							: `Delete ${ordersToDelete.length} orders?`
					}
					description="This action cannot be undone."
					confirmLabel="Delete"
					cancelLabel="Cancel"
					onConfirm={(signal) => bulkRun(ordersToDelete, (order) => deleteOrder(order.id, signal), words)}
					onClose={() => setOrdersToDelete(undefined)}
				/>
			) : null}
		</Page>
	)
}
```

The action's `callback` stores the rows to ask about, and the screen
draws the confirm from them, as
[confirming an action](#confirming-an-action) explains. DataViews
calls the same `callback` from a row's actions menu, its primary
action button and the bulk bar.

`useListRun` keeps track of the runs on the list. Once a run moved a
row, the list takes the focus, so a keyboard reader is not left on a
button that went away with its row while the list reloads. The screen
does not scroll as the list takes the focus, so a reader who ran an
action near the bottom of a long list, from a row or from a confirm,
still sees the rows they were on. While the list reloads, the next Tab
from the list goes to its first control, such as its search field.
After a run started from the keyboard, the list then draws the ring
WordPress draws on a region it focuses, as
[after a write of your own](./design-system/lists.md#after-a-write-of-your-own)
shows. When two runs overlap, only the latest one moves the focus.
The list holds no failure. A run shows how it went in its toast.

`useListRun` also hands out `isRefreshing`, true from the moment the
first call of a run works until the list's reload after the run
ends. Pass it to DataViews beside the list's own loading state, as
[a list that loads](#a-list-that-loads) shows, so the list shows that
reload as WordPress does
[after a write of your own](./design-system/lists.md#after-a-write-of-your-own).

DataViews then makes the table, the bulk bar and the footer inert. A
focus in any of them, such as on a row or the busy bulk button, would
fall to the page, as it does in WordPress, where no control holds it
and no ring shows. So once DataViews drew those parts inert, the list
takes that focus in the same render, before the browser drops it, and
here too the screen does not scroll. A focus anywhere else, such as in
the search field or outside the list, stays where it is while the
calls run.
Pass `isRefreshing` to DataViews in the render that reads it, never
through an effect, so the list can take the focus in time.

Once the list reloaded, while it still holds the focus,
`useListRun` puts the focus back where the reader was:

- on the control they pressed, when it is still there and takes the
  focus, such as the bulk action button while a row stays ticked, or
  a row's button while its row stays,
- else on the same item, wherever its card or row now sits, when the
  list marks its cells with `data-item-id` as
  [`useFocusBack`](#putting-the-focus-back-on-a-row) asks. A DataViews grid draws
  a card anew when it moves to another grid row, so after a save that
  sorts a file elsewhere the pressed control is gone. The focus lands
  on the title, media or phone row the reader pressed, else on the
  item's actions menu,
- else on the first control of the row that now sits where the row of
  that control was, its checkbox in a list with bulk actions, such as
  the next row's checkbox when the row the reader restored left the
  list, or the last row's when fewer rows came back. In a grid, or in
  the list layout on a phone, it is the first control of the card or
  item in that place,
- else on the list still, such as when no row came back, when the
  pressed button sat in the bulk bar and the bar went with the ticked
  rows, or when the first control of the row is a primary action from
  `actions`.

DataViews names a row's checkbox "Select" and the field the view names
as its `titleField`, such as "Select Report 2", and with no
`titleField` every checkbox says "Select (no title)". So after a row
left, a screen reader says "Select" and the title of the row now in
its place, then checkbox and its state, checked or not checked, and a
second Enter does nothing, since Enter does not tick a checkbox.

In a list with no bulk actions the row draws no checkbox, so the first
control in the row decides. A title that opens the item takes the
focus, and a second Enter opens that item. The row's actions menu
button takes the focus when it comes first, since Enter there only
opens a menu. A primary action from `actions`, such as a Trash with
`isPrimary`, does not take it, whether or not the action opens a
confirm. Its button says the action and not the row, so a second
Enter there would act on a row the reader never picked. So the list
keeps the focus, a second Enter writes nothing, and the next Tab goes
to the first control of the list, such as its search field. A button
that a field's `render` draws takes the focus as any first control
does, so keep a write in `actions`.

For a run from a confirm, the control they pressed is the one that
opened the confirm, such as the bulk action button or the row's
actions menu. For an action in a row's actions menu, it is the menu
button, which the menu gives the focus back to as it closes. After a
run started from the keyboard, while the list shows its ring, the
rows scroll to that control when it is out of view. After a mouse
click the list shows no ring and the rows stay where the reader left
them. A checkbox, a `Button`, a title or a media button still draws
WordPress's own focus style, which it draws on any focus, a mouse
click included. An item of the list layout shows only its row tint,
since it shows a focus style only on a keyboard focus. Once a control
takes the focus, a screen reader has a name to say, and the next Tab
goes on from it. A reload that fails leaves the old rows, so
the focus goes back to the control they pressed. A focus the reader
moved while the list reloaded stays where they put it, and a change
of the list on show forgets where they were. A reload that also moves
the view to another page, such as one page back once the last row of
the last page left, keeps the same rule when it ends after the rows
of that page show, so the row in that place on the page now on show
takes the focus as above. When your app moves the page only once the
reload ended with no rows, the focus stays on the list. A run that
started with the focus on the page, such as a click that left no
focus on the button, has nothing to put back, so the focus stays on
the list.

WordPress drops the focus to the page there. No control holds it and
nothing shows. godmin goes further and keeps the focus on a control,
or on the list when no control is safe to land on, so the reader
keeps their place and a keyboard reader sees where they are.
End the reload only once the list holds its new rows, as an awaited
reload does, so the focus goes back among the new rows.

A run can end while the reader works somewhere else, such as in a
dialog they opened on another row. So the list takes the focus only
while the reader is still with the run:

- the focus fell to the page,
- the focus sits on the toast region itself, where a toast leaves it
  as it goes, such as after the reader pressed Undo in it,
- the focus sits inside the list,
- the focus sits in the dialog the run started in,
- or that dialog left the page before the run ended, and the focus
  sits on the control that opened it. A confirm that closes at once
  gives the focus back to the button that opened it, and the list then
  takes the focus from that button. This needs the list on the page as
  the dialog opens, and the dialog taking the focus straight from that
  button. Otherwise the focus stays on the button.

A dialog opened since keeps the focus, when it draws in its default
portal as godmin's dialogs do, so typing still lands in it and Escape
still closes it. The same goes for a dialog whose control
opened the dialog the run started in. A reader who moved on to
another control outside the list keeps their place: during a run
started outside every dialog, while the dialog the run started in is
still open, and after that dialog left the page. Every list run does
this, with nothing to add to your screen. This needs godmin 0.27.0 or
later. Before it, the list took the focus wherever the focus sat.
Three cases need godmin 0.32.0 or later. Before it, the focus stayed
on a control outside the list that opened a WPDS dialog, the list took
the focus from a control the reader moved to out of a dialog that then
closed, and a run started from a toast left the focus on the toast
region.

`focusInDialog()` tells whether a dialog holds the focus, for a write
you finish yourself outside a run. It also needs godmin 0.27.0 or
later.

`useListRun` hands the same `run` for as long as the screen stays,
whichever list it shows. So when the reader moves to another tab, the
handler `useBulkRun` builds from it stays the same too, as long as
your `refresh` does.

Its first argument names the list on show. Put the list and its tab
in it, such as `'orders trash'`. When that name changes, the list
clears the ticked rows and ignores any run started on the list
before, with one exception. When the first call of such a run that
works ends only after the change, the run marks the new list
reloading until its `refresh` ends, as WordPress reloads every list
of the same kind of rows after a write. The second argument replaces
the ticked rows. Pass the setter that holds them, such as
`list.onChangeSelection`, or a setter from a parent component. The
rows clear in the same frame the new list appears.

`useBulkRun` makes one call per row with `runEach`. As the first call
that works ends, it marks the list reloading, while the other calls
still run. As the last call ends it shows one toast in your
[bulk words](#bulk-messages), settles the run and resolves, then calls
`refresh`, and the list stays marked until `refresh` ends. So your app
never reloads while its own calls still run. When every row failed,
it still calls `refresh` but marks no reload, since nothing changed.
The toast holds your `failed` words when any row failed, and your
`done` words when every row worked. Wrap `refresh` in `useCallback`,
or the handler changes on every render. `refresh` gets the rows the
run acted on, so it can also forget each row's own cached copy. A
`refresh` that rejects ends the reload, and the list's own loading
state shows the failure, as on any later load. The run resolved
before it, so it does not reject. A test that awaits the run and then
reads the reloaded rows waits for the rows instead.

Give your words an `undo`, and the done toast offers it once every row
worked. `undo` gets the rows the run was given and answers the toast's
action, its `label` and its `onAct`. When any row failed, the toast
holds your `failed` words and offers nothing:

```tsx
const restoreWords: BulkWords<Post> = {
	done: (count, only) => (only === undefined ? `${count} posts restored.` : `"${only.title}" restored.`),
	failed: (failures) => `Could not restore ${failures.length} posts.`,
}

callback: (posts) =>
	bulkRun(posts, (post) => trashPost(post.id), {
		...trashWords,
		undo: (done) => ({ label: 'Undo', onAct: () => void bulkRun(done, (post) => restorePost(post.id), restoreWords) }),
	})
```

Undo is then a run of its own, so the list reloads as after any run.
A press on Undo leaves the focus on the toast region as the toast
goes, and the list takes it from there once a row moved. This needs
godmin 0.32.0 or later.

A confirm whose `onConfirm` returns the run stays open until the run
ends, then closes as the toast shows. `onConfirm` gets the dialog's
signal, so hand it to each call, as `deleteOrder` takes it. A call
that stops on it fails, and the run reports it in the toast.

`listLabel` and `listRef` make the list a group with a name and give
the focus its target. A screen reader that names groups says that name
as the focus enters the list. The group is no landmark and stays out
of the Tab order. Pass both. A list with a ref and no label still
takes the focus, but a screen reader has no name to say. The ref
`useListRun` hands out is `listRef`, and it points at that group.

A button outside the list, such as the screen's main action, can
share the same run. From `EDGE_BREAKPOINT` up, in a frame with a bar,
that action sits in the bar's title box. Call `run.onStart()` as its
write starts. It answers a function, typed `RunSettled`. Call that
function once the write ends, with whether a row moved, and show how
it went in a toast. Then call `run.onRefresh()` and reload the list.
It answers a function that ends the reload. Call it once the reload
ends, whether it worked or not, as
[a list that loads](#a-list-that-loads) shows. The list then takes a
focus from a control in the parts DataViews makes inert, as in a run,
and gives it back the same way once the list reloaded.
A `ListRun` you build yourself needs an `onRefresh` too.

Such a run starts outside every dialog. So when it ends, the list
takes the focus only if the focus fell to the page or sits inside the
list. While the focus is still on your button, or on another control
the reader moved to, it stays there. When your button opens a
`ConfirmDialog` first, as Empty Trash does, call `run.onStart()`
inside `onConfirm`, as [confirming an action](#confirming-an-action)
explains. The list then takes the focus once the run moved a row,
even after the dialog closed, while the focus is still on the button
that opened it. A reader who moved to another control by then keeps
their place. This needs godmin 0.27.0 or later.

## Confirming an action

An action that cannot be undone asks first. `ConfirmDialog` asks the
question, on the alert dialog of the design system. The same dialog
asks for a row action, a bulk action and a button outside any list,
such as Delete permanently in an editor or Empty Trash above a list.
Render it only while you ask, so each new ask starts fresh:

```tsx
import { ConfirmDialog, useToaster } from '@gopherium/godmin'
import { Button } from '@wordpress/ui'

function DeleteButton({ post }: { post: Post }) {
	const toaster = useToaster()
	const [asking, setAsking] = useState(false)
	const [deleting, setDeleting] = useState(false)
	const remove = () => {
		setDeleting(true)
		deletePost(post.id)
			.then(() => toaster.show(`"${post.title}" deleted.`))
			.catch((failure) => toaster.show(failure.message))
			.finally(() => setDeleting(false))
	}
	return (
		<>
			<Button variant="outline" loading={deleting} onClick={() => setAsking(true)}>Delete permanently</Button>
			{asking ? (
				<ConfirmDialog
					intent="irreversible"
					title={`Delete "${post.title}"?`}
					description="This will permanently delete this post. This action cannot be undone."
					confirmLabel="Delete permanently"
					cancelLabel="Cancel"
					onConfirm={remove}
					onClose={() => setAsking(false)}
				/>
			) : null}
		</>
	)
}
```

When a More options item asks in place of a button, keep `asking` and
`deleting` in the screen instead, as [a form dialog](#a-form-dialog)
shows.

`title` is the question, and it names the dialog. `description` says
what will happen, as plain text. `intent="irreversible"` draws the
confirm button red, for an action that cannot be undone. `confirmLabel`
and `cancelLabel` name the two buttons. Every word comes from you, so
pass them through your translations.
[The words](./design-system/dialogs.md#the-words) says what to write.

For a row action or a bulk action, give the action a `callback` that
stores the rows, and render the dialog from your screen, as
[running an action over the picked rows](#running-an-action-over-the-picked-rows)
shows. Name one row in the title and count several.

What `onConfirm` does decides when the dialog goes, as
[when a dialog closes](./design-system/dialogs.md#when-a-dialog-closes)
shows:

- Return nothing, and the dialog closes at once while your write
  runs. Do this for a write that can take long, such as Empty Trash.
  Show the write as busy on the button that opened the dialog, as the
  example does with `loading`. Make `onConfirm` a plain function, as
  `remove` is. An `async` function always returns a promise, so the
  dialog would stay open until the write ends. When the write is a
  list run, call `run.onStart()` inside `onConfirm`, while the dialog
  still holds the focus. The dialog gives the focus back to its button
  once it has gone, and the list takes the focus once the run moved a
  row, while the focus is still on that button. A reader who moved to
  another control or opened another dialog by then keeps their place.
  No time limit applies, since the dialog no longer waits.
- Return the write's promise, and the dialog stays open while it
  runs, with a spinner on its confirm button. When the promise ends,
  the dialog closes. A run over the picked rows works this way.
  `onConfirm` gets the dialog's signal. Pass it to your write, so the
  request stops once the time limit of `AdminRoot` runs out, as
  [while a write runs](./design-system/dialogs.md#while-a-write-runs)
  says.
- Answer `{ error: 'words' }`, at once or as the promise ends, and the
  dialog stays open and shows the words inside. Do this when trying
  again is the next step. Answer `{ close: false }` to stay open and
  say nothing. `DialogAnswer` from `@gopherium/godmin` types both
  answers.
- A handler that throws, or a promise that rejects, keeps the dialog
  open and hands the error on to your app, as
  [a failure from a dialog](#a-failure-from-a-dialog) explains.

Here a plain confirm stays open after a failure, so the reader can
try again:

```tsx
<ConfirmDialog
	title="Make this the default?"
	description="New items will use it."
	confirmLabel="Make default"
	cancelLabel="Cancel"
	onConfirm={(signal) =>
		makeDefault(item.id, signal).then(
			() => toaster.show(`"${item.name}" is now the default.`),
			(failure: Error) => ({ error: failure.message }),
		)
	}
	onClose={() => setAsking(false)}
/>
```

A dialog that closes says how its write went in a toast.
[A failed write](./design-system/dialogs.md#a-failed-write) says
where each failure shows.

The dialog calls `onClose` once its card has left the page, after
Cancel, Escape or a confirm that finished, and only once. Take the
dialog away there, as the examples do. While the write runs, Cancel
and Escape close nothing, as
[while a write runs](./design-system/dialogs.md#while-a-write-runs)
says. When the dialog goes away, the focus goes back to the control
that opened it, unless your action already moved it.

A list run started in `onConfirm` moves the focus to the list once it
moved a row, whether the dialog stayed open until then or closed
before. A dialog that stayed open lets the list keep the focus as it
closes. A dialog that closed before has given the focus back to its
button, and the list then takes the focus from that button, while
the focus is still there. Either way, a reader who moved to another
control or opened another dialog since keeps their place. This needs
godmin 0.27.0 or later.

## Renaming an item

A rename asks for one new name. `RenameDialog` asks it on a form
dialog: a field that starts with the current name, Cancel and Save.
Give the action a `callback` that stores the row, and render the
dialog from your screen:

```tsx
import { Page, RenameDialog, useDialogRun, useListRun } from '@gopherium/godmin'
import type { BulkWords } from '@gopherium/godmin'
import type { Action } from '@wordpress/dataviews'

const nameWords: BulkWords<Post> = {
	done: () => 'Name updated.',
	failed: ([{ error }]) => `Could not save the name. ${(error as Error).message}`,
}

function PostsScreen() {
	const { run, listRef } = useListRun('posts', list.onChangeSelection)
	const dialogRun = useDialogRun<Post>(run, refresh)
	const [postToRename, setPostToRename] = useState<Post>()
	const actions = useMemo<Action<Post>[]>(
		() => [{ id: 'rename', label: 'Rename', callback: ([post]) => setPostToRename(post) }],
		[],
	)
	return (
		<Page title="Posts" isList listLabel="Posts" listRef={listRef}>
			<DataViews {...props} actions={actions} />
			{postToRename ? (
				<RenameDialog
					title="Rename"
					name={postToRename.title}
					fieldLabel="Name"
					submitLabel="Save"
					cancelLabel="Cancel"
					onSubmit={(title, signal) =>
						dialogRun([postToRename], (post) => renamePost(post.id, title, signal), nameWords, signal)
					}
					onClose={() => setPostToRename(undefined)}
				/>
			) : null}
		</Page>
	)
}
```

WordPress titles it Rename and labels its button Save, and the
example does the same. Every word comes from you: the title, the
field label, both button labels and the toasts. Pass them through
your translations.

Save stays on, even with the field blank, as in the WordPress rename.
The field is required and must hold more than spaces, so the browser
refuses a blank name in its own words and sends nothing. A name left
as it was still sends. Enter in the field does what Save does.
`onSubmit` gets the name exactly as typed, then the dialog's signal.

`onSubmit` answers the dialog as the one of
[a form dialog](#a-form-dialog) does. Through `useDialogRun`, the
dialog stays open while the write runs, with a spinner on Save and
the field read-only. It closes when the write works, and stays with
the words of `failed` and the typed name when it fails or runs past
the time limit, as
[a failure from a dialog](#a-failure-from-a-dialog) shows.

A rename that closes at once, by returning nothing from `onSubmit`
and writing after, loses the typed name when the write fails. Keep it
in a `useUnsavedText` store by item id, hand it back as `name` on the
next open, and check `markLatest` so an earlier save that fails late
never overwrites a later one.

## A form dialog

Some forms open from a button outside any list, such as the Add
action of a Projects screen. `FormDialog` asks those, as WordPress
opens its Add Page dialog: a card with a title, a close icon, the
cursor in the first field, and Cancel and the send button at the end:

```tsx
import { FormDialog, Page, useToaster } from '@gopherium/godmin'
import { Button, InputControl } from '@wordpress/ui'

function AddProjectDialog({ onClose }: { onClose: () => void }) {
	const toaster = useToaster()
	const [name, setName] = useState('')
	return (
		<FormDialog
			title="Add Project"
			description="A project groups your orders."
			submitLabel="Add"
			cancelLabel="Cancel"
			canSubmit={name.trim() !== ''}
			onSubmit={(signal) =>
				addProject(name, signal).then(
					() => void toaster.show(`"${name}" added.`),
					(failure: Error) => ({ error: `Could not add the project. ${failure.message}` }),
				)
			}
			onClose={onClose}
		>
			<InputControl label="Name" value={name} onChange={(event) => setName(event.target.value)} />
		</FormDialog>
	)
}

export function ProjectsScreen() {
	const [adding, setAdding] = useState(false)
	return (
		<Page
			title="Projects"
			isList
			actions={
				<Button variant="outline" tone="neutral" size="compact" aria-label="Add project" onClick={() => setAdding(true)}>
					Add
				</Button>
			}
		>
			<ProjectList />
			{adding ? <AddProjectDialog onClose={() => setAdding(false)} /> : null}
		</Page>
	)
}
```

Render the dialog only while you ask, as the example does. Keep the
state of the fields in the dialog's own component, as
`AddProjectDialog` does, so each new ask starts with empty fields.

The screen holds `adding`, and the action only sets it. A dialog that
a More options item opens needs this. The item leaves the page as its
menu closes, and a dialog kept inside it would go with it.

`title` is the heading beside the close icon, and `description` an
optional help sentence before the fields. `submitLabel` names the
send button. `cancelLabel` names Cancel, and a last step with nothing
to cancel leaves it out. `canSubmit` greys the send button while a
needed field is empty, and it stays reachable with Tab.

`onSubmit` runs from the send button or from Enter in a field. Return
nothing to close at once, or the write's promise to keep the dialog
open with a spinner until it ends. Answer `{ error }` to stay open and
say why, or `{ close: false }` to stay open with nothing said, as
[when a dialog closes](./design-system/dialogs.md#when-a-dialog-closes)
says. `onSubmit` gets the dialog's signal, and `addProject` takes it,
so the request stops once the time limit of `AdminRoot` runs out. godmin
closes the dialog itself, so call nothing to close it. `onClose` runs
once the card has left, and that is where you take the dialog away.

While the write runs, Cancel, the close icon, Escape and a click on
the dimmed page close nothing. Pass a function as the children to
read `busy`, such as to set a field `readOnly` until the write ends.
When the dialog goes away, the focus goes back to the button that
opened it.

A form over a row or over the picked rows of a list you draw yourself
writes through `useDialogRun`, as
[a failure from a dialog](#a-failure-from-a-dialog) shows.

## Putting the focus back on a row

A dialog your screen holds open on one row, such as Change role on a
user, goes away once the reader is done. WordPress then gives the
focus back to what opened it. When the list drew that row again in
the meantime, for example because the write moved it to another
place, the button that opened the dialog is gone and the focus falls
to the page. `useFocusBack` finds the row again and puts the focus
back:

```tsx
import { focusedTrigger, useFocusBack, useListRun } from '@gopherium/godmin'
import type { Trigger } from '@gopherium/godmin'

const { run, listRef } = useListRun('users', list.onChangeSelection)
const focusBack = useFocusBack(users.isFetching, listRef)
const [dialogTarget, setDialogTarget] = useState<{ user: User, trigger: Trigger }>()

const close = (target: { user: User, trigger: Trigger }) => {
	setDialogTarget(undefined)
	focusBack(target.user.id, target.trigger)
}
```

Mark the title cell of each row with the id DataViews keys the row
by, as `data-item-id`. That mark is how the hook finds the row in any
layout:

```tsx
render: ({ item }) => <span data-item-id={item.id}>{item.name}</span>
```

Then note the trigger each dialog opened from. `focusedTrigger()`
reads it from the focus the click, tap or key left:

```tsx
onClickItem={(user) => setDialogTarget({ user, trigger: focusedTrigger() })}
callback: ([user]) => setDialogTarget({ user, trigger: focusedTrigger() })
```

The hook knows four triggers on a row: the title and the media a
click opens from, the phone row a tap opens from and the actions
menu. It finds the grid card, the phone list row or the table row
that holds the item now and focuses the same trigger there. When that
layout has no such trigger, such as a title in the phone list, it
focuses the row's actions menu. When the item left the list, or its
row has no actions menu, the list takes the focus.

An action chosen in the bulk bar reads `bulk` from `focusedTrigger()`
at every width. At `EDGE_BREAKPOINT` and below, DataViews puts the
bulk actions in one Actions menu, and an action picked there reads
`bulk` too. While the bar still shows, the dialog gives the focus back
to the button that opened it, such as that Actions menu button. The
bar goes away once the selection clears, so the list takes the focus.

The hook only moves a focus the page lost. When WordPress already put
the focus back, or the reader moved it, it stays where it is. While
the first argument is `true`, for example while the list reads its
rows again, the hook waits, since a busy list is out of reach of the
focus. Pass the same `listRef` you hand `Page`. The
hook looks for the list when the focus is asked back. When the list is
busy then, it looks once the wait ends. A screen that draws no list at
that point gets no focus moved, even when it draws one later.

A list can draw the row again just after the focus went back to it.
The grid does this as it measures how many cards fit side by side,
since a card that moves to another row of cards is drawn anew. The
focus then falls to the page. The hook watches the list for this and
puts the focus on the same trigger of that row again, each time the
list draws it anew. When the item leaves the list instead, the list
takes the focus and the hook stops watching. It also stops once the
reader moves the focus or presses somewhere else, the focus is asked
back again or the screen goes away, so a control the reader moved to
keeps the focus. This needs godmin 0.27.0 or later.

## A failure from a dialog

A dialog that stays open after a failure says why inside it. A dialog
that closes says how its write went in a toast, as
[a failed write](./design-system/dialogs.md#a-failed-write) says. Turn
the failure into words and answer them as `{ error }`:

```tsx
onSubmit={(signal) =>
	save(values, signal).then(
		() => undefined,
		(failure: Error) => ({ error: `Could not save the project. ${failure.message}` }),
	)
}
```

The second function of `.then` answers the words, so the promise ends
with `{ error }` and the dialog stays with them inside, the typed text
kept. An `async` function that catches its own error inside works the
same way, as long as you return what it answers. A `ConfirmDialog`
reads the same answers. Answer `{ close: false }` when the words go
somewhere else, such as a server message about one field under that
field.

A write that rejects before the time limit with nothing caught also
leaves the dialog open, with no words, and its error goes on to your
app.

Hand the dialog's signal to your write, as `save` takes it here. Once
the time limit of `AdminRoot` runs out, the signal fires and the write
rejects. `fetch` rejects with the signal's own reason, and `apiFetch`
from `@wordpress/api-fetch` with an error of its own, and the
`message` of both holds the time-out words. Caught as here, those
words follow yours. Left uncaught, the dialog shows them alone, as
[while a write runs](./design-system/dialogs.md#while-a-write-runs)
says, whatever error the write rejects with.

Many GraphQL clients answer a failed write with an object in `error`
instead of rejecting, as [bulk actions](#bulk-actions) says. Only
words in `error` keep a dialog open, so turn that answer into words
first. Otherwise the dialog takes the write as one that worked.

A dialog over one row or over the picked rows of a list writes
through `useDialogRun`. It takes what `useBulkRun` takes and runs the
same way, then answers the dialog:

```tsx
const { run, listRef } = useListRun('posts', list.onChangeSelection)
const dialogRun = useDialogRun<Post>(run, refresh)

const tagWords: BulkWords<Post> = {
	done: (count) => (count === 1 ? 'Tag added.' : `Tag added to ${count} posts.`),
	failed: (failures, asked) =>
		asked === 1
			? `Could not add the tag. ${(failures[0].error as Error).message}`
			: `Could not add the tag to ${failures.length} of ${asked} posts.`,
}

<FormDialog
	title="Add tag"
	submitLabel="Add"
	cancelLabel="Cancel"
	onSubmit={(signal) => dialogRun(postsToTag, (post) => addTag(post.id, tag, signal), tagWords, signal)}
	onClose={() => setPostsToTag(undefined)}
>
	<InputControl label="Tag" value={tag} onChange={(event) => setTag(event.target.value)} />
</FormDialog>
```

The action's `callback` stores the rows in `postsToTag`, as
[renaming an item](#renaming-an-item) stores its row.

- One item that failed: no toast, and the dialog stays with the words
  of `failed`, the typed text kept.
- One item that worked, or several items whatever happened: one toast
  in your words, and the dialog closes, since a run can half work and
  a retry would send to every item again.
- A call that answers an object with `error`, as a GraphQL client
  does, counts as a failure, and `failed` gets that object as it came.
- The promise ends before the reload ends, so the dialog closes
  without waiting for the list.

Pass the dialog's signal as the fourth argument of `dialogRun`. A call
still running when the signal fires counts as failed at once, and its
error is the signal's reason, whose `message` holds the time-out
words. So one item stays with your `failed` words, and several items
close the dialog with the toast. The run does not hand the signal to
`call`, so pass it on yourself, as `addTag` takes it. A call that
ignores the signal still counts as failed, but its write may still
reach your server.

A run moves the focus to the list, so write through `useDialogRun`
only from a dialog that closes when its write works. A dialog that
stays open after a run that worked would leave the focus behind it.

Do not catch a failure as a separate step and then return the first
promise:

```tsx
onSubmit={(signal) => {
	const saving = save(values, signal)
	saving.catch((failure) => toaster.show(failure.message))
	return saving
}}
```

The toast shows dimmed under the open dialog, and `saving` itself
still fails. The dialog waits on `saving`, so it gets the error too
and hands it on to your app as an error nobody caught. The same
failure reaches your app a second time, after you already showed it,
and the dialog stays open.

That handing on is on purpose. A failure you did not catch is one you
did not expect, and it should not go quiet. It reaches your app,
where the browser console and your error reporting see it.

## An upload button

`FileButton` is a button that opens the file dialog. Unless you say
otherwise it is outline, neutral and compact, like a list's main
action in [the list header](#buttons-in-the-list-header):

```tsx
import { FileButton } from '@gopherium/godmin'

<FileButton accept="image/*" multiple label="Upload media" loading={uploading} onChoose={uploadAll}>
	Upload
</FileButton>
```

The button shows its children, here the short word "Upload". `label`
is its full name, the one a screen reader says, here "Upload media".
An upload in the list header shows no icon. Pass `icon` only where
you want one, and it is drawn before the word.

It keeps a hidden file input beside it. `onChoose` gets the chosen
files, and is not called when the reader closes the dialog with none.
The input is emptied after each choice, so the same file can be
chosen again. `inputLabel` names the hidden input, so a test can find
it with `getByLabelText`. Name it after the file it takes, such as
"Media files", never with the button's `label`. A name both hold
makes a lookup by label find two elements. While `loading`, the button
shows a spinner and ignores a press.

`variant`, `tone` and `size` take the design system button's values.
To keep a solid button, pass `variant="solid"` and `tone="brand"`.
`variant="solid"` alone draws a solid neutral button, since the tone
stays neutral. In a dialog header, draw it as WordPress draws the
upload button of its media dialog, a default size button with no
fill:

```tsx
<FileButton variant="minimal" tone="neutral" size="default" onChoose={uploadAll}>
	Upload files
</FileButton>
```

To show the icon alone, as a toolbar does, leave the children out:

```tsx
import { FileButton } from '@gopherium/godmin'
import { inlineImage } from '@wordpress/icons'

<FileButton
	accept="image/*"
	variant="minimal"
	icon={inlineImage}
	label="Insert image"
	inputLabel="Image file"
	onChoose={insertImage}
/>
```

The button is square and shows `label` in a tooltip. TypeScript asks
for both `icon` and `label`, so the button always has a name. Keep
one look while the button is on screen. A change between a word and
the icon alone draws a new button, and the old one loses the focus.

## Buttons in the list header

A list page puts its actions in `actions`. From `EDGE_BREAKPOINT` up,
in a frame with a bar, they sit at the end of the bar's title box.
Below that width, or in a frame with no bar, they sit beside the
title in the page header. A screen shows one main action, then a More
options menu with every other action:

- The main action is an outline, neutral, compact button. It shows a
  short word and keeps a longer hidden name, such as "Add" named "Add
  contact". Write the hidden name in sentence case.
- A press on an add action goes to its create page. It is still a
  button, not a link. The create page's title keeps WordPress's case,
  such as "Add Contact".
- More options is a minimal, neutral, compact WPDS `IconButton` with
  the `moreHorizontal` icon, named "More options". The `IconButton`
  shows that name in a tooltip. Its menu opens at the button's end.

```tsx
import { FileButton, Page } from '@gopherium/godmin'
import { moreHorizontal } from '@wordpress/icons'
import { IconButton, Menu } from '@wordpress/ui'

<Page
	title="Media"
	isList
	actions={
		<>
			<FileButton accept="image/*" multiple label="Upload media" onChoose={uploadAll}>
				Upload
			</FileButton>
			<Menu.Root>
				<Menu.Trigger
					render={<IconButton variant="minimal" tone="neutral" size="compact" icon={moreHorizontal} label="More options" />}
				/>
				<Menu.Popup positioner={<Menu.Positioner align="end" />}>
					<Menu.Item onClick={exportAll}>
						<Menu.ItemLabel>Export</Menu.ItemLabel>
					</Menu.Item>
				</Menu.Popup>
			</Menu.Root>
		</>
	}
>
	<DataViews {...props} />
</Page>
```

A More options item closes the menu as it is pressed. So an item that
opens a dialog keeps the dialog's state in the screen, as
[a form dialog](#a-form-dialog) shows.

## The canvas colour

The frame seeds the canvas with the design system default background,
which [the three seeds](./design-system/color.md#the-three-seeds)
gives. The canvas then paints that seed, `#fcfcfc`, the row lines are
`#f0f0f0` and the muted text `#6e6e6e`, as in WordPress. The canvas
also sets `--wp-dataviews-color-background`, so the list, its sticky
header and its footer stay the same colour as the page around them.
You do nothing.

## The accent colour

DataViews and `@wordpress/components` draw their accents, such as a
ticked checkbox or a focus ring, from the design tokens, and a few
older parts from `--wp-admin-theme-color`. `AdminRoot` sets both from
the `primary` colour you pass it. It sets them on the document root,
so menus and modals that render outside your tree follow it too.

```tsx
<AdminRoot color={{ primary: '#c9356e' }} writeTimeout={settings.writeTimeout}>
	<App />
</AdminRoot>
```

## The title field

Name the field that links to the record as the view's `titleField`:

```ts
const view = { type: 'table', titleField: 'name', fields: ['email', 'status'] }
```

DataViews then draws that field's link with no underline until the
pointer is over it. A link in any other field keeps the browser's
underline.

Name a second field as `descriptionField` to show it under the title,
such as an email address under a name:

```ts
const view = { type: 'table', titleField: 'name', descriptionField: 'email', fields: ['status'] }
```

In a list page godmin sets the pair the way the WordPress subscriber
list does, as [rows](./design-system/lists.md#rows) gives.

## Avatars

`InitialsAvatar` draws a round avatar with the first letter of a
name, on a colour the name picks. Use it as the render of the view's
`mediaField`:

```tsx
import { InitialsAvatar } from '@gopherium/godmin'

const avatar = {
	id: 'avatar',
	label: 'Avatar',
	render: ({ item }) => <InitialsAvatar name={item.name} />,
	enableSorting: false,
}
const fields = [nameField, emailField, avatar]
const view = { type: 'table', titleField: 'name', mediaField: 'avatar', fields: ['status'] }
```

It is 32px wide with a 12px semibold letter, and the name starts 8px
after it, as in the WordPress subscriber list. The capital of the
letter sits in the middle of the circle, as the WordPress avatar
draws it. godmin trims the letter's line to the capital and the
baseline with the CSS `text-box` property, so the letter stays
centred whatever font the page uses. A browser without `text-box`
draws it about a pixel low.

Pass `size` to draw it at another width in pixels, such as
`size={16}` for the small avatar WordPress puts before an author
name. The letter keeps its share of the circle, 12px in 32px, so it
is 6px at 16px.

Pass `src` to show a picture in the same round box, such as the
address gouncer's [`avatar` package](https://docs.gopherium.org/authentication/avatars/) builds
from the site's avatar setting. When the address is empty or the
picture fails to load, the letter comes back.

The bar's Account shows the reader with the WPDS `Avatar`. Give it
the same address, as the `avatarUrl` of the bar's `account`, so a list
and the bar show the same picture. When there is no picture, or it
fails, the bar shows WPDS's grey initials, such as "MP" for Maria
Perez, and so it does when a picture takes longer than 300ms to load.
A list shows its coloured letter there instead.

DataViews draws media in a square box with 4px corners and a thin
dark ring. godmin rounds that box and drops the ring when it holds an
avatar, in the table and in the list layout, because the WordPress
avatar has no dark edge. In the list layout the avatar fills the
larger box and its letter grows with it.

On a list page the media of a row sits in the middle of the row. Next
to a title with a description under it, the avatar is level with the
pair, as in the WordPress subscriber list, instead of with the title
alone.

The same name always gets the same colour, whatever its case and the
browser's language. The six
colours start with the blue, raspberry and purple of the WordPress
subscriber avatars, each with the pale letter WordPress draws on it,
then a green, an amber and a grey with a white letter. All six reach
4.5 to 1 against their letter, the contrast a screen needs for small
text. The avatar is hidden from screen readers, because the
name next to it already says who it is. Without `src` it never loads
a picture, so no address leaves your application.

## Lists that stay custom

Some lists cannot be DataViews, such as a list the user orders by
hand with arrows. Keep those a `godmin-table`. It looks like the
DataViews table, with small capital headers, values in the weak text
colour, rows as tall as the DataViews rows and a light line between
rows. Rows also tint under the pointer and while keyboard focus is
inside them, which DataViews does not do.
[Tables that stay custom](./design-system/lists.md#tables-that-stay-custom)
gives every value.

A body cell sits at the top of its row, as in the classic WordPress
list table and the DataViews table. Wrap the first line of each body
cell in a `div` marked `godmin-table__cell`, as DataViews wraps its
own cells. The box is as tall as a compact button and centres its
line down it. A line of text then stays level with a compact button
in the next cell, and in a tall row every cell keeps its first line
at the top. Draw the buttons of a row with `size="compact"`, as
DataViews draws its row actions, since a default button is taller
than the box. In a narrow table they draw a small control tall, as
DataViews draws the actions of a list item. The box holds inline
content, such as text, a link, a `code` or a `Badge`, and not a
paragraph. A line under it, such as a note, goes after the box in
its own element, such as a `Text`. A narrow table leaves out a cell
under the first line whose box is empty and that holds no other
element, so bare text after an empty box would go with it. The one
cell of a row that opens under a row takes no box, since it holds
the open part.

In a `godmin-table-scroll` box narrower than `DENSE_BREAKPOINT`, such
as on a phone or in a column of a record page, each row draws as an
item of the DataViews list instead, the layout WordPress picks for a
narrow place. Keep the name of the record in the first cell and mark the
cell of the row's buttons `godmin-table__actions`, so both sit on the
first line, with the other values in small text under them. A note
after the box of a value then takes a line of its own after the
values, as wide as the item, so the next value keeps its place. In a
wider box a table that does not fit scrolls sideways inside the box,
as a DataViews table does, and the page stays put.

Mark the cell that names the record `godmin-table__title`. It draws
the name bold, as DataViews draws its titles. A link inside it has no
underline until the pointer is over it, like a DataViews title field:

```tsx
<td className="godmin-table__title">
	<div className="godmin-table__cell">
		<Link to="/fields/$id" params={{ id: field.id }}>{field.label}</Link>
	</div>
</td>
```

Inside a `Page` with `isList` the table reaches the canvas edges
too, and its first and last cells pad as DataViews pads its own. A
custom list and a DataViews list then line up with each other and
with the title.

A row of such a table can open its details in a second row under it,
such as the settings of one field, and any number of rows can stay
open.
[Rows that open under a row](./screens.md#rows-that-open-under-a-row)
shows how to build one on the WPDS `Collapsible`.

While its first rows load, show `LoadingScreen` in place of the
table, as
[a list that loads](./loading-and-feedback.md#a-list-that-loads) says.

## The list chrome in Spanish

DataViews speaks English until you load its translations. Its words,
such as Search, View options, Items per page and Next page, live in
the WordPress `default` text domain. godmin ships a Spanish catalogue
for them. Add it to the domains you load at startup:

```ts
import { DEFAULT_TEXT_DOMAIN, defaultDomainCatalogFor } from '@gopherium/godmin'
import { startLocale } from '@gopherium/gottext'

await startLocale(resolveLocale, [
	{ domain: 'myapp', load: myappCatalog },
	{ domain: DEFAULT_TEXT_DOMAIN, load: defaultDomainCatalogFor },
])
```

`defaultDomainCatalogFor` answers the catalogue for `es-ES`, and one
for `fr-FR` with the loading words, the [list date](#dates-in-a-list)
words and
[godmin's own words](./framing-an-application.md#godmins-own-words),
the words of `ListNoResults` among them.
For any other language it answers `undefined`. French readers and
those others keep the English chrome. Each catalogue is its own small
module, so a bundler loads it only for a reader who needs it.

The Spanish one covers every word DataViews shows around a list: the
search box, the view options, the filters, the column menus, the
paging, the bulk bar and the Show more button under a long value in a
table. It also covers the two words
`@wordpress/components` shows inside a list, the search reset button
and the modal close button. Of DataForm it covers only the controls
`SettingsForm` draws. Both catalogues also cover Notifications, the hidden text `@wordpress/a11y`
puts before the live regions that godmin's announcements fill. That
text is written before your app loads any catalogue, so `AdminRoot`
writes it again in the loaded language, and again each time the
language changes. Both also cover "(opens in a new tab)", what a
screen reader says for the arrow a `Link` from `@wordpress/ui` draws
with `openInNewTab`, so the links your app draws speak it in the
loaded language. Both also cover "Dismiss", the name of the close
button of a WPDS `Notice`. Both also cover "True" and "False", what a
`boolean` field shows in a list. French reads "Vrai" and "Faux", and
Spanish keeps the two English words, as WordPress does.

The translations are machine made. They stay marked fuzzy in the
sources, `src/list-chrome/es-ES.po` and `src/list-chrome/fr-FR.po`
in the godmin repository, until a translator checks them. A test
holds every word of the Spanish one against the DataViews build, so a
DataViews release that adds or renames one fails the godmin tests
instead of showing English.

Keep one copy of `@wordpress/i18n` on the page. `godminDedupe` lists
it for Vite. With two copies, the catalogue would land in one while
DataViews reads the other.

## Dates in a list

WordPress lists write a date and time in a short form, such as
Oct 13, 2026 5:04 pm. `listDate` writes that form, in a column's
`render`:

```tsx
import { listDate } from '@gopherium/godmin/dates'

const created = {
	id: 'created',
	label: 'Created',
	render: ({ item }) => listDate(item.createdAt),
}
```

It takes a `Date` or the text a server stored. Empty text writes the
current moment, so a cell with no date should not call it.

The dates live in their own entry, `@gopherium/godmin/dates`, because
they bring `@wordpress/date`, moment and its time zone data, close to
800 KB. Install `@wordpress/date`, `moment` and `@wordpress/i18n` to
use it. The main entry never loads them. If your first paint has a
size limit, import the dates entry only from code that loads on
demand with your lists, never from the code that runs before first
paint.

Set the list dates up once the catalogues load, before the first list
renders. `startLocale` answers the language it settled on:

```ts
import { startDates } from '@gopherium/godmin/dates'

const locale = await startLocale(resolveLocale, [
	{ domain: 'myapp', load: myappCatalog },
	{ domain: DEFAULT_TEXT_DOMAIN, load: defaultDomainCatalogFor },
])
startDates(locale)
```

Until then `listDate` and `bylineDate` write English on the UTC
clock.

`startDates` takes the month and weekday names, am and pm, the
relative time words, the date format, the two date-and-time formats
and the first weekday from the loaded catalogue, as WordPress does.
The same moment then reads:

| Reader | Writes |
| --- | --- |
| English | Oct 13, 2026 5:04 pm |
| Spanish, `es-ES` | 13 Oct 2026 17:04 |
| French, `fr-FR` | 13 octobre 2026 17h04 |

Any other language writes English. The messages are the WordPress
core ones, such as `F j, Y g:i a` and `M j, Y g:i a` for the two
formats, so your own catalogue for the `default` domain can answer
them too.

Dates show on the reader's clock, the browser's time zone. Pass a
time zone to show another one, such as
`startDates(locale, 'Europe/Madrid')`. Text with no offset, such
as `2026-10-13T17:04`, is read as a time on that clock.

The same call sets the calendar language and the clock that the
DataViews date fields and filters read. It does not reach their
format or their first weekday. DataViews copies those into each field
type when it first loads, before the call. So give a `date` or
`datetime` field its own `format`, built after the call, in the code
that builds the fields at render:

```tsx
import { listDate } from '@gopherium/godmin/dates'
import { getSettings } from '@wordpress/date'

function listFields() {
	return [
		{
			id: 'created',
			label: 'Created',
			type: 'datetime',
			render: ({ item }) => listDate(item.createdAt),
			format: {
				datetime: getSettings().formats.datetime,
				weekStartsOn: getSettings().l10n.startOfWeek,
			},
		},
	]
}
```

Call `listFields()` in the component that draws the list, never at
the top of a module, which can run before the call.

A `date` field reads `formats.date` instead, the catalogue's form of
`F j, Y` after the call. Give it `date: getSettings().formats.date`
the same way.

Call `startDates` again when the reader changes language, once
the new catalogues load. Then build the fields again, so their
`format` follows.

godmin keeps each set of words under a private language name, such
as `es-ES-x-g0`. So `getSettings().l10n.locale` from `@wordpress/date`
no longer holds the bare language. Read it from what `startLocale`
answered instead.

## Dates in a byline

WordPress notes say when a note was left in words, such as 2 days
ago, and from 30 days on as the date, such as October 31, 2026.
`bylineDate` writes that form, for the header of a card or a note.
Draw it with `LogTime`, small muted text in a `time` element, as
WordPress draws it:

```tsx
import { LogTime } from '@gopherium/godmin'
import { bylineDate } from '@gopherium/godmin/dates'

<LogTime dateTime={mail.receivedAt}>{bylineDate(mail.receivedAt)}</LogTime>
```

It takes a `Date` or the text a server stored, as `listDate` does,
and `startDates` sets it up too. The same moments then read:

| Reader | 2 days ago | 2 days ahead | 30 days ago |
| --- | --- | --- | --- |
| English | 2 days ago | 2 days from now | October 31, 2026 |
| Spanish, `es-ES` | hace 2 días | 2 días desde ahora | 31 de octubre de 2026 |
| French, `fr-FR` | il y a 2 jours | Dans 2 jours | 31 octobre 2026 |

From about 26 days the words read a month ago, as WordPress writes
them. A moment ahead of the clock always reads as words, such as a
year from now. Empty text writes the current moment, so a byline
with no date should not call it.

The words are WordPress core's, such as `%s ago` and `%d days`, and
the date format is `F j, Y`, so your own catalogue for the `default`
domain can answer them too.

`startDates` also sets the language moment speaks, as WordPress
does, so `humanTimeDiff` from `@wordpress/date` writes the same
words. That is why the dates entry needs `moment` installed next to
`@wordpress/date`.
