// SPDX-License-Identifier: Apache-2.0

import {
	Link,
	Outlet,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
} from '@tanstack/react-router'

import { Frame } from '../src/frame.js'
import { Page } from '../src/page.js'
import { RouteNotFound } from '../src/route-not-found.js'
import { routerDefaults, useFrameLocation, useShownPath } from '../src/router.js'

/** The addresses a test may open the admin at. */
export type EditorAppPath = '/contacts' | '/contacts/missing' | '/editor'

/** Draws the frame of the admin, a bar and a sidebar with one row around its screen. */
function FramedLayout() {
	return (
		<Frame.Root location={useFrameLocation()} shownPath={useShownPath()} appName="Acme">
			<Frame.Bar />
			<Frame.Sidebar>
				<Link to="/contacts">All contacts</Link>
			</Frame.Sidebar>
			<Frame.Canvas>
				<Outlet />
			</Frame.Canvas>
		</Frame.Root>
	)
}

/** Draws the list of contacts, whose one link opens the editor. */
function ContactsScreen() {
	return (
		<Page title="Contacts">
			<Link to="/editor">Edit Maria Perez</Link>
		</Page>
	)
}

/** Draws the editor over the whole window, with a link back to the contacts. */
function EditorScreen() {
	return (
		<main>
			<h1>Edit contact</h1>
			<Link to="/contacts">Back to contacts</Link>
		</main>
	)
}

/**
 * Returns a router drawing an admin whose contacts sit in a frame and whose editor sits in none.
 * @param path - The address to start at.
 * @returns The router, not drawn yet.
 */
export function editorAppRouter(path: EditorAppPath) {
	const rootRoute = createRootRoute()
	const framedRoute = createRoute({ getParentRoute: () => rootRoute, id: 'framed', component: FramedLayout })
	const contactsRoute = createRoute({
		getParentRoute: () => framedRoute,
		path: '/contacts',
		component: ContactsScreen,
	})
	const missingContactRoute = createRoute({
		getParentRoute: () => framedRoute,
		path: '/contacts/missing',
		component: () => <RouteNotFound />,
	})
	const editorRoute = createRoute({ getParentRoute: () => rootRoute, path: '/editor', component: EditorScreen })
	return createRouter({
		routeTree: rootRoute.addChildren([framedRoute.addChildren([contactsRoute, missingContactRoute]), editorRoute]),
		history: createMemoryHistory({ initialEntries: [path] }),
		...routerDefaults(),
	})
}
