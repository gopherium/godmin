// SPDX-License-Identifier: Apache-2.0

import { render, screen, within } from '@testing-library/react'
import { DataViews } from '@wordpress/dataviews'
import type { Action, Field, View } from '@wordpress/dataviews'
import { useMemo, useState } from 'react'
import { expect, onTestFinished, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { ConfirmDialog, Frame, Page, Toaster, useBulkRun, useListRun } from '../../src/index.js'
import type { BulkWords } from '../../src/index.js'
import { sampleFocus } from './sample-focus.js'

/** A row of the sample list. */
interface Report {
	id: string
	title: string
}

/** The two rows of the sample list, both ticked. */
const ROWS: Report[] = [
	{ id: '1', title: 'Report 1' },
	{ id: '2', title: 'Report 2' },
]

/** Forty rows, a list taller than the page, all ticked. */
const TALL_ROWS: Report[] = Array.from({ length: 40 }, (_, index) => ({
	id: `${index + 1}`,
	title: `Report ${index + 1}`,
}))

/** The fields of the sample list, its title and a picture only a view with `mediaField` shows. */
const FIELDS: Field<Report>[] = [
	{ id: 'title', label: 'Title', getValue: ({ item }) => item.title },
	{ id: 'picture', label: 'Picture', render: () => <span /> },
]

/** The same fields with the title cell marked with the id of its item. */
const MARKED_FIELDS: Field<Report>[] = [
	{ ...FIELDS[0], render: ({ item }) => <span data-item-id={item.id}>{item.title}</span> },
	FIELDS[1],
]

/** The view the sample list opens on: a table of up to forty rows a page, showing only its title. */
const VIEW: View = { type: 'table', titleField: 'title', page: 1, perPage: 40 }

/** The same list as a grid of up to forty cards a page. */
const GRID: View = { type: 'grid', titleField: 'title', page: 1, perPage: 40 }

/** The same list in the list layout a phone shows. */
const LIST: View = { type: 'list', titleField: 'title', page: 1, perPage: 40 }

/** The words a trash run toasts. */
const TRASH_WORDS: BulkWords<Report> = {
	done: (count) => `${count} reports moved to the trash.`,
	failed: (failures) => `${failures.length} reports could not be moved to the trash.`,
}

/** The words a restore toasts, naming the one report it restored. */
const RESTORE_WORDS: BulkWords<Report> = {
	done: (count, onlyReport) =>
		onlyReport === undefined ? `${count} reports restored.` : `"${onlyReport.title}" has been restored.`,
	failed: (failures) => `${failures.length} reports could not be restored.`,
}

/** The words a permanent delete toasts. */
const DELETE_WORDS: BulkWords<Report> = {
	done: (count) => `${count} reports deleted.`,
	failed: (failures) => `${failures.length} reports could not be deleted.`,
}

/** What the test ends by hand: each row's call, worked or failed, then the reload, with the rows it drops. */
interface PendingWrites {
	call: (report: Report) => Promise<void>
	refresh: () => Promise<void>
	callEndsById: Map<string, (isSuccess?: boolean) => void>
	endReload: (removedIds?: string[]) => void
	removeRows: (removedIds: string[]) => void
	moveRowToEnd: (id: string) => void
}

/** Returns calls the test ends one row at a time and a reload it ends last. */
function pendingWrites(): PendingWrites {
	const writes: PendingWrites = {
		callEndsById: new Map(),
		endReload: () => {},
		removeRows: () => {},
		moveRowToEnd: () => {},
		call: async (report) =>
			new Promise<void>((resolve, reject) => {
				writes.callEndsById.set(report.id, (isSuccess = true) => (isSuccess ? resolve() : reject(new Error('refused'))))
			}),
		refresh: async () =>
			new Promise<void>((resolve) => {
				writes.endReload = (removedIds = []) => {
					writes.removeRows(removedIds)
					resolve()
				}
			}),
	}
	return writes
}

/** How a test draws the rows: the ones ticked, the view, the bulk runs, the row's own button, and a click. */
interface ReportsOptions {
	initialSelection?: string[]
	view?: View
	hasBulkActions?: boolean
	primaryAction?: 'restore' | 'delete' | 'none'
	onClickItem?: (report: Report) => void
	fields?: Field<Report>[]
}

/** Renders the rows, all ticked unless told, with a Trash, a row Restore and a confirmed delete, on pending writes. */
function Reports({
	writes,
	rows = ROWS,
	initialSelection,
	view = VIEW,
	hasBulkActions = true,
	primaryAction = 'restore',
	onClickItem,
	fields = FIELDS,
}: { writes: PendingWrites; rows?: Report[] } & ReportsOptions) {
	const [selection, setSelection] = useState(() => initialSelection ?? rows.map((row) => row.id))
	const [reportsToDelete, setReportsToDelete] = useState<Report[]>()
	const { run, listRef, isRefreshing } = useListRun('reports', setSelection)
	const runBulk = useBulkRun<Report>(run, writes.refresh)
	const actions = useMemo<Action<Report>[]>(
		() => [
			{
				id: 'trash',
				label: 'Trash',
				supportsBulk: hasBulkActions,
				callback: (items) => runBulk(items, writes.call, TRASH_WORDS),
			},
			{
				id: 'restore',
				label: 'Restore',
				isPrimary: primaryAction === 'restore',
				callback: (items) => runBulk(items, writes.call, RESTORE_WORDS),
			},
			{
				id: 'delete',
				label: 'Permanently delete',
				supportsBulk: hasBulkActions,
				isPrimary: primaryAction === 'delete',
				callback: setReportsToDelete,
			},
		],
		[runBulk, writes, hasBulkActions, primaryAction],
	)
	return (
		<Page title="Reports" isList listLabel="Reports" listRef={listRef}>
			<DataViews
				data={rows}
				fields={fields}
				view={view}
				onChangeView={() => {}}
				defaultLayouts={{ [view.type]: {} }}
				paginationInfo={{ totalItems: rows.length, totalPages: 1 }}
				actions={actions}
				selection={selection}
				onChangeSelection={setSelection}
				onClickItem={onClickItem}
				isLoading={isRefreshing}
			/>
			{reportsToDelete ? (
				<ConfirmDialog
					title="Delete these reports for good?"
					confirmLabel="Delete"
					cancelLabel="Cancel"
					onConfirm={async () => runBulk(reportsToDelete, writes.call, DELETE_WORDS)}
					onClose={() => setReportsToDelete(undefined)}
				/>
			) : null}
		</Page>
	)
}

/** Waits for the browser to draw the given number of frames. */
async function waitForFrames(count: number): Promise<void> {
	for (let frameIndex = 0; frameIndex < count; frameIndex += 1) {
		await new Promise((resolve) => requestAnimationFrame(resolve))
	}
}

/** Reports whether the table, the grid or the list layout of the list is inert. */
function isLayoutInert(): boolean {
	const layout = document.querySelector('.dataviews-view-table, .dataviews-view-grid, .dataviews-view-list')
	return layout?.hasAttribute('inert') === true
}

/** Renders forty rows and no DataViews sheet, a list shorter than its rows, guarding the focus option. */
function renderTallList(writes: PendingWrites): HTMLElement {
	render(
		<Toaster>
			<Frame.Root location="/">
				<Frame.Canvas>
					<Reports writes={writes} rows={TALL_ROWS} />
				</Frame.Canvas>
			</Frame.Root>
		</Toaster>,
	)
	return document.querySelector<HTMLElement>('.godmin-layout__canvas') as HTMLElement
}

/** Scrolls the control to the bottom of the canvas, focuses it and returns where the canvas then stands. */
async function focusAtBottom(control: HTMLElement, canvas: HTMLElement): Promise<number> {
	control.scrollIntoView({ block: 'end' })
	control.focus()
	await waitForFrames(2)
	return canvas.scrollTop
}

/** Returns the toast on show, none while no toast shows. */
function toastText(): string | null | undefined {
	return document.querySelector('.godmin-toast')?.textContent
}

/** The stylesheets of the WordPress components and of DataViews, which the stories load. */
const SHEETS = ['@wordpress/components/build-style/style.css', '@wordpress/dataviews/build-style/style.css']

/** Loads the stylesheets the stories load, for the running test only. */
async function loadSheets(): Promise<void> {
	await Promise.all(
		SHEETS.map(
			async (sheet) =>
				new Promise((resolve, reject) => {
					const link = document.createElement('link')
					link.rel = 'stylesheet'
					link.href = `/node_modules/${sheet}`
					link.onload = resolve
					link.onerror = reject
					document.head.append(link)
					onTestFinished(() => link.remove())
				}),
		),
	)
}

/** Renders the forty rows with the options asked, where a reload drops the rows the test names. */
function ReloadableReports({ writes, options }: { writes: PendingWrites; options: ReportsOptions }) {
	const [rows, setRows] = useState(TALL_ROWS)
	writes.removeRows = (removedIds) =>
		setRows((currentRows) => currentRows.filter((row) => !removedIds.includes(row.id)))
	writes.moveRowToEnd = (id) =>
		setRows((currentRows) => currentRows.toSorted((row, otherRow) => Number(row.id === id) - Number(otherRow.id === id)))
	return <Reports writes={writes} rows={rows} {...options} />
}

/** Renders the forty rows on a real page, the admin frame with the stories' stylesheets, none ticked unless told. */
async function renderStyledReports(writes: PendingWrites, options: ReportsOptions = {}): Promise<void> {
	await loadSheets()
	render(
		<Toaster>
			<Frame.Root location="/">
				<Frame.Canvas>
					<ReloadableReports writes={writes} options={{ initialSelection: [], ...options }} />
				</Frame.Canvas>
			</Frame.Root>
		</Toaster>,
	)
	const rows = document.querySelector('.dataviews-layout__container') as HTMLElement
	expect(getComputedStyle(rows).overflowY, 'the rows scroll inside DataViews').toBe('auto')
}

/** Returns the row of the table, the card of the grid or the item of the list that shows a report, by its title. */
function itemElementOf(title: string): HTMLElement {
	const itemSelector = 'tr, .dataviews-view-grid__card, .dataviews-view-list__item-wrapper'
	return screen.getByText(title).closest(itemSelector) as HTMLElement
}

/** Returns a button of the row or the card that shows a report. */
function rowButton(title: string, name: string): HTMLElement {
	return within(itemElementOf(title)).getByRole('button', { name })
}

/** Returns the box of the row or the card that shows a report, named after it. */
function rowBox(title: string): HTMLElement {
	return within(itemElementOf(title)).getByRole('checkbox', { name: title })
}

/** Reaches a control with the Tab key from the control before it. */
async function tabTo(control: HTMLElement): Promise<void> {
	control.scrollIntoView({ block: 'end' })
	control.focus()
	await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
	await userEvent.keyboard('{Tab}')
	await waitForFrames(2)
}

/** Reaches a control with the Tab key and presses it with Enter. */
async function pressKey(control: HTMLElement): Promise<void> {
	await tabTo(control)
	await userEvent.keyboard('{Enter}')
}

/** Scrolls a control into view and presses it with the mouse. */
async function click(control: HTMLElement): Promise<void> {
	control.scrollIntoView({ block: 'end' })
	await waitForFrames(2)
	await userEvent.click(control)
}

/** Ends the one call on a report, waits for its toast, then ends the reload that drops the rows named. */
async function endCall(writes: PendingWrites, id: string, expectedToast: string, removedIds = [id]): Promise<void> {
	await expect.poll(() => writes.callEndsById.size).toBe(1)
	writes.callEndsById.get(id)?.()
	await expect.poll(toastText).toBe(expectedToast)
	await waitForFrames(3)
	writes.endReload(removedIds)
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)
}

