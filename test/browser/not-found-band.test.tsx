// SPDX-License-Identifier: Apache-2.0

import { render } from '@testing-library/react'
import { Text } from '@wordpress/ui'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { Frame } from '../../src/frame.js'
import type { CanvasMode } from '../../src/frame.js'
import { RouteNotFound } from '../../src/route-not-found.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** How far the tests scroll the canvas, in pixels. */
const SCROLL_DISTANCE = 240

/** The space between the band's line and the content under it, the padding-lg the band copies. */
const CONTENT_GAP = 16

/** The lines of a not found screen taller than any window the tests use. */
const TALL_LINES = Array.from({ length: 60 }, (_, index) => `Line ${index + 1} of the reason.`)

/** Draws a not found screen whose content runs past the canvas, in a frame with a bar, at a width and canvas mode. */
async function renderTallNotFoundAt(width: number, canvasMode: CanvasMode = 'padded') {
	await page.viewport(width, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Frame.Root>
				<Frame.Bar />
				<Frame.Canvas canvas={canvasMode}>
					<RouteNotFound title="Add Post">
						{TALL_LINES.map((line) => (
							<Text key={line} variant="body-md" render={<p />}>
								{line}
							</Text>
						))}
					</RouteNotFound>
				</Frame.Canvas>
			</Frame.Root>
		</AdminRoot>,
	)
	await expect.poll(() => document.querySelector('.godmin-layout--bar .godmin-not-found__header')).not.toBeNull()
}

/** Returns the canvas of the frame. */
function canvasElement(): HTMLElement {
	return document.querySelector('.godmin-layout__canvas') as HTMLElement
}

/** Returns the top of the canvas inside its border, where its padding starts. */
function canvasInnerTop(): number {
	const canvas = canvasElement()
	return canvas.getBoundingClientRect().top + canvas.clientTop
}

/** Returns the box of the band of the not found screen. */
function bandBox(): DOMRect {
	return (document.querySelector('.godmin-not-found__header') as HTMLElement).getBoundingClientRect()
}

/** Returns the top of the first line of the not found screen's content. */
function firstLineTop(): number {
	return (document.querySelector('.godmin-not-found__content > p') as HTMLElement).getBoundingClientRect().top
}

test.each([1280, 390])('draws the band at the canvas top and the content 16px under it at %ipx', async (width) => {
	await renderTallNotFoundAt(width)

	expect(bandBox().top, 'the band top').toBeCloseTo(canvasInnerTop(), 0)
	expect(firstLineTop() - bandBox().bottom, 'the space under the band').toBeCloseTo(CONTENT_GAP, 0)
})

test.each([1280, 390])('keeps the band at the canvas top once the canvas scrolls at %ipx', async (width) => {
	await renderTallNotFoundAt(width)
	const canvas = canvasElement()

	canvas.scrollTop = SCROLL_DISTANCE
	await expect.poll(() => canvas.scrollTop, { message: 'the canvas scrolled' }).toBe(SCROLL_DISTANCE)

	expect(bandBox().top, 'the band top').toBeCloseTo(canvasInnerTop(), 0)
	expect(firstLineTop(), 'the first line under the band').toBeLessThan(bandBox().top)
})

test.each([1280, 390])('lets the wheel scroll the not found screen on a bleed canvas at %ipx', async (width) => {
	await renderTallNotFoundAt(width, 'bleed')
	const canvas = canvasElement()

	await userEvent.wheel(canvas, { delta: { y: SCROLL_DISTANCE } })
	await expect.poll(() => canvas.scrollTop, { message: 'the canvas scrolled' }).toBeGreaterThan(0)

	expect(bandBox().top, 'the band top').toBeCloseTo(canvasInnerTop(), 0)
})
