// SPDX-License-Identifier: Apache-2.0

import { render, screen, within } from '@testing-library/react'
import { DataViews } from '@wordpress/dataviews'
import type { Action, Field, View } from '@wordpress/dataviews'
import { InputControl } from '@wordpress/ui'
import { useMemo, useState } from 'react'
import { expect, onTestFinished, test, vi } from 'vitest'
import { commands, page, userEvent } from 'vitest/browser'

import {
	ConfirmDialog,
	FormDialog,
	Page,
	RenameDialog,
	Toaster,
	focusedTrigger,
	useBulkRun,
	useDialogRun,
	useFocusBack,
	useListRun,
} from '../../src/index.js'
import type { BulkWords, DialogAnswer, FormDialogProps, Trigger } from '../../src/index.js'
import { sampleFocus } from './sample-focus.js'

/** How long a double click waits between its clicks, in milliseconds. */
const DOUBLE_CLICK_GAP = 60

/** How many times a held key repeats, long enough for a dialog asked by the first press to take the focus. */
const KEY_REPEAT_COUNT = 20

/** How long a held key waits between its repeats, in milliseconds. */
const KEY_REPEAT_GAP = 33

/** What a bench draws: the action of its confirm and whether it asks the confirm on arrival. */
interface BenchOptions {
	/** The action of the confirm. */
	onConfirm?: () => void | DialogAnswer | Promise<unknown>
	/** Whether the confirm is open on the first render, with the focus on the page. */
	isConfirmOpenOnArrival?: boolean
}

/** A report of the list bench. */
interface Report {
	id: string
	title: string
}

/** The reports of the list bench, the first two ticked. */
const REPORTS: Report[] = ['1', '2', '3', '4'].map((id) => ({ id, title: `Report ${id}` }))

/** The field of the list bench: the title, marked with its item. */
const FIELDS: Field<Report>[] = [
	{
		id: 'title',
		label: 'Title',
		getValue: ({ item }) => item.title,
		render: ({ item }) => <span data-item-id={item.id}>{item.title}</span>,
	},
]

/** The view of the list bench: a table that shows its title. */
const VIEW: View = { type: 'table', titleField: 'title', page: 1, perPage: 10 }

/** The words a run of the list bench toasts. */
const WORDS: BulkWords<Report> = {
	done: (count) => `${count} reports deleted.`,
	failed: (failures) => `${failures.length} reports could not be deleted.`,
}

/** What the test ends by hand: each report's call, then the reload, with the reports it drops. */
interface PendingWrites {
	callEndsById: Map<string, () => void>
	call: (report: Report) => Promise<void>
	refresh: () => Promise<void>
	endReload: (removedIds: string[]) => void
	removeRows: (removedIds: string[]) => void
}

/** Returns calls the test ends one report at a time and a reload it ends last. */
function pendingWrites(): PendingWrites {
	const writes: PendingWrites = {
		callEndsById: new Map(),
		endReload: () => {},
		removeRows: () => {},
		call: async (report) =>
			new Promise<void>((resolve) => {
				writes.callEndsById.set(report.id, resolve)
			}),
		refresh: async () =>
			new Promise<void>((resolve) => {
				writes.endReload = (removedIds) => {
					writes.removeRows(removedIds)
					resolve()
				}
			}),
	}
	return writes
}

/** The reports a row confirm is asked over, and the control it was asked from. */
interface ConfirmRequest {
	items: Report[]
	trigger: Trigger
}