/** Presses Report 38's primary delete, confirms it and ends the call, which closes the confirm before the reload. */
async function confirmReport38(writes: PendingWrites): Promise<void> {
	await pressKey(rowButton('Report 38', 'Permanently delete'))
	const confirm = await screen.findByRole('alertdialog')
	within(confirm).getByRole('button', { name: 'Delete' }).focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)
	writes.callEndsById.get('38')?.()
	await expect.poll(() => confirm.isConnected).toBe(false)
	await waitForFrames(3)
}

/** Trashes Report 38 from its actions menu with the mouse and ends the run with its row gone. */
async function trashByMouse(writes: PendingWrites): Promise<void> {
	await click(rowButton('Report 38', 'Actions'))
	await userEvent.click(await screen.findByRole('menuitem', { name: 'Trash' }))
	await endCall(writes, '38', '1 reports moved to the trash.')
}

/** Returns what a control paints: its shadow, its outline, and the content and shadow of its two pseudo parts. */
function paintOf(control: HTMLElement): string[] {
	const { boxShadow, outlineStyle } = getComputedStyle(control)
	const beforeStyle = getComputedStyle(control, '::before')
	const afterStyle = getComputedStyle(control, '::after')
	return [boxShadow, outlineStyle, beforeStyle.content, beforeStyle.boxShadow, afterStyle.content, afterStyle.boxShadow]
}

