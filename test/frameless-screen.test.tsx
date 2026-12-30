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

test('speaks nothing and moves no focus as the app leaves a screen with no frame during a first load', async () => {
	const { router } = await renderEditorApp('/editor')
	setHasReaderUsedPage(false)

	await act(() => router.navigate({ to: '/contacts', replace: true }))
	await waitForAnimationFrames()

	expectScreenOpenedSilently('Contacts')
})

test.each([
	{ path: '/contacts', title: 'Contacts' },
	{ path: '/contacts/missing', title: 'Route not found' },
	{ path: '/drafts/missing', title: 'Route not found' },
] as const)(
	'speaks nothing and moves no focus as the first log in and a later one open the frame at $path',
	async ({ path, title }) => {
		const router = editorAppRouter(path)
		const { rerender } = renderAdmin(<h1>Log in</h1>)
		setHasReaderUsedPage(true)

		for (const logIn of ['the first log in', 'a later log in']) {
			rerender(<RouterProvider router={router} />)
			await screen.findByRole('region', { name: title })
			await waitForAnimationFrames()

			expectScreenOpenedSilently(title, logIn)
			rerender(<h1>Log in</h1>)
		}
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

test('speaks nothing and moves no focus as a record that loads after a log in turns out missing', async () => {
	const frameAround = (shownScreen: ReactNode) => (
		<Frame.Root location="/contacts/one" shownPath="/contacts/one">
			<Frame.Canvas>{shownScreen}</Frame.Canvas>
		</Frame.Root>
	)
	setHasReaderUsedPage(true)
	const { rerender } = renderAdmin(
		frameAround(
			<Page title="Contact">
				<LoadingScreen label="Loading contact" />
			</Page>,
		),
	)
	await waitForAnimationFrames()

	rerender(frameAround(<RouteNotFound />))
	await waitForAnimationFrames()

	expectScreenOpenedSilently('Route not found', 'a log in')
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