/** Renders a list with a page button and row actions that each ask a confirm, and a button that draws the rows anew. */
function ListBench({ writes }: { writes: PendingWrites }) {
	const [rows, setRows] = useState(REPORTS)
	const [selection, setSelection] = useState(['1', '2'])
	const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest>()
	const [reportsToRename, setReportsToRename] = useState<Report[]>()
	const [isAddConfirmOpen, setIsAddConfirmOpen] = useState(false)
	const [drawCount, setDrawCount] = useState(0)
	const { run, region: listRef, refreshing: isRefreshing } = useListRun('reports', setSelection)
	const runBulk = useBulkRun<Report>(run, writes.refresh)
	const runDialogWrite = useDialogRun<Report>(run, writes.refresh)
	const focusBack = useFocusBack(isRefreshing, listRef)
	const words: BulkWords<Report> = {
		...WORDS,
		undo: (movedReports) => ({ label: 'Undo', onAct: () => void runBulk(movedReports, writes.call, WORDS) }),
	}
	writes.removeRows = (removedIds) =>
		setRows((currentRows) => currentRows.filter((row) => !removedIds.includes(row.id)))
	const actions = useMemo<Action<Report>[]>(() => {
		const openConfirm = (items: Report[]) => setConfirmRequest({ items, trigger: focusedTrigger() })
		return [
			{ id: 'restore', label: 'Restore', isPrimary: true, callback: openConfirm },
			{ id: 'delete', label: 'Delete', supportsBulk: true, callback: openConfirm },
			{ id: 'rename', label: 'Rename', callback: setReportsToRename },
		]
	}, [])
	return (
		<Page
			title="Reports"
			isList
			listLabel="Reports"
			listRef={listRef}
			actions={
				<button type="button" onClick={() => setIsAddConfirmOpen(true)}>
					Add report
				</button>
			}
		>
			<button type="button" onClick={() => setDrawCount((count) => count + 1)}>
				Draw rows anew
			</button>
			<DataViews
				key={drawCount}
				data={rows}
				fields={FIELDS}
				view={VIEW}
				onChangeView={() => {}}
				defaultLayouts={{ table: {} }}
				paginationInfo={{ totalItems: rows.length, totalPages: 1 }}
				actions={actions}
				selection={selection}
				onChangeSelection={setSelection}
				isLoading={isRefreshing}
			/>
			{confirmRequest ? (
				<ConfirmDialog
					title="Change these reports?"
					confirmLabel="Change them"
					cancelLabel="Cancel"
					onConfirm={async () => runBulk(confirmRequest.items, writes.call, words)}
					onClose={() => {
						setConfirmRequest(undefined)
						focusBack(confirmRequest.items[0].id, confirmRequest.trigger)
					}}
				/>
			) : null}
			{reportsToRename ? (
				<FormDialog
					title="Rename report"
					submitLabel="Save"
					cancelLabel="Cancel"
					onSubmit={async (signal) => runDialogWrite(reportsToRename, writes.call, WORDS, signal)}
					onClose={() => setReportsToRename(undefined)}
				>
					<InputControl label="Name" />
				</FormDialog>
			) : null}
			{isAddConfirmOpen ? (
				<ConfirmDialog
					title="Add a report?"
					confirmLabel="Add"
					cancelLabel="Cancel"
					onConfirm={() => undefined}
					onClose={() => setIsAddConfirmOpen(false)}
				/>
			) : null}
		</Page>
	)
}

/** Draws the list bench under a toaster and returns what the test ends by hand. */
function renderList(): PendingWrites {
	const writes = pendingWrites()
	render(
		<Toaster>
			<ListBench writes={writes} />
		</Toaster>,
	)
	return writes
}

/** Returns a control of the row that shows a report. */
function rowControl(title: string, role: 'button' | 'checkbox', name: string): HTMLElement {
	const row = screen.getByText(title).closest('tr') as HTMLElement
	return within(row).getByRole(role, { name })
}

/** A window width below the medium breakpoint, where DataViews draws the bulk actions as one Actions menu. */
const NARROW_WIDTH = 700

/** Returns a button of the bar DataViews draws the actions on the ticked rows in. */
function bulkControl(name: string): HTMLElement {
	const bar = document.querySelector('.dataviews-bulk-actions') as HTMLElement
	return within(bar).getByRole('button', { name })
}

/** Returns the bulk button of the list. */
function bulkButton(): HTMLElement {
	return bulkControl('Delete')
}

/** Asks a confirm from the bulk Actions menu of a narrow screen by key. */
async function askFromBulkMenuByKey(): Promise<void> {
	bulkControl('Actions').focus()
	await userEvent.keyboard('{Enter}')
	const item = await screen.findByRole('menuitem', { name: 'Delete' })
	item.focus()
	await userEvent.keyboard('{Enter}')
}

/** Asks a confirm from the bulk Actions menu of a narrow screen by mouse. */
async function askFromBulkMenuByMouse(): Promise<void> {
	await userEvent.click(bulkControl('Actions'))
	await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))
}

/** Asks a confirm from the actions menu of Report 3 by key. */
async function askFromMenuByKey(): Promise<void> {
	rowControl('Report 3', 'button', 'Actions').focus()
	await userEvent.keyboard('{Enter}')
	const item = await screen.findByRole('menuitem', { name: 'Delete' })
	item.focus()
	await userEvent.keyboard('{Enter}')
}

