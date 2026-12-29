// SPDX-License-Identifier: Apache-2.0

import { render } from '@testing-library/react'
import { Text } from '@wordpress/ui'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { Frame } from '../../src/frame.js'
import type { FrameCanvasProps } from '../../src/frame.js'
import { ErrorNotice, Page } from '../../src/page.js'
import { RouteNotFound } from '../../src/route-not-found.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** How far the tests scroll the canvas, in pixels. */
const SCROLL_DISTANCE = 240

/** The space between the band's line and the content under it, the padding-lg the band copies. */
const CONTENT_GAP = 16

/** The lines of a not found screen taller than any window the tests use. */
const TALL_LINES = Array.from({ length: 60 }, (_, index) => `Line ${index + 1} of the reason.`)

/** A not found screen whose content runs past the canvas. */
const TALL_NOT_FOUND = (
	<RouteNotFound title="Add Post">
		{TALL_LINES.map((line) => (
			<Text key={line} variant="body-md" render={<p />}>
				{line}
			</Text>
		))}
	</RouteNotFound>
)

/** Draws a canvas that shows a not found screen, in a frame with a bar, at a width. */
async function renderCanvasAt(width: number, canvasProps: FrameCanvasProps) {
	await page.viewport(width, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Frame.Root>
				<Frame.Bar />
				<Frame.Canvas {...canvasProps} />
			</Frame.Root>
		</AdminRoot>,
	)
	await expect.poll(() => document.querySelector('.godmin-layout--bar .godmin-not-found__header')).not.toBeNull()
}

/** Draws a not found screen whose content runs past the canvas, in a frame with a bar, at a width. */
async function renderTallNotFoundAt(width: number) {
	await renderCanvasAt(width, { children: TALL_NOT_FOUND })
}

/** Draws nothing, as a notice does while it has nothing to tell. */
function EmptyNotice() {
	return null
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

/** Returns the left edge of the canvas inside its border, where its padding starts. */
function canvasInnerLeft(): number {
	const canvas = canvasElement()
	return canvas.getBoundingClientRect().left + canvas.clientLeft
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

test.each([1280, 390])('draws the band at the canvas top when the notices draw nothing at %ipx', async (width) => {
	await renderCanvasAt(width, { children: <RouteNotFound />, notices: <EmptyNotice /> })

	expect(document.querySelector('.godmin-layout__notices'), 'the notices element').not.toBeNull()
	expect(bandBox().top, 'the band top').toBeCloseTo(canvasInnerTop(), 0)
})

test.each([1280, 390])('draws the band 16px under a notice at %ipx', async (width) => {
	await renderCanvasAt(width, { children: <RouteNotFound />, notices: <ErrorNotice>No connection.</ErrorNotice> })
	const notices = document.querySelector('.godmin-layout__notices') as HTMLElement

	expect(bandBox().top - notices.getBoundingClientRect().bottom, 'the space over the band').toBeCloseTo(CONTENT_GAP, 0)
})

test.each([
	{ pageKind: 'a Page', isList: false, canvas: 'padded', width: 1280 },
	{ pageKind: 'a Page', isList: false, canvas: 'padded', width: 390 },
	{ pageKind: 'a Page', isList: false, canvas: 'bleed', width: 1280 },
	{ pageKind: 'a list Page', isList: true, canvas: 'padded', width: 1280 },
	{ pageKind: 'a list Page', isList: true, canvas: 'padded', width: 390 },
	{ pageKind: 'a list Page', isList: true, canvas: 'bleed', width: 1280 },
] as const)(
	'draws the band 16px under the subtitle of $pageKind, from edge to edge of a $canvas canvas at $width px',
	async ({ isList, canvas, width }) => {
		const children = (
			<Page title="Posts" subtitle="Every post of the site." isList={isList}>
				<RouteNotFound />
			</Page>
		)

		await renderCanvasAt(width, { children, canvas })

		const subtitle = document.querySelector('.godmin-page__subtitle') as HTMLElement
		const subtitleBottom = subtitle.getBoundingClientRect().bottom
		expect(bandBox().top - subtitleBottom, 'the space over the band').toBeCloseTo(CONTENT_GAP, 0)
		expect(bandBox().left, 'the start of the band').toBeCloseTo(canvasInnerLeft(), 0)
		expect(bandBox().width, 'the width of the band').toBeCloseTo(canvasElement().clientWidth, 0)
	},
)

test.each([
	{ place: 'alone', width: 1280, children: TALL_NOT_FOUND },
	{ place: 'alone', width: 390, children: TALL_NOT_FOUND },
	{ place: 'inside a Page', width: 1280, children: <Page title="Posts">{TALL_NOT_FOUND}</Page> },
	{ place: 'inside a Page', width: 390, children: <Page title="Posts">{TALL_NOT_FOUND}</Page> },
	{ place: 'inside an element of the app', width: 1280, children: <div>{TALL_NOT_FOUND}</div> },
	{ place: 'inside an element of the app', width: 390, children: <div>{TALL_NOT_FOUND}</div> },
])('lets the wheel scroll the not found screen $place on a bleed canvas at $width px', async ({ width, children }) => {
	await renderCanvasAt(width, { children, canvas: 'bleed' })
	const canvas = canvasElement()

	await userEvent.wheel(canvas, { delta: { y: SCROLL_DISTANCE } })
	await expect.poll(() => canvas.scrollTop, { message: 'the canvas scrolled' }).toBeGreaterThan(0)

	await expect.poll(() => bandBox().top, { message: 'the band top' }).toBeCloseTo(canvasInnerTop(), 0)
})

test('hides the overflow of a Page on a bleed canvas again once its not found screen leaves', async () => {
	await renderCanvasAt(1280, { children: <Page title="Posts">{TALL_NOT_FOUND}</Page>, canvas: 'bleed' })
	expect(getComputedStyle(canvasElement()).overflowY).toBe('auto')

	document.querySelector('.godmin-not-found')?.remove()

	expect(getComputedStyle(canvasElement()).overflowY).toBe('hidden')
})
