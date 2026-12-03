// SPDX-License-Identifier: Apache-2.0

import { composeStories } from '@storybook/react-vite'
import { render } from '@testing-library/react'
import { DataViews } from '@wordpress/dataviews'
import type { Field, View } from '@wordpress/dataviews'
import { Button, InputControl } from '@wordpress/ui'
import type { ReactNode } from 'react'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { LoadingScreen } from '../../src/loading.js'
import { Page } from '../../src/page.js'
import { PageBreadcrumb, PageBreadcrumbs } from '../../src/page-breadcrumbs.js'
import { Admin, RecordPage } from '../../stories/frames.js'
import * as lists from '../../stories/lists.stories.js'
import { boxOf, columnsOf, find, middleDown } from '../../stories/measure.js'
import * as records from '../../stories/records.stories.js'

const { LongRecord, Record } = composeStories(records)
const { WideTable } = composeStories(lists)

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** One window width, the page width the frame leaves there, and whether the columns sit side by side. */
interface Fit {
	width: number
	pageWidth: number
	isSideBySide: boolean
}

/** The room between the two columns. */
const GAP = 24

/** The width of the details beside the main work. */
const DETAILS = 400

/** The page width the frame leaves at the window the tests open on. */
const PAGE_WIDTH = 984

/** The page width the frame leaves on a phone. */
const PHONE_PAGE_WIDTH = 358

/** The page width the columns fold at, and the window that gives it. */
const FOLD = 824
const FOLD_WINDOW = 1120

/** The page width the columns fold at on a bleed canvas, and the window that gives it. */
const BLEED_FOLD = 832
const BLEED_WINDOW = 1080

/** The room a classic scrollbar takes from a line. */
const BAR = 15

/** The room under the last line of a record and at each side of a column. */
const FOOT = 16
const FOCUS_RING_INSET = 4

/** How far a test scrolls a record. */
const SHIFT = 160

/** The height of a part taller than any column. */
const TALL = 2000

/** How many fields a details column holds that do not fit in it. */
const MANY_FIELDS = 14

/** A word longer than any column. */
const LONG_WORD = 'invoice'.repeat(120)

/** A title longer than any title row. */
const LONG_TITLE = 'Invoice for the sample customer '.repeat(12)

/** The height of the title row. */
const TITLE_ROW = 32

/** The height of a line of the trail in the box of the bar. */
const BOX_LINE_HEIGHT = 20

/** The least room a title keeps beside its breadcrumbs. */
const TITLE_FLOOR = 120

/** The colours WordPress paints a breadcrumb link and its slash with. */
const LINK_COLOUR = '--wpds-color-foreground-interactive-neutral'
const SLASH_COLOUR = '--wpds-color-stroke-surface-neutral'

/** The colour the new admin paints the slash in the box of the bar with. */
const BOX_SLASH_COLOUR = '--wpds-color-foreground-content-neutral-weak'

/** The headings of a table wider than a column. */
const WIDE_COLUMNS = ['Reference', 'Description', 'Customer', 'Quantity', 'Delivered', 'Warehouse', 'Carrier']

/** One line of a list in a column. */
interface Line {
	id: string
	title: string
}

/** The lines, fields and view of a small DataViews list. */
const LINES: Line[] = [{ id: '1', title: 'Line 1' }]
const LINE_FIELDS: Field<Line>[] = [{ id: 'title', label: 'Title', getValue: ({ item }) => item.title }]
const LINE_VIEW: View = { type: 'list', titleField: 'title' }

/** The look WordPress gives a read-only fact. */
const FACT_LABEL = 152
const FACT_GAP = 12
const FACT_COLOUR = '--wpds-color-foreground-content-neutral-weak'
const FACT_WEIGHT = '--wpds-typography-font-weight-default'

/** The box DataViews scrolls the rows of the list page in. */
const SCROLLER = '.godmin-page__list .dataviews-layout__container'

/** The selectors of the parts of a record page. */
const MAIN = '.godmin-page__main'
const ASIDE = '.godmin-page__aside'
const SPLIT = '.godmin-page__split'
const CANVAS = '.godmin-layout__canvas'
const HEAD = '.godmin-page__head'