/** Asks a confirm from the actions menu of Report 3 by mouse. */
async function askFromMenuByMouse(): Promise<void> {
	await userEvent.click(rowControl('Report 3', 'button', 'Actions'))
	await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))
}

/** Asks a confirm from a control of the page by key. */
async function askByKey(control: HTMLElement): Promise<void> {
	control.focus()
	await userEvent.keyboard('{Enter}')
}

/** Reports whether the rows of the list are out of reach while it reloads. */
function areRowsInert(): boolean {
	return document.querySelector('.dataviews-view-table')?.hasAttribute('inert') === true
}

/** Renders a link, two rows that each ask a confirm, a list group and a button that drops Row B. */
function Bench({ onConfirm = () => undefined, isConfirmOpenOnArrival = false }: BenchOptions) {
	const [isConfirmOpen, setIsConfirmOpen] = useState(isConfirmOpenOnArrival)
	const [hasRowB, setHasRowB] = useState(true)
	return (
		<>
			<a href="#top">First link</a>
			<button type="button" onClick={() => setIsConfirmOpen(true)}>
				Row A
			</button>
			{hasRowB ? (
				<button type="button" onClick={() => setIsConfirmOpen(true)}>
					Row B
				</button>
			) : null}
			<div role="group" aria-label="Posts" tabIndex={-1} />
			<button type="button" onClick={() => setHasRowB(false)}>
				Drop Row B
			</button>
			{isConfirmOpen ? (
				<ConfirmDialog
					title="Empty the trash?"
					confirmLabel="Empty trash"
					cancelLabel="Cancel"
					onConfirm={onConfirm}
					onClose={() => setIsConfirmOpen(false)}
				/>
			) : null}
		</>
	)
}

/** Returns a control of the page, whether or not the dialog hides it. */
function pageControl(name: string): HTMLElement {
	return screen.getByRole('button', { name, hidden: true })
}

/** Returns the list group of the page, whether or not the dialog hides it. */
function listGroup(): HTMLElement {
	return screen.getByRole('group', { name: 'Posts', hidden: true })
}

/** Returns the dimmed layer behind the dialog. */
function backdropOf(): Element {
	return document.querySelector('[class*="backdrop"]') as Element
}

/** Waits for the browser to draw the given number of frames. */
async function waitForFrames(count: number): Promise<void> {
	for (let frameIndex = 0; frameIndex < count; frameIndex += 1) {
		await new Promise((resolve) => requestAnimationFrame(resolve))
	}
}

/** Waits for the dialog to take the focus and returns it, with Cancel and the button of the given name. */
async function dialogInFocus(confirmLabel = 'Empty trash') {
	const popup = await screen.findByRole('alertdialog')
	const cancel = within(popup).getByRole('button', { name: 'Cancel' })
	await expect.poll(() => document.activeElement).toBe(cancel)
	return { popup, cancel, confirm: within(popup).getByRole('button', { name: confirmLabel }) }
}

/** Asks the dialog by key from a control of the page and waits for the dialog to take the focus. */
async function askFrom(name: string) {
	pageControl(name).focus()
	await userEvent.keyboard('{Enter}')
	return dialogInFocus()
}

/** Waits for the dialog to leave, and for the frames in which the focus settles. */
async function waitForDialogExit(popup: HTMLElement): Promise<void> {
	await expect.poll(() => popup.isConnected).toBe(false)
	await waitForFrames(3)
}

/** Waits for a dialog to start leaving and returns the transitions it leaves with. */
async function exitTransitionsOf(popup: HTMLElement): Promise<Animation[]> {
	return new Promise((resolve) => {
		const watcher = new MutationObserver(() => {
			watcher.disconnect()
			resolve(popup.getAnimations())
		})
		watcher.observe(popup, { attributeFilter: ['data-ending-style'] })
	})
}

/** Waits for a dialog to start leaving, pauses it there and returns the transitions it leaves with. */
async function pauseExit(popup: HTMLElement): Promise<Animation[]> {
	const transitions = await exitTransitionsOf(popup)
	transitions.forEach((transition) => transition.pause())
	return transitions
}

/** Waits for the card to end its entry and returns the middle of a control, in the page's own terms. */
async function middleOf(control: HTMLElement, popup: HTMLElement): Promise<[number, number]> {
	await Promise.all(popup.getAnimations().map(async (transition) => transition.finished))
	const box = control.getBoundingClientRect()
	return [box.left + box.width / 2, box.top + box.height / 2]
}