/** Returns the part of the row or the card that shows a report. */
function partOf(title: string, part: string): HTMLElement {
	return itemElementOf(title).querySelector(part) as HTMLElement
}

/** Returns the bar DataViews draws the actions on the ticked rows in. */
function bulkBar(): HTMLElement {
	return document.querySelector<HTMLElement>('.dataviews-bulk-actions') as HTMLElement
}

/** Returns a button of the bulk bar. */
function bulkControl(name: string): HTMLElement {
	return within(bulkBar()).getByRole('button', { name })
}

/** Scrolls the rows of the real page to their end and returns them. */
async function scrollRowsDown(): Promise<HTMLElement> {
	const rows = document.querySelector<HTMLElement>('.dataviews-layout__container') as HTMLElement
	rows.scrollTop = rows.scrollHeight
	await waitForFrames(2)
	return rows
}

/** Reaches a control of the bulk bar, which stays in view over the scrolled rows, with the Tab key and no scroll. */
async function tabInBar(control: HTMLElement): Promise<void> {
	control.focus({ preventScroll: true })
	await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
	await userEvent.keyboard('{Tab}')
	await waitForFrames(2)
}

test('keeps the focus on the list group, never on the page, while the calls of a bulk run end apart', async () => {
	const writes = pendingWrites()
	render(
		<Toaster>
			<Reports writes={writes} />
		</Toaster>,
	)
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	const bar = bulkBar()
	const pressedButton = within(bar).getByRole('button', { name: 'Trash' })
	pressedButton.focus()
	const focusSampler = sampleFocus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(2)

	writes.callEndsById.get('1')?.()
	await expect.poll(isLayoutInert).toBe(true)
	await waitForFrames(3)

	expect(bar.closest('[inert]'), 'the bulk bar is inert').not.toBeNull()
	expect(document.activeElement, 'the focus as the list turned inert').toBe(listGroup)
	expect(listGroup.matches(':focus-visible'), 'the ring as the list turned inert').toBe(true)
	writes.callEndsById.get('2')?.()
	await expect.poll(toastText).toBe('2 reports moved to the trash.')
	await waitForFrames(3)
	expect(document.activeElement, 'the focus as the run ended').toBe(listGroup)
	writes.endReload()
	await expect.poll(isLayoutInert).toBe(false)
	focusSampler.stop()
	expect(document.activeElement, 'the focus once the list reloaded').toBe(pressedButton)
	expect(focusSampler.focusedElements.has(document.body), 'the focus fell to the page').toBe(false)
})