/** Where the columns sit at each window width, from the widest. */
const FITS: Fit[] = [
	{ width: 1920, pageWidth: 1624, isSideBySide: true },
	{ width: 1280, pageWidth: 984, isSideBySide: true },
	{ width: 1120, pageWidth: 824, isSideBySide: true },
	{ width: 1119, pageWidth: 823, isSideBySide: false },
	{ width: 1024, pageWidth: 728, isSideBySide: false },
	{ width: 1023, pageWidth: 727, isSideBySide: false },
	{ width: 783, pageWidth: 487, isSideBySide: false },
	{ width: 782, pageWidth: 486, isSideBySide: false },
	{ width: 781, pageWidth: 733, isSideBySide: false },
	{ width: 390, pageWidth: 358, isSideBySide: false },
]

/** Checks two positions meet within half a pixel. */
function near(actual: number, expected: number, what: string) {
	expect(Math.abs(actual - expected), what).toBeLessThan(0.5)
}

/** Returns how far an element holds content past its height. */
function overflowOf(selector: string): number {
	const element = find(selector)
	return element.scrollHeight - element.clientHeight
}

/** Checks the columns sit one under the other and leave the scroll to the split. */
function stackedInOneBox() {
	const { main, details } = columnsOf()
	expect(details.top, 'the details sit under the work').toBeGreaterThan(main.bottom)
	expect(overflowOf(MAIN), 'the work has no scroll of its own').toBeLessThanOrEqual(0)
	expect(overflowOf(ASIDE), 'the details have no scroll of their own').toBeLessThanOrEqual(0)
}

/** Returns a record with the given details and main work inside a real admin root. */
function recordOf(aside: ReactNode, children: ReactNode) {
	return (
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<RecordPage aside={aside}>{children}</RecordPage>
		</AdminRoot>
	)
}

/** Renders a record with the given details and main work. */
function renderRecord(aside: ReactNode, children: ReactNode) {
	render(recordOf(aside, children))
}

/** Returns where each column starts and how far across it runs. */
function columnEdges(): number[] {
	const { main, details } = columnsOf()
	return [main.left, main.right, main.top, details.left, details.right, details.top]
}

/** Renders nothing, as a panel with nothing to show does. */
function Nothing() {
	return null
}

/** Renders a part that scrolls sideways, taller than any column. */
function TallPart() {
	return (
		<div className="tall-part" style={{ overflowX: 'auto' }}>
			<div style={{ blockSize: TALL }} />
		</div>
	)
}

/** Renders a table wider than a column in its scroll box. */
function WideCustomTable() {
	return (
		<div className="godmin-table-scroll" role="region" aria-label="Lines" tabIndex={0}>
			<table className="godmin-table">
				<thead>
					<tr>
						{WIDE_COLUMNS.map((heading) => (
							<th key={heading}>{heading}</th>
						))}
					</tr>
				</thead>
				<tbody>
					<tr>
						{WIDE_COLUMNS.map((heading) => (
							<td key={heading}>
								<div className="godmin-table__cell">{`${heading} of the first line`}</div>
							</td>
						))}
					</tr>
				</tbody>
			</table>
		</div>
	)
}

/** Renders a small DataViews list in the box that lines it up with the text around it. */
function SectionList() {
	return (
		<div className="godmin-list">
			<DataViews
				data={LINES}
				fields={LINE_FIELDS}
				view={LINE_VIEW}
				onChangeView={() => {}}
				defaultLayouts={{ list: {} }}
				paginationInfo={{ totalItems: 1, totalPages: 1 }}
			/>
		</div>
	)
}

/** Renders a record with the given breadcrumb links and actions. */
function HeaderRecord({ links, actions }: { links: string[]; actions: string[] }) {
	return (
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Admin>
				<Page
					title="Invoice 1042"
					aside={<div>Invoice details</div>}
					actions={actions.map((label) => (
						<Button key={label} size="compact">
							{label}
						</Button>
					))}
					breadcrumbs={
						<PageBreadcrumbs label="Breadcrumbs">
							{links.map((label) => (
								<PageBreadcrumb key={label} href="#records">
									{label}
								</PageBreadcrumb>
							))}
						</PageBreadcrumbs>
					}
				>
					<div>Lines</div>
				</Page>
			</Admin>
		</AdminRoot>
	)
}

