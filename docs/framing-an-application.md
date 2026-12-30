---
title: Framing an application
description: The Frame component gives your app an admin bar, a sidebar menu and a content canvas, and folds the menu into a drawer below 782px.
---

`Frame` gives your application its layout in three parts: an admin
bar across the top, a sidebar on the left, and a content area beside
it, called the canvas. WordPress uses the same names.

```tsx
<Frame.Root location={pathname}>
	<Frame.Bar account={account} />
	<Frame.Sidebar>
		<YourMenu />
	</Frame.Sidebar>
	<Frame.Canvas canvas={mode}>
		<YourScreen />
	</Frame.Canvas>
</Frame.Root>
```

A region exists because you render its element. There is no
`showSidebar` flag, so an application without navigation simply does
not render a `Frame.Sidebar`. That frame is still not a full canvas,
as [no full canvas](./design-system/frame.md#no-full-canvas) says.
The bar works the same way. A frame with no `Frame.Bar` has no bar.
With a `Frame.Sidebar` it shows a top bar on a small screen in its
place.

Every component's props interface is exported under its own name,
`FrameRootProps`, `FrameBarProps`, `FrameSidebarProps` and
`FrameCanvasProps`, for when you wrap one in a component of your own.
`FrameBarAccount` is the type of the bar's `account`.

## The sidebar

`Frame.Sidebar` holds your menu.
[The sidebar menu](#the-sidebar-menu) below builds one for you.
[The frame](./design-system/layout.md#the-frame) gives the sidebar's
width.

The sidebar opens with the name of your app, the `appName` you give
`Frame.Root`, over the host the admin is served at, such as
example.com, as WordPress's new admin heads its menu. Both lines are
plain text, never a heading or a link. With no `appName` the host shows
alone. The menu scrolls under them, and they stay put.

On a wide screen the sidebar is one `nav` named "Admin", as WordPress's
new admin names its menu, so a screen reader can jump to it. On a small
screen the drawer carries the same name. Pass `label` to give both
another name.

## The admin bar

`Frame.Bar` draws the admin bar of WordPress's new admin across the
top of the frame. Render it first inside `Frame.Root`, so it comes
first in the Tab order, as it does on screen. Draw one bar per frame.
`Frame.Bar` throws outside a `Frame.Root`, since the frame lays it
out. [The bar](./design-system/admin-bar.md#the-bar) gives how each
part of it looks.

The bar holds, from start to end:

- Menu, while the frame draws a `Frame.Sidebar`. On a wide screen it
  hides the sidebar and shows it again. The sidebar stays hidden from
  page to page until Menu shows it or the page reloads. On a small
  screen Menu opens the drawer. `menuLabel` on `Frame.Sidebar` names
  it.
- The title box, on a wide screen. It shows the screen's trail, its
  title and its actions. A `Page` fills it, or a `PageTitle` outside
  any `Page`, as [Page](./screens.md#page) says. You put nothing there
  yourself.
- New, when you pass `newMenu`.
- Notifications, in every frame with a bar.
- Account, when you pass `account`.

`Frame.Bar` takes three props, and each one is optional:

- `logo` is the glyph Menu shows, such as one from `@wordpress/icons`.
  Its type is `ReactElement<ComponentProps<'svg'>>`, the type the
  design system's `Icon` takes for its `icon`. Without it Menu shows
  the menu glyph.
- `newMenu` holds the rows of New. Without it, or when it is `false`,
  `null` or empty, there is no New. When you pass a component of your
  own, such as `<NewItems />`, New shows even if that component draws
  no row. So check there what the reader can create, as in
  `newMenu={canCreate && <NewItems />}`.
- `account` is the reader Account shows. Without it there is no
  Account.

Here is a bar for MyApp:

```tsx
import { useNavigate } from '@tanstack/react-router'
import { Frame } from '@gopherium/godmin'
import { useLogout, useSession } from '@gopherium/react-auth'
import { Menu } from '@wordpress/ui'

function NewItems() {
	const navigate = useNavigate()
	return (
		<>
			<Menu.Item onClick={() => navigate({ to: '/posts/new' })}>
				<Menu.ItemLabel>Post</Menu.ItemLabel>
			</Menu.Item>
			<Menu.Item disabled>
				<Menu.ItemLabel>Media</Menu.ItemLabel>
			</Menu.Item>
		</>
	)
}

function AccountItems() {
	const logout = useLogout()
	return (
		<>
			<Menu.Item disabled>
				<Menu.ItemLabel>Edit profile</Menu.ItemLabel>
			</Menu.Item>
			<Menu.Item onClick={() => logout.mutate()}>
				<Menu.ItemLabel>Log out</Menu.ItemLabel>
			</Menu.Item>
		</>
	)
}

function AdminBar() {
	const user = useSession().data
	return <Frame.Bar newMenu={<NewItems />} account={user ? { name: user.name, menu: <AccountItems /> } : undefined} />
}
```

The rows of New follow WordPress's new admin:

- Each row is a `Menu.Item` from `@wordpress/ui` whose press goes to
  a create page. The menu closes as the reader presses it. Never use a
  `Menu.LinkItem`, which leaves the menu open.
- Name a row with a bare singular noun, such as Post.
- Mark a row `disabled` while its create page is not built yet, as
  Media is. The reader still reaches it with the arrow keys, and Enter
  does nothing.
- Leave out a row the reader has no right to use.

`account` takes three fields:

- `name` is the reader's name, never blank. Account shows its initials
  while there is no picture to show, so Maria Perez shows MP.
- `avatarUrl` is the address of the reader's picture. Without it the
  initials show alone.
- `menu` holds the rows of the Account menu. godmin draws no rows of
  its own there, so write them as `Menu.Item` rows, as `AccountItems`
  does. Mark a row `disabled` while it cannot be used yet, as Edit
  profile is.

The bell of Notifications always shows and takes no prop. Its panel
says "You’re all caught up.", the placeholder WordPress's new admin
shows today. Nothing fills it yet.

WordPress's new admin also puts Search between New and Notifications.
godmin leaves Search out until an app has a command palette, and keeps
no space for it.

Only your app fills the bar. A plugin adds nothing to it.

## The sidebar menu

With TanStack Router, godmin ships the sidebar menu of WordPress's new
admin. `NavigationScreen` comes from `@gopherium/godmin`, and
the other parts come from `@gopherium/godmin/router`. Each part has
the name WordPress's new admin gives it:

| Part | What it is |
| --- | --- |
| `Navigation` | The menu: the root screen, or the sub menu of the page on screen |
| `NavigationScreen` | One screen of the menu, with its title and Back |
| `NavigationList` | The list of rows on a screen |
| `NavigationItem` | A row that goes to a page |
| `DrilldownItem` | A row that opens a sub menu, with a chevron at its end |
| `MenuItem` | A row as data, with an optional group |
| `MenuGroup` | The names of the sections a row can sit in |

Put `Navigation` in the sidebar and give it your rows as data:

```tsx
import { Link, Outlet } from '@tanstack/react-router'
import { Frame } from '@gopherium/godmin'
import { Navigation, useCanvas, useFrameLocation, useShownPath } from '@gopherium/godmin/router'
import type { MenuItem } from '@gopherium/godmin/router'
import { can, useSession } from '@gopherium/react-auth'
import { comment, page, post } from '@wordpress/icons'

const menu: MenuItem[] = [
	{ label: 'Posts', to: '/posts', icon: post },
	{ label: 'Pages', to: '/pages', icon: page },
	{ label: 'Chats', to: '/chats', icon: comment },
]

function Layout() {
	const user = useSession().data
	return (
		<Frame.Root location={useFrameLocation()} shownPath={useShownPath()} appName="MyApp">
			<AdminBar />
			<Frame.Sidebar>
				<Navigation
					items={menu}
					home={<Link to="/posts" />}
					can={(capability) => can(user, capability)}
				/>
			</Frame.Sidebar>
			<Frame.Canvas canvas={useCanvas()}>
				<Outlet />
			</Frame.Canvas>
		</Frame.Root>
	)
}
```

- `items` are the rows of the root screen. The root screen has no
  title of its own, since the name of your app heads the sidebar.
- `home` is a link to the page your home address lands on. Back on a
  sub menu goes there.
- `can` tells whether the reader holds a capability. See
  [hiding rows](#hiding-rows-a-reader-cannot-open).

`shownPath` and `appName` on `Frame.Root` make the frame speak the
title of each new screen and set the browser tab title, as
[routes and the frame](#routes-and-the-frame) says. `appName` also
heads the sidebar, as [the sidebar](#the-sidebar) says. `AdminBar` is
the bar that [the admin bar](#the-admin-bar) builds.

Each row is a link with its icon, a glyph from `@wordpress/icons`,
then its label. A row with no icon keeps a blank in its place when
other rows have one, so the labels line up. The row of the page on
screen is bold, and it stays bold on every address under it, so Posts
stays bold on `/posts/new`. A row that opens a sub menu never is, as
[the sidebar marks](./design-system/frame.md#the-sidebar-marks) says.

`Navigation` needs a `Frame.Root` above it, which holds what the
sidebar parts share.

### Sub menus

A route opens a sub menu by naming a screen in `staticData.Sidebar`.
Every page under that route shows the screen in the sidebar:

```tsx
import { createRoute } from '@tanstack/react-router'
import { NavigationScreen } from '@gopherium/godmin'
import { NavigationItem, NavigationList } from '@gopherium/godmin/router'

const chatsRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: '/chats',
	staticData: { Sidebar: ChatsMenu },
})

function ChatsMenu() {
	const chats = useChats()
	return (
		<NavigationScreen title="Chats">
			<NavigationList>
				{chats.map((chat) => (
					<NavigationItem key={chat.id} to="/chats/$chatId" params={{ chatId: chat.id }}>
						{chat.title}
					</NavigationItem>
				))}
			</NavigationList>
		</NavigationScreen>
	)
}
```

Nothing else is needed. The Chats row of `menu` opens that route, so
it draws as a `DrilldownItem`, with a chevron. A click on it opens
the sub menu and moves the focus to Back. Back goes to `home`, brings
the root screen back and puts the focus back on the Chats row. On a
wide window each new sidebar screen slides in, as
[the sidebar slide](./design-system/frame.md#the-sidebar-slide) says.
In a right-to-left language the chevrons and the slide turn around.
The slide does not play when the system asks for reduced motion.

Point a drilldown row at the address its sub menu lands on. A row
whose address sends the reader on to another one, such as `/chats`
sending on to `/chats/inbox`, plays no slide and gives Back no focus.

`NavigationList` draws the rows of `items` first, then the rows you
draw yourself as its children. Draw a row yourself with
`NavigationItem`, or with `DrilldownItem` when it opens another sub
menu. A row that points at the sub menu already shown is a
`NavigationItem`, since a drilldown row never shows as current. Both
take `icon` and the props of a TanStack `Link`, such as `to`,
`params`, `className` and `onClick`. `DrilldownItem` takes neither
`activeProps` nor `activeOptions`, since it is never current. They
draw their own list item, so put them inside a `NavigationList`. The
screens page describes
[`NavigationScreen`](./screens.md#navigationscreen).

### Hiding rows a reader cannot open

A route names the capability a reader needs in
`staticData.capability`. A `MenuItem` can name one of its own in
`capability`. A row shows only when `can` allows its own capability
and the capability of every route its address opens. Without `can`,
every row that needs a capability is hidden.

`fallback` is a row to show in its place. It shows when the reader
may open it:

```tsx
const usersRow: MenuItem = {
	label: 'Users',
	to: '/users',
	capability: 'manage_users',
	fallback: { label: 'API tokens', to: '/tokens' },
}
```

Code outside the sidebar can ask the same question with
`useCanAccess`:

```tsx
const canAccess = useCanAccess((capability) => can(user, capability))
const showUsers = canAccess({ to: '/users' })
```

### A count beside a row

`MenuCount` draws the small number WordPress shows beside a menu
label, such as how many updates wait. Pass it as a row's `suffix`:

```tsx
<NavigationList>
	<NavigationItem to="/updates" suffix={<MenuCount count={3} label="3 updates available" />}>
		Updates
	</NavigationItem>
</NavigationList>
```

- It draws nothing when `count` is zero.
- The number follows the reader's number format, so 1234 reads as
  1,234 in English.
- A screen reader reads `label` in place of the number, so pass a
  whole sentence in the reader's language.

A `DrilldownItem` takes a `suffix` too, drawn before its chevron.
When `Navigation` draws your rows from data, give the `MenuItem` a
`count` instead and it draws the `MenuCount` for you:

```ts
const updates: MenuItem = {
	label: 'Updates',
	to: '/updates',
	count: { value: 3, label: '3 updates available' },
}
```

### Sections

WordPress's new admin sorts its menu into three sections under small
grey labels: Content, Design and Manage. Give a `MenuItem` a `group`
to put its row in one of them. `MenuGroup` names the three:
`'content'`, `'design'` and `'manage'`.

```ts
const menu: MenuItem[] = [
	{ label: 'Updates', to: '/updates' },
	{ label: 'Posts', to: '/posts', group: 'content' },
	{ label: 'Themes', to: '/themes', group: 'design' },
	{ label: 'Users', to: '/users', group: 'manage' },
]
```

- Rows keep the order you give. A section shows at the place of its
  first row and gathers every row that names it. It keeps that place
  for a reader who may not open the first row, so the sections come in
  one order for every reader.
- A row with no `group` stays at its own place, outside every section.
  The rows you draw as children of a `NavigationList` come after
  everything, outside every section too.
- A section with no row the reader may open shows nothing, not even
  its label.
- A `fallback` row sits in the section of the row it replaces.
- A row that opens a sub menu can sit in a section.
- When one row has an icon, rows with none keep a blank in its place
  in every section, so all the labels line up.

Each section is a group named by its label, so a screen reader says
the name as the focus enters it. The label is never a heading. A menu
with no section draws one list, as before.

## The canvas on a wide screen

In a frame with a bar, the canvas sits right under the bar, as
[the canvas under the bar](./design-system/admin-bar.md#the-canvas-under-the-bar)
says. In a frame with no bar, the canvas is a panel with a margin
around it, the way the WordPress Site Editor frames its canvas.
[The canvas](./design-system/layout.md#the-canvas) gives the size of
that margin and when the canvas leaves it out.

## What happens on a small screen

As the screen gets narrower, the frame changes at two of the widths
[Breakpoints](./design-system/layout.md#breakpoints) lists. Below
`EDGE_BREAKPOINT` these things happen together:

- The bar takes its phone shape, as
  [on a phone](./design-system/admin-bar.md#on-a-phone) says. A frame
  with a sidebar and no bar shows a top bar instead, like the
  WordPress admin bar on a phone.
- The sidebar goes away. Menu, in the bar or in the top bar, opens the
  same menu in a drawer, headed by the name of your app.
- The title box gives way to the page header. The screen's trail, its
  title and its actions show at the top of the page.
- The canvas stretches to the screen edges, with no margin and no
  rounded corners, the way a WordPress admin page meets a small
  screen.

Below `DENSE_BREAKPOINT` the canvas also uses tighter padding.

[The frame](./design-system/layout.md#the-frame) gives the sizes of
the top bar and the drawer, and
[the canvas](./design-system/layout.md#the-canvas) gives its padding.

The drawer looks like the phone sidebar of WordPress's new admin and
dims the page under it. It slides in from the start edge and back
out, on a timing of its own, as
[the drawer](./design-system/frame.md#the-drawer) gives. It closes
when the reader opens another page. It stays open when a sub menu
opens or Back closes one, so the reader can pick a row in it. On a
phone a sub menu shows at once inside it, with no slide.

Neither the bar nor the top bar shows the name of your app beside
Menu, since the drawer opens with that name. `menuLabel` on
`Frame.Sidebar` names Menu, the menu button, and its tooltip, at every
width. It defaults to "Menu", the word of WordPress's new admin and of
its admin bar on a phone.

The widths are exported, so your own rules can change at the same
points as the frame and as WordPress.
[Breakpoints](./design-system/layout.md#breakpoints) lists each one
and what changes below it. `useMediaQuery` answers any media query
and re-renders your component when the answer changes:

```tsx
const small = useMediaQuery(SMALL_VIEWPORT)
const sheet = useMediaQuery(`(max-width: ${SHEET_BREAKPOINT - 1}px)`)
```

## godmin's own words

The frame, the bar, the sidebar and `Page` draw a few words of their
own: "Back", "Admin", "Menu", "Close navigation panel", "New",
"Notifications", "You’re all caught up.", "Account", "Breadcrumbs",
and the section labels "Content", "Design" and "Manage". "Close
navigation panel" names a close button at the end of the drawer, which
only a screen reader meets. "Breadcrumbs" names the trail that holds
each `Page` title, which a screen reader meets as a navigation.
`ListNoResults` draws two more: "No results found" and the line under
it, "Try adjusting your search or filters to find what you're looking
for." The tab title puts the
screen title and the app name together as `%1$s ‹ %2$s`, and the not
found screen of `routerDefaults()` says "Route not found" with the
line "The page you're looking for does not exist". A dialog whose
write ran past its time limit says WordPress's words, "Could not get
a valid response from the server.", or "Unable to connect. Please
check your Internet connection." while the browser is offline.
`CopyButton` is named "Copy". After a copy, a screen reader hears
"Copied to clipboard", or "Couldn't copy to clipboard." when the copy
fails. `FileRow` shows "Download" in the tooltip of its Download link
and names the link `Download “%s”`, with the file name in place of
`%s`. It writes the size line as `%1$s, %2$s`, the size then the
type. `ConditionNoticeView` names the kind of a notice to a screen
reader as "Error notice", "Warning notice", "Information notice" or
"Notice". godmin translates them in the WordPress `default` text domain, as the design system
does. The Spanish and French catalogues that `defaultDomainCatalogFor`
returns hold them, so load it as
[the list chrome](./lists.md#the-list-chrome-in-spanish) shows.

## Coloring the regions

`chromeColor` sets the theme color of the frame, and `canvasColor`
the one of the canvas. Each accepts the same color values as the
design system theme provider. Pass neither and the frame takes
godmin's defaults.
[The three seeds](./design-system/color.md#the-three-seeds) gives
them, and
[which token paints each part](./design-system/color.md#which-token-paints-each-part)
gives the token each region paints with.

The theme provider works out every grey from the background you
give it. With the default chrome color, the bar and the sidebar come
out `#1f2325`, one step from the WordPress admin bar, `#1d2327`.

With the default canvas color, the canvas comes out `#fcfcfc`, the
seed itself, like a screen of the new WordPress admin, with the exact
WordPress greys, row lines `#f0f0f0` and muted text `#6e6e6e`. A
white canvas `background` moves every grey a step lighter.

Dialogs, drawers, menus, popovers, selects and tooltips you open
inside the frame do not take these colors. They use the `AdminRoot`
color instead, and so do the menus and the panel the bar opens. The
navigation drawer is an exception and keeps `chromeColor`. So do the
tooltips of Menu, New and Notifications, which paint in the chrome
surface and text colors. A tooltip inside the canvas takes the
`AdminRoot` color.

## Two canvas modes

`Frame.Canvas` takes `canvas`, typed as `CanvasMode`, with two
values:

- `padded`, the default, gives your screen comfortable padding.
- `bleed` removes it, for a screen that manages its own edges, such
  as a full-height table or a two-pane chat view.

There is no full canvas mode, as
[no full canvas](./design-system/frame.md#no-full-canvas) says.

## Notices for the whole application

`Frame.Canvas` takes `notices`, for messages that belong to the whole
application rather than to one screen, such as "a new version is
available". They are drawn in a band above your screen:

```tsx
<Frame.Canvas canvas={mode} notices={updateWaits && <UpdateNotice />}>
	<YourScreen />
</Frame.Canvas>
```

- On a `padded` canvas the notices sit 12px apart and line up with
  the page's text at every width.
- On a `bleed` canvas they run edge to edge as square strips, the way
  the WordPress editors draw theirs.
- When `notices` renders nothing, there is no band at all.

Draw each notice with the design system's `Notice`. The band only
places them. A screen reader hears a new notice only when you
announce it, as the `Notice` documentation explains.

## Routes and the frame

`Frame.Root` takes `location` as a plain string. When the string
changes, it closes the drawer, unless a sub menu move made the
change. That is enough: click any link, the address changes, the
drawer closes. It works for links a plugin added too, because nothing
has to be registered. This is also why the main entry point imports
no router.

Two more props of `Frame.Root` tell the reader where they are:

- `shownPath` is the path the router has finished showing, once the
  new screen has been drawn. When it changes, the frame speaks the
  title of the new screen, as
  [what a screen reader hears when the screen changes](./design-system/frame.md#what-a-screen-reader-hears-when-the-screen-changes)
  says. Without it the frame speaks nothing.
- `appName` is the name of your app. It heads the sidebar and the
  drawer, as [the sidebar](#the-sidebar) says. The frame also sets the
  browser tab title to the screen title and that name, as
  [the tab title](./design-system/frame.md#the-tab-title) says.
  Without it the frame leaves the tab title alone.

The title the frame speaks is the same title the bar's title box
shows on a wide screen, except on the not found screen, which claims
no box. It also names the screen region, the canvas, which a screen
reader lists among the
[landmarks](./design-system/accessibility.md#landmarks-and-names).

The frame compares the path of `location` with `shownPath`. While the
two differ, the reader is still on the way to the next screen, so the
first load does not end then.

With TanStack Router, `@gopherium/godmin/router` gives you the strings
and lets each route declare the canvas it wants:

```tsx
createRoute({ getParentRoute: () => rootRoute, path: 'threads/$id', staticData: { canvas: 'bleed' } })
```

Read them back with three hooks:

```tsx
const mode = useCanvas()            // hand this to Frame.Canvas
const pathname = useFrameLocation() // hand this to Frame.Root
const shownPath = useShownPath()    // hand this to Frame.Root
```

When routes nest, the deepest match that declares a canvas wins,
and a route that declares nothing inherits from the routes above
it. So a section can declare `bleed` once and every screen inside
it gets it, and one child can still declare `padded` to opt back
out. Only when no matched route declares anything does `useCanvas`
fall back to `padded`.

`useFrameLocation` answers the path followed by the search, so the
drawer also closes when only the search changes. `useShownPath`
answers the path alone, so no title is spoken then.

`routerDefaults()` returns the options WordPress's new admin gives
the same router. Spread them into `createRouter`:

```tsx
const router = createRouter({ routeTree, ...routerDefaults() })
```

A page then starts to load when the pointer rests on its link or the
keyboard reaches it.
[Moving between pages](./design-system/loading.md#moving-between-pages)
says what the reader sees while it loads.

The page also crossfades from one screen to the next, as
[the crossfade between screens](./design-system/frame.md#the-crossfade-between-screens)
says. Nothing fades on the first load, on a move that changes only
the search or the hash, or when the reader asks for reduced motion.
The address changes `useListView` makes, such as a search, a sort or
a new page of the list, never fade either.

An address no route serves then shows `RouteNotFound`, the not found
screen of WordPress's new admin. Its title, "Route not found", is an
`h1` in a header band, over the line "The page you're looking for
does not exist". It shows in the canvas, inside the frame, and claims
no title box, as
[the not found screen](./design-system/frame.md#the-not-found-screen)
says. A route's own `notFoundComponent` still wins.

Draw your frame in the root route. The not found screen then shows
inside it, also when a page's `beforeLoad` or `loader` throws
`notFound()`. When a route under the root draws the frame instead:

- At an address no route serves, the screen can show without the
  frame, since TanStack Router draws it in the root route.
- When a page throws `notFound()`, the screen shows inside the frame,
  as long as neither that route nor a route above it has a
  `notFoundComponent`. TanStack Router draws such a component in place
  of the frame.

`RouteNotFound` comes from the main entry, so a screen can draw it in
its failure branch too. Never throw `notFound()` from the component of
a screen, since that takes the whole frame away. `RouteNotFound` takes
three props, each optional:

- `title` is the heading, "Route not found" when left out.
- `children` sits under the band in place of the line.
- `backLink` is a link drawn under them, such as one back to the
  list, as a line of body text. There is none when left out. Pass
  the `Link` of `@wordpress/ui` drawing your router's link, so it
  takes WordPress's link colour.

A record that is missing or failed to load needs none of them. A
create that failed passes all three:

```tsx
import { Link as RouterLink } from '@tanstack/react-router'
import { Link } from '@wordpress/ui'
import { ErrorNotice, RouteNotFound } from '@gopherium/godmin'

if (draft.isError) {
	return (
		<RouteNotFound
			title="Add Post"
			backLink={<Link render={<RouterLink to="/posts" />}>View Posts</Link>}
		>
			<ErrorNotice>The draft could not be created.</ErrorNotice>
		</RouteNotFound>
	)
}
```

`@tanstack/react-router` is an optional peer dependency, any 1.x
release from 1.170.44, needed only for this entry point. The main entry point
never imports it, so an application on another router passes the
strings itself: in `location` the address it is moving to, and in
`shownPath` the path it shows once the new screen has drawn.
