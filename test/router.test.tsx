// SPDX-License-Identifier: Apache-2.0

import {
	Link,
	Outlet,
	RouterProvider,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	lazyRouteComponent,
	notFound,
} from '@tanstack/react-router'
import type { ParsedLocation } from '@tanstack/react-router'
import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { resetLocaleData, setLocaleData } from '@wordpress/i18n'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'

import { Frame } from '../src/frame.js'
import spanish from '../src/list-chrome/es-ES.js'
import { routerDefaults, useAddressNotices, useCanvas, useFrameLocation, useShownPath } from '../src/router.js'
import type { AddressNotice } from '../src/router.js'
import { installTestEnvironment, renderAdmin, setViewport } from '../src/testing.js'
import { Toaster } from '../src/toaster.js'

installTestEnvironment()

afterEach(() => {
	resetLocaleData()
})

/**
 * Renders a probe inside a router whose leaf declares the given canvas.
 * @param canvas - The canvas the leaf route asks for, if any.
 * @param path - The path to start at.
 * @returns The testing library render result.
 */
function renderAt(canvas: 'padded' | 'bleed' | undefined, path = '/threads') {
	function Probe() {
		return (
			<>
				<span data-testid="canvas">{useCanvas()}</span>
				<span data-testid="location">{useFrameLocation()}</span>
			</>
		)
	}
	const rootRoute = createRootRoute({ component: Probe })
	const threads = createRoute({
		getParentRoute: () => rootRoute,
		path: '/threads',
		staticData: canvas === undefined ? {} : { canvas },
	})
	const index = createRoute({ getParentRoute: () => rootRoute, path: '/' })
	const router = createRouter({
		routeTree: rootRoute.addChildren([index, threads]),
		history: createMemoryHistory({ initialEntries: [path] }),
	})
	return renderAdmin(<RouterProvider router={router} />)
}

test('reports the padded canvas when no route asks for anything', async () => {
	renderAt(undefined)

	expect((await screen.findByTestId('canvas')).textContent).toBe('padded')
})

test('reports the canvas the deepest matching route asks for', async () => {
	renderAt('bleed')

	expect((await screen.findByTestId('canvas')).textContent).toBe('bleed')
})

test('reports a padded canvas a route asks for explicitly', async () => {
	renderAt('padded')

	expect((await screen.findByTestId('canvas')).textContent).toBe('padded')
})

test('reports the current pathname for the frame to close its drawer on', async () => {
	renderAt('bleed', '/threads')

	expect((await screen.findByTestId('location')).textContent).toBe('/threads')
})

test('reports the search beside the pathname, as a status list keeps its status there', async () => {
	renderAt('bleed', '/threads?status=trash')

	expect((await screen.findByTestId('location')).textContent).toBe('/threads?status=trash')
})

test('follows a move that changes only the search, so the drawer closes on it', async () => {
	function Probe() {
		return <span data-testid="location">{useFrameLocation()}</span>
	}
	const rootRoute = createRootRoute({ component: Probe })
	const threads = createRoute({ getParentRoute: () => rootRoute, path: '/threads' })
	const router = createRouter({
		routeTree: rootRoute.addChildren([threads]),
		history: createMemoryHistory({ initialEntries: ['/threads'] }),
	})
	renderAdmin(<RouterProvider router={router} />)
	await screen.findByText('/threads')

	await act(() => router.navigate({ to: '/threads', search: { status: 'trash' } }))

	expect(screen.getByTestId('location').textContent).toBe('/threads?status=trash')
})

/** Gives the browser of a test view transitions that know their types, or none that do. */
function setViewTransitionTypes(isSupported: boolean) {
	const supports = vi.spyOn(CSS, 'supports')
	supports.mockImplementation((query) => isSupported && query === 'selector(:active-view-transition-type(a))')
	onTestFinished(() => supports.mockRestore())
}

