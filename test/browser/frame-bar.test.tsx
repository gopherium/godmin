// SPDX-License-Identifier: Apache-2.0

import { RouterProvider } from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import { Menu } from '@wordpress/ui'
import { useLayoutEffect } from 'react'
import type { ReactNode } from 'react'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { Frame } from '../../src/frame.js'
import { sidebarAppRouter } from '../sidebar-app.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** What a frame holds beside its canvas, and what its canvas holds. */
interface FrameParts {
	/** Whether the frame has a bar holding Account, true when absent. */
	hasBar?: boolean
	/** Whether the frame has a sidebar, true when absent. */
	hasSidebar?: boolean
	/** The screen in the canvas, one line of text when absent. */
	screenContent?: ReactNode
}

/** Returns the tree of a frame with a bar and a sidebar, less the ones a test leaves out. */
function frameTree({ hasBar = true, hasSidebar = true, screenContent = <p>Screen</p> }: FrameParts) {
	return (
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Frame.Root>
				{hasBar ? (
					<Frame.Bar
						account={{
							name: 'Maria Perez',
							menu: (
								<Menu.Item>
									<Menu.ItemLabel>Log out</Menu.ItemLabel>
								</Menu.Item>
							),
						}}
					/>
				) : null}
				{hasSidebar ? (
					<Frame.Sidebar>
						<p>Rows</p>
					</Frame.Sidebar>
				) : null}
				<Frame.Canvas>{screenContent}</Frame.Canvas>
			</Frame.Root>
		</AdminRoot>
	)
}

/** Draws a frame at a window width, waits for its canvas, and returns the testing library render result. */
async function renderFrameAt(width: number, frameParts: FrameParts = {}) {
	await page.viewport(width, 800)
	const renderResult = render(frameTree(frameParts))
	await expect.poll(() => document.querySelector('.godmin-layout__canvas')).not.toBeNull()
	return renderResult
}

/** Returns the box of the first element a selector finds, as x, y, width and height. */
function boxOf(selector: string): number[] {
	const box = (document.querySelector(selector) as Element).getBoundingClientRect()
	return [box.x, box.y, box.width, box.height]
}

test('draws a 64px bar across the top of a wide window, the sidebar and the canvas flush under it', async () => {
	await renderFrameAt(1280)

	expect(boxOf('.godmin-bar')).toEqual([0, 0, 1280, 64])
	expect(boxOf('.godmin-layout__sidebar')).toEqual([0, 64, 240, 736])
	expect(boxOf('.godmin-layout__canvas')).toEqual([240, 64, 1032, 728])
})

test('keeps the canvas 8px from the window start under a bar in a frame with no sidebar', async () => {
	await renderFrameAt(1280, { hasSidebar: false })

	expect(boxOf('.godmin-layout__canvas')).toEqual([8, 64, 1264, 728])
})

test('sets the canvas 16px from the top, the end and the bottom of the window once the bar goes', async () => {
	const { rerender } = await renderFrameAt(1280)

	rerender(frameTree({ hasBar: false }))

	await expect.poll(() => boxOf('.godmin-layout__canvas')).toEqual([240, 16, 1024, 768])
})

/** A screen that measures its canvas as it mounts, as x, y, width and height, and draws nothing. */
function CanvasMeasuringScreen({ onMeasure }: { onMeasure: (canvasBox: number[]) => void }): null {
	useLayoutEffect(() => {
		onMeasure(boxOf('.godmin-layout__canvas'))
	}, [onMeasure])
	return null
}

test.each([
	{ frame: 'a frame with a sidebar', width: 1280, hasSidebar: true, canvasBox: [240, 64, 1032, 728] },
	{ frame: 'a frame with no sidebar', width: 1280, hasSidebar: false, canvasBox: [8, 64, 1264, 728] },
	{ frame: 'the narrowest frame with a sidebar', width: 782, hasSidebar: true, canvasBox: [240, 64, 534, 728] },
])('lays the canvas of $frame out in its place before a screen measures it as it mounts', async (row) => {
	const measuredBoxes: number[][] = []
	const screenContent = <CanvasMeasuringScreen onMeasure={(canvasBox) => measuredBoxes.push(canvasBox)} />

	await renderFrameAt(row.width, { hasSidebar: row.hasSidebar, screenContent })

	expect(measuredBoxes[0]).toEqual(row.canvasBox)
})

