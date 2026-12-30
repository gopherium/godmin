// SPDX-License-Identifier: Apache-2.0

import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { Frame } from '../../src/frame.js'
import { Page } from '../../src/page.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** The lines of a log far taller than the window. */
const LOG_LINES = Array.from({ length: 80 }, (_, index) => `Line ${index + 1}`)

test('reaches a screen that holds only text with Tab, and scrolls it with Page Down', async () => {
	await page.viewport(1280, 600)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Frame.Root>
				<Frame.Bar />
				<Frame.Sidebar>
					<a href="#log">Log</a>
				</Frame.Sidebar>
				<Frame.Canvas>
					<Page title="Log">
						{LOG_LINES.map((line) => (
							<p key={line}>{line}</p>
						))}
					</Page>
				</Frame.Canvas>
			</Frame.Root>
		</AdminRoot>,
	)
	const canvas = screen.getByRole('region', { name: 'Log' })
	screen.getByRole('link', { name: 'Log' }).focus()

	await userEvent.tab()
	expect(document.activeElement).toBe(canvas)
	await userEvent.keyboard('{PageDown}')

	await expect.poll(() => canvas.scrollTop).toBeGreaterThan(0)
})
