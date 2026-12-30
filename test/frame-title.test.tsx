// SPDX-License-Identifier: Apache-2.0

import {
	Navigate,
	Outlet,
	RouterProvider,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	lazyRouteComponent,
	redirect,
	useParams,
} from '@tanstack/react-router'
import { act, screen, waitFor } from '@testing-library/react'
import { speak } from '@wordpress/a11y'
import { resetLocaleData, setLocaleData } from '@wordpress/i18n'
import { StrictMode, useEffect, useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { Frame } from '../src/frame.js'
import { LoadingScreen } from '../src/loading.js'
import { Page, PageTitle } from '../src/page.js'
import { RouteNotFound } from '../src/route-not-found.js'
import { routerDefaults, useFrameLocation, useShownPath } from '../src/router.js'
import { TITLE_WAIT } from '../src/screen-title.js'
import { getAnnouncement, installTestEnvironment, renderAdmin, setViewport } from '../src/testing.js'
import type { Politeness } from '../src/testing.js'

installTestEnvironment()

/** How a record page lays out its LoadingScreen while its record loads. */
type RecordLayout = 'alone' | 'beside content' | 'beside an aside' | 'wrapped'

/** The module the code chunk of the later route hands over. */
interface Chunk {
	default: () => ReactNode
}

/** How the test admin is drawn. */
interface TitleAppOptions {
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
	laterChunk?: Promise<Chunk>
	/** What the bare screen waits for before its Page shows, nothing when absent. */
	lateTitleScreen?: Promise<void>
	/** What the landing waits for before it sends the reader to Contacts, nothing when absent. */
	landing?: Promise<void>
	/** What each record waits for, by its id, nothing for a record not named. */
	records?: Record<string, Promise<void>>
	/** How a record page lays out its LoadingScreen, alone when absent. */
	recordLayout?: RecordLayout
	/** Whether the router draws under StrictMode. */
	strict?: boolean
	/** Whether the frame draws a bar, whose box names the screen from 782px. */
	hasBar?: boolean
	/** What the conversation waits for before it knows its contact, nothing when absent. */
	thread?: Promise<void>
}

/** The name each record shows once it has loaded, by its id, any other id a record that is missing. */
const RECORD_NAMES: Record<string, string> = { c1: 'Maria Perez', c2: 'Second contact' }

/** The watchers of the assertive region the tests start, stopped after each test. */
const watchers: MutationObserver[] = []

afterEach(() => {
	watchers.splice(0).forEach((watcher) => watcher.disconnect())
	resetLocaleData()
	vi.useRealTimers()
	vi.unstubAllGlobals()
	document.title = ''
})

/** Returns a promise and the function that settles it. */
function deferredPromise<T = void>(): { promise: Promise<T>; resolve: (value: T) => void } {
	let resolve: (value: T) => void = () => {}
	const promise = new Promise<T>((done) => {
		resolve = done
	})
	return { promise, resolve }
}

/** Tells whether a promise has settled, at once when there is none. */
function useSettled(promise: Promise<unknown> | undefined): boolean {
	const [settled, setSettled] = useState(promise === undefined)
	useEffect(() => {
		let live = true
		void promise?.then(() => {
			if (live) {
				setSettled(true)
			}
		})
		return () => {
			live = false
		}
	}, [promise])
	return settled
}

/** Draws a page titled after a screen, with one line of content. */
function screenWithTitle(title: string) {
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

/** Draws a record page while its record loads, in the layout a test asks for. */
function LoadingRecord({ layout }: { layout: RecordLayout }) {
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
	if (!useSettled(promise)) {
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

/** Returns the router of the test admin: a frame given the router's hooks, around every screen a case needs. */
function titleAppRouter(path: string, options: TitleAppOptions = {}) {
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
		return useSettled(options.landing) ? <Navigate to="/contacts" replace /> : <LoadingScreen label="Loading" />
	}
	function LateTitleScreen() {
		return useSettled(options.lateTitleScreen) ? <LateTitlePage /> : <LoadingScreen label="Loading" />
	}
	function Thread() {
		const isContactKnown = useSettled(options.thread)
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

/** Draws the test admin at an address, waits for its canvas, and returns its router. */
async function renderTitleApp(path: string, options: TitleAppOptions = {}) {
	const router = titleAppRouter(path, options)
	const app = <RouterProvider router={router} />
	renderAdmin(options.strict === true ? <StrictMode>{app}</StrictMode> : app)
	await waitFor(() => expect(document.querySelector('.godmin-layout__canvas')).not.toBeNull())
	await waitForAnimationFrames()
	return router
}

/** Draws the test admin until the reader logs out, then the sign-in page in its place. */
function AdminUntilLogOut({
	router,
	signInPage,
}: {
	router: ReturnType<typeof titleAppRouter>
	signInPage: ReactNode
}) {
	const [isSignedIn, setIsSignedIn] = useState(true)
	if (!isSignedIn) {
		return signInPage
	}
	return (
		<>
			<button onClick={() => setIsSignedIn(false)}>Log out</button>
			<RouterProvider router={router} />
		</>
	)
}

/** Draws a sign-in page that sets its own tab title in an effect. */
function SignInPageTitledInEffect() {
	useEffect(() => {
		document.title = 'Log in to Acme'
	}, [])
	return <h1>Log in</h1>
}

/** Draws a sign-in page that sets its own tab title in a layout effect. */
function SignInPageTitledInLayoutEffect() {
	useLayoutEffect(() => {
		document.title = 'Log in to Acme'
	}, [])
	return <h1>Log in</h1>
}

/** Draws a sign-in page that speaks a message in a layout effect. */
function SignInPageThatSpeaks() {
	useLayoutEffect(() => {
		speak('You are logged out', 'assertive')
	}, [])
	return <h1>Log in</h1>
}

/** Draws a sign-in page that sets its own tab title through a title element, which leaves on a press. */
function SignInPageWithTitleElement() {
	const [hasTitleElement, setHasTitleElement] = useState(true)
	return (
		<>
			{hasTitleElement ? <title>Log in to Acme</title> : null}
			<h1>Log in</h1>
			<button onClick={() => setHasTitleElement(false)}>Forgot password</button>
		</>
	)
}

/** Starts recording every message spoken assertively, and returns the reader of what was spoken so far. */
function recordAssertiveMessages(): () => string[] {
	const region = document.getElementById('a11y-speak-assertive') as HTMLElement
	const messages: string[] = []
	const collectMessages = (records: MutationRecord[]) => {
		for (const record of records) {
			record.addedNodes.forEach((node) => messages.push((node.textContent ?? '').trim()))
		}
	}
	const watcher = new MutationObserver(collectMessages)
	watcher.observe(region, { childList: true })
	watchers.push(watcher)
	return () => {
		collectMessages(watcher.takeRecords())
		return [...messages]
	}
}

/** Waits for some rendering updates, more than a title owed now needs to be spoken. */
async function waitForAnimationFrames(count = 4): Promise<void> {
	await act(async () => {
		for (let frame = 0; frame < count; frame += 1) {
			await new Promise((done) => requestAnimationFrame(done))
		}
	})
}

/** Moves the router to an address and waits until the move has shown its screen and a title could be spoken. */
async function moveTo(router: ReturnType<typeof titleAppRouter>, to: string, more: object = {}): Promise<void> {
	await act(() => router.navigate({ to, ...more }))
	await waitForAnimationFrames()
}

/** Starts a move the router may hold, without waiting for it. */
async function startMove(router: ReturnType<typeof titleAppRouter>, to: string): Promise<void> {
	await act(async () => {
		void router.navigate({ to })
	})
	await waitForAnimationFrames()
}

test('speaks the title of the Page a new path shows, once, assertive', async () => {
	const router = await renderTitleApp('/contacts')
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/settings')

	expect(assertiveMessages()).toEqual(['Settings'])
	expect(getAnnouncement('assertive').trim()).toBe('Settings')
	expect(getAnnouncement('polite')).toBe('')
})

test.each([false, true])('keeps the first path silent, StrictMode %s', async (isStrictMode) => {
	const assertiveMessages = recordAssertiveMessages()

	await renderTitleApp('/contacts', { strict: isStrictMode })

	expect(assertiveMessages()).toEqual([])
	expect(screen.getByRole('heading', { name: 'Contacts' })).not.toBeNull()
})

test.each([
	{ start: 'on a search address', path: '/contacts?search=maria' },
	{ start: 'through a redirect before load', path: '/old' },
	{ start: 'on a record', path: '/contacts/c1' },
])('keeps a first load $start silent', async ({ path }) => {
	const assertiveMessages = recordAssertiveMessages()

	await renderTitleApp(path)

	expect(assertiveMessages()).toEqual([])
})

test('keeps a first load silent while its loader holds and once it is released', async () => {
	const tools = deferredPromise()
	const assertiveMessages = recordAssertiveMessages()
	const router = titleAppRouter('/tools', { tools: tools.promise })
	renderAdmin(<RouterProvider router={router} />)
	await waitForAnimationFrames()

	await act(async () => {
		tools.resolve()
	})
	await screen.findByRole('heading', { name: 'Tools' })
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual([])
})

test.each([false, true])(
	'keeps a first load silent through a landing that shows a bare LoadingScreen, then replaces itself, StrictMode %s',
	async (isStrictMode) => {
		const landing = deferredPromise()
		const assertiveMessages = recordAssertiveMessages()
		const router = await renderTitleApp('/landing', { landing: landing.promise, strict: isStrictMode })

		await act(async () => {
			landing.resolve()
		})
		await screen.findByRole('heading', { name: 'Contacts' })
		await waitForAnimationFrames()

		expect(router.state.location.pathname).toBe('/contacts')
		expect(assertiveMessages()).toEqual([])
	},
)

test('keeps a first load silent through a gate that sends the reader home to a page', async () => {
	const assertiveMessages = recordAssertiveMessages()

	await renderTitleApp('/gate', { strict: true })
	await screen.findByRole('heading', { name: 'Dashboard' })
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual([])
})

test('keeps a first load silent through a gate that sends the reader home to a landing', async () => {
	const landing = deferredPromise()
	const assertiveMessages = recordAssertiveMessages()
	const router = await renderTitleApp('/gate', { home: 'landing', landing: landing.promise, strict: true })
	expect(router.state.location.pathname).toBe('/')

	await act(async () => {
		landing.resolve()
	})
	await screen.findByRole('heading', { name: 'Contacts' })
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual([])
})

test('ends the first load once no move is in flight, so the move after a landing speaks', async () => {
	const landing = deferredPromise()
	const router = await renderTitleApp('/landing', { landing: landing.promise })
	await act(async () => {
		landing.resolve()
	})
	await screen.findByRole('heading', { name: 'Contacts' })
	await waitForAnimationFrames()
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/settings')

	expect(assertiveMessages()).toEqual(['Settings'])
})

test('keeps a move the reader makes before any title shows silent, and speaks the move after it', async () => {
	const lateTitleDeferred = deferredPromise()
	const router = await renderTitleApp('/bare', { lateTitleScreen: lateTitleDeferred.promise })
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/contacts')
	expect(assertiveMessages()).toEqual([])
	await moveTo(router, '/settings')

	expect(assertiveMessages()).toEqual(['Settings'])
})

test('speaks the target once on a later move through the landing', async () => {
	const router = await renderTitleApp('/settings')
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/landing')
	await screen.findByRole('heading', { name: 'Contacts' })
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual(['Contacts'])
})

test('speaks the home title once on a later move through a gate', async () => {
	const router = await renderTitleApp('/settings')
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/gate')
	await screen.findByRole('heading', { name: 'Dashboard' })
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual(['Dashboard'])
})

test.each([
	{ change: 'the search', navigateOptions: { search: { search: 'maria' } } },
	{ change: 'the page of the list', navigateOptions: { search: { page: 2 } } },
	{ change: 'the hash', navigateOptions: { hash: 'notes' } },
	{ change: 'nothing', navigateOptions: {} },
])('keeps a move that changes $change on the same path silent', async ({ navigateOptions }) => {
	const router = await renderTitleApp('/contacts')
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/contacts', navigateOptions)

	expect(assertiveMessages()).toEqual([])
})

test('keeps a held loader silent until its release, then speaks its title once', async () => {
	const tools = deferredPromise()
	const router = await renderTitleApp('/contacts', { tools: tools.promise })
	const assertiveMessages = recordAssertiveMessages()

	await startMove(router, '/tools')
	expect(router.state.location.pathname).toBe('/tools')
	expect(assertiveMessages()).toEqual([])
	await act(async () => {
		tools.resolve()
	})
	await screen.findByRole('heading', { name: 'Tools' })
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual(['Tools'])
})

test('keeps a held code chunk silent until it loads, then speaks its title once', async () => {
	const chunk = deferredPromise<Chunk>()
	const router = await renderTitleApp('/contacts', { laterChunk: chunk.promise })
	const assertiveMessages = recordAssertiveMessages()

	await startMove(router, '/later')
	expect(assertiveMessages()).toEqual([])
	await act(async () => {
		chunk.resolve({ default: screenWithTitle('Later') })
	})
	await screen.findByRole('heading', { name: 'Later' })
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual(['Later'])
})

test('speaks only the screen the reader went to when they leave a held move', async () => {
	const tools = deferredPromise()
	const router = await renderTitleApp('/contacts', { tools: tools.promise })
	const assertiveMessages = recordAssertiveMessages()

	await startMove(router, '/tools')
	await moveTo(router, '/settings')
	await act(async () => {
		tools.resolve()
	})
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual(['Settings'])
})

test('speaks the same title twice for two paths that share it', async () => {
	const router = await renderTitleApp('/settings')
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/contacts')
	await moveTo(router, '/people')

	expect(assertiveMessages()).toEqual(['Contacts', 'Contacts'])
})

test('keeps a screen with no Page silent, as the Page it left withdrew its title, until a Page mounts', async () => {
	const lateTitleDeferred = deferredPromise()
	const router = await renderTitleApp('/contacts', { lateTitleScreen: lateTitleDeferred.promise })
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/bare')
	expect(assertiveMessages()).toEqual([])
	await act(async () => {
		lateTitleDeferred.resolve()
	})
	await screen.findByRole('heading', { name: 'Bare screen' })
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual(['Bare screen'])
})

test('keeps a screen that never draws a Page silent', async () => {
	const router = await renderTitleApp('/contacts')
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/plain')

	expect(assertiveMessages()).toEqual([])
})

test('speaks the title of the deepest of two nested Pages', async () => {
	const router = await renderTitleApp('/contacts')
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/nested')

	expect(assertiveMessages()).toEqual(['General'])
})

test('speaks the Page around a screen that shows a bare LoadingScreen, and not the Page it draws later', async () => {
	const lateTitleDeferred = deferredPromise()
	const router = await renderTitleApp('/section/one', { lateTitleScreen: lateTitleDeferred.promise })
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/section/two')
	await act(async () => {
		lateTitleDeferred.resolve()
	})
	await screen.findByRole('heading', { name: 'Bare screen' })
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual(['Section'])
})

test('speaks the target of a redirect once', async () => {
	const router = await renderTitleApp('/contacts')
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/old')

	expect(router.state.location.pathname).toBe('/settings')
	expect(assertiveMessages()).toEqual(['Settings'])
})

test('speaks the new record on a move from one record to another', async () => {
	const router = await renderTitleApp('/contacts/c1')
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/contacts/$contactId', { params: { contactId: 'c2' } })

	expect(assertiveMessages()).toEqual(['Second contact'])
})

test('speaks Route not found for an address no route serves', async () => {
	const router = await renderTitleApp('/contacts', { appName: 'Acme' })
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/gone')

	expect(assertiveMessages()).toEqual(['Route not found'])
	expect(document.title).toBe('Route not found ‹ Acme')
})

test('speaks nothing in a frame given no shown path', async () => {
	const router = await renderTitleApp('/contacts', { hasShownPath: false })
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/settings')

	expect(assertiveMessages()).toEqual([])
})

test('ends the first load on the first title in a frame given no location, and speaks the next move', async () => {
	const router = await renderTitleApp('/contacts', { hasLocation: false })
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/settings')

	expect(assertiveMessages()).toEqual(['Settings'])
})

test('moves no focus when it speaks', async () => {
	const router = await renderTitleApp('/contacts')
	const assertiveMessages = recordAssertiveMessages()
	const button = document.createElement('button')
	document.body.append(button)
	button.focus()

	await moveTo(router, '/settings')

	expect(assertiveMessages()).toEqual(['Settings'])
	expect(document.activeElement).toBe(button)
	button.remove()
})

/** The animation frame callbacks a test runs by hand, by their id. */
const frames = new Map<number, FrameRequestCallback>()

/** Holds every animation frame until the test runs it by hand. */
function holdFrames(): void {
	let next = 0
	frames.clear()
	vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
		next += 1
		frames.set(next, callback)
		return next
	})
	vi.stubGlobal('cancelAnimationFrame', (id: number) => {
		frames.delete(id)
	})
}

/** Runs the frame callbacks due now, as one rendering update does. */
function runFrame(): void {
	const due = [...frames.values()]
	frames.clear()
	act(() => {
		due.forEach((callback) => callback(performance.now()))
	})
}

test('speaks two frames after the new screen shows, not one', async () => {
	const router = await renderTitleApp('/contacts')
	const assertiveMessages = recordAssertiveMessages()
	holdFrames()

	await act(() => router.navigate({ to: '/settings' }))
	runFrame()
	expect(assertiveMessages()).toEqual([])
	runFrame()

	expect(assertiveMessages()).toEqual(['Settings'])
})

test('speaks only the second of two screens that show less than two frames apart', async () => {
	const router = await renderTitleApp('/contacts')
	const assertiveMessages = recordAssertiveMessages()
	holdFrames()

	await act(() => router.navigate({ to: '/settings' }))
	runFrame()
	await act(() => router.navigate({ to: '/nested' }))
	runFrame()
	runFrame()

	expect(assertiveMessages()).toEqual(['General'])
})

test.each([
	{ path: '/settings', title: 'Settings' },
	{ path: '/gone', title: 'Route not found' },
])('keeps $title silent once a held move starts, until the reader comes back', async ({ path, title }) => {
	const router = await renderTitleApp('/contacts', { tools: new Promise(() => {}) })
	const assertiveMessages = recordAssertiveMessages()
	holdFrames()

	await act(() => router.navigate({ to: path }))
	runFrame()
	await act(async () => {
		void router.navigate({ to: '/tools' })
	})
	runFrame()
	runFrame()
	runFrame()
	expect(assertiveMessages()).toEqual([])
	await act(() => router.navigate({ to: path }))
	runFrame()
	runFrame()

	expect(assertiveMessages()).toEqual([title])
})

test('speaks both of two screens that show two frames apart, in order', async () => {
	const router = await renderTitleApp('/contacts')
	const assertiveMessages = recordAssertiveMessages()
	holdFrames()

	await act(() => router.navigate({ to: '/settings' }))
	runFrame()
	runFrame()
	await act(() => router.navigate({ to: '/nested' }))
	runFrame()
	runFrame()

	expect(assertiveMessages()).toEqual(['Settings', 'General'])
})

test('holds the title of a Page holding one LoadingScreen until its record loads, then speaks its name', async () => {
	const record = deferredPromise()
	const router = await renderTitleApp('/contacts', { records: { c1: record.promise } })
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/contacts/$contactId', { params: { contactId: 'c1' } })
	expect(screen.getByRole('heading', { name: 'Contact' })).not.toBeNull()
	expect(assertiveMessages()).toEqual([])
	await act(async () => {
		record.resolve()
	})
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual(['Maria Perez'])
})

test.each(['beside content', 'beside an aside', 'wrapped'] as const)(
	'speaks the placeholder at once for a LoadingScreen %s',
	async (recordLayout) => {
		const record = deferredPromise()
		const router = await renderTitleApp('/contacts', { records: { c1: record.promise }, recordLayout })
		const assertiveMessages = recordAssertiveMessages()

		await moveTo(router, '/contacts/$contactId', { params: { contactId: 'c1' } })

		expect(assertiveMessages()).toEqual(['Contact'])
	},
)

/** Node's own timer functions, taken before any test fakes the clock. */
const nodeSetTimeout = globalThis.setTimeout
const nodeClearTimeout = globalThis.clearTimeout

/** The time between two animation frames, as jsdom paces them. */
const FRAME_INTERVAL = 1000 / 60

/** Fakes the timeouts of the cap, and runs animation frames on Node's own clock instead of the faked one. */
function fakeCapClock(): void {
	vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
		nodeSetTimeout(() => callback(performance.now()), FRAME_INTERVAL),
	)
	vi.stubGlobal('cancelAnimationFrame', (frameTimer: ReturnType<typeof setTimeout>) => nodeClearTimeout(frameTimer))
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
}

/** The record a test moves to, and how its admin is drawn. */
interface LoadingRecordOptions extends TitleAppOptions {
	/** The id of the record, c1 when absent. */
	contactId?: string
}

/** Moves to a record whose fetch holds, with the clock of the cap faked, and returns what is spoken. */
async function moveToLoadingRecord(
	recordFetch: Promise<void>,
	{ contactId = 'c1', ...options }: LoadingRecordOptions = {},
) {
	const records = { c2: new Promise<void>(() => {}), [contactId]: recordFetch }
	const router = await renderTitleApp('/contacts', { ...options, records })
	const assertiveMessages = recordAssertiveMessages()
	fakeCapClock()
	await moveTo(router, '/contacts/$contactId', { params: { contactId } })
	return { router, assertiveMessages }
}

/** Moves the faked clock on, then waits for the frames a title owed then needs. */
async function advance(ms: number): Promise<void> {
	await act(() => vi.advanceTimersByTimeAsync(ms))
	await waitForAnimationFrames()
}

test('speaks the placeholder of a held record at the cap, not a millisecond before, never its name', async () => {
	const recordFetch = deferredPromise()
	const { assertiveMessages } = await moveToLoadingRecord(recordFetch.promise)

	await advance(TITLE_WAIT - 1)
	expect(assertiveMessages()).toEqual([])
	await advance(1)
	expect(assertiveMessages()).toEqual(['Contact'])
	await act(async () => {
		recordFetch.resolve()
	})
	await waitForAnimationFrames()

	expect(screen.getByRole('heading', { name: 'Maria Perez' })).not.toBeNull()
	expect(assertiveMessages()).toEqual(['Contact'])
})

test.each([
	{ moment: 'before the cap', wait: TITLE_WAIT - 1, messages: ['Route not found'] },
	{ moment: 'after the cap', wait: TITLE_WAIT, messages: ['Contact', 'Route not found'] },
])('speaks Route not found once for a record that turns out missing $moment', async ({ wait, messages }) => {
	const recordFetch = deferredPromise()
	const { assertiveMessages } = await moveToLoadingRecord(recordFetch.promise, { contactId: 'missing' })
	await advance(wait)

	await act(async () => {
		recordFetch.resolve()
	})
	await waitForAnimationFrames()
	await advance(TITLE_WAIT)

	expect(assertiveMessages()).toEqual(messages)
})

/** Draws a frame around a screen at a path the router has shown. */
function frameAround(shownPath: string, shownScreen: ReactNode) {
	return (
		<Frame.Root location={shownPath} shownPath={shownPath}>
			<Frame.Canvas>{shownScreen}</Frame.Canvas>
		</Frame.Root>
	)
}

test.each([
	{ placeholder: 'a Page holding one LoadingScreen', loadingRecord: <LoadingRecord layout="alone" /> },
	{ placeholder: 'a bare LoadingScreen', loadingRecord: <LoadingScreen label="Loading contact" /> },
])('speaks Route not found again for a record still missing after $placeholder', async ({ loadingRecord }) => {
	const { rerender } = renderAdmin(frameAround('/contacts', <Page title="Contacts">List</Page>))
	await waitForAnimationFrames()
	const assertiveMessages = recordAssertiveMessages()

	for (const shownScreen of [<RouteNotFound />, loadingRecord, <RouteNotFound />]) {
		rerender(frameAround('/contacts/c1', shownScreen))
		await waitForAnimationFrames()
	}

	expect(assertiveMessages()).toEqual(['Route not found', 'Route not found'])
})

test('speaks only the screen the reader went to when a record turns out missing during a held move', async () => {
	const recordFetch = deferredPromise()
	const toolsLoader = deferredPromise()
	const options = { contactId: 'missing', tools: toolsLoader.promise }
	const { router, assertiveMessages } = await moveToLoadingRecord(recordFetch.promise, options)
	await advance(TITLE_WAIT)
	await startMove(router, '/tools')

	await act(async () => {
		recordFetch.resolve()
	})
	await waitForAnimationFrames()
	expect(screen.getByRole('heading', { name: 'Route not found' })).not.toBeNull()
	expect(assertiveMessages()).toEqual(['Contact'])
	await act(async () => {
		toolsLoader.resolve()
	})
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual(['Contact', 'Tools'])
})

test('speaks only the screen the reader went to when the name of a record arrives during a held move', async () => {
	const recordFetch = deferredPromise()
	const toolsLoader = deferredPromise()
	const { router, assertiveMessages } = await moveToLoadingRecord(recordFetch.promise, { tools: toolsLoader.promise })
	await startMove(router, '/tools')

	await act(async () => {
		recordFetch.resolve()
	})
	await waitForAnimationFrames()
	expect(screen.getByRole('heading', { name: 'Maria Perez' })).not.toBeNull()
	expect(assertiveMessages()).toEqual([])
	await act(async () => {
		toolsLoader.resolve()
	})
	await waitForAnimationFrames()

	expect(assertiveMessages()).toEqual(['Tools'])
})

test('speaks Route not found once when the reader starts a move from it and comes back before it shows', async () => {
	const router = await renderTitleApp('/contacts', { tools: new Promise(() => {}) })
	const assertiveMessages = recordAssertiveMessages()
	await moveTo(router, '/gone')

	await startMove(router, '/tools')
	await moveTo(router, '/gone')

	expect(router.state.location.pathname).toBe('/gone')
	expect(assertiveMessages()).toEqual(['Route not found'])
})

test('holds the next record again after one that reached the cap', async () => {
	const { router, assertiveMessages } = await moveToLoadingRecord(new Promise(() => {}))
	await advance(TITLE_WAIT)

	await moveTo(router, '/contacts/$contactId', { params: { contactId: 'c2' } })
	expect(assertiveMessages()).toEqual(['Contact'])
	await advance(TITLE_WAIT - 1)
	expect(assertiveMessages()).toEqual(['Contact'])
	await advance(1)

	expect(assertiveMessages()).toEqual(['Contact', 'Contact'])
})

test('holds a record again when the reader comes back to it after it reached the cap', async () => {
	const { router, assertiveMessages } = await moveToLoadingRecord(new Promise(() => {}))
	await advance(TITLE_WAIT)
	await moveTo(router, '/contacts')
	expect(assertiveMessages()).toEqual(['Contact', 'Contacts'])

	await moveTo(router, '/contacts/$contactId', { params: { contactId: 'c1' } })
	expect(assertiveMessages()).toEqual(['Contact', 'Contacts'])
	await advance(TITLE_WAIT)

	expect(assertiveMessages()).toEqual(['Contact', 'Contacts', 'Contact'])
})

test('holds the tab title of a second record after one that reached the cap, given no shown path', async () => {
	const records = { c1: new Promise<void>(() => {}), c2: new Promise<void>(() => {}) }
	const router = await renderTitleApp('/contacts', { hasShownPath: false, appName: 'Acme', records })
	fakeCapClock()
	await moveTo(router, '/contacts/$contactId', { params: { contactId: 'c1' } })
	await advance(TITLE_WAIT)
	expect(document.title).toBe('Contact ‹ Acme')
	await moveTo(router, '/contacts')

	await moveTo(router, '/contacts/$contactId', { params: { contactId: 'c2' } })
	expect(document.title).toBe('Contacts ‹ Acme')
	await advance(TITLE_WAIT)

	expect(document.title).toBe('Contact ‹ Acme')
})

test('sets the tab title to the screen title and the app name on the first load and on each screen', async () => {
	const router = await renderTitleApp('/contacts', { appName: 'Acme' })
	expect(document.title).toBe('Contacts ‹ Acme')

	await moveTo(router, '/settings')

	expect(document.title).toBe('Settings ‹ Acme')
})

test('keeps the last tab title on a screen with no Page', async () => {
	const router = await renderTitleApp('/contacts', { appName: 'Acme' })

	await moveTo(router, '/plain')

	expect(document.title).toBe('Contacts ‹ Acme')
})

test('keeps the last tab title while a record waits, and sets the placeholder at the cap', async () => {
	const { router } = await moveToLoadingRecord(new Promise(() => {}), { appName: 'Acme' })
	expect(router.state.location.pathname).toBe('/contacts/c1')
	expect(document.title).toBe('Contacts ‹ Acme')

	await advance(TITLE_WAIT - 1)
	expect(document.title).toBe('Contacts ‹ Acme')
	await advance(1)

	expect(document.title).toBe('Contact ‹ Acme')
})

test('leaves the tab title alone in a frame given no app name', async () => {
	document.title = 'Static title'
	const router = await renderTitleApp('/contacts')

	await moveTo(router, '/settings')

	expect(document.title).toBe('Static title')
})

/** Presses the button of a name. */
function pressButton(name: string): void {
	act(() => screen.getByRole('button', { name }).click())
}

/** Draws the test admin with a button that logs the reader out, and waits for its first screen. */
async function renderAdminWithLogOut(
	router: ReturnType<typeof titleAppRouter>,
	signInPage: ReactNode,
): Promise<void> {
	renderAdmin(<AdminUntilLogOut router={router} signInPage={signInPage} />)
	await waitFor(() => expect(document.querySelector('.godmin-layout__canvas')).not.toBeNull())
	await waitForAnimationFrames()
}

/** Logs the reader out and waits for the sign-in page. */
async function logOut(): Promise<void> {
	pressButton('Log out')
	await screen.findByRole('heading', { name: 'Log in' })
}

/** Draws an address of the test admin, logs the reader out, and returns the tab title before and after. */
async function tabTitlesBeforeAndAfterLogOut(
	path: string,
	appName: string | undefined,
	signInPage: ReactNode,
): Promise<string[]> {
	document.title = 'Static title'
	await renderAdminWithLogOut(titleAppRouter(path, { appName }), signInPage)
	const tabTitleBeforeLogOut = document.title
	await logOut()
	return [tabTitleBeforeLogOut, document.title]
}

test('names the tab after the app alone once the reader logs out on a record', async () => {
	const tabTitles = await tabTitlesBeforeAndAfterLogOut('/contacts/c1', 'Acme', <h1>Log in</h1>)

	expect(tabTitles).toEqual(['Maria Perez ‹ Acme', 'Acme'])
})

test.each([
	{ source: 'an effect', signInPage: <SignInPageTitledInEffect /> },
	{ source: 'a layout effect', signInPage: <SignInPageTitledInLayoutEffect /> },
	{ source: 'a title element', signInPage: <SignInPageWithTitleElement /> },
])('keeps the tab title a sign-in page sets through $source once the reader logs out', async ({ signInPage }) => {
	const tabTitles = await tabTitlesBeforeAndAfterLogOut('/contacts/c1', 'Acme', signInPage)

	expect(tabTitles).toEqual(['Maria Perez ‹ Acme', 'Log in to Acme'])
})

test('names the tab after the app alone once the title element of a sign-in page leaves', async () => {
	await tabTitlesBeforeAndAfterLogOut('/contacts/c1', 'Acme', <SignInPageWithTitleElement />)

	pressButton('Forgot password')

	expect(document.title).toBe('Acme')
})

test.each([
	{ frame: 'given no app name', path: '/contacts/c1', appName: undefined },
	{ frame: 'whose screen reports no title', path: '/plain', appName: 'Acme' },
])('leaves the tab title alone once the reader logs out of a frame $frame', async ({ path, appName }) => {
	const tabTitles = await tabTitlesBeforeAndAfterLogOut(path, appName, <h1>Log in</h1>)

	expect(tabTitles).toEqual(['Static title', 'Static title'])
})

/** Returns the message in the live region of an urgency, and whether the heading before the regions is hidden. */
function liveRegionState(politeness: Politeness): { message: string; isHeadingHidden: boolean } {
	return {
		message: getAnnouncement(politeness),
		isHeadingHidden: document.getElementById('a11y-speak-intro-text')?.hasAttribute('hidden') === true,
	}
}

test.each([
	{ message: 'the last title', paths: ['/contacts', '/contacts/c1'], spokenText: 'Maria Perez' },
	{ message: 'a repeated title', paths: ['/contacts/c1', '/contacts', '/people'], spokenText: 'Contacts\u00a0' },
])('empties $message out of the live region once the reader logs out', async ({ paths, spokenText }) => {
	const router = titleAppRouter('/settings')
	await renderAdminWithLogOut(router, <h1>Log in</h1>)
	for (const path of paths) {
		await moveTo(router, path)
	}
	const regionStateBeforeLogOut = liveRegionState('assertive')

	await logOut()

	expect(regionStateBeforeLogOut).toEqual({ message: spokenText, isHeadingHidden: false })
	expect(liveRegionState('assertive')).toEqual({ message: '', isHeadingHidden: true })
})

test.each([
	{ title: 'an empty title', path: '/untitled' },
	{ title: 'a title of spaces', path: '/spaces' },
])('empties the live region and hides its heading on a screen with $title', async ({ path }) => {
	const router = titleAppRouter('/contacts')
	await renderAdminWithLogOut(router, <h1>Log in</h1>)
	await moveTo(router, '/contacts/c1')

	await moveTo(router, path)

	expect(liveRegionState('assertive')).toEqual({ message: '', isHeadingHidden: true })
	await logOut()
	expect(liveRegionState('assertive')).toEqual({ message: '', isHeadingHidden: true })
})

test.each(['assertive', 'polite'] as const)(
	'keeps an %s message spoken after the last title once the reader logs out',
	async (politeness) => {
		const router = titleAppRouter('/contacts')
		await renderAdminWithLogOut(router, <h1>Log in</h1>)
		await moveTo(router, '/contacts/c1')
		speak('Logging out', politeness)

		await logOut()

		expect(liveRegionState(politeness)).toEqual({ message: 'Logging out', isHeadingHidden: false })
	},
)

test('keeps the message a sign-in page speaks as it takes the place of the frame', async () => {
	const router = titleAppRouter('/contacts')
	await renderAdminWithLogOut(router, <SignInPageThatSpeaks />)
	await moveTo(router, '/contacts/c1')

	await logOut()

	expect(liveRegionState('assertive')).toEqual({ message: 'You are logged out', isHeadingHidden: false })
})

test.each([
	{ frame: 'that spoke no title', path: '/contacts', message: 'Contact saved' },
	{ frame: 'whose last title is empty', path: '/untitled', message: 'Contact moved to trash' },
])('keeps a toast message once the reader logs out of a frame $frame', async ({ path, message }) => {
	const router = titleAppRouter('/contacts')
	await renderAdminWithLogOut(router, <h1>Log in</h1>)
	await moveTo(router, path)
	speak(message)

	await logOut()

	expect(liveRegionState('polite')).toEqual({ message, isHeadingHidden: false })
})

test('sets the tab title to the screen title and the app name under StrictMode', async () => {
	await renderTitleApp('/contacts', { appName: 'Acme', strict: true })

	expect(document.title).toBe('Contacts ‹ Acme')
})

test('reads the tab title pattern from the reader language, so a right to left catalogue can turn it', async () => {
	setLocaleData({ '%1$s ‹ %2$s': ['%2$s › %1$s'] })

	await renderTitleApp('/contacts', { appName: 'Acme' })

	expect(document.title).toBe('Acme › Contacts')
})

/** Returns the title the box of the bar shows, undefined while no box is drawn. */
function boxTitle(): string | undefined {
	return document.querySelector('.godmin-bar__box .godmin-page__title')?.textContent ?? undefined
}

test('names the screen the same in the box, the tab and the speech on the first load and on a move', async () => {
	const router = await renderTitleApp('/contacts', { hasBar: true, appName: 'Acme' })
	const assertiveMessages = recordAssertiveMessages()
	const firstLoadTitles = [boxTitle(), document.title]

	await moveTo(router, '/settings')

	expect(firstLoadTitles).toEqual(['Contacts', 'Contacts ‹ Acme'])
	expect([boxTitle(), document.title, assertiveMessages()]).toEqual(['Settings', 'Settings ‹ Acme', ['Settings']])
})

test('names the inner of two nested Pages in the box and in the speech, the outer keeping its header', async () => {
	const router = await renderTitleApp('/contacts', { hasBar: true })
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/nested')

	expect(boxTitle()).toBe('General')
	expect(assertiveMessages()).toEqual(['General'])
	expect(document.querySelector('.godmin-page__header .godmin-page__title')?.textContent).toBe('Settings')
})

test('names the kind of a held record in the box at once, while the tab and the speech wait for its name', async () => {
	const record = deferredPromise()
	const router = await renderTitleApp('/contacts', { hasBar: true, appName: 'Acme', records: { c1: record.promise } })
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/contacts/$contactId', { params: { contactId: 'c1' } })
	const titlesBeforeResolve = [boxTitle(), document.title, assertiveMessages()]
	await act(async () => {
		record.resolve()
	})
	await waitForAnimationFrames()

	expect(titlesBeforeResolve).toEqual(['Contact', 'Contacts ‹ Acme', []])
	expect([boxTitle(), document.title, assertiveMessages()]).toEqual([
		'Maria Perez',
		'Maria Perez ‹ Acme',
		['Maria Perez'],
	])
})

test('names the kind of a held record in the box, the tab and the speech at the cap', async () => {
	const records = { c1: new Promise<void>(() => {}) }
	const router = await renderTitleApp('/contacts', { hasBar: true, appName: 'Acme', records })
	const assertiveMessages = recordAssertiveMessages()
	fakeCapClock()
	await moveTo(router, '/contacts/$contactId', { params: { contactId: 'c1' } })

	await advance(TITLE_WAIT)

	expect([boxTitle(), document.title, assertiveMessages()]).toEqual(['Contact', 'Contact ‹ Acme', ['Contact']])
})

test('empties the box on a screen with no Page, keeping the last tab title', async () => {
	const router = await renderTitleApp('/contacts', { hasBar: true, appName: 'Acme' })

	await moveTo(router, '/plain')

	expect(document.querySelector('.godmin-bar__middle')?.childNodes).toHaveLength(0)
	expect(document.title).toBe('Contacts ‹ Acme')
})

test('speaks nothing and keeps the tab title as the window crosses 782px both ways, then speaks a move', async () => {
	setViewport({ width: 1280 })
	const router = await renderTitleApp('/contacts', { hasBar: true, appName: 'Acme' })
	const assertiveMessages = recordAssertiveMessages()

	act(() => setViewport({ width: 781 }))
	await waitForAnimationFrames()
	const titlesAt781 = [boxTitle(), document.querySelector('.godmin-page__header .godmin-page__title')?.textContent]
	act(() => setViewport({ width: 782 }))
	await waitForAnimationFrames()
	const titlesAt782 = [boxTitle(), document.title, assertiveMessages()]
	await moveTo(router, '/settings')

	expect(titlesAt781).toEqual([undefined, 'Contacts'])
	expect(titlesAt782).toEqual(['Contacts', 'Contacts ‹ Acme', []])
	expect(assertiveMessages()).toEqual(['Settings'])
})

test('keeps the first load silent under StrictMode, drawing one h1, in the box', async () => {
	const assertiveMessages = recordAssertiveMessages()

	await renderTitleApp('/contacts', { hasBar: true, strict: true })

	const titles = screen.getAllByRole('heading', { level: 1 })
	expect(assertiveMessages()).toEqual([])
	expect(titles).toHaveLength(1)
	expect(titles[0].closest('.godmin-bar__box')).not.toBeNull()
})

test('holds the tab and the speech for a PageTitle that waits, its box showing its text at once', async () => {
	const thread = deferredPromise()
	const router = await renderTitleApp('/contacts', { hasBar: true, appName: 'Acme', thread: thread.promise })
	const assertiveMessages = recordAssertiveMessages()

	await moveTo(router, '/thread')
	const titlesBeforeResolve = [boxTitle(), document.title, assertiveMessages()]
	await act(async () => {
		thread.resolve()
	})
	await waitForAnimationFrames()

	expect(titlesBeforeResolve).toEqual(['Conversation', 'Contacts ‹ Acme', []])
	expect([boxTitle(), document.title, assertiveMessages()]).toEqual([
		'Maria Perez',
		'Maria Perez ‹ Acme',
		['Maria Perez'],
	])
})

test('speaks the words of a PageTitle that still waits at the cap', async () => {
	const router = await renderTitleApp('/contacts', { hasBar: true, thread: new Promise(() => {}) })
	const assertiveMessages = recordAssertiveMessages()
	fakeCapClock()
	await moveTo(router, '/thread')

	await advance(TITLE_WAIT - 1)
	const messagesBeforeCap = assertiveMessages()
	await advance(1)

	expect(messagesBeforeCap).toEqual([])
	expect(assertiveMessages()).toEqual(['Conversation'])
})
