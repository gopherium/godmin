// SPDX-License-Identifier: Apache-2.0

import { RouterProvider } from '@tanstack/react-router'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'

import { Frame } from '../src/frame.js'
import { installTestEnvironment, renderAdmin, setViewport } from '../src/testing.js'
import { editorAppRouter } from './editor-app.js'

installTestEnvironment()

/** Waits for some rendering updates, more than a screen needs to settle. */
async function waitForAnimationFrames(count = 4): Promise<void> {
	await act(async () => {
		for (let frame = 0; frame < count; frame += 1) {
			await new Promise((done) => requestAnimationFrame(done))
		}
	})
}

/** Draws the admin in a wide window, and waits until its first screen has settled. */
async function renderEditorApp() {
	setViewport({ width: 1280 })
	renderAdmin(<RouterProvider router={editorAppRouter('/contacts')} />)
	await waitForAnimationFrames()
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

test('keeps the sidebar hidden once the reader comes back from a screen with no frame', async () => {
	await renderEditorApp()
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
