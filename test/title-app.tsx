// SPDX-License-Identifier: Apache-2.0

import {
	Navigate,
	Outlet,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	lazyRouteComponent,
	redirect,
	useParams,
} from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

import { Frame } from '../src/frame.js'
import { LoadingScreen } from '../src/loading.js'
import { Page, PageTitle } from '../src/page.js'
import { RouteNotFound } from '../src/route-not-found.js'
import { routerDefaults, useFrameLocation, useShownPath } from '../src/router.js'

/** How a record page lays out its LoadingScreen while its record loads. */
type RecordLayout = 'alone' | 'beside content' | 'beside an aside' | 'wrapped'

/** The module the code chunk of the later route hands over. */
export interface ScreenModule {
	/** Draws the screen of the route. */
	default: () => ReactNode
}

/** How the test admin is drawn. */
export interface TitleAppOptions {
	/** Whether the frame is given the path the router has shown, true when absent. */
	hasShownPath?: boolean
	/** Whether the frame is given the location the router moves to, true when absent. */
	hasLocation?: boolean
	/** The name the tab title ends with, none when absent. */
	appName?: string
	/** What the home address draws, a Page titled Dashboard when absent. */
	home?: 'page' | 'landing'
	/** What the tools loader waits for, nothing when absent. */
	tools?: Promise<void>
	/** What the code chunk of the later route waits for, nothing when absent. */
	laterChunk?: Promise<ScreenModule>
	/** What the bare screen waits for before its Page shows, nothing when absent. */
	lateTitleScreen?: Promise<void>
	/** What the landing waits for before it sends the reader to Contacts, nothing when absent. */
	landing?: Promise<void>
	/** What each record waits for, by its id, nothing for a record not named. */
	records?: Record<string, Promise<void>>
	/** How a record page lays out its LoadingScreen, alone when absent. */
	recordLayout?: RecordLayout
	/** Whether the frame draws a bar, whose box names the screen from 782px. */
	hasBar?: boolean
	/** What the conversation waits for before it knows its contact, nothing when absent. */
	thread?: Promise<void>
}

/** The name each record shows once it has loaded, by its id, any other id a record that is missing. */
const RECORD_NAMES: Record<string, string> = { c1: 'Maria Perez', c2: 'Second contact' }

/**
 * Tells whether a promise has settled.
 * @param promise - The promise, undefined for a screen that waits for nothing.
 * @returns Whether it has, at once when there is none.
 */
function useIsSettled(promise: Promise<unknown> | undefined): boolean {
	const [isSettled, setIsSettled] = useState(promise === undefined)
	useEffect(() => {
		let isMounted = true
		void promise?.then(() => {
			if (isMounted) {
				setIsSettled(true)
			}
		})
		return () => {
			isMounted = false
		}
	}, [promise])
	return isSettled
}

/**
 * Returns a screen that draws a page titled after it, with one line of content.
 * @param title - The title of the page.
 * @returns The screen.
 */
export function screenWithTitle(title: string) {
	return function TitledScreen() {
		return (
			<Page title={title}>
				<p>{title} content</p>
			</Page>
		)
	}
}

/** The Page the bare screen draws once it stops waiting. */
const LateTitlePage = screenWithTitle('Bare screen')

/**
 * Draws a record page while its record loads, in the layout a test asks for.
 * @param props - The layout.
 * @returns The page.
 */
export function LoadingRecord({ layout }: { layout: RecordLayout }) {
	const spinner = <LoadingScreen label="Loading contact" />
	if (layout === 'beside an aside') {
		return (
			<Page title="Contact" aside={<p>Details</p>}>
				{spinner}
			</Page>
		)
	}
	if (layout === 'beside content') {
		return (
			<Page title="Contact">
				<p>Notes</p>
				{spinner}
			</Page>
		)
	}
	return <Page title="Contact">{layout === 'wrapped' ? <div>{spinner}</div> : spinner}</Page>
}

/** Draws one record: the loading layout until its fetch ends, then a page named after it or the not found screen. */
function RecordPage({ id, promise, layout }: { id: string; promise?: Promise<void>; layout: RecordLayout }) {
	if (!useIsSettled(promise)) {
		return <LoadingRecord layout={layout} />
	}
	if (!Object.hasOwn(RECORD_NAMES, id)) {
		return <RouteNotFound />
	}
	return (
		<Page title={RECORD_NAMES[id]}>
			<p>184467235</p>
		</Page>
	)
}

