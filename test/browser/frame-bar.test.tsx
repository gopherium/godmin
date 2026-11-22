// SPDX-License-Identifier: Apache-2.0

import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { Frame } from '../../src/frame.js'

/** A write time limit in milliseconds no test here runs into. */
const PATIENT_LIMIT = 60_000

/** Draws a frame with a bar at a width, a sidebar beside the canvas unless the test leaves it out. */
async function drawFrameAt(width: number, sidebar = true) {
	await page.viewport(width, 800)
	render(
		<AdminRoot writeTimeout={PATIENT_LIMIT}>
			<Frame.Root>
				<Frame.Bar />
				{sidebar ? (
					<Frame.Sidebar>
						<p>Rows</p>
					</Frame.Sidebar>
				) : null}
				<Frame.Canvas>
					<p>Screen</p>
				</Frame.Canvas>
			</Frame.Root>
		</AdminRoot>,
	)
	await expect.poll(() => document.querySelector('.godmin-layout--bar .godmin-layout__canvas')).not.toBeNull()
}

/** Returns the box of the first element a selector finds, as x, y, width and height. */
function boxOf(selector: string): number[] {
	const box = (document.querySelector(selector) as Element).getBoundingClientRect()
	return [box.x, box.y, box.width, box.height]
}

test('draws a 64px bar across the top of a wide window, the sidebar and the canvas flush under it', async () => {
	await drawFrameAt(1280)

	expect(boxOf('.godmin-bar')).toEqual([0, 0, 1280, 64])
	expect(boxOf('.godmin-layout__sidebar')).toEqual([0, 64, 240, 736])
	expect(boxOf('.godmin-layout__canvas')).toEqual([240, 64, 1032, 728])
})

test('keeps the canvas 8px from the window start under a bar in a frame with no sidebar', async () => {
	await drawFrameAt(1280, false)

	expect(boxOf('.godmin-layout__canvas')).toEqual([8, 64, 1264, 728])
})

test('holds the start of the bar in a 64px square and the end at the window end', async () => {
	await drawFrameAt(1280)

	expect(boxOf('.godmin-bar__start')).toEqual([0, 0, 64, 64])
	const end = boxOf('.godmin-bar__end')
	expect(end[0] + end[2]).toBe(1280)
})

test('paints the bar with no fill, no shadow and no stacking, so the frame surface shows through it', async () => {
	await drawFrameAt(1280)

	const bar = getComputedStyle(document.querySelector('.godmin-bar') as Element)
	expect(bar.backgroundColor).toBe('rgba(0, 0, 0, 0)')
	expect(bar.boxShadow).toBe('none')
	expect(bar.zIndex).toBe('auto')
	expect(bar.borderBottomWidth).toBe('0px')
})

test('stacks the canvas over the sidebar under a bar and keeps its 12px corners', async () => {
	await drawFrameAt(1280)

	const canvas = getComputedStyle(document.querySelector('.godmin-layout__canvas') as Element)
	expect(getComputedStyle(document.querySelector('.godmin-layout__sidebar') as Element).zIndex).toBe('0')
	expect(canvas.zIndex).toBe('1')
	expect(canvas.borderTopLeftRadius).toBe('12px')
})

test.each([1280, 781])('paints the canvas at %ipx in its seed, its plain surface, with no shadow', async (width) => {
	await drawFrameAt(width)

	const canvas = getComputedStyle(document.querySelector('.godmin-layout__canvas') as Element)
	expect(canvas.backgroundColor).toBe('rgb(252, 252, 252)')
	expect(canvas.boxShadow).toBe('none')
})

test('lets the canvas meet the window start, end and corners below 782px under the bar', async () => {
	await drawFrameAt(781)

	const [x, y, width] = boxOf('.godmin-layout__canvas')
	expect([x, y, width]).toEqual([0, 64, 781])
	expect(getComputedStyle(document.querySelector('.godmin-layout__canvas') as Element).borderTopLeftRadius).toBe(
		'0px',
	)
})