test('puts the first focus on Cancel', async () => {
	render(<Bench />)

	const { cancel } = await askFrom('Row A')

	expect(document.activeElement).toBe(cancel)
})

test('wraps Tab inside the dialog, and Shift Tab back', async () => {
	render(<Bench />)
	const { cancel, confirm } = await askFrom('Row A')

	await userEvent.keyboard('{Tab}')
	await waitForFrames(3)
	expect(document.activeElement).toBe(confirm)

	await userEvent.keyboard('{Tab}')
	await waitForFrames(3)
	expect(document.activeElement).toBe(cancel)

	await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
	await waitForFrames(3)
	expect(document.activeElement).toBe(confirm)
})

test('keeps the focus in the popup through the exit, then lands on the control that asked it', async () => {
	render(<Bench />)
	const { popup, cancel } = await askFrom('Row A')
	await Promise.all(popup.getAnimations().map(async (transition) => transition.finished))
	const focusSampler = sampleFocus()
	const finishedExit = exitTransitionsOf(popup).then(async (transitions) => {
		await Promise.all(transitions.map(async (transition) => transition.finished))
		focusSampler.stop()
		return { transitions, focusedElements: [...focusSampler.seen] }
	})

	await userEvent.keyboard('{Enter}')

	const { transitions, focusedElements } = await finishedExit
	expect(transitions.length).toBeGreaterThan(0)
	expect(focusedElements).toEqual([cancel])
	await waitForDialogExit(popup)
	expect(document.activeElement).toBe(pageControl('Row A'))
})

test('leaves the focus on the page once the control that asked left, never on a control used earlier', async () => {
	render(<Bench />)
	const firstDialog = await askFrom('Row A')
	await userEvent.keyboard('{Escape}')
	await waitForDialogExit(firstDialog.popup)
	expect(document.activeElement).toBe(pageControl('Row A'))

	const { popup } = await askFrom('Row B')
	pageControl('Drop Row B').click()
	await expect.poll(() => screen.queryByRole('button', { name: 'Row B', hidden: true })).toBeNull()
	await userEvent.keyboard('{Escape}')
	await waitForDialogExit(popup)

	expect(document.activeElement).toBe(document.body)
})

test('keeps the focus where a handler that ended well moved it', async () => {
	render(
		<Bench
			onConfirm={async () => {
				listGroup().focus()
			}}
		/>,
	)
	const { popup, confirm } = await askFrom('Row A')
	confirm.focus()

	await userEvent.keyboard('{Enter}')
	await waitForDialogExit(popup)

	expect(document.activeElement).toBe(listGroup())
})

test('leaves the focus on the page for a dialog asked from the page, never on the first link', async () => {
	render(<Bench isConfirmOpenOnArrival />)
	const { popup } = await dialogInFocus()

	await userEvent.keyboard('{Escape}')
	await waitForDialogExit(popup)

	expect(document.activeElement).toBe(document.body)
})

test.each([
	{
		route: 'a row button',
		ask: async () => askByKey(rowControl('Report 3', 'button', 'Restore')),
		pressedControl: () => rowControl('Report 3', 'button', 'Restore'),
		ids: ['3'],
		landingControl: () => rowControl('Report 4', 'checkbox', 'Select Report 4'),
	},
	{
		route: 'a row menu by key',
		ask: askFromMenuByKey,
		pressedControl: () => rowControl('Report 3', 'button', 'Actions'),
		ids: ['3'],
		landingControl: () => rowControl('Report 4', 'checkbox', 'Select Report 4'),
	},
	{
		route: 'a row menu by mouse',
		ask: askFromMenuByMouse,
		pressedControl: () => rowControl('Report 3', 'button', 'Actions'),
		ids: ['3'],
		landingControl: () => rowControl('Report 4', 'checkbox', 'Select Report 4'),
	},
	{
		route: 'the bulk bar',
		ask: async () => askByKey(bulkButton()),
		pressedControl: bulkButton,
		ids: ['1', '2'],
		landingControl: bulkButton,
	},
])(
	'puts the focus back on the control that asked from $route, then lands it once the run reloaded',
	async (testCase) => {
		const writes = renderList()
		await testCase.ask()
		const cancelledDialog = await dialogInFocus('Change them')
		await userEvent.keyboard('{Escape}')
		await waitForDialogExit(cancelledDialog.popup)
		expect(document.activeElement, 'the focus after Escape').toBe(testCase.pressedControl())

		await testCase.ask()
		const { popup, confirm } = await dialogInFocus('Change them')
		confirm.focus()
		await userEvent.keyboard('{Enter}')
		await expect.poll(() => writes.callEndsById.size).toBe(testCase.ids.length)
		writes.callEndsById.forEach((end) => end())
		await waitForDialogExit(popup)
		expect(document.activeElement, 'the focus while the list reloads').toBe(
			screen.getByRole('group', { name: 'Reports' }),
		)

		writes.endReload([testCase.ids[0]])
		await expect.poll(areRowsInert).toBe(false)
		await waitForFrames(3)
		expect(document.activeElement, 'the focus once the list reloaded').toBe(testCase.landingControl())
	},
)

