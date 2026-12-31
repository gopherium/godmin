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

/** Draws an admin whose screen holds only text: the log at /log, one short line at any other path. */
function TextAdmin({ path }: { path: string }) {
	const lines = path === '/log' ? LOG_LINES : ['Nothing to read.']
	return (
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Frame.Root location={path} shownPath={path}>
				<Frame.Bar />
				<Frame.Sidebar>
					<a href="#log">Log</a>
				</Frame.Sidebar>
				<Frame.Canvas>
					<Page key={path} title={path === '/log' ? 'Log' : 'Help'}>
						{lines.map((line) => (
							<p key={line}>{line}</p>
						))}
					</Page>
				</Frame.Canvas>
			</Frame.Root>
		</AdminRoot>
	)
}

/** Draws the log in a low window, moves the focus to its canvas with Tab from the menu, and returns the canvas. */
async function renderLogReachedWithTab() {
	await page.viewport(1280, 600)
	const { rerender } = render(<TextAdmin path="/log" />)
	const canvas = screen.getByRole('region', { name: 'Log' })
	screen.getByRole('link', { name: 'Log' }).focus()
	await userEvent.tab()
	expect(document.activeElement).toBe(canvas)
	return { canvas, rerender }
}

/** Waits for the browser to draw the given number of frames. */
async function waitForFrames(count: number): Promise<void> {
	for (let frameIndex = 0; frameIndex < count; frameIndex += 1) {
		await new Promise((resolve) => requestAnimationFrame(resolve))
	}
}

test('reaches a screen that holds only text with Tab, and scrolls it with Page Down', async () => {
	const { canvas } = await renderLogReachedWithTab()

	await userEvent.keyboard('{PageDown}')

	await expect.poll(() => canvas.scrollTop).toBeGreaterThan(0)
})

test('keeps the focus on the canvas Tab reached once a screen with nothing to scroll takes its place', async () => {
	const { canvas, rerender } = await renderLogReachedWithTab()

	rerender(<TextAdmin path="/help" />)
	await screen.findByRole('region', { name: 'Help' })
	await waitForFrames(3)

	expect(canvas.scrollHeight).toBeLessThanOrEqual(canvas.clientHeight)
	expect(document.activeElement).toBe(canvas)
})