/** Renders more fields than a details column holds. */
function ManyFields() {
	return (
		<form className="godmin-form">
			{Array.from({ length: MANY_FIELDS }, (_, index) => (
				<InputControl key={index} label={`Field ${index + 1}`} defaultValue="Sample value" />
			))}
		</form>
	)
}

/** Returns the value a token gives a style here. */
function tokenStyle(property: 'color' | 'fontWeight', token: string): string {
	const probe = document.createElement('span')
	probe.style[property] = `var(${token})`
	find('.godmin-page').append(probe)
	const value = getComputedStyle(probe)[property]
	probe.remove()
	return value
}

/**
 * Returns the colour a token gives a text inside the frame, where the bar is drawn.
 * @param token - The token.
 * @returns The computed colour.
 */
function tokenColourInFrame(token: string): string {
	const probe = document.createElement('span')
	probe.style.color = `var(${token})`
	find('.godmin-layout').append(probe)
	const value = getComputedStyle(probe).color
	probe.remove()
	return value
}

/** Waits for the frame to settle on a page width. */
async function waitForPageWidth(pageWidth: number) {
	await expect.poll(() => columnsOf().page.width).toBe(pageWidth)
}

/** Waits for a page width and checks where the columns sit on it. */
async function expectColumnsFit({ pageWidth, isSideBySide }: Fit) {
	await waitForPageWidth(pageWidth)
	const { main, details } = columnsOf()
	near(details.width, isSideBySide ? DETAILS : pageWidth, 'the details')
	near(main.width, isSideBySide ? pageWidth - DETAILS - GAP : pageWidth, 'the work')
}

test.each(FITS)('sets the columns at $width', async (fit) => {
	await page.viewport(fit.width, 800)
	render(<Record />)
	await expectColumnsFit(fit)
})

test('keeps the same columns after a resize down and up', async () => {
	render(<Record />)

	for (const fit of [...FITS, ...FITS.toReversed()]) {
		await page.viewport(fit.width, 800)
		await expectColumnsFit(fit)
	}
})

test('leaves where the columns sit to the page width alone, whatever takes room from the line', async () => {
	await page.viewport(FOLD_WINDOW, 800)
	render(<LongRecord />)
	await waitForPageWidth(FOLD)
	find(ASIDE).style.marginInlineStart = `${BAR}px`
	const { main, details } = columnsOf()

	near(main.top, details.top, 'both start on one line')
	expect(overflowOf(SPLIT), 'one scroll box and not two').toBeLessThanOrEqual(0)
})

test('folds at its own width on a bleed canvas, with the content inside the title', async () => {
	await page.viewport(BLEED_WINDOW, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<RecordPage canvas="bleed" aside={<div>Invoice details</div>}>
				<div>Lines</div>
			</RecordPage>
		</AdminRoot>,
	)
	await waitForPageWidth(BLEED_FOLD)
	const { page: pageBox, main, details } = columnsOf()

	near(details.width, DETAILS, 'the details')
	near(main.left, pageBox.left + FOCUS_RING_INSET, 'the work starts inside the title')
	near(details.right, pageBox.right - FOCUS_RING_INSET, 'the details end inside the title')
	near(main.top, details.top, 'both start on one line')

	await page.viewport(BLEED_WINDOW - 1, 800)
	await waitForPageWidth(BLEED_FOLD - 1)
	stackedInOneBox()
})

test('holds the columns with a long word in each', async () => {
	renderRecord(<div>{LONG_WORD}</div>, <div>{LONG_WORD}</div>)
	await waitForPageWidth(PAGE_WIDTH)
	const { main, details } = columnsOf()

	near(details.width, DETAILS, 'the details')
	near(main.width, PAGE_WIDTH - DETAILS - GAP, 'the work')
	for (const column of ['.godmin-page__main', '.godmin-page__aside']) {
		expect(find(column).scrollWidth, column).toBeLessThanOrEqual(find(column).clientWidth)
	}
})