test.each([
	{ way: 'key', ask: askFromBulkMenuByKey },
	{ way: 'mouse', ask: askFromBulkMenuByMouse },
])('puts the focus on the list group after a bulk confirm at 700 by $way, the rows drawn anew', async (testCase) => {
	await page.viewport(NARROW_WIDTH, 800)
	onTestFinished(async () => page.viewport(1280, 800))
	renderList()
	const opener = bulkControl('Actions')
	await testCase.ask()
	const { popup } = await dialogInFocus('Change them')
	pageControl('Draw rows anew').click()
	await expect.poll(() => opener.isConnected).toBe(false)

	await userEvent.keyboard('{Escape}')
	await waitForDialogExit(popup)

	expect(document.activeElement, 'the focus once the dialog left').toBe(screen.getByRole('group', { name: 'Reports' }))
})

test.each([
	{ way: 'key', ask: askFromBulkMenuByKey },
	{ way: 'mouse', ask: askFromBulkMenuByMouse },
])('puts the focus back on the bulk Actions button at 700 by $way while a row stays ticked', async (testCase) => {
	await page.viewport(NARROW_WIDTH, 800)
	onTestFinished(async () => page.viewport(1280, 800))
	const writes = renderList()
	await testCase.ask()
	const cancelledDialog = await dialogInFocus('Change them')
	await userEvent.keyboard('{Escape}')
	await waitForDialogExit(cancelledDialog.popup)
	expect(document.activeElement, 'the focus after Escape').toBe(bulkControl('Actions'))

	await testCase.ask()
	const { popup, confirm } = await dialogInFocus('Change them')
	confirm.focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(2)
	writes.callEndsById.forEach((end) => end())
	await waitForDialogExit(popup)
	expect(document.activeElement, 'the focus while the list reloads').toBe(
		screen.getByRole('group', { name: 'Reports' }),
	)

	writes.endReload(['1'])
	await expect.poll(areRowsInert).toBe(false)
	await waitForFrames(3)
	expect(document.activeElement, 'the focus once the list reloaded').toBe(bulkControl('Actions'))
})

test('lands the focus on the row as a row form leaves, once a reload that ended before its card left', async () => {
	const writes = renderList()
	const opener = rowControl('Report 3', 'button', 'Actions')
	opener.focus()
	await userEvent.keyboard('{Enter}')
	const rename = await screen.findByRole('menuitem', { name: 'Rename' })
	rename.focus()
	await userEvent.keyboard('{Enter}')
	const popup = await screen.findByRole('dialog')
	const name = within(popup).getByRole('textbox', { name: 'Name' })
	await expect.poll(() => document.activeElement).toBe(name)
	await Promise.all(popup.getAnimations().map(async (transition) => transition.finished))

	const pausedExit = pauseExit(popup)
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)
	writes.callEndsById.forEach((end) => end())
	const exitTransitions = await pausedExit
	expect(exitTransitions.length).toBeGreaterThan(0)
	writes.endReload([])
	await expect.poll(areRowsInert).toBe(false)
	await waitForFrames(3)
	expect(document.activeElement, 'the focus once the list reloaded, the card still leaving').toBe(opener)

	exitTransitions.forEach((transition) => transition.finish())
	await waitForDialogExit(popup)
	expect(document.activeElement, 'the focus once the card left').toBe(opener)
})