test('routerDefaults asks for preload on intent, the not found screen and the crossfade, and no pending screen', () => {
	setViewTransitionTypes(true)

	expect(routerDefaults()).toStrictEqual({
		defaultPreload: 'intent',
		defaultNotFoundComponent: expect.any(Function),
		defaultViewTransition: { types: expect.any(Function) },
	})
})

test('routerDefaults asks for no crossfade in a browser whose view transitions have no types', () => {
	setViewTransitionTypes(false)

	expect(routerDefaults().defaultViewTransition).toBe(false)
})

test('routerDefaults asks for no crossfade where nothing answers a CSS query', () => {
	vi.stubGlobal('CSS', undefined)
	onTestFinished(() => {
		vi.unstubAllGlobals()
	})

	expect(routerDefaults().defaultViewTransition).toBe(false)
})

/**
 * Returns a location the router parses, at a path.
 * @param pathname - The path of the location.
 * @returns The location, with the path alone set.
 */
function locationAt(pathname: string): ParsedLocation {
	return { pathname } as ParsedLocation
}

/**
 * Returns the view transition types the router defaults give a move.
 * @param move - Where the move comes from, undefined on the first load, and whether its path changes.
 * @returns The types of the crossfade, or false for none.
 */
function crossfadeTypesOf(move: { fromLocation?: ParsedLocation; pathChanged: boolean }): string[] | false {
	setViewTransitionTypes(true)
	const { defaultViewTransition } = routerDefaults()
	return defaultViewTransition && defaultViewTransition.types(move)
}

test('plays no crossfade on the first load', () => {
	expect(crossfadeTypesOf({ fromLocation: undefined, pathChanged: true })).toBe(false)
})

test('plays no crossfade on a move that changes only the search or the hash', () => {
	expect(crossfadeTypesOf({ fromLocation: locationAt('/posts'), pathChanged: false })).toBe(false)
})

test('plays no crossfade for a reader who asks for less motion', () => {
	setViewport({ matches: true })

	expect(crossfadeTypesOf({ fromLocation: locationAt('/posts'), pathChanged: true })).toBe(false)
})

test('crossfades a move to another path', () => {
	expect(crossfadeTypesOf({ fromLocation: locationAt('/posts'), pathChanged: true })).toEqual(['navigate'])
})

/** The module a held code chunk of the slow route hands over. */
interface Chunk {
	default: () => ReactNode
}

/** What the shown path probe saw after one commit: the path, the path the frame location names, and the slow page. */
interface ShownReading {
	shownPath: string | undefined
	location: string
	isSlowPageShown: boolean
}

/** Returns a router whose root records the shown path after each commit, beside a route a loader or chunk holds. */
function routerWithSlowRoute(slow: { loader?: () => Promise<void>; chunk?: Promise<Chunk> }, readings: ShownReading[]) {
	function Shell() {
		const shownPath = useShownPath()
		const location = useFrameLocation()
		useEffect(() => {
			readings.push({ shownPath, location, isSlowPageShown: screen.queryByText('Slow page') !== null })
		})
		return (
			<>
				<span data-testid="shown">{shownPath}</span>
				<Outlet />
			</>
		)
	}
	const rootRoute = createRootRoute({ component: Shell })
	const threads = createRoute({
		getParentRoute: () => rootRoute,
		path: '/threads',
		component: () => <p>Threads page</p>,
	})
	const { chunk } = slow
	const component = chunk === undefined ? () => <p>Slow page</p> : lazyRouteComponent(() => chunk)
	const slowRoute = createRoute({ getParentRoute: () => rootRoute, path: '/slow', loader: slow.loader, component })
	return createRouter({
		routeTree: rootRoute.addChildren([threads, slowRoute]),
		history: createMemoryHistory({ initialEntries: ['/threads'] }),
	})
}

/** Returns a promise and the function that settles it. */
function promiseWithResolver<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
	let resolve: (value: T) => void = () => {}
	const promise = new Promise<T>((resolvePromise) => {
		resolve = resolvePromise
	})
	return { promise, resolve }
}