test('holds the start of the bar in a 64px square and the end at the window end', async () => {
	await renderFrameAt(1280)

	expect(boxOf('.godmin-bar__start')).toEqual([0, 0, 64, 64])
	const endBox = boxOf('.godmin-bar__end')
	expect(endBox[0] + endBox[2]).toBe(1280)
})

test('paints the bar with no fill, no shadow and no stacking, so the frame surface shows through it', async () => {
	await renderFrameAt(1280)

	const barStyle = getComputedStyle(document.querySelector('.godmin-bar') as Element)
	expect(barStyle.backgroundColor).toBe('rgba(0, 0, 0, 0)')
	expect(barStyle.boxShadow).toBe('none')
	expect(barStyle.zIndex).toBe('auto')
	expect(barStyle.borderBottomWidth).toBe('0px')
})

test('stacks the canvas over the sidebar under a bar and keeps its 12px corners', async () => {
	await renderFrameAt(1280)

	const canvasStyle = getComputedStyle(document.querySelector('.godmin-layout__canvas') as Element)
	expect(getComputedStyle(document.querySelector('.godmin-layout__sidebar') as Element).zIndex).toBe('0')
	expect(canvasStyle.zIndex).toBe('1')
	expect(canvasStyle.borderTopLeftRadius).toBe('12px')
})

test.each([1280, 781])('paints the canvas at %ipx in its seed, its plain surface, with no shadow', async (width) => {
	await renderFrameAt(width)

	const canvasStyle = getComputedStyle(document.querySelector('.godmin-layout__canvas') as Element)
	expect(canvasStyle.backgroundColor).toBe('rgb(252, 252, 252)')
	expect(canvasStyle.boxShadow).toBe('none')
})

test('lets the canvas meet the window start, end and corners below 782px, flush under the 46px bar', async () => {
	await renderFrameAt(781)

	await expect.poll(() => boxOf('.godmin-layout__canvas')).toEqual([0, 46, 781, 754])
	expect(getComputedStyle(document.querySelector('.godmin-layout__canvas') as Element).borderTopLeftRadius).toBe(
		'0px',
	)
})

/** Returns the bar height the root names, as the stylesheet sets it at the window's width. */
function barHeight(): string {
	return getComputedStyle(document.documentElement).getPropertyValue('--godmin-bar-height').trim()
}

test.each([781, 600, 390, 320])(
	'draws a clear 46px bar at %ipx with Menu filling the 52 by 46 slot at its start, its glyph at 14 and 11',
	async (width) => {
		await renderFrameAt(width)

		await expect.poll(() => boxOf('.godmin-bar')).toEqual([0, 0, width, 46])
		expect(barHeight()).toBe('46px')
		expect(getComputedStyle(document.querySelector('.godmin-bar') as Element).backgroundColor).toBe(
			'rgba(0, 0, 0, 0)',
		)
		expect(boxOf('.godmin-bar__start')).toEqual([0, 0, 52, 46])
		expect(boxOf('.godmin-bar__start .godmin-layout__menu')).toEqual([0, 0, 52, 46])
		expect(boxOf('.godmin-bar__start .godmin-layout__menu svg')).toEqual([14, 11, 24, 24])
		expect(getComputedStyle(document.querySelector('.godmin-layout__menu') as Element).borderTopLeftRadius).toBe(
			'0px',
		)
	},
)

test('keeps the 64px bar at 782px, where the window is wide', async () => {
	await renderFrameAt(782)

	await expect.poll(() => boxOf('.godmin-bar')).toEqual([0, 0, 782, 64])
	expect(barHeight()).toBe('64px')
})

test('leaves the start of the 46px bar empty in a frame with no sidebar, Account at the end edge', async () => {
	await renderFrameAt(390, { hasSidebar: false })

	await expect.poll(() => boxOf('.godmin-layout__canvas')).toEqual([0, 46, 390, 754])
	expect(boxOf('.godmin-bar__start')[2]).toBe(0)
	expect(boxOf('.godmin-bar__global .godmin-bar__button')).toEqual([338, 0, 52, 46])
})

test('names no app in the 46px bar, for the eye or for a screen reader', async () => {
	await page.viewport(390, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<RouterProvider router={sidebarAppRouter('/posts', { hasBar: true })} />
		</AdminRoot>,
	)
	await screen.findByText('Posts page')

	const bar = document.querySelector('.godmin-bar') as HTMLElement
	expect(bar.textContent).not.toContain('Acme')
	expect(within(bar).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
		'Open navigation',
		'Account',
	])
})