test('leaves the focus on the page once the rows were drawn anew, and the list lands it on the same item', async () => {
	renderList()
	await askByKey(pageControl('Add report'))
	const addDialog = await dialogInFocus('Add')
	await userEvent.keyboard('{Escape}')
	await waitForDialogExit(addDialog.popup)
	expect(document.activeElement, 'the focus after the page button asked').toBe(pageControl('Add report'))

	const opener = rowControl('Report 3', 'button', 'Actions')
	await askFromMenuByKey()
	const { popup } = await dialogInFocus('Change them')
	pageControl('Draw rows anew').click()
	await expect.poll(() => opener.isConnected).toBe(false)
	await userEvent.keyboard('{Escape}')
	await waitForDialogExit(popup)

	expect(document.activeElement, 'the focus once the dialog left').toBe(rowControl('Report 3', 'button', 'Actions'))
})

test('puts the focus on the list group once Undo from a toast ran', async () => {
	const writes = renderList()
	await askByKey(rowControl('Report 3', 'button', 'Restore'))
	const { popup, confirm } = await dialogInFocus('Change them')
	confirm.focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)
	writes.callEndsById.forEach((end) => end())
	writes.callEndsById.clear()
	await waitForDialogExit(popup)
	writes.endReload(['3'])
	await expect.poll(areRowsInert).toBe(false)

	const undo = await screen.findByRole('button', { name: 'Undo' })
	undo.focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => writes.callEndsById.size).toBe(1)
	writes.callEndsById.forEach((end) => end())

	await expect.poll(() => document.activeElement).toBe(screen.getByRole('group', { name: 'Reports' }))
})

test('sends once on a double click on the confirm button of a dialog that stays, then on Enter and Space', async () => {
	const onConfirm = vi.fn((): DialogAnswer => ({ close: false }))
	render(<Bench onConfirm={onConfirm} />)
	const { popup, confirm } = await askFrom('Row A')

	const [x, y] = await middleOf(confirm, popup)
	await commands.doubleClickAt(x, y, DOUBLE_CLICK_GAP)
	await waitForFrames(3)
	expect(onConfirm).toHaveBeenCalledOnce()

	confirm.focus()
	await userEvent.keyboard('{Enter}')
	await waitForFrames(3)
	expect(onConfirm).toHaveBeenCalledTimes(2)

	await userEvent.keyboard('[Space]')
	await waitForFrames(3)
	expect(onConfirm).toHaveBeenCalledTimes(3)
})

test('confirms nothing on a double click on a control that sits under the confirm button', async () => {
	const onConfirm = vi.fn()
	render(<Bench onConfirm={onConfirm} />)
	const firstDialog = await askFrom('Row A')
	const [x, y] = await middleOf(firstDialog.confirm, firstDialog.popup)
	await userEvent.keyboard('{Escape}')
	await waitForDialogExit(firstDialog.popup)
	const opener = pageControl('Row A')
	Object.assign(opener.style, {
		position: 'fixed',
		left: `${x - 40}px`,
		top: `${y - 20}px`,
		width: '80px',
		height: '40px',
	})

	await commands.doubleClickAt(x, y, DOUBLE_CLICK_GAP)
	const popup = await screen.findByRole('alertdialog')
	await waitForFrames(3)

	expect(popup.isConnected).toBe(true)
	expect(onConfirm).not.toHaveBeenCalled()
})

test('sends once on a held Enter on the confirm button of a dialog that stays', async () => {
	const onConfirm = vi.fn((): DialogAnswer => ({ close: false }))
	render(<Bench onConfirm={onConfirm} />)
	const { confirm } = await askFrom('Row A')
	confirm.focus()

	await commands.holdKey('Enter', KEY_REPEAT_COUNT, KEY_REPEAT_GAP)
	await waitForFrames(3)

	expect(onConfirm).toHaveBeenCalledOnce()
})

test('stays open on an Enter held from the control that asked it', async () => {
	const onConfirm = vi.fn()
	render(<Bench onConfirm={onConfirm} />)
	pageControl('Row A').focus()

	await commands.holdKey('Enter', KEY_REPEAT_COUNT, KEY_REPEAT_GAP)
	const { popup } = await dialogInFocus()
	await waitForFrames(3)

	expect(popup.isConnected).toBe(true)
	expect(onConfirm).not.toHaveBeenCalled()
})

/** What the form bench changes on its dialog: the send, the send gate, and whether its first field is needed. */
interface FormBenchOptions {
	/** Sends the form. */
	onSubmit?: FormDialogProps['onSubmit']
	/** Whether the form may be sent now. */
	canSubmit?: boolean
	/** Whether the first field must be filled before a send. */
	isTitleRequired?: boolean
}