test('reports the first path once the router has shown it', async () => {
	renderAdmin(<RouterProvider router={routerWithSlowRoute({}, [])} />)

	await screen.findByText('Threads page')
	expect(screen.getByTestId('shown').textContent).toBe('/threads')
})

test('keeps the old path while a held loader waits, as the frame location already names the new one', async () => {
	const readings: ShownReading[] = []
	const pendingLoader = promiseWithResolver<void>()
	const router = routerWithSlowRoute({ loader: () => pendingLoader.promise }, readings)
	renderAdmin(<RouterProvider router={router} />)
	await screen.findByText('Threads page')

	await act(async () => {
		void router.navigate({ to: '/slow' })
	})

	expect(screen.getByText('Threads page')).not.toBeNull()
	expect(readings.at(-1)).toEqual({ shownPath: '/threads', location: '/slow', isSlowPageShown: false })
	await act(async () => {
		pendingLoader.resolve()
	})
	await waitFor(() => expect(screen.getByTestId('shown').textContent).toBe('/slow'))
	expect(readings.filter((reading) => reading.shownPath === '/slow' && !reading.isSlowPageShown)).toEqual([])
})

test('keeps the old path while a held code chunk loads, and moves once the new screen has drawn', async () => {
	const readings: ShownReading[] = []
	const chunk = promiseWithResolver<Chunk>()
	const router = routerWithSlowRoute({ chunk: chunk.promise }, readings)
	renderAdmin(<RouterProvider router={router} />)
	await screen.findByText('Threads page')

	await act(async () => {
		void router.navigate({ to: '/slow' })
	})

	expect(screen.getByText('Threads page')).not.toBeNull()
	expect(readings.at(-1)).toEqual({ shownPath: '/threads', location: '/slow', isSlowPageShown: false })
	await act(async () => {
		chunk.resolve({ default: () => <p>Slow page</p> })
	})
	await waitFor(() => expect(screen.getByTestId('shown').textContent).toBe('/slow'))
	expect(readings.filter((reading) => reading.shownPath === '/slow' && !reading.isSlowPageShown)).toEqual([])
})

/** The flag a saved profile leaves in the address, and its toast. */
const PROFILE_NOTICE: AddressNotice = { searchKey: 'updated', message: 'Profile updated.' }

/** The flag saved settings leave in the address, and their toast. */
const SETTINGS_NOTICE: AddressNotice = { searchKey: 'settings-updated', message: 'Settings saved.' }

/**
 * Returns a router whose Profile and Language screens raise the toasts of both notices the address holds.
 * @param address - The address the router starts at.
 * @param basepath - The prefix the app is served under.
 * @returns The router, spread with the defaults.
 */
function routerWithNoticeScreens(address: string, basepath = '/') {
	function NoticeScreen() {
		useAddressNotices([PROFILE_NOTICE, SETTINGS_NOTICE])
		return <p>Notice screen</p>
	}
	const rootRoute = createRootRoute({ component: () => <Outlet /> })
	const profile = createRoute({ getParentRoute: () => rootRoute, path: '/profile', component: NoticeScreen })
	const language = createRoute({ getParentRoute: () => rootRoute, path: '/language', component: NoticeScreen })
	return createRouter({
		routeTree: rootRoute.addChildren([profile, language]),
		history: createMemoryHistory({ initialEntries: [address] }),
		basepath,
		...routerDefaults(),
	})
}

/**
 * Draws a router under a Toaster in StrictMode, which runs each effect twice, and waits for its screen.
 * @param router - The router to draw.
 */
async function renderNoticeScreen(router: ReturnType<typeof routerWithNoticeScreens>): Promise<void> {
	renderAdmin(
		<Toaster>
			<RouterProvider router={router} />
		</Toaster>,
		{ reactStrictMode: true },
	)
	await screen.findByText('Notice screen')
}