test('holds the columns around a wide table', async () => {
	render(<WideTable aside={<div>Report details</div>} />)
	await waitForPageWidth(PAGE_WIDTH)
	await expect.poll(() => find(SCROLLER).scrollWidth).toBeGreaterThan(find(SCROLLER).clientWidth)
	const { main, details } = columnsOf()

	near(details.width, DETAILS, 'the details')
	near(main.width, PAGE_WIDTH - DETAILS - GAP, 'the work')
	near(main.top, details.top, 'both start on one line')
})

test.each([
	{ width: 1280, pageWidth: PAGE_WIDTH },
	{ width: 390, pageWidth: PHONE_PAGE_WIDTH },
])(
	'draws a wide table as a list inside a column at $width, nothing running past its box',
	async ({ width, pageWidth }) => {
		await page.viewport(width, 800)
		renderRecord(<div>Invoice details</div>, <WideCustomTable />)
		await waitForPageWidth(pageWidth)
		const box = find('.godmin-table-scroll')

		expect(box.clientWidth, 'the box is narrower than a table').toBeLessThan(640)
		expect(box.scrollWidth, 'the list runs nothing past its box').toBeLessThanOrEqual(box.clientWidth)
		expect(find(MAIN).scrollWidth, 'the column clips nothing').toBeLessThanOrEqual(find(MAIN).clientWidth)
	},
)

test('keeps a list whole inside a column', async () => {
	renderRecord(<div>Invoice details</div>, <SectionList />)
	await waitForPageWidth(PAGE_WIDTH)
	const { main } = columnsOf()
	const row = boxOf('.dataviews-view-list__item')

	near(row.left, main.left, 'the row starts at the work')
	near(row.right, main.right, 'the row ends at the work')
})

test('sets the details at the end right to left, the split out to the canvas edges', async () => {
	render(
		<div dir="rtl">
			<Record />
		</div>,
	)
	await waitForPageWidth(PAGE_WIDTH)
	const { main, details, page: pageBox } = columnsOf()
	const canvas = boxOf(CANVAS)
	const split = boxOf(SPLIT)

	near(details.left, pageBox.left, 'the details at the end')
	near(main.right, pageBox.right, 'the work at the start')
	near(split.left, canvas.left, 'the split reaches the left edge')
	near(split.right, canvas.right, 'the split reaches the right edge')
})

test('scrolls both columns as one box once stacked', async () => {
	await page.viewport(390, 844)
	render(<LongRecord />)
	await waitForPageWidth(PHONE_PAGE_WIDTH)
	const split = find(SPLIT)
	const title = boxOf('.godmin-page__header').top
	const before = columnsOf()

	stackedInOneBox()
	expect(overflowOf(SPLIT), 'the split scrolls').toBeGreaterThan(SHIFT)
	split.scrollTop = SHIFT
	near(columnsOf().main.top, before.main.top - SHIFT, 'the work moved')
	near(columnsOf().details.top, before.details.top - SHIFT, 'the details moved with it')
	near(boxOf('.godmin-page__header').top, title, 'the title stayed')
})

test('lifts the column limit a fraction under the fold', async () => {
	render(<LongRecord />)
	await waitForPageWidth(PAGE_WIDTH)
	find('.godmin-page').style.inlineSize = '823.9px'
	await expect.poll(() => columnsOf().page.width).toBeLessThan(824)

	stackedInOneBox()
})

test('keeps what a column holds at its own height', async () => {
	renderRecord(<TallPart />, <TallPart />)
	await waitForPageWidth(PAGE_WIDTH)

	for (const column of [MAIN, ASIDE]) {
		near(boxOf(`${column} > .tall-part`).height, TALL, column)
		expect(overflowOf(column), `${column} scrolls it`).toBeGreaterThan(0)
	}
})

test('leaves the short column at its own height, with no scroll', async () => {
	render(<LongRecord />)
	await waitForPageWidth(PAGE_WIDTH)

	expect(overflowOf(ASIDE)).toBeLessThanOrEqual(0)
	expect(boxOf(ASIDE).height).toBeLessThan(boxOf(MAIN).height)
})

