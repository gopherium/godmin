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
import { afterEach, expect, test, vi } from 'vitest'
import { commands, page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { Frame } from '../../src/frame.js'
import { Page } from '../../src/page.js'
import { routerDefaults, useFrameLocation, useShownPath } from '../../src/router.js'
import { Toaster, useToaster } from '../../src/toaster.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** How many milliseconds a toast stays, longer than any test here takes. */
const TOAST_DURATION = 60_000

/** The pictures of a crossfade of the whole page, the old one fading out as the new one fades in. */
const PAGE_PICTURES = ['::view-transition-group(root)', '::view-transition-new(root)', '::view-transition-old(root)']

/** The CSS query a browser matches when it gives view transitions their types. */
const VIEW_TRANSITION_TYPES_QUERY = 'selector(:active-view-transition-type(a))'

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
 * Returns the pseudo elements of the view transition animations running now, each once, in alphabetical order.
 * @returns The pseudo elements, such as ::view-transition-new(root).
 */
function runningPictures(): string[] {
	const pseudoElements = document
		.getAnimations()
		.map((animation) => (animation.effect as KeyframeEffect | null)?.pseudoElement ?? '')
		.filter((pseudoElement) => pseudoElement.startsWith('::view-transition'))
	return [...new Set(pseudoElements)].sort()
}

/**
 * Records every view transition the document starts from now on, letting each run, and pauses its pictures once
 * ready when asked.
 * @param isPausedOnceReady - Whether each transition's animations pause once it is ready, until the test ends.
 * @returns The transitions in order.
 */
function recordCrossfades(isPausedOnceReady = false): Crossfade[] {
	const crossfades: Crossfade[] = []
	const startViewTransition = document.startViewTransition.bind(document)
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
 * Returns the lowest red value a screenshot of the window has inside an element, 0 for black and 255 for white.
 * @param element - The element.
 * @returns The red value of its darkest pixel.
 */
async function lowestRedValueIn(element: Element): Promise<number> {
	const image = new Image()
	image.src = `data:image/png;base64,${await page.screenshot({ save: false })}`
	await image.decode()
	const box = element.getBoundingClientRect()
	const context = new OffscreenCanvas(image.width, image.height).getContext('2d') as OffscreenCanvasRenderingContext2D
	context.drawImage(image, 0, 0)
	const channelValues = context.getImageData(box.x, box.y, box.width, box.height).data
	return Math.min(...channelValues.filter((_value, index) => index % 4 === 0))
}

/** Renders the Posts screen, with a link that changes only the search and a button that raises a toast. */
function PostsScreen() {
	const toaster = useToaster()
	return (
		<Page title="Posts">
			<Link to="/posts" search={{ search: 'hello' }}>
				Search posts
			</Link>
			<button type="button" onClick={() => toaster.show('Posts saved.')}>
				Save
			</button>
		</Page>
	)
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
		component: PostsScreen,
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
			<Toaster dismissAfter={TOAST_DURATION}>
				<RouterProvider router={router} />
			</Toaster>
		</AdminRoot>,
	)
	await screen.findByRole('heading', { level: 1, name: title })
	return router
}

test('runs in an engine that gives view transitions their types', () => {
	expect(typeof document.startViewTransition).toBe('function')
	expect(CSS.supports(VIEW_TRANSITION_TYPES_QUERY)).toBe(true)
})

test('crossfades a move to another path, the whole page as one picture', async () => {
	await renderCrossfadeApp('/posts', 1280, 'Posts')
	const crossfades = recordCrossfades()

	await userEvent.click(screen.getByRole('link', { name: 'Pages' }))

	await screen.findByRole('heading', { level: 1, name: 'Pages' })
	await expect.poll(() => crossfades.length).toBe(1)
	await crossfades[0].transition.finished
	expect(crossfades[0].types).toEqual(['navigate'])
	expect(crossfades[0].pictures).toEqual(PAGE_PICTURES)
})

test('keeps a toast in view while the page fades', async () => {
	await renderCrossfadeApp('/posts', 1280, 'Posts')
	await userEvent.click(screen.getByRole('button', { name: 'Save' }))
	const toast = await screen.findByRole('button', { name: 'Posts saved.' })
	document.getAnimations().forEach((animation) => animation.finish())
	const crossfades = recordCrossfades(true)

	await userEvent.click(screen.getByRole('link', { name: 'Pages' }))

	await expect.poll(() => crossfades[0]?.pictures).toEqual(PAGE_PICTURES)
	expect(await lowestRedValueIn(toast), 'the letters of the toast').toBeLessThan(128)
})

test('starts no crossfade on the first load or on a move that changes only the search', async () => {
	const crossfades = recordCrossfades()
	const router = await renderCrossfadeApp('/posts', 1280, 'Posts')

	await userEvent.click(screen.getByRole('link', { name: 'Search posts' }))

	await expect.poll(() => router.state.location.search).toEqual({ search: 'hello' })
	expect(crossfades).toEqual([])
})

test('starts no crossfade for a reader who asks for less motion', async () => {
	await commands.reduceMotion(true)
	await renderCrossfadeApp('/posts', 1280, 'Posts')
	const crossfades = recordCrossfades()

	await userEvent.click(screen.getByRole('link', { name: 'Pages' }))

	await screen.findByRole('heading', { level: 1, name: 'Pages' })
	expect(crossfades).toEqual([])
})

test('starts no crossfade in a browser whose view transitions have no types', async () => {
	const supports = vi.spyOn(CSS, 'supports').mockReturnValue(false)
	undo.push(() => supports.mockRestore())
	const crossfades = recordCrossfades()
	const router = await renderCrossfadeApp('/posts', 1280, 'Posts')

	await userEvent.click(screen.getByRole('link', { name: 'Search posts' }))
	await expect.poll(() => router.state.location.search).toEqual({ search: 'hello' })
	await userEvent.click(screen.getByRole('link', { name: 'Pages' }))

	await screen.findByRole('heading', { level: 1, name: 'Pages' })
	expect(crossfades).toEqual([])
})

test('crossfades browser Back to the page before', async () => {
	const router = await renderCrossfadeApp('/posts', 1280, 'Posts')
	const crossfades = recordCrossfades()
	await userEvent.click(screen.getByRole('link', { name: 'Pages' }))
	await screen.findByRole('heading', { level: 1, name: 'Pages' })
	await crossfades[0].transition.finished

	router.history.back()

	await screen.findByRole('heading', { level: 1, name: 'Posts' })
	await expect.poll(() => crossfades.length).toBe(2)
	await crossfades[1].transition.finished
	expect(crossfades[1].pictures).toEqual(PAGE_PICTURES)
})

test('takes a press on the new screen once the crossfade ends, the root taking any press made during it', async () => {
	await renderCrossfadeApp('/posts', 1280, 'Posts')
	const crossfades = recordCrossfades(true)
	await userEvent.click(screen.getByRole('link', { name: 'Pages' }))
	const pressCountButton = await screen.findByRole('button', { name: 'Presses: 0' })
	await expect.poll(() => crossfades[0]?.pictures.length ?? 0).toBeGreaterThan(0)
	const buttonBox = pressCountButton.getBoundingClientRect()
	const pressTarget = document.elementFromPoint(buttonBox.x + buttonBox.width / 2, buttonBox.y + buttonBox.height / 2)
	expect(pressTarget).toBe(document.documentElement)
	document.getAnimations().forEach((animation) => animation.finish())
	await crossfades[0].transition.finished

	await userEvent.click(pressCountButton)

	await expect.poll(() => pressCountButton.textContent).toBe('Presses: 1')
})

test('keeps the phone drawer live over the fading page as a page picked in it closes it', async () => {
	await renderCrossfadeApp('/posts', 390, 'Posts')
	await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
	const drawer = await screen.findByRole('dialog', { name: 'Admin' })
	const crossfades = recordCrossfades()

	await userEvent.click(within(drawer).getByRole('link', { name: 'Pages' }))

	await screen.findByRole('heading', { level: 1, name: 'Pages' })
	await expect.poll(() => screen.queryByRole('dialog', { name: 'Admin' })).toBeNull()
	await expect.poll(() => crossfades.length).toBe(1)
	await crossfades[0].transition.ready
	await crossfades[0].transition.finished
	expect(crossfades[0].pictures).toEqual(PAGE_PICTURES)
})