/** Returns the message of each toast on screen, oldest first. */
function toastMessages(): string[] {
	return [...document.querySelectorAll('.godmin-toast')].map((toast) => toast.textContent ?? '')
}

test('raises one toast per flag the address holds, in the order given, once under StrictMode', async () => {
	await renderNoticeScreen(routerWithNoticeScreens('/profile?updated=1&settings-updated=true'))

	await waitFor(() => expect(toastMessages()).toEqual(['Profile updated.', 'Settings saved.']))
})

test('raises the toasts in the order given, whatever order the address holds the flags in', async () => {
	await renderNoticeScreen(routerWithNoticeScreens('/profile?settings-updated=true&updated=1'))

	await waitFor(() => expect(toastMessages()).toEqual(['Profile updated.', 'Settings saved.']))
})

test('counts a flag that is present whatever its value, as WordPress checks isset', async () => {
	await renderNoticeScreen(routerWithNoticeScreens('/profile?updated=0'))

	await waitFor(() => expect(toastMessages()).toEqual(['Profile updated.']))
})

test('drops the flags it raised from the address by replace, and the router location follows', async () => {
	const router = routerWithNoticeScreens('/profile?updated=1&settings-updated=true')

	await renderNoticeScreen(router)

	await waitFor(() => expect(router.history.location.href).toBe('/profile'))
	expect(router.history.length).toBe(1)
	expect(router.state.location.search).toEqual({})
})

test('drops the flags with no crossfade and no scroll to the top', async () => {
	const router = routerWithNoticeScreens('/profile?updated=1')
	const navigate = vi.spyOn(router, 'navigate')

	await renderNoticeScreen(router)

	await waitFor(() => expect(router.history.location.href).toBe('/profile'))
	expect(navigate).toHaveBeenCalledOnce()
	expect(navigate).toHaveBeenCalledWith(expect.objectContaining({ resetScroll: false, viewTransition: false }))
})

test('leaves a flag it was not given in the address', async () => {
	const router = routerWithNoticeScreens('/profile?updated=1&tab=email')

	await renderNoticeScreen(router)

	await waitFor(() => expect(router.history.location.href).toBe('/profile?tab=email'))
	expect(toastMessages()).toEqual(['Profile updated.'])
})

test('raises nothing and moves nowhere when the address holds none of its flags', async () => {
	const router = routerWithNoticeScreens('/profile?tab=email')
	const navigate = vi.spyOn(router, 'navigate')

	await renderNoticeScreen(router)

	expect(toastMessages()).toEqual([])
	expect(navigate).not.toHaveBeenCalled()
	expect(router.history.location.href).toBe('/profile?tab=email')
})

test('keeps the hash when it drops the flags, as WordPress replaces the address', async () => {
	const router = routerWithNoticeScreens('/profile?updated=1#email')

	await renderNoticeScreen(router)

	await waitFor(() => expect(router.history.location.href).toBe('/profile#email'))
})

test('keeps the base path when it drops the flags, for an app served under a prefix', async () => {
	const router = routerWithNoticeScreens('/admin/language?updated=1', '/admin')

	await renderNoticeScreen(router)

	await waitFor(() => expect(router.history.location.href).toBe('/admin/language'))
	expect(toastMessages()).toEqual(['Profile updated.'])
})

test('keeps an address no route serves when the layout around it drops the flags', async () => {
	function NoticeLayout() {
		useAddressNotices([PROFILE_NOTICE])
		return <Outlet />
	}
	const rootRoute = createRootRoute({ component: NoticeLayout })
	const threads = createRoute({ getParentRoute: () => rootRoute, path: '/threads', component: () => <Outlet /> })
	const router = createRouter({
		routeTree: rootRoute.addChildren([threads]),
		history: createMemoryHistory({ initialEntries: ['/threads/9/gone?updated=1&tab=email'] }),
		...routerDefaults(),
	})

	renderAdmin(
		<Toaster>
			<RouterProvider router={router} />
		</Toaster>,
	)

	await waitFor(() => expect(router.history.location.href).toBe('/threads/9/gone?tab=email'))
	expect(toastMessages()).toEqual(['Profile updated.'])
	expect(await screen.findByRole('heading', { level: 1, name: 'Route not found' })).not.toBeNull()
})

