// SPDX-License-Identifier: Apache-2.0

import '@wordpress/components/build-style/style.css'
import '@wordpress/dataviews/build-style/style.css'

import { render, within } from '@testing-library/react'
import { DataViews } from '@wordpress/dataviews'
import type { Action, Field, View } from '@wordpress/dataviews'
import { chevronDown } from '@wordpress/icons'
import { Button, Calendar, Collapsible, Icon } from '@wordpress/ui'
import type { ReactNode } from 'react'
import { expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { ListPage } from '../../stories/frames.js'
import { find } from '../../stories/measure.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** The record both tables show. */
interface Report {
	id: string
	title: string
	status: string
}

/** The one report both tables show. */
const REPORT: Report = { id: '1', title: 'Report 1', status: 'Sent' }

/** The two columns of the DataViews table before its actions. */
const REPORT_FIELDS: Field<Report>[] = [
	{ id: 'title', label: 'Title', getValue: ({ item }) => item.title },
	{ id: 'status', label: 'Status', getValue: ({ item }) => item.status },
]

/** The view of the DataViews table. */
const TABLE_VIEW: View = { type: 'table', titleField: 'title', fields: ['status'], page: 1, perPage: 20 }

/** The one row action of both tables. */
const ARCHIVE_ACTION: Action<Report> = { id: 'archive', label: 'Archive', callback: () => {} }

/** The title DataViews draws as a link. */
const DATAVIEWS_TITLE_LINK = '.dataviews-title-field--clickable'

/** The parts godmin draws as that title, each with where a test finds it. */
const PARTS_DRAWN_AS_TITLE = [
	{ part: 'a title link', selector: '.godmin-table__title a' },
	{ part: 'the label that opens a row', selector: '.godmin-table__toggle' },
]

/** Whether a table draws an actions column. */
interface TableProps {
	hasActions?: boolean
}

/** Whether both tables draw an actions column, and the reading direction of the page around them. */
interface BothTablesProps extends TableProps {
	direction?: 'ltr' | 'rtl'
}

/** Renders the report in a DataViews table, its title a link. */
function DataViewsTable({ hasActions = false }: TableProps) {
	return (
		<DataViews
			data={[REPORT]}
			fields={REPORT_FIELDS}
			view={TABLE_VIEW}
			onChangeView={() => {}}
			defaultLayouts={{ table: {} }}
			paginationInfo={{ totalItems: 1, totalPages: 1 }}
			actions={hasActions ? [ARCHIVE_ACTION] : []}
			renderItemLink={({ item, ...linkProps }) => <a href={`#${item.id}`} {...linkProps} />}
		/>
	)
}

/** Renders the report as a row of a godmin table, with the title it is given. */
function GodminRow({ title, hasActions }: TableProps & { title: ReactNode }) {
	return (
		<tr>
			<td className="godmin-table__title">
				<div className="godmin-table__cell">{title}</div>
			</td>
			<td>
				<div className="godmin-table__cell">{REPORT.status}</div>
			</td>
			{hasActions ? (
				<td className="godmin-table__actions">
					<div className="godmin-table__cell">
						<Button variant="outline" size="compact">
							{ARCHIVE_ACTION.label as string}
						</Button>
					</div>
				</td>
			) : null}
		</tr>
	)
}

/** Renders the report in a godmin table twice, its title a link, then the label that opens its row. */
function GodminTable({ hasActions = false }: TableProps) {
	return (
		<table className="godmin-table">
			<thead>
				<tr>
					<th scope="col">Title</th>
					<th scope="col">Status</th>
					{hasActions ? (
						<th scope="col" className="godmin-table__actions">
							Actions
						</th>
					) : null}
				</tr>
			</thead>
			<Collapsible.Root render={<tbody />}>
				<GodminRow hasActions={hasActions} title={<a href={`#${REPORT.id}`}>{REPORT.title}</a>} />
				<GodminRow
					hasActions={hasActions}
					title={
						<Collapsible.Trigger className="godmin-table__toggle">
							<Icon icon={chevronDown} className="godmin-table__toggle-icon" />
							{REPORT.title}
						</Collapsible.Trigger>
					}
				/>
			</Collapsible.Root>
		</table>
	)
}

/** Draws the DataViews table above the godmin table. */
function drawBothTables({ hasActions = false, direction = 'ltr' }: BothTablesProps = {}) {
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<div dir={direction}>
				<DataViewsTable hasActions={hasActions} />
				<GodminTable hasActions={hasActions} />
			</div>
		</AdminRoot>,
	)
}

