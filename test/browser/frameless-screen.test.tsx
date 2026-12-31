// SPDX-License-Identifier: Apache-2.0

import { RouterProvider } from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { editorAppRouter } from '../editor-app.js'
import { canvasElement } from '../sidebar-app.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** Draws the admin at an address in a window 1280px wide, and returns its router. */
async function renderEditorAppAt(path: '/contacts' | '/editor'): Promise<ReturnType<typeof editorAppRouter>> {
	await page.viewport(1280, 800)
	const router = editorAppRouter(path)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<RouterProvider router={router} />
		</AdminRoot>,
	)
	return router
}

/** Returns the text the assertive live region holds. */
function assertiveText(): string | undefined {
	return document.getElementById('a11y-speak-assertive')?.textContent?.trim()
}

/** Clicks a link once its screen shows it. */
async function clickLink(name: string): Promise<void> {
	await userEvent.click(await screen.findByRole('link', { name }))
}

/** Reaches the first control of a screen, a link, with Tab once the screen shows it, and presses Enter on it. */
async function pressEnterOnLink(name: string): Promise<void> {
	const link = await screen.findByRole('link', { name })
	await userEvent.tab()
	expect(document.activeElement).toBe(link)
	await userEvent.keyboard('{Enter}')
}

/** Returns the distance of the canvas from the start edge of the window. */
function canvasStart(): number {
	return canvasElement().getBoundingClientRect().x
}

test('keeps the canvas over the hidden sidebar as the reader comes back from a screen with no frame', async () => {
	await renderEditorAppAt('/contacts')
	await userEvent.click(await screen.findByRole('button', { name: 'Menu' }))
	await expect.poll(canvasStart).toBe(8)
	await clickLink('Edit Maria Perez')
	const backLink = await screen.findByRole('link', { name: 'Back to contacts' })
	expect(document.querySelector('.godmin-layout')).toBeNull()

	await userEvent.click(backLink)

	await screen.findByRole('link', { name: 'Edit Maria Perez' })
	expect(canvasStart()).toBe(8)
	expect(screen.queryByRole('link', { name: 'All contacts' })).toBeNull()
})

test.each([
	{ press: 'Enter', openLink: pressEnterOnLink, isRinged: true },
	{ press: 'a click', openLink: clickLink, isRinged: false },
])(
	'speaks the title and focuses the canvas once $press brings the reader from a screen with no frame, ringed $isRinged',
	async ({ openLink, isRinged }) => {
		await renderEditorAppAt('/editor')

		await openLink('Back to contacts')

		await expect.poll(assertiveText).toBe('Contacts')
		expect(document.activeElement).toBe(canvasElement())
		expect(canvasElement().matches(':focus-visible')).toBe(isRinged)
	},
)

test('speaks the title and focuses the canvas as a log in after a log out shows the same screen', async () => {
	await page.viewport(1280, 800)
	const router = editorAppRouter('/contacts')
	const adminRoot = (children: ReactNode) => <AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>{children}</AdminRoot>
	const { rerender } = render(adminRoot(<RouterProvider router={router} />))
	await clickLink('All contacts')
	expect(assertiveText()).toBe('')

	rerender(adminRoot(<h1>Log in</h1>))
	rerender(adminRoot(<RouterProvider router={router} />))

	await expect.poll(assertiveText).toBe('Contacts')
	expect(document.activeElement).toBe(canvasElement())
})

test('speaks the title and focuses the canvas as Back opens a draft again that loads with no frame', async () => {
	const startViewTransition = vi.spyOn(document, 'startViewTransition')
	onTestFinished(() => startViewTransition.mockRestore())
	const router = await renderEditorAppAt('/contacts')
	await clickLink('Open the locked draft')
	await expect.poll(assertiveText).toBe('Locked draft')
	await startViewTransition.mock.results.at(-1)?.value.finished
	router.history.push('/editor')
	await screen.findByRole('heading', { name: 'Edit contact' })
	await startViewTransition.mock.results.at(-1)?.value.finished
	expect(document.querySelector('.godmin-layout')).toBeNull()
	expect(assertiveText()).toBe('')

	router.history.back()

	await expect.poll(assertiveText).toBe('Locked draft')
	expect(document.activeElement).toBe(canvasElement())
})