test('reads the address on its first draw only, so a later move that adds a flag raises nothing', async () => {
	const router = routerWithNoticeScreens('/profile')
	await renderNoticeScreen(router)

	await act(() => router.navigate({ to: '/profile', search: { updated: 1 } }))

	expect(router.history.location.href).toBe('/profile?updated=1')
	expect(toastMessages()).toEqual([])
})

/** Draws a router spread with the defaults at an address no route serves, the root's own not found screen if any. */
function renderUnknownAddress(notFoundComponent?: () => ReactNode) {
	const rootRoute = createRootRoute({ component: () => <Outlet />, notFoundComponent })
	const threads = createRoute({ getParentRoute: () => rootRoute, path: '/threads', component: () => <p>Threads</p> })
	const router = createRouter({
		routeTree: rootRoute.addChildren([threads]),
		history: createMemoryHistory({ initialEntries: ['/gone'] }),
		...routerDefaults(),
	})
	return renderAdmin(<RouterProvider router={router} />)
}

test('a router spread with the defaults draws Route not found as an h1 in its band at an unknown address', async () => {
	renderUnknownAddress()

	const heading = await screen.findByRole('heading', { level: 1, name: 'Route not found' })
	expect(heading.closest('.godmin-not-found__header')).not.toBeNull()
	expect(screen.getByText("The page you're looking for does not exist").tagName).toBe('P')
	expect(screen.queryByRole('banner')).toBeNull()
	expect(screen.queryByText('Not Found')).toBeNull()
})

test('draws the not found screen in the reader language from the words godmin ships', async () => {
	setLocaleData(spanish)
	renderUnknownAddress()

	expect(await screen.findByRole('heading', { name: 'Ruta no encontrada' })).not.toBeNull()
	expect(screen.getByText('La página que estás buscando no existe')).not.toBeNull()
})

test('lets a not found screen a route draws itself win over the default', async () => {
	renderUnknownAddress(() => <p>Own not found</p>)

	expect(await screen.findByText('Own not found')).not.toBeNull()
	expect(screen.queryByRole('heading', { name: 'Route not found' })).toBeNull()
})

/** Draws a router spread with the defaults whose frame sits under the root route and whose page throws notFound(). */
function renderMissingPage(hook: 'beforeLoad' | 'loader', notFoundComponent?: () => ReactNode) {
	const throwNotFound = () => {
		throw notFound()
	}
	const rootRoute = createRootRoute()
	const frameRoute = createRoute({
		getParentRoute: () => rootRoute,
		id: 'frame',
		component: () => (
			<Frame.Root>
				<Frame.Canvas>
					<Outlet />
				</Frame.Canvas>
			</Frame.Root>
		),
		notFoundComponent,
	})
	const missingPage = createRoute({ getParentRoute: () => frameRoute, path: '/posts/9', [hook]: throwNotFound })
	const router = createRouter({
		routeTree: rootRoute.addChildren([frameRoute.addChildren([missingPage])]),
		history: createMemoryHistory({ initialEntries: ['/posts/9'] }),
		...routerDefaults(),
	})
	return renderAdmin(<RouterProvider router={router} />)
}

test.each(['beforeLoad', 'loader'] as const)(
	'draws Route not found inside a frame under the root when the %s of a page throws notFound()',
	async (hook) => {
		renderMissingPage(hook)

		const heading = await screen.findByRole('heading', { level: 1, name: 'Route not found' })
		expect(heading.closest('.godmin-layout__canvas')).not.toBeNull()
	},
)