test('reaches the last line with its gutter below, beside and stacked', async () => {
	render(<LongRecord />)
	await waitForPageWidth(PAGE_WIDTH)
	const work = find(MAIN)
	const split = find(SPLIT)

	work.scrollTop = work.scrollHeight
	near(columnsOf().main.bottom + FOOT, boxOf(MAIN).bottom, 'the gutter under the work')
	near(boxOf(MAIN).bottom, boxOf(CANVAS).bottom, 'the work reaches the canvas foot')
	await page.viewport(390, 844)
	await waitForPageWidth(PHONE_PAGE_WIDTH)
	split.scrollTop = split.scrollHeight
	near(columnsOf().details.bottom + FOOT, boxOf(SPLIT).bottom, 'the gutter under the details')
	near(boxOf(SPLIT).bottom, boxOf(CANVAS).bottom, 'the split reaches the canvas foot')
})

test.each([
	{ width: 1280, pageWidth: PAGE_WIDTH },
	{ width: 390, pageWidth: PHONE_PAGE_WIDTH },
])('leaves the canvas still and a focus ring its room at $width', async ({ width, pageWidth }) => {
	await page.viewport(width, 800)
	render(<LongRecord />)
	await waitForPageWidth(pageWidth)
	const canvas = find(CANVAS)
	const column = boxOf(ASIDE)
	const form = boxOf(`${ASIDE} form`)

	expect(canvas.scrollHeight, 'the canvas has nothing to scroll').toBe(canvas.clientHeight)
	near(form.left - column.left, FOCUS_RING_INSET, 'room before the field')
	near(column.right - form.right, FOCUS_RING_INSET, 'room after the field')
})

test('brings a field into view when it takes the focus', async () => {
	renderRecord(<ManyFields />, <div />)
	await waitForPageWidth(PAGE_WIDTH)
	const fields = find(ASIDE).querySelectorAll('input')
	const last = fields[fields.length - 1]

	expect(overflowOf(ASIDE), 'the fields do not fit').toBeGreaterThan(0)
	last.focus()
	await expect.poll(() => middleDown(last.getBoundingClientRect())).toBeLessThan(boxOf(ASIDE).bottom)
})

test('scrolls the canvas on a page with no aside', async () => {
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Admin>
				<Page title="Reports">
					<div style={{ blockSize: TALL }} />
				</Page>
			</Admin>
		</AdminRoot>,
	)
	const canvas = find(CANVAS)
	const plain = find('.godmin-page')
	const last = (plain.lastElementChild as HTMLElement).getBoundingClientRect()

	expect(document.querySelector(SPLIT)).toBeNull()
	expect(canvas.scrollHeight, 'the canvas scrolls').toBeGreaterThan(canvas.clientHeight)
	expect(plain.scrollHeight, 'the page holds its content').toBe(plain.clientHeight)
	near(last.bottom - boxOf(CANVAS).top + FOOT, canvas.scrollHeight, 'the gutter under the last part')
})

test('grows a record inside a wrapper and leaves the scroll to the canvas', () => {
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Admin>
				<div>
					<Page title="Invoice 1042" aside={<div>Details</div>}>
						<div style={{ blockSize: TALL }} />
					</Page>
				</div>
			</Admin>
		</AdminRoot>,
	)
	const canvas = find(CANVAS)

	expect(boxOf(SPLIT).height, 'the record takes its own height').toBeGreaterThan(TALL)
	expect(overflowOf(MAIN), 'the work has no scroll of its own').toBeLessThanOrEqual(0)
	expect(canvas.scrollHeight, 'the canvas scrolls').toBeGreaterThan(canvas.clientHeight)
})

test('grows a record outside any frame', () => {
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Page title="Invoice 1042" aside={<div>Details</div>}>
				<div style={{ blockSize: TALL }} />
			</Page>
		</AdminRoot>,
	)

	expect(boxOf(SPLIT).height).toBeGreaterThan(TALL)
	expect(overflowOf(MAIN), 'the work has no scroll of its own').toBeLessThanOrEqual(0)
})

test('draws no second line under tabs', async () => {
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Admin>
				<Page title="Invoice 1042" tabs={<div>Tabs</div>} aside={<div>Details</div>}>
					<div>Lines</div>
				</Page>
			</Admin>
		</AdminRoot>,
	)

	expect(getComputedStyle(find(SPLIT)).borderBlockStartWidth).toBe('0px')
	near(boxOf(SPLIT).top, boxOf('.godmin-page__tabs').bottom, 'the split starts at the tab line')
})