/** Renders two buttons that open a form dialog with two fields, and a button that drops the second. */
function FormBench({ onSubmit = () => undefined, canSubmit, isTitleRequired = false }: FormBenchOptions) {
	const [isFormOpen, setIsFormOpen] = useState(false)
	const [hasAddPost, setHasAddPost] = useState(true)
	return (
		<>
			<button type="button" onClick={() => setIsFormOpen(true)}>
				Add Page
			</button>
			{hasAddPost ? (
				<button type="button" onClick={() => setIsFormOpen(true)}>
					Add Post
				</button>
			) : null}
			<button type="button" onClick={() => setHasAddPost(false)}>
				Drop Add Post
			</button>
			{isFormOpen ? (
				<FormDialog
					title="Add Page"
					submitLabel="Add"
					cancelLabel="Cancel"
					canSubmit={canSubmit}
					onSubmit={onSubmit}
					onClose={() => setIsFormOpen(false)}
				>
					<InputControl label="Title" required={isTitleRequired} />
					<InputControl label="Summary" />
				</FormDialog>
			) : null}
		</>
	)
}

/** Opens the form bench's dialog by key from a button, waits for the focus on its first field, gives its controls. */
async function formInFocus(opener = 'Add Page') {
	pageControl(opener).focus()
	await userEvent.keyboard('{Enter}')
	const popup = await screen.findByRole('dialog')
	const title = within(popup).getByRole('textbox', { name: /^Title/ })
	await expect.poll(() => document.activeElement).toBe(title)
	const [close, cancel, save] = ['Close', 'Cancel', 'Add'].map((name) => within(popup).getByRole('button', { name }))
	return { popup, title, summary: within(popup).getByRole('textbox', { name: 'Summary' }), close, cancel, save }
}

test('puts the first focus of a form dialog on its first field, past the close icon', async () => {
	render(<FormBench />)

	const { title } = await formInFocus()

	expect(document.activeElement).toBe(title)
})

test('wraps Tab inside a form dialog, and Shift Tab back', async () => {
	render(<FormBench />)
	const { title, summary, close, cancel, save } = await formInFocus()

	const reachedControls: (Element | null)[] = []
	for (let pressIndex = 0; pressIndex < 5; pressIndex += 1) {
		await userEvent.keyboard('{Tab}')
		await waitForFrames(3)
		reachedControls.push(document.activeElement)
	}
	expect(reachedControls).toEqual([summary, cancel, save, close, title])

	await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
	await waitForFrames(3)
	expect(document.activeElement).toBe(close)
})

test('sends a form once on each Enter in either field, through its footer button', async () => {
	const onSubmit = vi.fn((): DialogAnswer => ({ close: false }))
	render(<FormBench onSubmit={onSubmit} />)
	const { summary } = await formInFocus()

	await userEvent.keyboard('{Enter}')
	await waitForFrames(3)
	expect(onSubmit).toHaveBeenCalledOnce()

	summary.focus()
	await userEvent.keyboard('{Enter}')
	await waitForFrames(3)
	expect(onSubmit).toHaveBeenCalledTimes(2)
})

test('sends nothing on Enter in a field while Save is greyed', async () => {
	const onSubmit = vi.fn()
	render(<FormBench onSubmit={onSubmit} canSubmit={false} />)
	await formInFocus()

	await userEvent.keyboard('{Enter}')
	await waitForFrames(3)

	expect(onSubmit).not.toHaveBeenCalled()
})

test('sends nothing on Enter in a blank field the form needs', async () => {
	const onSubmit = vi.fn()
	render(<FormBench onSubmit={onSubmit} isTitleRequired />)
	await formInFocus()

	await userEvent.keyboard('{Enter}')
	await waitForFrames(3)

	expect(onSubmit).not.toHaveBeenCalled()
})

test('leaves the focus on the page once the button that opened a form left, never on one used earlier', async () => {
	render(<FormBench />)
	const firstForm = await formInFocus()
	await userEvent.keyboard('{Escape}')
	await waitForDialogExit(firstForm.popup)
	expect(document.activeElement).toBe(pageControl('Add Page'))

	const { popup } = await formInFocus('Add Post')
	pageControl('Drop Add Post').click()
	await expect.poll(() => screen.queryByRole('button', { name: 'Add Post', hidden: true })).toBeNull()
	await userEvent.keyboard('{Escape}')
	await waitForDialogExit(popup)

	expect(document.activeElement).toBe(document.body)
})