test('draws the not found screen of the frame route in place of the frame when a page throws notFound()', async () => {
	renderMissingPage('loader', () => <p>Own not found</p>)

	expect(await screen.findByText('Own not found')).not.toBeNull()
	expect(document.querySelector('.godmin-layout')).toBeNull()
})

test.each([
	{ place: 'an address no route serves', address: '/gone' },
	{ place: 'a page whose beforeLoad throws notFound()', address: '/before-load' },
	{ place: 'a page whose loader throws notFound()', address: '/loader' },
])('shows the not found screen inside the frame the root route draws, at $place', async ({ address }) => {
	const throwNotFound = () => {
		throw notFound()
	}
	const rootRoute = createRootRoute({
		component: () => (
			<Frame.Root>
				<Frame.Canvas>
					<Outlet />
				</Frame.Canvas>
			</Frame.Root>
		),
	})
	const router = createRouter({
		routeTree: rootRoute.addChildren([
			createRoute({ getParentRoute: () => rootRoute, path: '/before-load', beforeLoad: throwNotFound }),
			createRoute({ getParentRoute: () => rootRoute, path: '/loader', loader: throwNotFound }),
		]),
		history: createMemoryHistory({ initialEntries: [address] }),
		...routerDefaults(),
	})

	renderAdmin(<RouterProvider router={router} />)

	const heading = await screen.findByRole('heading', { level: 1, name: 'Route not found' })
	expect(heading.closest('.godmin-layout__canvas')).not.toBeNull()
})

test('a router spread with the defaults loads a hovered link before the click, as WordPress does', async () => {
	const loader = vi.fn()
	function Shell() {
		return (
			<>
				<Link to="/threads">Threads</Link>
				<Outlet />
			</>
		)
	}
	const rootRoute = createRootRoute({ component: Shell })
	const index = createRoute({ getParentRoute: () => rootRoute, path: '/' })
	const threads = createRoute({ getParentRoute: () => rootRoute, path: '/threads', loader })
	const router = createRouter({
		routeTree: rootRoute.addChildren([index, threads]),
		history: createMemoryHistory({ initialEntries: ['/'] }),
		...routerDefaults(),
	})
	renderAdmin(<RouterProvider router={router} />)

	await userEvent.hover(await screen.findByRole('link', { name: 'Threads' }))

	await waitFor(() => expect(loader).toHaveBeenCalled())
	expect(router.state.location.pathname).toBe('/')
})

/**
 * Renders a probe under a section route with a child, each declaring a canvas.
 * @param section - The canvas the parent route asks for.
 * @param child - The canvas the child route asks for, if any.
 * @returns The testing library render result.
 */
function renderNested(section: 'padded' | 'bleed', child: 'padded' | 'bleed' | undefined) {
	function Probe() {
		return <span data-testid="canvas">{useCanvas()}</span>
	}
	const rootRoute = createRootRoute({ component: Probe })
	const sectionRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/inbox',
		staticData: { canvas: section },
	})
	const childRoute = createRoute({
		getParentRoute: () => sectionRoute,
		path: 'threads',
		staticData: child === undefined ? {} : { canvas: child },
	})
	const router = createRouter({
		routeTree: rootRoute.addChildren([sectionRoute.addChildren([childRoute])]),
		history: createMemoryHistory({ initialEntries: ['/inbox/threads'] }),
	})
	return renderAdmin(<RouterProvider router={router} />)
}

test('lets the deepest route win over the section it sits in', async () => {
	renderNested('padded', 'bleed')

	expect((await screen.findByTestId('canvas')).textContent).toBe('bleed')
})

test('lets a child opt back to a padded canvas its section left behind', async () => {
	renderNested('bleed', 'padded')

	expect((await screen.findByTestId('canvas')).textContent).toBe('padded')
})

test('inherits the section canvas when the child asks for nothing', async () => {
	renderNested('bleed', undefined)

	expect((await screen.findByTestId('canvas')).textContent).toBe('bleed')
})
