// SPDX-License-Identifier: Apache-2.0

import { composeStories } from '@storybook/react-vite'
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'

import { columnsOf, find } from '../../../stories/measure.js'
import * as records from '../../../stories/records.stories.js'

const { LongRecord } = composeStories(records)

/** The two boxes that scroll a record. */
const MAIN = '.godmin-page__main'
const SPLIT = '.godmin-page__split'

/** The page width the columns fold at. */
const FOLD = 824

/** How far a walk goes each side of the fold. */
const REACH = 24

/** The window that gives the fold, with the sidebar on screen. */
const FOLD_WINDOW_WIDTHS = [{ windowWidth: 1120 }]

/** Returns how far a box holds content past its height. */
function overflowOf(selector: string): number {
	const box = find(selector)
	return box.scrollHeight - box.clientHeight
}

/** Tells whether the details start past the end of the main work. */
function areColumnsSideBySide(): boolean {
	const { main, details } = columnsOf()
	return details.left > main.right
}

/** Returns the window widths of a walk across the fold, up and then down. */
function walkAcross(fold: number): number[] {
	const up = Array.from({ length: 2 * REACH + 1 }, (_, step) => fold - REACH + step)
	return [...up, ...up.toReversed()]
}

test('draws a real scrollbar on a long column', async () => {
	render(<LongRecord />)
	await expect.poll(() => overflowOf(MAIN)).toBeGreaterThan(0)

	expect(find(MAIN).offsetWidth).toBeGreaterThan(find(MAIN).clientWidth)
})

test.each(FOLD_WINDOW_WIDTHS)(
	'leaves the columns side by side when a record opens at the fold, at $windowWidth',
	async ({ windowWidth }) => {
		await page.viewport(windowWidth, 800)
		render(<LongRecord />)
		await expect.poll(() => columnsOf().page.width).toBe(FOLD)

		expect(areColumnsSideBySide()).toBe(true)
	},
)

test.each(FOLD_WINDOW_WIDTHS)(
	'folds at one width up and down, with one box scrolling, at $windowWidth',
	async ({ windowWidth }) => {
		await page.viewport(windowWidth - REACH, 800)
		render(<LongRecord />)

		for (const width of walkAcross(windowWidth)) {
			await page.viewport(width, 800)
			await expect.poll(() => columnsOf().page.width).toBe(FOLD + width - windowWidth)
			expect(areColumnsSideBySide(), `the columns at ${width}`).toBe(width >= windowWidth)
			expect(overflowOf(SPLIT) > 0 && overflowOf(MAIN) > 0, `two boxes scroll at ${width}`).toBe(false)
		}
	},
)