test('moves a focus on a row of the table to the list group as the first call that works makes it inert', async () => {
	const writes = pendingWrites()
	render(
		<Toaster>
			<Reports writes={writes} />
		</Toaster>,
	)
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	bulkControl('Trash').focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(2)
	const row = screen.getByRole('checkbox', { name: 'Report 2' })
	row.focus()
	const focusSampler = sampleFocus()

	writes.callEndsById.get('1')?.()
	await expect.poll(isLayoutInert).toBe(true)
	await waitForFrames(3)

	expect(row.closest('table')?.hasAttribute('inert'), 'the table holding the row is inert').toBe(true)
	expect(document.activeElement, 'the focus as the table turned inert').toBe(listGroup)
	writes.callEndsById.get('2')?.()
	await expect.poll(toastText).toBe('2 reports moved to the trash.')
	writes.endReload()
	await expect.poll(isLayoutInert).toBe(false)
	focusSampler.stop()
	expect(document.activeElement, 'the focus once the list reloaded').toBe(row)
	expect(focusSampler.focusedElements.has(document.body), 'the focus fell to the page').toBe(false)
})

test('keeps the rows where the reader left them as the list group takes the focus mid run', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { initialSelection: TALL_ROWS.map((row) => row.id) })
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	const rows = await scrollRowsDown()
	await tabInBar(bulkControl('Trash'))
	const scrollTopBefore = rows.scrollTop
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(TALL_ROWS.length)

	writes.callEndsById.get('1')?.()
	await expect.poll(isLayoutInert).toBe(true)
	await waitForFrames(3)

	expect(scrollTopBefore, 'the rows scrolled down').toBeGreaterThan(0)
	expect(document.activeElement, 'the focus as the list turned inert').toBe(listGroup)
	expect(listGroup.matches(':focus-visible'), 'the ring as the list turned inert').toBe(true)
	expect(rows.scrollTop, 'the rows as the list turned inert').toBe(scrollTopBefore)
	for (const end of writes.callEndsById.values()) {
		end()
	}
	await expect.poll(toastText).toBe('40 reports moved to the trash.')
	await waitForFrames(3)
	expect(rows.scrollTop, 'the rows as the run ended').toBe(scrollTopBefore)
	writes.endReload()
	await expect.poll(isLayoutInert).toBe(false)
	expect(rows.scrollTop, 'the rows once the list reloaded').toBe(scrollTopBefore)
})

test('keeps the canvas still as a one row write from a low row ends and the list group takes the focus', async () => {
	const writes = pendingWrites()
	const canvas = renderTallList(writes)
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	const pressedButton = rowButton('Report 38', 'Restore')
	const scrollTopBefore = await focusAtBottom(pressedButton, canvas)
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)

	writes.callEndsById.get('38')?.()
	await expect.poll(toastText).toBe('"Report 38" has been restored.')
	await expect.poll(isLayoutInert).toBe(true)
	await waitForFrames(3)

	expect(scrollTopBefore, 'the canvas scrolled down to the row').toBeGreaterThan(0)
	expect(document.activeElement, 'the focus as the run ended').toBe(listGroup)
	expect(canvas.scrollTop, 'the canvas as the run ended').toBe(scrollTopBefore)
	writes.endReload()
	await expect.poll(isLayoutInert).toBe(false)
	expect(document.activeElement, 'the focus once the list reloaded').toBe(pressedButton)
	expect(canvas.scrollTop, 'the canvas once the list reloaded').toBe(scrollTopBefore)
})

test('keeps the rows still as a run from a bulk bar confirm ends and the list group takes the focus', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { initialSelection: TALL_ROWS.map((row) => row.id) })
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	const rows = await scrollRowsDown()
	const opener = bulkControl('Permanently delete')
	await tabInBar(opener)
	const scrollTopBefore = rows.scrollTop
	await userEvent.keyboard('{Enter}')
	const confirm = await screen.findByRole('alertdialog')
	within(confirm).getByRole('button', { name: 'Delete' }).focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(TALL_ROWS.length)

	for (const end of writes.callEndsById.values()) {
		end()
	}
	await expect.poll(toastText).toBe('40 reports deleted.')
	await expect.poll(() => confirm.isConnected).toBe(false)
	await waitForFrames(3)

	expect(scrollTopBefore, 'the rows scrolled down').toBeGreaterThan(0)
	expect(isLayoutInert(), 'the table as the confirm closed').toBe(true)
	expect(document.activeElement, 'the focus once the confirm closed').toBe(listGroup)
	expect(rows.scrollTop, 'the rows once the confirm closed').toBe(scrollTopBefore)
	writes.endReload()
	await expect.poll(isLayoutInert).toBe(false)
	expect(document.activeElement, 'the focus once the list reloaded').toBe(opener)
	expect(rows.scrollTop, 'the rows once the list reloaded').toBe(scrollTopBefore)
})

