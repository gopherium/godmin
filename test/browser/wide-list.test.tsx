// SPDX-License-Identifier: Apache-2.0

import '@wordpress/components/build-style/style.css'
import '@wordpress/dataviews/build-style/style.css'

import { render } from '@testing-library/react'
import { DataViews } from '@wordpress/dataviews'
import type { Field, View } from '@wordpress/dataviews'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'

import { ListPage } from '../../stories/frames.js'
import { find } from '../../stories/measure.js'

/** The box DataViews scrolls the rows of the list page in. */
const SCROLLER = '.godmin-page__list .dataviews-layout__container'

/** The pixels of a window past 782px the menu and the edge of the canvas take beside the list. */
const WIDTH_BESIDE_LIST = 248

/** A row of the sample list. */
interface Invoice {
	id: string
	title: string
	state: string
}

/** The fields of the sample list. */
const FIELDS: Field<Invoice>[] = [
	{ id: 'title', label: 'Title', getValue: ({ item }) => item.title },
	{ id: 'state', label: 'State', getValue: ({ item }) => item.state },
	{ id: 'owner', label: 'Owner', getValue: () => 'Maria Perez, finance office' },
	{ id: 'email', label: 'Email', getValue: () => 'finance.invoices@example.com' },
	{ id: 'period', label: 'Period', getValue: () => 'January to March, first half' },
]

/** What the sample list shows: the title and the state of its second row, and its density. */
interface InvoicesProps {
	title?: string
	state?: string
	density?: 'balanced' | 'compact'
}

/** Renders a list page of three invoices with checkboxes. */
function Invoices({ title = 'Invoice 2', state = 'Paid', density = 'balanced' }: InvoicesProps) {
	const view: View = {
		type: 'table',
		titleField: 'title',
		fields: ['state', 'owner', 'email', 'period'],
		page: 1,
		perPage: 10,
		layout: { density },
	}
	return (
		<ListPage>
			<DataViews
				data={[
					{ id: '1', title: 'Invoice 1', state: 'Paid' },
					{ id: '2', title, state },
					{ id: '3', title: 'Invoice 3', state: 'Paid' },
				]}
				fields={FIELDS}
				view={view}
				onChangeView={() => {}}
				defaultLayouts={{ table: {} }}
				paginationInfo={{ totalItems: 3, totalPages: 1 }}
				actions={[{ id: 'send', label: 'Send', supportsBulk: true, callback: () => {} }]}
			/>
		</ListPage>
	)
}

/** Returns how far the scroll box holds content past its width. */
function overflow(): number {
	const scroller = find(SCROLLER)
	return scroller.scrollWidth - scroller.clientWidth
}

/** Returns the width the rows of the sample list take with nothing frozen, as in a window 782px wide. */
async function unfrozenRowsWidth(invoicesProps: InvoicesProps): Promise<number> {
	await page.viewport(782, 800)
	const { unmount } = render(<Invoices {...invoicesProps} />)
	await expect.poll(overflow).toBeGreaterThan(0)
	const { scrollWidth } = find(SCROLLER)
	unmount()
	return scrollWidth
}

test.each<{ change: string; before: InvoicesProps; after: InvoicesProps }>([
	{ change: 'a shorter state', before: { state: 'Waiting for the second review' }, after: { state: 'Paid' } },
	{ change: 'a shorter title', before: { title: 'Invoice of the audit office' }, after: { title: 'Invoice' } },
	{ change: 'the compact density', before: { density: 'balanced' }, after: { density: 'compact' } },
])('unfreezes the title once $change leaves room for every column', async ({ before, after }) => {
	const listWidth = ((await unfrozenRowsWidth(before)) + (await unfrozenRowsWidth(after))) / 2
	await page.viewport(Math.round(listWidth) + WIDTH_BESIDE_LIST, 800)
	const { rerender } = render(<Invoices {...before} />)
	await expect.poll(() => getComputedStyle(find('td:has(.dataviews-title-field)')).position).toBe('sticky')

	rerender(<Invoices {...after} />)

	await expect.poll(overflow).toBe(0)
	expect(document.querySelector('.godmin-page__list--wide')).toBeNull()
})
