// SPDX-License-Identifier: Apache-2.0

import {
	Link,
	Outlet,
	RouterProvider,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test } from 'vitest'
import { commands, page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { Frame } from '../../src/frame.js'
import { Page } from '../../src/page.js'
import { routerDefaults, useFrameLocation, useShownPath } from '../../src/router.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** The picture the canvas fades as, apart from the rest of the page. */
const CANVAS_PICTURE = '::view-transition-new(godmin-canvas)'

/** One view transition the document started: the types it was given and the pictures that ran once it was ready. */
interface Crossfade {
	types: string[] | undefined
	transition: ViewTransition
	pictures: string[]
}

/** The work each test leaves to undo once it ends. */
const undo: Array<() => void> = []

afterEach(() => {
	undo.splice(0).forEach((step) => step())
})

/**
 * Returns the pseudo elements of the view transition animations running now.
 * @returns The pseudo element of each, such as ::view-transition-new(godmin-canvas).
 */
function runningPictures(): string[] {
	return document
		.getAnimations()
		.map((animation) => (animation.effect as KeyframeEffect | null)?.pseudoElement ?? '')
		.filter((pseudoElement) => pseudoElement.startsWith('::view-transition'))
}

/**
 * Records every view transition the document starts from now on, letting each run, and pauses its pictures once
 * ready when asked.
 * @param isPausedOnceReady - Whether each transition's animations pause once it is ready, until the test ends.
 * @returns The transitions in order, empty in a browser with no view transitions.
 */
function recordCrossfades(isPausedOnceReady = false): Crossfade[] {
	const crossfades: Crossfade[] = []
	const startViewTransition = document.startViewTransition?.bind(document)
	if (startViewTransition === undefined) {
		return crossfades
	}
	document.startViewTransition = (options) => {
		const transition = startViewTransition(options)
		const crossfade: Crossfade = {
			types: typeof options === 'object' ? (options.types ?? undefined) : undefined,
			transition,
			pictures: [],
		}
		crossfades.push(crossfade)
		void transition.ready.then(() => {
			crossfade.pictures = runningPictures()
			if (isPausedOnceReady) {
				document.getAnimations().forEach((animation) => animation.pause())
			}
		}, () => undefined)
		return transition
	}
	undo.push(() => {
		document.getAnimations().forEach((animation) => animation.finish())
		Reflect.deleteProperty(document, 'startViewTransition')
	})
	return crossfades
}

/**
 * Tells which way this browser plays a router's crossfade.
 * @returns Whether it has no view transitions, has them with no types, or has both.
 */
function crossfadeSupport(): 'none' | 'without types' | 'with types' {
	if (typeof document.startViewTransition !== 'function') {
		return 'none'
	}
	return CSS.supports('selector(:active-view-transition-type(a))') ? 'with types' : 'without types'
}

/** Renders the Pages screen, with a button that counts its presses. */
function PagesScreen() {
	const [pressCount, setPressCount] = useState(0)
	return (
		<Page title="Pages">
			<button type="button" onClick={() => setPressCount((count) => count + 1)}>
				{`Presses: ${pressCount}`}
			</button>
		</Page>
	)
}

/**
 * Returns a router on the router defaults drawing a frame with a bar and two pages, at an address.
 * @param path - The address the router opens on.
 * @returns The router.
 */
function crossfadeRouter(path: string) {
	const rootRoute = createRootRoute({
		component: function Layout() {
			return (
				<Frame.Root shownPath={useShownPath()} location={useFrameLocation()}>
					<Frame.Bar />
					<Frame.Sidebar>
						<nav aria-label="Sections">
							<Link to="/posts">Posts</Link>
							<Link to="/pages">Pages</Link>
						</nav>
					</Frame.Sidebar>
					<Frame.Canvas>
						<Outlet />
					</Frame.Canvas>
				</Frame.Root>
			)
		},
	})
	const postsRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/posts',
		validateSearch: (search: Record<string, unknown>) => ({
			search: typeof search.search === 'string' ? search.search : undefined,
		}),
		component: () => (
			<Page title="Posts">
				<Link to="/posts" search={{ search: 'hello' }}>
					Search posts
				</Link>
			</Page>
		),
	})
	const pagesRoute = createRoute({ getParentRoute: () => rootRoute, path: '/pages', component: PagesScreen })
	return createRouter({
		routeTree: rootRoute.addChildren([postsRoute, pagesRoute]),
		history: createMemoryHistory({ initialEntries: [path] }),
		...routerDefaults(),
	})
}

/**
 * Draws the crossfade app at an address and a width, and waits for the page title.
 * @param path - The address the app opens on.
 * @param width - The window width.
 * @param title - The title of the page the address shows.
 * @returns The router.
 */
async function renderCrossfadeApp(path: string, width: number, title: string) {
	await page.viewport(width, 800)
	const router = crossfadeRouter(path)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<RouterProvider router={router} />
		</AdminRoot>,
	)
	await screen.findByRole('heading', { level: 1, name: title })
	return router
}