/**
 * Checks the title of a row gives way while each link of its trail keeps its width.
 * @param row - The element holding the trail.
 */
function expectTitleOverflowsAndLinksFit(row: Element) {
	const title = row.querySelector('.godmin-page__title') as HTMLElement
	const links = [...row.querySelectorAll<HTMLElement>('.godmin-page__breadcrumbs li:not(.godmin-page__current)')]

	expect(title.scrollWidth, 'the title gives way').toBeGreaterThan(title.clientWidth)
	expect(links.length).toBeGreaterThan(0)
	for (const link of links) {
		expect(link.scrollWidth, 'the links keep their width').toBeLessThanOrEqual(link.clientWidth)
	}
}

test('keeps a long title and Save on one line in the box of the bar at 1280', async () => {
	render(<Record title={LONG_TITLE} />)
	await waitForPageWidth(PAGE_WIDTH)
	const box = find('.godmin-bar__box')

	expect(boxOf('.godmin-bar__box .godmin-page__breadcrumbs ul').height, 'the trail stays one line').toBeLessThan(
		2 * BOX_LINE_HEIGHT,
	)
	near(boxOf('.godmin-bar__box-end button').right, boxOf('.godmin-bar__box').right - 5, 'Save ends at the box end')
	expectTitleOverflowsAndLinksFit(box)
	expect(box.scrollWidth, 'nothing runs past the box').toBeLessThanOrEqual(box.clientWidth)
})

test('keeps a long title and Save on one line in the page header at 390', async () => {
	await page.viewport(390, 800)
	render(<Record title={LONG_TITLE} />)
	await waitForPageWidth(PHONE_PAGE_WIDTH)
	const head = find(HEAD)

	near(boxOf(HEAD).height, TITLE_ROW, 'the row stays one line')
	near(boxOf(`${HEAD} button`).right, boxOf(HEAD).right, 'Save ends at the row end')
	expectTitleOverflowsAndLinksFit(head)
	expect(head.scrollWidth, 'nothing runs past the row').toBeLessThanOrEqual(head.clientWidth)
})

test('keeps a short title on the line of its breadcrumbs in the box at 1280', async () => {
	render(<Record />)
	await waitForPageWidth(PAGE_WIDTH)

	expect(boxOf('.godmin-bar__box .godmin-page__breadcrumbs ul').height, 'the trail stays one line').toBeLessThan(
		2 * BOX_LINE_HEIGHT,
	)
	expect(document.querySelector('.godmin-layout__canvas .godmin-page__header')).toBeNull()
})

test('keeps a short title on the line of its breadcrumbs in the page header at 390', async () => {
	await page.viewport(390, 800)
	render(<Record />)
	await waitForPageWidth(PHONE_PAGE_WIDTH)

	near(boxOf(HEAD).height, TITLE_ROW, 'the row stays one line')
})

test('keeps a long trail clear of Save and the title in view on a phone', async () => {
	await page.viewport(390, 844)
	render(<HeaderRecord links={['Customer accounts', 'Northern region invoices']} actions={['Save']} />)
	await waitForPageWidth(PHONE_PAGE_WIDTH)
	const saveBox = boxOf(`${HEAD} button`)
	const title = boxOf('.godmin-page__title')

	const firstLinkBox = boxOf('.godmin-page__breadcrumbs li:first-child')
	const lastLinkBox = boxOf('.godmin-page__breadcrumbs li:nth-last-child(2)')

	expect(lastLinkBox.top, 'the links wrap whole').toBeGreaterThan(firstLinkBox.top)
	expect(lastLinkBox.right, 'the links stop before Save').toBeLessThanOrEqual(saveBox.left)
	expect(title.right, 'the title stops before Save').toBeLessThanOrEqual(saveBox.left)
	expect(title.width, 'the title stays in view').toBeGreaterThanOrEqual(TITLE_FLOOR)
	expect(find(HEAD).scrollWidth, 'nothing runs past the row').toBeLessThanOrEqual(find(HEAD).clientWidth)
})

