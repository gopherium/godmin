// SPDX-License-Identifier: Apache-2.0

import { RouterProvider } from '@tanstack/react-router'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import type { ReactNode } from 'react'
import { afterEach, expect, test } from 'vitest'

import { Frame } from '../src/frame.js'
import { LoadingScreen } from '../src/loading.js'
import { Page } from '../src/page.js'
import { RouteNotFound } from '../src/route-not-found.js'
import { getAnnouncement, installTestEnvironment, renderAdmin, setViewport } from '../src/testing.js'
import { editorAppRouter } from './editor-app.js'
import type { EditorAppPath } from './editor-app.js'
import { canvasElement } from './sidebar-app.js'

installTestEnvironment()

afterEach(() => {
	Reflect.deleteProperty(navigator, 'userActivation')
})

/** Tells the page whether its reader has used it, which jsdom never says. */
function setHasReaderUsedPage(hasBeenActive: boolean): void {
	Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { hasBeenActive } })
}

/** Waits for some rendering updates, more than a title owed now needs to be spoken. */
async function waitForAnimationFrames(count = 4): Promise<void> {
	await act(async () => {
		for (let frame = 0; frame < count; frame += 1) {
			await new Promise((done) => requestAnimationFrame(done))
		}
	})
}

/** Draws the admin at an address and a wide window, and waits until its first screen has settled. */
async function renderEditorApp(path: EditorAppPath, isStrictMode = false) {
	setViewport({ width: 1280 })
	const router = editorAppRouter(path)
	const app = <RouterProvider router={router} />
	const renderResult = renderAdmin(isStrictMode ? <StrictMode>{app}</StrictMode> : app)
	await waitForAnimationFrames()
	return { router, ...renderResult }
}

/** Presses a link with the focus on it, as Enter does, and waits until its screen has settled. */
async function pressLink(name: string): Promise<void> {
	const link = await screen.findByRole('link', { name })
	link.focus()
	fireEvent.click(link)
	await waitForAnimationFrames()
}

/** Returns the nav of the sidebar, also while it is hidden. */
function sidebarNav(): HTMLElement {
	return screen.getByRole('navigation', { name: 'Admin', hidden: true })
}

/** Returns the text the assertive live region holds. */
function assertiveText(): string {
	return getAnnouncement('assertive').trim()
}

/** Expects a screen to show with no title spoken and the focus on nothing. */
function expectScreenOpenedSilently(title: string, openedBy = 'the app'): void {
	expect(screen.getByRole('region', { name: title })).toBe(canvasElement())
	expect(assertiveText(), `the title spoken once ${openedBy} opens the frame`).toBe('')
	expect(document.activeElement, `the focus once ${openedBy} opens the frame`).toBe(document.body)
}

/** Draws a frame around a screen at a path the router has shown. */
function frameAround(shownPath: string, shownScreen: ReactNode) {
	return (
		<Frame.Root location={shownPath} shownPath={shownPath}>
			<Frame.Canvas>{shownScreen}</Frame.Canvas>
		</Frame.Root>
	)
}

test('keeps the sidebar hidden once the reader comes back from a screen with no frame', async () => {
	await renderEditorApp('/contacts')
	fireEvent.click(screen.getByRole('button', { name: 'Menu' }))

	await pressLink('Edit Maria Perez')
	expect(document.querySelector('.godmin-layout')).toBeNull()
	await pressLink('Back to contacts')

	expect(sidebarNav().hasAttribute('inert')).toBe(true)
	expect(screen.getByRole('button', { name: 'Menu' }).getAttribute('aria-expanded')).toBe('false')
})