test('puts the focus on the box named after the row that took its place once a low Restore reloads', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes)
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	await tabTo(rowButton('Report 38', 'Restore'))
	expect(document.activeElement, 'the focus reached by Tab').toBe(rowButton('Report 38', 'Restore'))
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)

	writes.callEndsById.get('38')?.()
	await expect.poll(toastText).toBe('"Report 38" has been restored.')
	await waitForFrames(3)
	expect(document.activeElement, 'the focus while the list reloads').toBe(listGroup)
	writes.endReload(['38'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	const focusedControl = document.activeElement as HTMLElement
	expect(focusedControl, 'the focus once the list reloaded').toBe(rowBox('Report 39'))
	expect(focusedControl.matches(':focus-visible'), 'the ring once the list reloaded').toBe(true)
	await expect.element(focusedControl, { message: 'the role a screen reader says' }).toHaveRole('checkbox')
	await expect.element(focusedControl, { message: 'the name a screen reader says' }).toHaveAccessibleName('Report 39')
	await expect.element(focusedControl, { message: 'the state a screen reader says' }).not.toBeChecked()
	await userEvent.keyboard('{Enter}')
	await waitForFrames(3)
	const callCountAndState = [writes.callEndsById.size, focusedControl.getAttribute('aria-checked')]
	expect(callCountAndState, 'the calls and the box after a second Enter').toEqual([1, 'false'])
	await userEvent.keyboard('{Tab}')
	expect(document.activeElement, 'the next Tab').toBe(rowButton('Report 39', 'Restore'))
})

test('puts the focus back on the bulk button that stays after the reload, the next Tab going on from it', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { initialSelection: ['36', '37', '38'] })
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	const pressedButton = bulkControl('Trash')
	await tabTo(pressedButton)
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(3)

	writes.callEndsById.get('36')?.()
	await expect.poll(isLayoutInert).toBe(true)
	writes.callEndsById.get('37')?.(false)
	writes.callEndsById.get('38')?.()
	await expect.poll(toastText).toBe('1 reports could not be moved to the trash.')
	await waitForFrames(3)
	expect(document.activeElement, 'the focus while the list reloads').toBe(listGroup)
	writes.endReload(['36', '38'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	expect(document.activeElement, 'the focus once the list reloaded').toBe(pressedButton)
	await userEvent.keyboard('{Tab}')
	const nextControl = bulkControl('Permanently delete')
	expect(document.activeElement, 'the next Tab').toBe(nextControl)
})

test('puts the focus back on the bulk Actions button at 700 once a Trash picked in its menu reloads', async () => {
	await page.viewport(700, 800)
	onTestFinished(async () => page.viewport(1280, 800))
	const writes = pendingWrites()
	await renderStyledReports(writes, { initialSelection: ['36', '37', '38'] })
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	await tabTo(bulkControl('Actions'))
	await userEvent.keyboard('{Enter}')
	const item = await screen.findByRole('menuitem', { name: 'Trash' })
	item.focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(3)

	writes.callEndsById.get('36')?.()
	await expect.poll(isLayoutInert).toBe(true)
	writes.callEndsById.get('37')?.(false)
	writes.callEndsById.get('38')?.()
	await expect.poll(toastText).toBe('1 reports could not be moved to the trash.')
	await waitForFrames(3)
	expect(document.activeElement, 'the focus while the list reloads').toBe(listGroup)
	writes.endReload(['36', '38'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	expect(document.activeElement, 'the focus once the list reloaded').toBe(bulkControl('Actions'))
})

test('puts the focus on the box of the row in its place once a run from a row menu reloads', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes)
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	await tabTo(rowButton('Report 38', 'Actions'))
	await userEvent.keyboard('{Enter}')
	const item = await screen.findByRole('menuitem', { name: 'Trash' })
	item.focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)

	writes.callEndsById.get('38')?.()
	await expect.poll(toastText).toBe('1 reports moved to the trash.')
	await waitForFrames(3)
	expect(document.activeElement, 'the focus while the list reloads').toBe(listGroup)
	writes.endReload(['38'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	expect(document.activeElement, 'the focus once the list reloaded').toBe(rowBox('Report 39'))
})

test('puts the focus on the box of the row in its place after a run confirmed from that row menu', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes)
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	await tabTo(rowButton('Report 38', 'Actions'))
	await userEvent.keyboard('{Enter}')
	const item = await screen.findByRole('menuitem', { name: 'Permanently delete' })
	item.focus()
	await userEvent.keyboard('{Enter}')
	const confirm = await screen.findByRole('alertdialog')
	within(confirm).getByRole('button', { name: 'Delete' }).focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)

	writes.callEndsById.get('38')?.()
	await expect.poll(() => confirm.isConnected).toBe(false)
	await waitForFrames(3)
	expect(document.activeElement, 'the focus while the list reloads').toBe(listGroup)
	writes.endReload(['38'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	expect(document.activeElement, 'the focus once the list reloaded').toBe(rowBox('Report 39'))
})

test('puts the focus on the box of the row in its place after a run confirmed from its menu by mouse', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes)
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	await userEvent.click(rowButton('Report 38', 'Actions'))
	await userEvent.click(await screen.findByRole('menuitem', { name: 'Permanently delete' }))
	const confirm = await screen.findByRole('alertdialog')
	await userEvent.click(within(confirm).getByRole('button', { name: 'Delete' }))
	await expect.poll(() => writes.callEndsById.size).toBe(1)

	writes.callEndsById.get('38')?.()
	await expect.poll(() => confirm.isConnected).toBe(false)
	await waitForFrames(3)
	expect(document.activeElement, 'the focus while the list reloads').toBe(listGroup)
	writes.endReload(['38'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	expect(document.activeElement, 'the focus once the list reloaded').toBe(rowBox('Report 39'))
})

