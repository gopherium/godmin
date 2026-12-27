// SPDX-License-Identifier: Apache-2.0

import { RouterProvider } from '@tanstack/react-router'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, expect, test } from 'vitest'

import { Frame } from '../src/frame.js'
import { getAnnouncement, installTestEnvironment, renderAdmin, setViewport } from '../src/testing.js'
import { editorAppRouter } from './editor-app.js'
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
async function renderEditorApp(path: '/contacts' | '/editor', isStrictMode = false) {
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

/** Expects the contacts to show with no title spoken and the focus on nothing. */
function expectContactsOpenedSilently(openedBy = 'the app'): void {
	expect(screen.getByRole('link', { name: 'Edit Maria Perez' })).not.toBeNull()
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

	expectContactsOpenedSilently()
})

test('speaks nothing and moves no focus as the first log in and a later one open the frame', async () => {
	const router = editorAppRouter('/contacts')
	const { rerender } = renderAdmin(<h1>Log in</h1>)
	setHasReaderUsedPage(true)

	for (const logIn of ['the first log in', 'a later log in']) {
		rerender(<RouterProvider router={router} />)
		await waitForAnimationFrames()

		expectContactsOpenedSilently(logIn)
		rerender(<h1>Log in</h1>)
	}
})