/**
 * Returns the router of the test admin: a frame given the router's hooks, around every screen a case needs.
 * @param path - The address to start at.
 * @param options - How the admin is drawn.
 * @returns The router, not drawn yet.
 */
export function titleAppRouter(path: string, options: TitleAppOptions = {}) {
	const {
		hasShownPath = true,
		hasLocation = true,
		appName,
		home = 'page',
		records = {},
		recordLayout = 'alone',
	} = options
	function Layout() {
		const shownPath = useShownPath()
		const frameLocation = useFrameLocation()
		return (
			<Frame.Root
				shownPath={hasShownPath ? shownPath : undefined}
				location={hasLocation ? frameLocation : undefined}
				appName={appName}
			>
				{options.hasBar === true ? <Frame.Bar /> : null}
				<Frame.Canvas>
					<Outlet />
				</Frame.Canvas>
			</Frame.Root>
		)
	}
	function Landing() {
		return useIsSettled(options.landing) ? <Navigate to="/contacts" replace /> : <LoadingScreen label="Loading" />
	}
	function LateTitleScreen() {
		return useIsSettled(options.lateTitleScreen) ? <LateTitlePage /> : <LoadingScreen label="Loading" />
	}
	function Thread() {
		const isContactKnown = useIsSettled(options.thread)
		return (
			<div>
				<PageTitle isRecordLoading={!isContactKnown}>{isContactKnown ? 'Maria Perez' : 'Conversation'}</PageTitle>
				<p>Messages</p>
			</div>
		)
	}
	function Record() {
		const { contactId } = useParams({ strict: false }) as { contactId: string }
		return <RecordPage key={contactId} id={contactId} promise={records[contactId]} layout={recordLayout} />
	}
	const rootRoute = createRootRoute({ component: Layout })
	const childRoute = (childPath: string, component: () => ReactNode) =>
		createRoute({ getParentRoute: () => rootRoute, path: childPath, component })
	const laterChunk = options.laterChunk ?? Promise.resolve({ default: screenWithTitle('Later') })
	const section = createRoute({
		getParentRoute: () => rootRoute,
		path: '/section',
		component: () => (
			<Page title="Section">
				<Outlet />
			</Page>
		),
	})
	const routes = [
		childRoute('/', home === 'page' ? screenWithTitle('Dashboard') : Landing),
		childRoute('/landing', Landing),
		childRoute('/gate', () => <Navigate to="/" replace />),
		childRoute('/contacts', screenWithTitle('Contacts')),
		childRoute('/people', screenWithTitle('Contacts')),
		childRoute('/settings', screenWithTitle('Settings')),
		childRoute('/untitled', screenWithTitle('')),
		childRoute('/spaces', screenWithTitle('  ')),
		childRoute('/bare', LateTitleScreen),
		childRoute('/plain', () => <p>Plain screen</p>),
		childRoute('/thread', Thread),
		childRoute('/nested', () => (
			<Page title="Settings">
				<Page title="General">
					<p>Fields</p>
				</Page>
			</Page>
		)),
		section.addChildren([
			createRoute({ getParentRoute: () => section, path: 'one', component: screenWithTitle('One') }),
			createRoute({ getParentRoute: () => section, path: 'two', component: LateTitleScreen }),
		]),
		childRoute('/contacts/$contactId', Record),
		createRoute({
			getParentRoute: () => rootRoute,
			path: '/tools',
			loader: () => options.tools,
			component: screenWithTitle('Tools'),
		}),
		createRoute({ getParentRoute: () => rootRoute, path: '/later', component: lazyRouteComponent(() => laterChunk) }),
		createRoute({
			getParentRoute: () => rootRoute,
			path: '/old',
			beforeLoad: () => {
				throw redirect({ to: '/settings' })
			},
		}),
	]
	return createRouter({
		routeTree: rootRoute.addChildren(routes),
		history: createMemoryHistory({ initialEntries: [path] }),
		...routerDefaults(),
	})
}
