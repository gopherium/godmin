// SPDX-License-Identifier: Apache-2.0

import { composeStories } from '@storybook/react-vite'
import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import * as stories from '../../stories/lists.stories.js'
import { backgroundOf, boxOf, edgesOf, find, middleAcross, middleDown, onTop } from '../../stories/measure.js'

const { WideTable } = composeStories(stories)

/** How far a test scrolls a wide table sideways. */
const SHIFT = 160

/** The box DataViews scrolls the rows of the list page in. */
const SCROLLER = '.godmin-page__list .dataviews-layout__container'

/** The window widths a list opens on the same columns at, from the widest. */
const WIDTHS = [1920, 1280, 999, 783, 782]

/** The window widths a wide table beside the menu freezes its checkbox and title at, 999 the narrowest that does. */
const WIDTHS_WITH_FROZEN_TITLE = [1920, 1280, 999]

/** The placement and the end line of a title that is not frozen. */
const UNFROZEN_TITLE = { position: 'static', line: 'none' }

/** The placement and the end line of a frozen title. */
const FROZEN_TITLE = { position: 'sticky', line: '""' }

/** Waits until GodMin marks the list wide, failing when it never does. */
async function waitForWideList(): Promise<void> {
	await expect.poll(() => document.querySelector('.godmin-page__list--wide')).not.toBeNull()
}

/** Returns the words of the header cells of the table a reader sees. */
function headerWords(): string[] {
	return [...document.querySelectorAll('.dataviews-view-table thead th')]
		.filter((cell) => cell.checkVisibility())
		.map((cell) => cell.textContent)
}

/** Returns how far the scroll box holds content past its width. */
function overflow(): number {
	const scroller = find(SCROLLER)
	return scroller.scrollWidth - scroller.clientWidth
}

/** Checks two positions meet within half a pixel. */
function near(actual: number, expected: number, what: string) {
	expect(Math.abs(actual - expected), what).toBeLessThan(0.5)
}

/** Returns how the title cell of the first row is placed and what its end line holds. */
function titlePlacement(): { position: string; line: string } {
	const title = edgesOf('Report 1').title.cell
	return { position: getComputedStyle(title).position, line: getComputedStyle(title, '::after').content }
}

test('shows the same columns at 1920, 1280, 999, 783 and 782', async () => {
	render(<WideTable />)
	const headerWordsByWidth: string[][] = []

	for (const width of WIDTHS) {
		await page.viewport(width, 800)
		await waitForWideList()
		expect(overflow(), `the table is wider than its space at ${width}`).toBeGreaterThan(1)
		headerWordsByWidth.push(headerWords())
	}

	expect(headerWordsByWidth[0].length).toBe(12)
	expect(headerWordsByWidth).toEqual(WIDTHS.map(() => headerWordsByWidth[0]))
})

test('freezes the title of a list beside the menu once the list is wider than 750px', async () => {
	render(<WideTable />)

	await page.viewport(998, 800)
	await waitForWideList()
	expect(boxOf('.godmin-page__list .dataviews-wrapper').width).toBe(750)
	expect(titlePlacement()).toEqual(UNFROZEN_TITLE)

	await page.viewport(999, 800)
	await expect.poll(titlePlacement).toEqual(FROZEN_TITLE)
})

test('freezes the title at 783 once the menu hides, and at no narrower width', async () => {
	await page.viewport(783, 800)
	render(<WideTable />)
	await waitForWideList()
	expect(titlePlacement()).toEqual(UNFROZEN_TITLE)

	await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
	await expect.poll(titlePlacement).toEqual(FROZEN_TITLE)

	for (const width of [782, 781]) {
		await page.viewport(width, 800)
		await expect.poll(titlePlacement, { message: `the title at ${width}` }).toEqual(UNFROZEN_TITLE)
		expect(boxOf('.godmin-page__list .dataviews-wrapper').width, `the list at ${width}`).toBeGreaterThan(750)
	}
})