test('puts the focus on the box of the row now last once the last row left after its Restore reloads', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes)
	await tabTo(rowButton('Report 40', 'Restore'))
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)

	writes.callEndsById.get('40')?.()
	await expect.poll(toastText).toBe('"Report 40" has been restored.')
	await waitForFrames(3)
	writes.endReload(['40'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	expect(document.activeElement, 'the focus once the list reloaded').toBe(rowBox('Report 39'))
})

test('keeps the focus on the list group when the row in its place starts with a primary action', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { hasBulkActions: false })
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	expect(screen.queryByRole('checkbox'), 'a box in the list').toBeNull()
	await tabTo(rowButton('Report 38', 'Actions'))
	await userEvent.keyboard('{Enter}')
	const item = await screen.findByRole('menuitem', { name: 'Trash' })
	item.focus()
	await userEvent.keyboard('{Enter}')

	await endCall(writes, '38', '1 reports moved to the trash.')

	expect(document.activeElement, 'the focus once the list reloaded').toBe(listGroup)
})

test('keeps the focus on the list group when the row now last starts with a primary action', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { hasBulkActions: false })
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	await pressKey(rowButton('Report 40', 'Restore'))

	await endCall(writes, '40', '"Report 40" has been restored.')

	expect(document.activeElement, 'the focus once the list reloaded').toBe(listGroup)
})

test.each([
	{ way: 'the keyboard', press: pressKey },
	{ way: 'the mouse', press: click },
])('writes nothing on a second Enter and tabs to the search after a primary action from $way', async ({ press }) => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { hasBulkActions: false })
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	await press(rowButton('Report 38', 'Restore'))

	await endCall(writes, '38', '"Report 38" has been restored.')

	expect.soft(document.activeElement, 'the focus once the list reloaded').toBe(listGroup)
	await userEvent.keyboard('{Enter}')
	await waitForFrames(3)
	expect.soft([...writes.callEndsById.keys()], 'the calls after a second Enter').toEqual(['38'])
	await userEvent.keyboard('{Tab}')
	expect(document.activeElement, 'the next Tab').toBe(screen.getByRole('searchbox'))
})

test.each<{ layout: string; options: ReportsOptions }>([
	{ layout: 'a table whose rows draw only that menu', options: { primaryAction: 'none' } },
	{ layout: 'a grid with no box and no click', options: { view: GRID } },
])('puts the focus on the actions menu button of the row in its place in $layout', async ({ options }) => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { hasBulkActions: false, ...options })
	await pressKey(rowButton('Report 38', 'Actions'))
	const item = await screen.findByRole('menuitem', { name: 'Trash' })
	item.focus()
	await userEvent.keyboard('{Enter}')

	await endCall(writes, '38', '1 reports moved to the trash.')

	expect(document.activeElement, 'the focus once the list reloaded').toBe(rowButton('Report 39', 'Actions'))
})

test('puts the focus on the title of the row in its place when it opens the item beside a primary action', async () => {
	const writes = pendingWrites()
	const openedIds: string[] = []
	await renderStyledReports(writes, { hasBulkActions: false, onClickItem: (report) => void openedIds.push(report.id) })
	await tabTo(rowButton('Report 38', 'Restore'))
	await userEvent.keyboard('{Enter}')

	await endCall(writes, '38', '"Report 38" has been restored.')

	const focusedControl = document.activeElement as HTMLElement
	expect(focusedControl, 'the focus once the list reloaded').toBe(rowButton('Report 39', 'Report 39'))
	await userEvent.keyboard('{Enter}')
	expect([writes.callEndsById.size, openedIds], 'the calls and the items opened by a second Enter').toEqual([1, ['39']])
})

test('keeps the focus on the list group once the confirm of a primary action closed and the row left', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { hasBulkActions: false, primaryAction: 'delete' })
	const listGroup = screen.getByRole('group', { name: 'Reports' })

	await confirmReport38(writes)
	expect(document.activeElement, 'the focus once the confirm closed').toBe(listGroup)
	writes.endReload(['38'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	expect(document.activeElement, 'the focus once the list reloaded').toBe(listGroup)
})

test('puts the focus back on the primary action that opened the confirm when its row stays', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { hasBulkActions: false, primaryAction: 'delete' })
	const pressedButton = rowButton('Report 38', 'Permanently delete')

	await confirmReport38(writes)
	writes.endReload([])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	expect(document.activeElement, 'the focus once the list reloaded').toBe(pressedButton)
})

test('puts the focus back on the primary action pressed when its row stays with no bulk actions', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { hasBulkActions: false })
	const pressedButton = rowButton('Report 38', 'Restore')
	await tabTo(pressedButton)
	await userEvent.keyboard('{Enter}')

	await endCall(writes, '38', '"Report 38" has been restored.', [])

	expect(document.activeElement, 'the focus once the list reloaded').toBe(pressedButton)
})