test('closes a form dialog on Escape with the focus on a Save greyed while a field is empty', async () => {
	render(<FormBench canSubmit={false} />)
	const { popup, save } = await formInFocus()
	save.focus()
	await expect.poll(() => document.activeElement).toBe(save)

	await userEvent.keyboard('{Escape}')

	await waitForDialogExit(popup)
	expect(document.activeElement).toBe(pageControl('Add Page'))
})

/** Returns a write the test ends by hand, and what ends it. */
function pendingFormWrite(): { write: () => Promise<void>; end: () => void } {
	let resolveWrite = () => {}
	return {
		write: async () =>
			new Promise<void>((resolve) => {
				resolveWrite = resolve
			}),
		end: () => resolveWrite(),
	}
}

test.each(['Add', 'Cancel'])('keeps a form dialog open on Escape from %s greyed while it writes', async (name) => {
	const formWrite = pendingFormWrite()
	render(<FormBench onSubmit={formWrite.write} />)
	const { popup, save } = await formInFocus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => save.getAttribute('aria-disabled')).toBe('true')
	const greyedButton = within(popup).getByRole('button', { name })
	greyedButton.focus()
	await expect.poll(() => document.activeElement).toBe(greyedButton)

	await userEvent.keyboard('{Escape}')
	await waitForFrames(3)

	expect(popup.isConnected).toBe(true)
	expect(popup.hasAttribute('data-ending-style')).toBe(false)
	formWrite.end()
	await waitForDialogExit(popup)
})

test('sends a form once on a double click on Save over a write that stays, then on Enter and Space', async () => {
	const onSubmit = vi.fn(async (): Promise<DialogAnswer> => {
		await new Promise((resolve) => setTimeout(resolve, 20))
		return { close: false }
	})
	render(<FormBench onSubmit={onSubmit} />)
	const { popup, save } = await formInFocus()
	const waitUntilSaveEnabled = async () => expect.poll(() => save.getAttribute('aria-disabled')).not.toBe('true')

	const [x, y] = await middleOf(save, popup)
	await commands.doubleClickAt(x, y, DOUBLE_CLICK_GAP)
	await waitUntilSaveEnabled()
	await waitForFrames(3)
	expect(onSubmit).toHaveBeenCalledOnce()

	save.focus()
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => onSubmit.mock.calls.length).toBe(2)
	await waitUntilSaveEnabled()

	await userEvent.keyboard('[Space]')
	await expect.poll(() => onSubmit.mock.calls.length).toBe(3)
	await waitUntilSaveEnabled()
})

test.each([
	['Escape', async () => userEvent.keyboard('{Escape}')],
	['Cancel', async () => userEvent.click(screen.getByRole('button', { name: 'Cancel' }))],
	['a click on the dimmed page', async () => userEvent.click(backdropOf(), { position: { x: 8, y: 8 } })],
])('sends nothing on a press on Save or on Enter while a form dialog leaves after %s', async (_way, close) => {
	const onSubmit = vi.fn()
	render(<FormBench onSubmit={onSubmit} />)
	const { popup, save, title } = await formInFocus()
	await Promise.all(popup.getAnimations().map(async (transition) => transition.finished))

	const pausedExit = pauseExit(popup)
	await close()
	const exitTransitions = await pausedExit
	expect(exitTransitions.length).toBeGreaterThan(0)
	await userEvent.click(save, { force: true })
	title.focus()
	await userEvent.keyboard('{Enter}')
	await waitForFrames(3)

	expect(onSubmit).not.toHaveBeenCalled()
	exitTransitions.forEach((transition) => transition.finish())
	await waitForDialogExit(popup)
})

test('sends nothing on Enter in a rename field that holds only spaces, and sends a real name once', async () => {
	const onSubmit = vi.fn((): DialogAnswer => ({ close: false }))
	render(
		<RenameDialog
			title="Rename"
			name="   "
			fieldLabel="Name"
			submitLabel="Save"
			cancelLabel="Cancel"
			onSubmit={onSubmit}
			onClose={() => {}}
		/>,
	)
	const popup = await screen.findByRole('dialog')
	const name = within(popup).getByRole('textbox', { name: 'Name' })
	await expect.poll(() => document.activeElement).toBe(name)

	await userEvent.keyboard('{Enter}')
	await waitForFrames(3)
	expect(onSubmit).not.toHaveBeenCalled()

	await userEvent.fill(name, 'Report 5')
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => onSubmit.mock.calls.length).toBe(1)
	expect(onSubmit).toHaveBeenCalledWith('Report 5', expect.any(AbortSignal))
})