test('keeps the checkbox and title frozen and the actions pinned at 1920', async () => {
	await page.viewport(1920, 1080)
	render(<WideTable />)
	await waitForWideList()
	expect(overflow()).toBeGreaterThan(SHIFT)
	const canvasBox = boxOf('.godmin-layout__canvas')
	const edgesBeforeScroll = edgesOf('Report 1')
	const rowBox = (edgesBeforeScroll.checkbox.cell.parentElement as HTMLElement).getBoundingClientRect()
	near(rowBox.left, canvasBox.left, 'the list starts at the canvas edge')
	near(edgesBeforeScroll.actions.box.right, canvasBox.right, 'the list ends at the canvas edge')

	find(SCROLLER).scrollLeft = SHIFT
	const edgesAfterScroll = edgesOf('Report 1')
	const tickedRowEdges = edgesOf('Report 2')
	const listBackground = backgroundOf(find('.godmin-page__list .dataviews-wrapper'))
	const tickedRowTint = backgroundOf(tickedRowEdges.title.cell.parentElement as HTMLElement)
	const titleAfterScroll = edgesAfterScroll.title
	const actionsAfterScroll = edgesAfterScroll.actions

	near(edgesAfterScroll.checkbox.box.left, edgesBeforeScroll.checkbox.box.left, 'the checkbox stays')
	near(titleAfterScroll.box.left, edgesBeforeScroll.title.box.left, 'the title stays')
	near(edgesAfterScroll.titleHeader.box.left, edgesBeforeScroll.titleHeader.box.left, 'the title header stays')
	near(actionsAfterScroll.box.right, edgesBeforeScroll.actions.box.right, 'the actions stay')
	near(edgesAfterScroll.first.box.left, edgesBeforeScroll.first.box.left - SHIFT, 'the other columns move')
	expect(onTop(titleAfterScroll.cell, titleAfterScroll.box.right - 2, middleDown(titleAfterScroll.box))).toBe(true)
	expect(onTop(actionsAfterScroll.cell, actionsAfterScroll.box.left + 2, middleDown(actionsAfterScroll.box))).toBe(
		true,
	)
	expect([backgroundOf(edgesAfterScroll.checkbox.cell), backgroundOf(titleAfterScroll.cell)]).toEqual([
		listBackground,
		listBackground,
	])
	expect([backgroundOf(tickedRowEdges.checkbox.cell), backgroundOf(tickedRowEdges.title.cell)]).toEqual([
		tickedRowTint,
		tickedRowTint,
	])
})

test('paints the frozen title over a cell drawn with opacity that scrolls under it at 1920', async () => {
	await page.viewport(1920, 1080)
	render(<WideTable />)
	await waitForWideList()
	const halfOpacityContent = edgesOf('Report 1').first.cell.firstElementChild as HTMLElement
	halfOpacityContent.style.opacity = '0.5'

	find(SCROLLER).scrollLeft = SHIFT
	const titleAfterScroll = edgesOf('Report 1').title
	const overlapX = titleAfterScroll.box.right - 2

	expect(halfOpacityContent.getBoundingClientRect().left, 'the cell reaches under the title').toBeLessThan(overlapX)
	expect(onTop(titleAfterScroll.cell, overlapX, middleDown(titleAfterScroll.box))).toBe(true)
})

test('draws the checkbox column of a wide table 16px wide after the 24px gutter at 1920, 1280 and 999', async () => {
	render(<WideTable />)

	for (const width of WIDTHS_WITH_FROZEN_TITLE) {
		await page.viewport(width, 800)
		await waitForWideList()
		const checkboxEdge = edgesOf('Report 1').checkbox
		const rowBox = (checkboxEdge.cell.parentElement as HTMLElement).getBoundingClientRect()

		near(checkboxEdge.box.width, 16, `the checkbox column at ${width}`)
		near(checkboxEdge.box.left - rowBox.left, 24, `the start gutter at ${width}`)
	}
})