test('hides the sidebar of a frame outside any AdminRoot', () => {
	setViewport({ width: 1280 })
	render(
		<Frame.Root>
			<Frame.Bar />
			<Frame.Sidebar>
				<a href="/contacts">All contacts</a>
			</Frame.Sidebar>
		</Frame.Root>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Menu' }))

	expect(sidebarNav().hasAttribute('inert')).toBe(true)
})

test('speaks the title of the next screen in a frame outside any AdminRoot', async () => {
	const { rerender } = render(frameAround('/contacts', <Page title="Contacts">Maria Perez</Page>))
	await waitForAnimationFrames()
	expect(assertiveText()).toBe('')

	rerender(frameAround('/settings', <Page title="Settings">Language</Page>))
	await waitForAnimationFrames()

	expect(assertiveText()).toBe('Settings')
})

test.each([false, true])(
	'speaks the title and moves the focus to the canvas as the reader comes from a screen with no frame, StrictMode %s',
	async (isStrictMode) => {
		await renderEditorApp('/editor', isStrictMode)
		setHasReaderUsedPage(true)

		await pressLink('Back to contacts')

		await waitFor(() => expect(assertiveText()).toBe('Contacts'))
		expect(document.activeElement).toBe(canvasElement())
	},
)

test.each(['/editor', '/contacts'] as const)(
	'speaks nothing and moves no focus as the app leaves a screen with no frame during a first load at %s',
	async (path) => {
		const { router } = await renderEditorApp(path)
		setHasReaderUsedPage(false)

		for (const to of ['/editor', '/contacts'] as const) {
			await act(() => router.navigate({ to, replace: true }))
			await waitForAnimationFrames()
		}

		expectScreenOpenedSilently('Contacts')
	},
)

/** Draws the log in page of an app, and returns what puts the admin of a router in its place and what logs out. */
function renderLogInPage() {
	const logInPage = <h1>Log in</h1>
	const { rerender } = renderAdmin(logInPage)
	setHasReaderUsedPage(true)
	const logIn = async (router: ReturnType<typeof editorAppRouter>, title: string) => {
		rerender(<RouterProvider router={router} />)
		await screen.findByRole('region', { name: title })
		await waitForAnimationFrames()
	}
	return { logIn, logOut: () => rerender(logInPage) }
}

/** The screens an app may open after a log in, the last one loading with no frame. */
const LOG_IN_SCREENS = [
	{ path: '/contacts', title: 'Contacts' },
	{ path: '/contacts/missing', title: 'Route not found' },
	{ path: '/drafts/missing', title: 'Route not found' },
] as const

test.each(LOG_IN_SCREENS)(
	'speaks nothing and moves no focus as the first log in opens the frame at $path',
	async ({ path, title }) => {
		const { logIn } = renderLogInPage()

		await logIn(editorAppRouter(path), title)

		expectScreenOpenedSilently(title, 'the first log in')
	},
)

test.each(LOG_IN_SCREENS)(
	'speaks the title and moves the focus as a later log in opens $path again, in the same router or in a new one',
	async ({ path, title }) => {
		const router = editorAppRouter(path)
		const { logIn, logOut } = renderLogInPage()
		await logIn(router, title)

		for (const laterRouter of [router, editorAppRouter(path)]) {
			logOut()
			expect(assertiveText()).toBe('')
			await logIn(laterRouter, title)

			expect(assertiveText()).toBe(title)
			expect(document.activeElement).toBe(canvasElement())
		}
	},
)

test.each(['/contacts', undefined])(
	'speaks the title and moves the focus on the way back in an app whose moves are never pending, given location %s',
	async (location) => {
		const framedContacts = (
			<Frame.Root location={location} shownPath="/contacts">
				<Frame.Canvas>
					<Page title="Contacts">Maria Perez</Page>
				</Frame.Canvas>
			</Frame.Root>
		)
		const { rerender } = renderAdmin(framedContacts)
		await waitForAnimationFrames()
		setHasReaderUsedPage(true)

		rerender(<h1>Edit contact</h1>)
		rerender(framedContacts)
		await waitForAnimationFrames()

		expect(assertiveText()).toBe('Contacts')
		expect(document.activeElement).toBe(canvasElement())
	},
)

test.each([
	{ link: 'Open the locked draft', title: 'Locked draft', isStrictMode: false },
	{ link: 'Open the locked draft', title: 'Locked draft', isStrictMode: true },
	{ link: 'Open the missing draft', title: 'Route not found', isStrictMode: false },
	{ link: 'Open the missing draft', title: 'Route not found', isStrictMode: true },
])(
	'speaks $title and moves the focus once a screen that loads with no frame draws one, StrictMode $isStrictMode',
	async ({ link, title, isStrictMode }) => {
		await renderEditorApp('/contacts', isStrictMode)
		setHasReaderUsedPage(true)

		await pressLink(link)
		expect(document.querySelector('.godmin-layout')).toBeNull()
		await screen.findByRole('region', { name: title })
		await waitForAnimationFrames()

		expect(assertiveText()).toBe(title)
		expect(document.activeElement).toBe(canvasElement())
	},
)

test.each([
	{ link: 'Open the locked draft', title: 'Locked draft' },
	{ link: 'Open the missing draft', title: 'Route not found' },
])('speaks $title and moves the focus as Back opens its draft again from the editor', async ({ link, title }) => {
	const { router } = await renderEditorApp('/contacts')
	setHasReaderUsedPage(true)
	await pressLink(link)
	await screen.findByRole('region', { name: title })
	await waitForAnimationFrames()
	await act(() => router.navigate({ to: '/editor' }))
	await screen.findByRole('heading', { name: 'Edit contact' })
	expect(assertiveText()).toBe('')

	act(() => router.history.back())
	await screen.findByRole('region', { name: title })
	await waitForAnimationFrames()

	expect(assertiveText()).toBe(title)
	expect(document.activeElement).toBe(canvasElement())
})

test('speaks nothing and moves no focus as a record that loads after the first log in turns out missing', async () => {
	setHasReaderUsedPage(true)
	const { rerender } = renderAdmin(
		frameAround(
			'/contacts/one',
			<Page title="Contact">
				<LoadingScreen label="Loading contact" />
			</Page>,
		),
	)
	await waitForAnimationFrames()

	rerender(frameAround('/contacts/one', <RouteNotFound />))
	await waitForAnimationFrames()

	expectScreenOpenedSilently('Route not found', 'the first log in')
})

test('speaks nothing and moves no focus as the first log in opens a landing that sends the reader on', async () => {
	setHasReaderUsedPage(true)
	const { rerender } = renderAdmin(frameAround('/landing', <LoadingScreen label="Loading" />))
	await waitForAnimationFrames()

	rerender(frameAround('/contacts', <Page title="Contacts">Maria Perez</Page>))
	await waitForAnimationFrames()

	expectScreenOpenedSilently('Contacts', 'the first log in')
})

test.each([
	{ frame: 'whose router has shown no path', shownPath: undefined, title: undefined },
	{ frame: 'whose screen has no title yet', shownPath: '/contacts', title: undefined },
	{ frame: 'whose landing sends the reader on', shownPath: '/', title: 'Dashboard' },
])('speaks nothing and moves no focus as another frame ends the first load of one $frame', async (firstFrame) => {
	setHasReaderUsedPage(true)
	const loadingScreen = <LoadingScreen label="Loading contacts" />
	const { rerender } = renderAdmin(
		<Frame.Root key="first" location="/contacts" shownPath={firstFrame.shownPath}>
			<Frame.Canvas>
				{firstFrame.title === undefined ? loadingScreen : <Page title={firstFrame.title}>Welcome</Page>}
			</Frame.Canvas>
		</Frame.Root>,
	)
	await waitForAnimationFrames()

	rerender(
		<Frame.Root key="second" location="/contacts" shownPath="/contacts">
			<Frame.Canvas>
				<Page title="Contacts">Maria Perez</Page>
			</Frame.Canvas>
		</Frame.Root>,
	)
	await waitForAnimationFrames()

	expectScreenOpenedSilently('Contacts')
})

test('speaks the title and moves the focus as a later log in shows another path than before', async () => {
	const router = editorAppRouter('/contacts/missing')
	const { rerender } = renderAdmin(<RouterProvider router={router} />)
	setHasReaderUsedPage(true)
	await waitForAnimationFrames()
	rerender(<h1>Log in</h1>)
	void router.navigate({ to: '/contacts' })
	await waitForAnimationFrames()

	rerender(<RouterProvider router={router} />)
	await waitForAnimationFrames()

	expect(assertiveText()).toBe('Contacts')
	expect(document.activeElement).toBe(canvasElement())
})