test('puts the focus on the box of the card in its place in a grid once a run from a card menu reloads', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { view: GRID })
	await tabTo(rowButton('Report 38', 'Actions'))
	expect(document.activeElement, 'the focus reached by Tab').toBe(rowButton('Report 38', 'Actions'))
	await userEvent.keyboard('{Enter}')
	const item = await screen.findByRole('menuitem', { name: 'Trash' })
	item.focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)

	writes.callEndsById.get('38')?.()
	await expect.poll(toastText).toBe('1 reports moved to the trash.')
	await waitForFrames(3)
	writes.endReload(['38'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	const focusedControl = document.activeElement as HTMLElement
	expect(focusedControl, 'the focus once the list reloaded').toBe(rowBox('Report 39'))
	expect(focusedControl.closest('.dataviews-view-grid__card'), 'the card holding the focus').toBe(
		itemElementOf('Report 39'),
	)
	await expect.element(focusedControl, { message: 'the name a screen reader says' }).toHaveAccessibleName('Report 39')
})

test('follows a card its save sent to another grid row, onto its own actions menu', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { view: GRID, fields: MARKED_FIELDS })
	await tabTo(rowButton('Report 2', 'Actions'))
	const pressedButton = document.activeElement as HTMLElement
	await userEvent.keyboard('{Enter}')
	const item = await screen.findByRole('menuitem', { name: 'Trash' })
	item.focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)

	writes.callEndsById.get('2')?.()
	await expect.poll(toastText).toBe('1 reports moved to the trash.')
	await waitForFrames(3)
	writes.moveRowToEnd('2')
	writes.endReload([])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	expect(pressedButton.isConnected, 'the grid drew the card anew').toBe(false)
	expect(document.activeElement).toBe(rowButton('Report 2', 'Actions'))
})

test('puts the focus on the media button of the card in its place in a grid whose items open on a click', async () => {
	const writes = pendingWrites()
	const openedIds: string[] = []
	await renderStyledReports(writes, { view: GRID, onClickItem: (report) => void openedIds.push(report.id) })
	await tabTo(rowButton('Report 38', 'Actions'))
	await userEvent.keyboard('{Enter}')
	const item = await screen.findByRole('menuitem', { name: 'Trash' })
	item.focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)

	writes.callEndsById.get('38')?.()
	await expect.poll(toastText).toBe('1 reports moved to the trash.')
	await waitForFrames(3)
	writes.endReload(['38'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	const focusedControl = document.activeElement as HTMLElement
	const media = itemElementOf('Report 39').querySelector('.dataviews-view-grid__media')
	expect(focusedControl, 'the focus once the list reloaded').toBe(media)
	await expect.element(focusedControl, { message: 'the role a screen reader says' }).toHaveRole('button')
	await expect.element(focusedControl, { message: 'the name a screen reader says' }).toHaveAccessibleName('Report 39')
	await userEvent.keyboard('{Enter}')
	expect([writes.callEndsById.size, openedIds], 'the calls and the items opened by a second Enter').toEqual([1, ['39']])
})

test('puts the focus on the own button of the item in its place in the list layout at phone width', async () => {
	await page.viewport(375, 800)
	onTestFinished(async () => page.viewport(1280, 800))
	const writes = pendingWrites()
	await renderStyledReports(writes, { view: LIST })
	await tabTo(rowButton('Report 38', 'Restore'))
	expect(document.activeElement, 'the focus reached by Tab').toBe(rowButton('Report 38', 'Restore'))
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)

	writes.callEndsById.get('38')?.()
	await expect.poll(toastText).toBe('"Report 38" has been restored.')
	await waitForFrames(3)
	writes.endReload(['38'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	const focusedControl = document.activeElement as HTMLElement
	expect(focusedControl, 'the focus once the list reloaded').toBe(rowButton('Report 39', 'Report 39'))
	await expect.element(focusedControl, { message: 'the name a screen reader says' }).toHaveAccessibleName('Report 39')
	await userEvent.keyboard('{Enter}')
	await expect
		.element(focusedControl, { message: 'the item after a second Enter' })
		.toHaveAttribute('aria-pressed', 'true')
	expect(writes.callEndsById.size, 'the calls after a second Enter').toBe(1)
})

test('shows only the row tint on the own button of the item in its place after a mouse run', async () => {
	await page.viewport(375, 800)
	onTestFinished(async () => page.viewport(1280, 800))
	const writes = pendingWrites()
	await renderStyledReports(writes, { view: LIST })
	const pressedButton = rowButton('Report 38', 'Restore')
	pressedButton.scrollIntoView({ block: 'end' })
	await waitForFrames(2)
	await userEvent.hover(itemElementOf('Report 38'))
	await waitForFrames(3)
	await userEvent.click(pressedButton, { force: true })

	await endCall(writes, '38', '"Report 38" has been restored.')
	await userEvent.hover(screen.getByRole('searchbox'))
	await waitForFrames(3)

	const item = rowButton('Report 39', 'Report 39')
	const tint = (title: string) =>
		getComputedStyle(itemElementOf(title).closest('[role="row"]') as Element).backgroundColor
	expect(document.activeElement, 'the focus once the list reloaded').toBe(item)
	expect(item.matches(':focus-visible'), 'the keyboard state of the item').toBe(false)
	expect(paintOf(item), 'what the item paints').toEqual(paintOf(rowButton('Report 40', 'Report 40')))
	expect(tint('Report 39'), 'the tint of its row').not.toBe(tint('Report 40'))
})

test.each<{ control: string; part: string; options: ReportsOptions }>([
	{ control: 'the title that opens the item', part: '.dataviews-title-field--clickable', options: {} },
	{ control: 'the media button of a grid card', part: '.dataviews-view-grid__media', options: { view: GRID } },
])('paints the focus style of $control in its place after a mouse run', async ({ part, options }) => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { hasBulkActions: false, onClickItem: () => {}, ...options })

	await trashByMouse(writes)

	const control = partOf('Report 39', part)
	expect(document.activeElement, 'the focus once the list reloaded').toBe(control)
	expect(control.matches(':focus-visible'), 'the keyboard state of the control').toBe(false)
	expect(paintOf(control), 'what the control paints').not.toEqual(paintOf(partOf('Report 40', part)))
})