test('starts the frozen title at 1280 where a table that fits starts it, before and after a scroll', async () => {
	await page.viewport(1280, 800)
	const fittingTable = render(<WideTable columns={2} />)
	const fittingTableEdges = edgesOf('Report 1')
	const titleOffset = fittingTableEdges.title.box.left - fittingTableEdges.checkbox.box.left
	fittingTable.unmount()
	render(<WideTable />)
	await waitForWideList()
	const edgesBeforeScroll = edgesOf('Report 1')
	const checkboxLeft = edgesBeforeScroll.checkbox.box.left

	find(SCROLLER).scrollLeft = SHIFT
	const edgesAfterScroll = edgesOf('Report 1')

	expect(titleOffset, 'the title of a table that fits starts after its checkbox column').toBeGreaterThan(0)
	near(edgesBeforeScroll.title.box.left - checkboxLeft, titleOffset, 'the frozen title')
	near(edgesBeforeScroll.titleHeader.box.left - checkboxLeft, titleOffset, 'the frozen title header')
	near(
		edgesAfterScroll.title.box.left - edgesAfterScroll.checkbox.box.left,
		titleOffset,
		'the frozen title once scrolled',
	)
})

test('keeps the header row over the frozen cells as the rows scroll down with no row ticked', async () => {
	await page.viewport(1280, 600)
	render(<WideTable />)
	await waitForWideList()
	const overlay = find('.dataviews-view-table__bulk-actions-overlay')
	await userEvent.click(within(overlay).getByRole('button', { name: 'Cancel' }))
	await expect.poll(() => overlay.hidden, { message: 'the bulk bar once the tick is cleared' }).toBe(true)
	const scroller = find(SCROLLER)
	const rowHeight = edgesOf('Report 1').title.box.height
	expect(scroller.scrollHeight - scroller.clientHeight, 'the rows scroll down by a row').toBeGreaterThan(rowHeight)

	scroller.scrollTop = rowHeight
	const header = edgesOf('Report 1').titleHeader

	expect(onTop(header.cell, middleAcross(header.box), middleDown(header.box))).toBe(true)
})

test('leaves a table that fits unfrozen', async () => {
	render(<WideTable columns={2} />)

	expect(overflow()).toBe(0)
	expect(document.querySelector('.godmin-page__list--wide')).toBeNull()
	expect(titlePlacement()).toEqual(UNFROZEN_TITLE)
})

test.each([
	{ columns: 2, width: 1100 },
	{ columns: 3, width: 1280 },
	{ columns: 4, width: 1480 },
])('opens a table of $columns columns that fits at $width unfrozen, its rows drawn with the frame', async (row) => {
	await page.viewport(row.width, 800)
	render(<WideTable columns={row.columns} />)

	await expect.poll(overflow).toBe(0)
	expect(document.querySelector('.godmin-page__list--wide')).toBeNull()
})

test('unfreezes the title once the menu hides and leaves room for every column', async () => {
	await page.viewport(1024, 800)
	render(<WideTable columns={3} />)
	await waitForWideList()

	await userEvent.click(screen.getByRole('button', { name: 'Menu' }))

	await expect.poll(overflow).toBe(0)
	expect(document.querySelector('.godmin-page__list--wide')).toBeNull()
})

test('keeps a wide table scrolled to its end as a column goes', async () => {
	await page.viewport(1280, 800)
	const { rerender } = render(<WideTable columns={8} />)
	await waitForWideList()
	const endOfEightColumns = overflow()
	rerender(<WideTable columns={9} />)
	await expect.poll(overflow).toBeGreaterThan(endOfEightColumns)
	find(SCROLLER).scrollLeft = endOfEightColumns

	rerender(<WideTable columns={8} />)

	await expect.poll(overflow).toBe(endOfEightColumns)
	expect(find(SCROLLER).scrollLeft).toBe(endOfEightColumns)
})

test("holds the frozen title at the right edge right to left, by godmin's logical properties only", async () => {
	render(
		<div dir="rtl">
			<WideTable />
		</div>,
	)
	await waitForWideList()
	const scroller = find(SCROLLER)
	const edgesBeforeScroll = edgesOf('Report 1')

	scroller.scrollLeft = -SHIFT
	const edgesAfterScroll = edgesOf('Report 1')

	expect(scroller.scrollLeft).toBe(-SHIFT)
	near(edgesAfterScroll.first.box.right, edgesBeforeScroll.first.box.right + SHIFT, 'the other columns move')
	near(edgesAfterScroll.title.box.right, edgesBeforeScroll.title.box.right, 'the title keeps its right edge')
	near(edgesAfterScroll.checkbox.box.right, edgesBeforeScroll.checkbox.box.right, 'the checkbox keeps its right edge')
})