test('breaks a long word in a breadcrumb before it reaches Save on a phone', async () => {
	await page.viewport(390, 844)
	render(<HeaderRecord links={[LONG_WORD]} actions={['Save']} />)
	await waitForPageWidth(PHONE_PAGE_WIDTH)

	expect(boxOf('.godmin-page__breadcrumbs a').right).toBeLessThanOrEqual(boxOf(`${HEAD} button`).left)
	expect(find(HEAD).scrollWidth, 'nothing runs past the row').toBeLessThanOrEqual(find(HEAD).clientWidth)
})

test('keeps the title in view and moves wide actions under it on a phone', async () => {
	await page.viewport(390, 844)
	render(<HeaderRecord links={['Invoices']} actions={['Send to customer', 'Save changes']} />)
	await waitForPageWidth(PHONE_PAGE_WIDTH)
	const title = boxOf('.godmin-page__title')

	expect(title.width, 'the title stays in view').toBeGreaterThanOrEqual(TITLE_FLOOR)
	expect(boxOf(`${HEAD} button`).top, 'the actions sit under the title').toBeGreaterThanOrEqual(title.bottom)
	expect(find(HEAD).scrollWidth, 'nothing runs past the row').toBeLessThanOrEqual(find(HEAD).clientWidth)
})

test('paints the breadcrumb link and the slash in the page header from the tokens of the canvas at 390', async () => {
	await page.viewport(390, 800)
	render(<Record />)
	await waitForPageWidth(PHONE_PAGE_WIDTH)

	expect(getComputedStyle(find('.godmin-page__breadcrumbs a')).color).toBe(tokenStyle('color', LINK_COLOUR))
	expect(getComputedStyle(find('.godmin-page__separator')).color).toBe(tokenStyle('color', SLASH_COLOUR))
})

test('paints the breadcrumb link and the slash in the box from the tokens of the bar at 1280', async () => {
	render(<Record />)
	await waitForPageWidth(PAGE_WIDTH)

	expect(getComputedStyle(find('.godmin-bar__box a')).color).toBe(tokenColourInFrame(LINK_COLOUR))
	expect(getComputedStyle(find('.godmin-bar__box .godmin-page__separator')).color).toBe(
		tokenColourInFrame(BOX_SLASH_COLOUR),
	)
})

test('gives the main work the page when the details render nothing', async () => {
	renderRecord(<Nothing />, <div>Lines</div>)
	await expect.poll(() => boxOf('.godmin-page').width).toBe(PAGE_WIDTH)

	near(boxOf(MAIN).width - 2 * FOCUS_RING_INSET, PAGE_WIDTH, 'the work fills the page')
	expect(getComputedStyle(find(ASIDE)).display, 'the details take no room').toBe('none')
})

test('keeps the column edges when the details arrive', async () => {
	const lines = <div>Lines</div>
	const { rerender } = render(recordOf(<LoadingScreen label="Loading the invoice details." />, lines))
	await waitForPageWidth(PAGE_WIDTH)
	const before = columnEdges()

	rerender(recordOf(<div>Invoice details</div>, lines))

	expect(find(ASIDE).textContent).toBe('Invoice details')
	columnEdges().forEach((edge, index) => near(edge, before[index], `edge ${index}`))
})

test('sets the facts as WordPress panel rows', async () => {
	render(<Record />)
	await waitForPageWidth(PAGE_WIDTH)
	const rows = [...document.querySelectorAll('.dataforms-layouts-panel__field-trigger')]
	const value = getComputedStyle(find('.dataforms-layouts-panel__field-control'))

	expect(rows).toHaveLength(2)
	near(boxOf('.dataforms-layouts-panel__field-label').width, FACT_LABEL, 'the label')
	near(rows[1].getBoundingClientRect().top - rows[0].getBoundingClientRect().bottom, FACT_GAP, 'the room between rows')
	expect(value.color).toBe(tokenStyle('color', FACT_COLOUR))
	expect(value.fontWeight).toBe(tokenStyle('fontWeight', FACT_WEIGHT))
	expect(document.querySelector('.dataforms-layouts-panel__field-trigger-icon'), 'no edit button').toBeNull()
})
