// SPDX-License-Identifier: Apache-2.0

import {
	Link,
	Outlet,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
} from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

import { Frame } from '../src/frame.js'
import { LoadingScreen } from '../src/loading.js'
import { Page } from '../src/page.js'
import { RouteNotFound } from '../src/route-not-found.js'
import { routerDefaults, useFrameLocation, useShownPath } from '../src/router.js'

/** The addresses a test may open the admin at. */
export type EditorAppPath = '/contacts' | '/contacts/missing' | '/editor' | '/drafts/missing'

/** How long in milliseconds a draft loads. */
const DRAFT_LOAD_TIME = 100

/** Draws the frame of the admin, a bar and a sidebar with one row around its screen. */
function AdminFrame({ children }: { children: ReactNode }) {
	return (
		<Frame.Root location={useFrameLocation()} shownPath={useShownPath()} appName="Acme">
			<Frame.Bar />
			<Frame.Sidebar>
				<Link to="/contacts">All contacts</Link>
			</Frame.Sidebar>
			<Frame.Canvas>{children}</Frame.Canvas>
		</Frame.Root>
	)
}

/** Draws the screen of a route inside the frame. */
function FramedLayout() {
	return (
		<AdminFrame>
			<Outlet />
		</AdminFrame>
	)
}

/** Draws the list of contacts, with a link to the editor, to a locked draft and to a missing one. */
function ContactsScreen() {
	return (
		<Page title="Contacts">
			<Link to="/editor">Edit Maria Perez</Link>
			<Link to="/drafts/locked">Open the locked draft</Link>
			<Link to="/drafts/missing">Open the missing draft</Link>
		</Page>
	)
}

/** Draws a LoadingScreen with no frame until the draft has loaded, then the frame around the draft. */
function DraftScreen({ children }: { children: ReactNode }) {
	const [isLoaded, setIsLoaded] = useState(false)
	useEffect(() => {
		const timer = setTimeout(() => setIsLoaded(true), DRAFT_LOAD_TIME)
		return () => clearTimeout(timer)
	}, [])
	return isLoaded ? <AdminFrame>{children}</AdminFrame> : <LoadingScreen label="Loading draft" />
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
 * Returns a router drawing an admin whose contacts sit in a frame, whose editor sits in none and whose drafts load
 * with no frame before they draw their own.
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
	const lockedDraftRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/drafts/locked',
		component: () => (
			<DraftScreen>
				<Page title="Locked draft">
					<Link to="/contacts">Back to contacts</Link>
				</Page>
			</DraftScreen>
		),
	})
	const missingDraftRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/drafts/missing',
		component: () => (
			<DraftScreen>
				<RouteNotFound />
			</DraftScreen>
		),
	})
	return createRouter({
		routeTree: rootRoute.addChildren([
			framedRoute.addChildren([contactsRoute, missingContactRoute]),
			editorRoute,
			lockedDraftRoute,
			missingDraftRoute,
		]),
		history: createMemoryHistory({ initialEntries: [path] }),
		...routerDefaults(),
	})
}