/** Returns how a title draws its text, and the pointer over it. */
function textStyleOf(title: Element) {
	const { color, cursor, textDecorationLine } = getComputedStyle(title)
	return { color, cursor, textDecorationLine }
}

/** Returns the ring a title draws. */
function focusRingOf(title: Element) {
	const { borderRadius, outlineColor, outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(title)
	return { borderRadius, outlineColor, outlineOffset, outlineStyle, outlineWidth }
}

/** Focuses an element after a key press, as a reader moving by keyboard does. */
async function focusByKeyboard(element: HTMLElement) {
	await userEvent.keyboard('{Shift}')
	element.focus()
}

/** Draws a table alone on a list page and returns the space its header row and first row keep after their last cell. */
function rowEndSpacesOnListPage(table: ReactNode, tableSelector: string): number[] {
	const { unmount } = render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<ListPage>{table}</ListPage>
		</AdminRoot>,
	)
	const endSpaces = ['thead tr', 'tbody tr'].map((rowSelector) => {
		const row = find(`${tableSelector} ${rowSelector}`)
		const lastCell = row.lastElementChild as HTMLElement
		const spaceAfterCell = row.getBoundingClientRect().right - lastCell.getBoundingClientRect().right
		return Math.round(spaceAfterCell + parseFloat(getComputedStyle(lastCell).paddingInlineEnd))
	})
	unmount()
	return endSpaces
}

/** Returns how the header cell and the first body cell of an actions column pad and align what they hold. */
function actionsCellStylesOf(cellSelector: string) {
	return ['thead', 'tbody'].map((section) => {
		const { paddingInlineStart, textAlign } = getComputedStyle(find(`${section} ${cellSelector}`))
		return { paddingInlineStart, textAlign }
	})
}

/** Returns the box the text of an element fills. */
function textBoxOf(element: Element): DOMRect {
	const range = document.createRange()
	range.selectNodeContents(element)
	return range.getBoundingClientRect()
}

/** Returns which side of its cell a text of a table sits closer to. */
function sideOfText(tableSelector: string, text: string): 'left' | 'right' {
	const [element] = within(find(tableSelector)).getAllByText(text)
	const textBox = textBoxOf(element)
	const cellBox = (element.closest('th, td') as HTMLElement).getBoundingClientRect()
	return textBox.left - cellBox.left < cellBox.right - textBox.right ? 'left' : 'right'
}

test.each(PARTS_DRAWN_AS_TITLE)('draws $part at rest as DataViews draws a title', ({ selector }) => {
	drawBothTables()
	const dataviewsTextStyle = textStyleOf(find(DATAVIEWS_TITLE_LINK))

	expect(dataviewsTextStyle.textDecorationLine, 'godmin draws a DataViews title with no underline at rest').toBe('none')
	expect(textStyleOf(find(selector))).toEqual(dataviewsTextStyle)
})

test.each(PARTS_DRAWN_AS_TITLE)('underlines $part under the pointer as DataViews underlines a title', async ({
	selector,
}) => {
	drawBothTables()

	await userEvent.hover(find(DATAVIEWS_TITLE_LINK))
	const dataviewsTextStyle = textStyleOf(find(DATAVIEWS_TITLE_LINK))
	await userEvent.hover(find(selector))

	expect(dataviewsTextStyle.textDecorationLine, 'DataViews underlines its title').toBe('underline')
	expect(textStyleOf(find(selector))).toEqual(dataviewsTextStyle)
})

