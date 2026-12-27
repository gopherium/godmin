// SPDX-License-Identifier: Apache-2.0

import '@wordpress/components/build-style/style.css'
import '@wordpress/dataviews/build-style/style.css'

import { render } from '@testing-library/react'
import { DataViews } from '@wordpress/dataviews'
import type { Field, View } from '@wordpress/dataviews'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'

import { ListPage } from '../../../stories/frames.js'
import { find } from '../../../stories/measure.js'

/** The box DataViews scrolls the rows of the list page in. */
const SCROLLER = '.godmin-page__list .dataviews-layout__container'

/** The class of a list whose checkbox and title are frozen. */
const WIDE_LIST_CLASS = 'godmin-page__list--wide'

/** The pixels of a window past 782px the menu and the edge of the canvas take beside the list. */
const WIDTH_BESIDE_LIST = 248

/** How many pixels past the width of the rows the list is, less than a scrollbar takes. */
const ROOM_PAST_ROWS = 7

/** A row of the sample list. */
interface Ticket {
	id: string
	title: string
}

/** The nine rows of the sample list, their titles longer than a frozen title is wide. */
const TICKETS: Ticket[] = Array.from({ length: 9 }, (_, index) => ({
	id: `${index + 1}`,
	title: `Ticket ${index + 1} asks why the last invoice shows two shipping charges`,
}))

/** The fields of the sample list, its title drawn in as many lines as it needs. */
const FIELDS: Field<Ticket>[] = [
	{
		id: 'title',
		label: 'Title',
		getValue: ({ item }) => item.title,
		render: ({ item }) => <span style={{ whiteSpace: 'normal' }}>{item.title}</span>,
	},
	...['Owner', 'Team', 'Queue', 'Office'].map((label) => ({ id: label, label, getValue: () => 'Second line support' })),
]

/** The view of the sample list. */
const VIEW: View = {
	type: 'table',
	titleField: 'title',
	fields: ['Owner', 'Team', 'Queue', 'Office'],
	page: 1,
	perPage: 10,
}

/** Renders a list page of nine tickets with checkboxes. */
function Tickets() {
	return (
		<ListPage>
			<DataViews
				data={TICKETS}
				fields={FIELDS}
				view={VIEW}
				onChangeView={() => {}}
				defaultLayouts={{ table: {} }}
				paginationInfo={{ totalItems: 9, totalPages: 1 }}
				actions={[{ id: 'close', label: 'Close', supportsBulk: true, callback: () => {} }]}
			/>
		</ListPage>
	)
}

/** Waits for a number of rendering updates. */
async function waitForAnimationFrames(count: number): Promise<void> {
	for (let frame = 0; frame < count; frame += 1) {
		await new Promise((done) => requestAnimationFrame(done))
	}
}

/** Returns how often the list is marked wide or unmarked during some rendering updates. */
async function markChangeCount(list: HTMLElement): Promise<number> {
	let changeCount = 0
	const observer = new MutationObserver((changes) => {
		changeCount += changes.length
	})
	observer.observe(list, { attributes: true, attributeFilter: ['class'] })
	await waitForAnimationFrames(30)
	observer.disconnect()
	return changeCount
}

test('keeps a list frozen at rest while only the freeze makes room, by lower rows with no scrollbar', async () => {
	await page.viewport(1000, 900)
	render(<Tickets />)
	await expect.poll(() => document.querySelector(`.${WIDE_LIST_CLASS}`)).not.toBeNull()
	const list = find('.godmin-page__list')
	const scroller = find(SCROLLER)
	list.classList.remove(WIDE_LIST_CLASS)
	const rowsWidth = scroller.scrollWidth
	list.classList.add(WIDE_LIST_CLASS)

	await page.viewport(rowsWidth + ROOM_PAST_ROWS + WIDTH_BESIDE_LIST, 900)
	await waitForAnimationFrames(20)

	expect(await markChangeCount(list)).toBe(0)
	expect(list.classList.contains(WIDE_LIST_CLASS)).toBe(true)
	expect(scroller.offsetWidth, 'the frozen rows need no scrollbar').toBe(scroller.clientWidth)
	list.classList.remove(WIDE_LIST_CLASS)
	expect(scroller.offsetWidth, 'the other rows need one').toBeGreaterThan(scroller.clientWidth)
})