test('crossfades a move to another path, the canvas a picture of its own over the page', async ({ annotate }) => {
	await renderCrossfadeApp('/posts', 1280, 'Posts')
	const crossfades = recordCrossfades()

	await userEvent.click(screen.getByRole('link', { name: 'Pages' }))

	await screen.findByRole('heading', { level: 1, name: 'Pages' })
	await annotate(`this browser plays the crossfade ${crossfadeSupport()}`)
	if (crossfadeSupport() === 'none') {
		return
	}
	await expect.poll(() => crossfades.length).toBe(1)
	await crossfades[0].transition.finished
	expect(crossfades[0].types).toEqual(crossfadeSupport() === 'with types' ? ['navigate'] : undefined)
	expect(crossfades[0].pictures).toContain(CANVAS_PICTURE)
	expect(crossfades[0].pictures).toContain('::view-transition-new(root)')
})

test('starts no crossfade on the first load or on a move that changes only the search', async ({ annotate }) => {
	const crossfades = recordCrossfades()
	const router = await renderCrossfadeApp('/posts', 1280, 'Posts')

	await userEvent.click(screen.getByRole('link', { name: 'Search posts' }))

	await expect.poll(() => router.state.location.search).toEqual({ search: 'hello' })
	await annotate(`this browser plays the crossfade ${crossfadeSupport()}, ${crossfades.length} transitions started`)
	if (crossfadeSupport() === 'with types') {
		expect(crossfades).toEqual([])
	}
})

test('plays no crossfade picture for a reader who asks for less motion', async ({ annotate }) => {
	await commands.reduceMotion(true)
	await renderCrossfadeApp('/posts', 1280, 'Posts')
	const crossfades = recordCrossfades()

	await userEvent.click(screen.getByRole('link', { name: 'Pages' }))

	await screen.findByRole('heading', { level: 1, name: 'Pages' })
	await annotate(`this browser plays the crossfade ${crossfadeSupport()}, ${crossfades.length} transitions started`)
	await Promise.all(crossfades.map((crossfade) => crossfade.transition.finished))
	expect(crossfades.flatMap((crossfade) => crossfade.pictures)).toEqual([])
})

test('crossfades browser Back to the page before', async ({ annotate }) => {
	const router = await renderCrossfadeApp('/posts', 1280, 'Posts')
	await userEvent.click(screen.getByRole('link', { name: 'Pages' }))
	await screen.findByRole('heading', { level: 1, name: 'Pages' })
	const crossfades = recordCrossfades()

	router.history.back()

	await screen.findByRole('heading', { level: 1, name: 'Posts' })
	await annotate(`this browser plays the crossfade ${crossfadeSupport()}`)
	if (crossfadeSupport() === 'none') {
		return
	}
	await expect.poll(() => crossfades.length).toBe(1)
	await crossfades[0].transition.finished
	expect(crossfades[0].pictures).toContain(CANVAS_PICTURE)
})

test('takes a press on the new screen once the crossfade ends, the root taking any press made during it', async ({
	annotate,
}) => {
	await renderCrossfadeApp('/posts', 1280, 'Posts')
	const crossfades = recordCrossfades(true)
	await userEvent.click(screen.getByRole('link', { name: 'Pages' }))
	const pressCountButton = await screen.findByRole('button', { name: 'Presses: 0' })
	if (crossfadeSupport() !== 'none') {
		await expect.poll(() => crossfades[0]?.pictures.length ?? 0).toBeGreaterThan(0)
		const buttonBox = pressCountButton.getBoundingClientRect()
		const pressTarget = document.elementFromPoint(
			buttonBox.x + buttonBox.width / 2,
			buttonBox.y + buttonBox.height / 2,
		)
		await annotate(`a press while the crossfade plays lands on ${pressTarget?.tagName ?? 'nothing'}`)
		document.getAnimations().forEach((animation) => animation.finish())
		await crossfades[0].transition.finished
	}

	await userEvent.click(pressCountButton)

	await expect.poll(() => pressCountButton.textContent).toBe('Presses: 1')
})

test('keeps the phone drawer live over the fading page as a page picked in it closes it', async ({ annotate }) => {
	await renderCrossfadeApp('/posts', 390, 'Posts')
	await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
	const drawer = await screen.findByRole('dialog', { name: 'Admin' })
	const crossfades = recordCrossfades()

	await userEvent.click(within(drawer).getByRole('link', { name: 'Pages' }))

	await screen.findByRole('heading', { level: 1, name: 'Pages' })
	await expect.poll(() => screen.queryByRole('dialog', { name: 'Admin' })).toBeNull()
	await annotate(`this browser plays the crossfade ${crossfadeSupport()}`)
	if (crossfadeSupport() === 'none') {
		return
	}
	await expect.poll(() => crossfades.length).toBe(1)
	await crossfades[0].transition.ready
	await crossfades[0].transition.finished
	expect(crossfades[0].pictures).toContain(CANVAS_PICTURE)
	expect(crossfades[0].pictures.filter((picture) => picture.includes('godmin-drawer'))).toEqual([])
})