test('paints nothing on the media button of the row in its place in a table after a mouse run', async () => {
	const part = '.dataviews-column-primary__media'
	const writes = pendingWrites()
	await renderStyledReports(writes, {
		view: { ...VIEW, mediaField: 'picture' },
		hasBulkActions: false,
		onClickItem: () => {},
	})

	await trashByMouse(writes)

	const media = partOf('Report 39', part)
	expect(document.activeElement, 'the focus once the list reloaded').toBe(media)
	expect(media.matches(':focus-visible'), 'the keyboard state of the button').toBe(false)
	expect(paintOf(media), 'what the button paints').toEqual(paintOf(partOf('Report 40', part)))
})

/** Restores Report 38 and drops its row, the rows scrolled to their top while the list reloads, and returns them. */
async function restoreWithRowsAtTop(writes: PendingWrites): Promise<HTMLElement> {
	await expect.poll(() => writes.callEndsById.size).toBe(1)
	writes.callEndsById.get('38')?.()
	await expect.poll(toastText).toBe('"Report 38" has been restored.')
	await waitForFrames(3)
	const rows = document.querySelector<HTMLElement>('.dataviews-layout__container') as HTMLElement
	rows.scrollTop = 0
	await waitForFrames(3)
	writes.endReload(['38'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)
	return rows
}

test('keeps the rows where a mouse reader scrolled them as the focus goes back once the list reloaded', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes)
	await click(rowButton('Report 38', 'Restore'))

	const rows = await restoreWithRowsAtTop(writes)

	expect(document.activeElement, 'the focus once the list reloaded').toBe(rowBox('Report 39'))
	expect(rows.scrollTop, 'the rows once the list reloaded').toBe(0)
})

test('paints the focus style of the box in its place after a mouse run, no region ring, rows still', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes)
	const listGroup = screen.getByRole('group', { name: 'Reports' })
	const rows = document.querySelector<HTMLElement>('.dataviews-layout__container') as HTMLElement
	await click(rowButton('Report 38', 'Restore'))
	await expect.poll(() => writes.callEndsById.size).toBe(1)

	writes.callEndsById.get('38')?.()
	await expect.poll(toastText).toBe('"Report 38" has been restored.')
	await waitForFrames(3)
	expect(document.activeElement, 'the focus while the list reloads').toBe(listGroup)
	expect(listGroup.matches(':focus-visible'), 'the keyboard state of the list group').toBe(false)
	expect(getComputedStyle(listGroup, '::after').outlineStyle, 'the ring of the list group').toBe('none')
	rows.scrollTop = 0
	await waitForFrames(3)
	writes.endReload(['38'])
	await expect.poll(isLayoutInert).toBe(false)
	await waitForFrames(3)

	const box = rowBox('Report 39')
	expect(document.activeElement, 'the focus once the list reloaded').toBe(box)
	expect(box.matches(':focus-visible'), 'the keyboard state of the box').toBe(false)
	expect(getComputedStyle(box).outlineStyle, 'the focus style of the box').not.toBe('none')
	expect(getComputedStyle(rowBox('Report 40')).outlineStyle, 'the style of an idle box').toBe('none')
	expect(rows.scrollTop, 'the rows once the list reloaded').toBe(0)
})

test('paints the outline of the primary action pressed after a mouse run when its row stays', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes, { hasBulkActions: false })
	const pressedButton = rowButton('Report 38', 'Restore')
	await click(pressedButton)

	await endCall(writes, '38', '"Report 38" has been restored.', [])

	expect(document.activeElement, 'the focus once the list reloaded').toBe(pressedButton)
	expect(pressedButton.matches(':focus-visible'), 'the keyboard state of the button').toBe(false)
	expect(getComputedStyle(pressedButton).outlineStyle, 'the focus style of the button').toBe('solid')
	expect(getComputedStyle(rowButton('Report 39', 'Restore')).outlineStyle, 'the style of an idle button').toBe('none')
})

test('scrolls the rows to the control the focus goes back to once a run from the keyboard reloaded', async () => {
	const writes = pendingWrites()
	await renderStyledReports(writes)
	await tabTo(rowButton('Report 38', 'Restore'))
	await userEvent.keyboard('{Enter}')

	const rows = await restoreWithRowsAtTop(writes)

	const nextControl = rowBox('Report 39')
	expect(document.activeElement, 'the focus once the list reloaded').toBe(nextControl)
	await expect.poll(() => rows.scrollTop, { message: 'the rows once the list reloaded' }).toBeGreaterThan(0)
	expect(nextControl.getBoundingClientRect().bottom, 'the control within the rows').toBeLessThanOrEqual(
		rows.getBoundingClientRect().bottom,
	)
})