test.each(PARTS_DRAWN_AS_TITLE)('rings $part the keyboard reaches as DataViews rings a title', async ({ selector }) => {
	drawBothTables()

	await focusByKeyboard(find(DATAVIEWS_TITLE_LINK))
	const dataviewsRing = focusRingOf(find(DATAVIEWS_TITLE_LINK))
	await focusByKeyboard(find(selector))

	expect(dataviewsRing.outlineStyle, 'DataViews rings its title').toBe('solid')
	expect(focusRingOf(find(selector))).toEqual(dataviewsRing)
})

test.each([
	{ hasActions: true, endSpace: 24, tableKind: 'with row actions' },
	{ hasActions: false, endSpace: 32, tableKind: 'with no row actions' },
])('ends a list page table $tableKind $endSpace px from its edge, as DataViews does', ({ hasActions, endSpace }) => {
	const dataviewsEndSpaces = rowEndSpacesOnListPage(<DataViewsTable hasActions={hasActions} />, '.dataviews-view-table')

	expect(dataviewsEndSpaces, 'the header row and the first row of DataViews').toEqual([endSpace, endSpace])
	expect(rowEndSpacesOnListPage(<GodminTable hasActions={hasActions} />, '.godmin-table')).toEqual(dataviewsEndSpaces)
})

test('sets the row actions at the end of their column, 36px after its start, as DataViews does', () => {
	drawBothTables({ hasActions: true })
	const dataviewsCellStyles = actionsCellStylesOf('.dataviews-view-table__actions-column')
	const headerTextBox = textBoxOf(find('thead .godmin-table__actions'))
	const buttonBox = find('.godmin-table__actions button').getBoundingClientRect()

	expect(dataviewsCellStyles, 'the header cell and the first body cell of DataViews').toEqual([
		{ paddingInlineStart: '36px', textAlign: 'end' },
		{ paddingInlineStart: '36px', textAlign: 'end' },
	])
	expect(actionsCellStylesOf('.godmin-table__actions')).toEqual(dataviewsCellStyles)
	expect(headerTextBox.width, 'the header word is narrower than the button').toBeLessThan(buttonBox.width)
	expect(headerTextBox.right, 'the header word ends over the end of the button').toBeCloseTo(buttonBox.right, 0)
})

test.each([
	{ direction: 'ltr', side: 'left' },
	{ direction: 'rtl', side: 'right' },
] as const)('starts the header and the values of a table at the $side in $direction, as DataViews does', ({
	direction,
	side,
}) => {
	drawBothTables({ direction })
	const sidesOfTexts = ['.dataviews-view-table', '.godmin-table'].map((tableSelector) => ({
		tableSelector,
		header: sideOfText(tableSelector, 'Status'),
		value: sideOfText(tableSelector, REPORT.status),
	}))

	expect(sidesOfTexts).toEqual([
		{ tableSelector: '.dataviews-view-table', header: side, value: side },
		{ tableSelector: '.godmin-table', header: side, value: side },
	])
})

test('lets a row set the side of the text in its cells, as the DataViews table does', () => {
	drawBothTables()
	const cellAlignments = ['.dataviews-view-table', '.godmin-table'].map((tableSelector) => {
		const row = find(`${tableSelector} tbody tr`)
		row.style.textAlign = 'end'
		return getComputedStyle(row.lastElementChild as HTMLElement).textAlign
	})

	expect(cellAlignments).toEqual(['end', 'end'])
})

test('keeps the weekday names of a calendar in an open row over the middle of their days', () => {
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<table className="godmin-table">
				<tbody>
					<tr className="godmin-table__detail">
						<td>
							<Calendar />
						</td>
					</tr>
				</tbody>
			</table>
		</AdminRoot>,
	)

	expect(getComputedStyle(find('.godmin-table__detail th')).textAlign).toBe('center')
})
