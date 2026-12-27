// SPDX-License-Identifier: Apache-2.0

import { RouterProvider } from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { editorAppRouter } from '../editor-app.js'
import { canvasElement } from '../sidebar-app.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** Draws the admin in a window 1280px wide. */
async function renderEditorApp(): Promise<void> {
	await page.viewport(1280, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<RouterProvider router={editorAppRouter('/contacts')} />
		</AdminRoot>,
	)
}

/** Clicks a link once its screen shows it. */
async function clickLink(name: string): Promise<void> {
	await userEvent.click(await screen.findByRole('link', { name }))
}

/** Returns the distance of the canvas from the start edge of the window. */
function canvasStart(): number {
	return canvasElement().getBoundingClientRect().x
}

test('keeps the canvas over the hidden sidebar as the reader comes back from a screen with no frame', async () => {
	await renderEditorApp()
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
