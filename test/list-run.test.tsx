// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { expect, onTestFinished, test, vi } from 'vitest'

import { ConfirmDialog, focusInDialog, Page, Toaster, useListRun, useToaster } from '../src/index'
import type { ListRun, ListRunState, RunSettled } from '../src/index'
import { installTestEnvironment, renderAdmin } from '../src/testing.js'

installTestEnvironment()

/** What a test reads back from the list screen. */
interface ListScreenLog {
	/** The settle function of each run started, in the order started. */
	settles: RunSettled[]
	/** The run the list handed on each render, in the order rendered. */
	runs: ListRun[]
	/** What the list run handed on each render. */
	states: ListRunState[]
	/** The ticked rows the screen held on each render. */
	selections: string[][]
}

/**
 * Renders a list screen whose runs start in the list, a confirm or an alert dialog, with two more buttons and a form.
 * @param props - The list on show, whether it draws its named list and the confirm, the confirm's role, the spy, a log.
 * @returns The page with its list group and the dialogs.
 */
function ListScreen({
	scope,
	isList = true,
	isConfirmOpen = true,
	role = 'dialog',
	onTicks,
	log,
}: {
	scope: string
	isList?: boolean
	isConfirmOpen?: boolean
	role?: string
	onTicks: (selection: string[]) => void
	log: ListScreenLog
}) {
	const [tickedIds, setTickedIds] = useState(['1', '2'])
	const state = useListRun(scope, (selection) => {
		onTicks(selection)
		setTickedIds(selection)
	})
	const { run, region: listRef } = state
	log.states.push(state)
	log.runs.push(run)
	log.selections.push(tickedIds)
	const startRun = () => log.settles.push(run.onStart())
	const toaster = useToaster()
	return (
		<>
			<button type="button" onClick={() => toaster.show('Moved to the trash.', { label: 'Undo', onAct: () => {} })}>
				Show a toast
			</button>
			<button type="button" onClick={() => toaster.show('Saved.')}>
				Show a note
			</button>
			<Page
				title="Posts"
				isList={isList}
				listLabel="Posts"
				listRef={listRef}
				actions={<button type="button">Add Post</button>}
			>
				<button type="button" onClick={startRun}>
					Trash
				</button>
			</Page>
			{isConfirmOpen ? (
				<div role={role} aria-label="Trash posts">
					<button type="button">Cancel</button>
					<button type="button" onClick={startRun}>
						Move to trash
					</button>
				</div>
			) : null}
			<button type="button">Beside the dialog</button>
			<div role="dialog" aria-label="Edit">
				<input aria-label="Title" />
			</div>
			<div role="alertdialog" aria-label="Delete">
				<button type="button" onClick={startRun}>
					Delete permanently
				</button>
			</div>
		</>
	)
}

/**
 * Renders the list screen on the given list.
 * @param scope - The list on show.
 * @param isList - Whether the screen draws its list group.
 * @param role - The role of the confirm.
 * @returns What the screen recorded, the selection spy, an unmount, and rerenders onto another list or a confirm.
 */
function renderList(scope: string, isList = true, role = 'dialog') {
	const log: ListScreenLog = { settles: [], runs: [], states: [], selections: [] }
	const onTicks = vi.fn()
	const screenElement = (listScope: string, isConfirmOpen: boolean) => (
		<ListScreen scope={listScope} isList={isList} isConfirmOpen={isConfirmOpen} role={role} onTicks={onTicks} log={log} />
	)
	const { rerender, unmount } = renderAdmin(<Toaster>{screenElement(scope, true)}</Toaster>)
	return {
		log,
		onTicks,
		unmount,
		show: (nextScope: string) => rerender(<Toaster>{screenElement(nextScope, true)}</Toaster>),
		closeConfirm: () => rerender(<Toaster>{screenElement(scope, false)}</Toaster>),
		openConfirm: () => rerender(<Toaster>{screenElement(scope, true)}</Toaster>),
	}
}

/**
 * Returns the named control, the Title field or a button.
 * @param name - The accessible name of the control.
 * @returns The control.
 */
function control(name: string): HTMLElement {
	return screen.getByRole(name === 'Title' ? 'textbox' : 'button', { name })
}

/**
 * Focuses the named control, as a reader moving to it does.
 * @param name - The accessible name of the control.
 */
function focusOn(name: string): void {
	act(() => control(name).focus())
}

/**
 * Drops the focus to the page body, as a browser does once the focused row left the list.
 */
function dropFocus(): void {
	act(() => (document.activeElement as HTMLElement).blur())
}

/**
 * Starts a run from the named button, focused first as a pointer press leaves it.
 * @param name - The button, the Trash button inside the list when none is named.
 */
function start(name = 'Trash'): void {
	focusOn(name)
	fireEvent.click(control(name))
}

/**
 * Settles a run the list started.
 * @param settleRun - The settle function the run was handed.
 * @param hasItemMoved - Whether an item moved.
 */
function settle(settleRun: RunSettled, hasItemMoved: boolean): void {
	act(() => settleRun(hasItemMoved))
}

/**
 * Returns the list group a finished run focuses.
 * @returns The group named Posts.
 */
function listGroup(): HTMLElement {
	return screen.getByRole('group', { name: 'Posts' })
}

test('holds no failure above the list, since a run shows its failure in a toast', () => {
	const { log } = renderList('post publish')
	start()

	settle(log.settles[0], false)

	expect(Object.keys(log.states.at(-1) as ListRunState).sort()).toEqual(['refreshing', 'region', 'run'])
	expect(screen.queryByRole('alert')).toBeNull()
})

test('focuses the list group once a run moved an item while the focus sat inside the list', () => {
	const { log } = renderList('post publish')
	start()

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(listGroup())
})

test('focuses the list group once a run moved an item and the focus fell to the page', () => {
	const { log } = renderList('post publish')
	start()
	dropFocus()

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(listGroup())
})

test('focuses the list group once a run moved an item while the confirm it started in still holds the focus', () => {
	const { log } = renderList('post publish')
	start('Move to trash')

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(listGroup())
})

test('focuses the list group once a run started in an alert dialog that still holds the focus moved an item', () => {
	const { log } = renderList('post publish')
	start('Delete permanently')

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(listGroup())
})

test('leaves the focus in a dialog opened during a run that started outside every dialog', () => {
	const { log } = renderList('post publish')
	start()
	focusOn('Title')

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Title'))
})

test('leaves the focus in a dialog opened during a run that started in another dialog', () => {
	const { log } = renderList('post publish')
	start('Move to trash')
	focusOn('Title')

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Title'))
})

test('leaves the focus in an alert dialog opened during a run', () => {
	const { log } = renderList('post publish')
	start()
	focusOn('Delete permanently')

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Delete permanently'))
})

test('leaves the focus on a control outside the list the reader moved to during a run', () => {
	const { log } = renderList('post publish')
	start()
	focusOn('Add Post')

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Add Post'))
})

test('focuses the list group once a run moved an item with the focus on the toast region a leaving toast gave', () => {
	const { log } = renderList('post publish')
	start()
	fireEvent.click(control('Show a toast'))
	focusOn('Undo')
	fireEvent.click(control('Undo'))
	expect(document.activeElement, 'the focus after Undo').toBe(document.querySelector('.godmin-toasts'))
	expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(listGroup())
})

test('leaves the focus on a plain toast a reader moved to during a run', () => {
	const { log } = renderList('post publish')
	start()
	fireEvent.click(control('Show a note'))

	focusOn('Saved.')
	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Saved.'))
})

test('leaves the focus on the action of another toast a reader moved to during a run', () => {
	const { log } = renderList('post publish')
	start()
	fireEvent.click(control('Show a toast'))

	focusOn('Undo')
	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Undo'))
})

test('leaves the focus on a control outside the list the reader moved to while the run dialog stays open', () => {
	const { log } = renderList('post publish')
	start('Move to trash')
	focusOn('Add Post')

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Add Post'))
})

/** Keeps the ticked rows as they are, since the trash screen ticks none. */
const keepTicks = () => {}

/**
 * Renders a trash list whose Empty Trash opens a confirm that starts a run and closes at once, by Add Post and Edit.
 * @param props - Whether Empty Trash is on the page and where to record the settle of each run started.
 * @returns The page with its list group, the confirm while asked and the Edit form.
 */
function TrashScreen({ hasOpener, settles }: { hasOpener: boolean; settles: RunSettled[] }) {
	const [isConfirmOpen, setIsConfirmOpen] = useState(false)
	const { run, region: listRef } = useListRun('post trash', keepTicks)
	const emptyTrash = () => {
		settles.push(run.onStart())
	}
	return (
		<>
			<Page
				title="Posts"
				isList
				listLabel="Posts"
				listRef={listRef}
				actions={
					<>
						{hasOpener ? (
							<button type="button" onClick={() => setIsConfirmOpen(true)}>
								Empty Trash
							</button>
						) : null}
						<button type="button">Add Post</button>
					</>
				}
			>
				<button type="button">Restore</button>
			</Page>
			{isConfirmOpen ? (
				<ConfirmDialog
					title="Empty the trash?"
					confirmLabel="Empty trash"
					cancelLabel="Cancel"
					onConfirm={emptyTrash}
					onClose={() => setIsConfirmOpen(false)}
				/>
			) : null}
			<div role="dialog" aria-label="Edit">
				<input aria-label="Title" />
			</div>
		</>
	)
}

/**
 * Empties the trash through a confirm that closes at once and gives the focus back to Empty Trash while it stays.
 * @param isOpenerDropped - Whether Empty Trash leaves the page while the confirm is open, so focus falls to the body.
 * @returns The settle of each run started and a rerender that takes Empty Trash off the page.
 */
async function emptyTrash(isOpenerDropped = false) {
	const settles: RunSettled[] = []
	const { rerender } = renderAdmin(<TrashScreen hasOpener settles={settles} />)
	const dropOpener = () => rerender(<TrashScreen hasOpener={false} settles={settles} />)
	start('Empty Trash')
	await screen.findByRole('button', { name: 'Empty trash' })
	if (isOpenerDropped) {
		dropOpener()
	}
	start('Empty trash')
	await waitFor(() => expect(screen.queryByRole('alertdialog', { name: 'Empty the trash?' })).toBeNull())
	return { settles, dropOpener }
}

test('focuses the list group once a run moved an item after its confirm closed at once', async () => {
	const { settles, dropOpener } = await emptyTrash()
	expect(document.activeElement).toBe(control('Empty Trash'))

	settle(settles[0], true)

	expect(document.activeElement).toBe(listGroup())
	dropOpener()
	expect(document.activeElement).toBe(listGroup())
})

test('leaves the focus in a dialog opened after the confirm the run started in closed', async () => {
	const { settles } = await emptyTrash()
	focusOn('Title')

	settle(settles[0], true)

	expect(document.activeElement).toBe(control('Title'))
})

test('leaves the focus on a control outside the list the reader moved to after a confirm closed at once', async () => {
	const { settles } = await emptyTrash()
	expect(document.activeElement).toBe(control('Empty Trash'))
	focusOn('Add Post')

	settle(settles[0], true)

	expect(document.activeElement).toBe(control('Add Post'))
})

test('leaves the focus on a control the reader moved to after a confirm closed with its opener gone', async () => {
	const { settles } = await emptyTrash(true)
	expect(document.activeElement).toBe(document.body)
	focusOn('Add Post')

	settle(settles[0], true)

	expect(document.activeElement).toBe(control('Add Post'))
})

/**
 * Starts a run in the confirm, closes the confirm, focuses a control and settles the run as having moved an item.
 * @param list - The screen on show.
 * @param landingControlName - The name of the control that holds the focus once the confirm left.
 */
function runThenClose({ log, closeConfirm }: ReturnType<typeof renderList>, landingControlName: string): void {
	start('Move to trash')
	closeConfirm()
	focusOn(landingControlName)
	settle(log.settles.at(-1) as RunSettled, true)
}

test('takes the focus from the control that opened a dialog once that dialog left the page', () => {
	const list = renderList('post publish')
	focusOn('Add Post')

	runThenClose(list, 'Add Post')

	expect(document.activeElement).toBe(listGroup())
})

test('keeps the note of the control that opened a dialog through a Tab inside the dialog', () => {
	const list = renderList('post publish')
	focusOn('Add Post')
	focusOn('Cancel')

	runThenClose(list, 'Add Post')

	expect(document.activeElement).toBe(listGroup())
})

test('keeps the note of the control that opened a dialog through a move out of that dialog and back', () => {
	const list = renderList('post publish')
	focusOn('Add Post')
	focusOn('Cancel')
	focusOn('Beside the dialog')

	runThenClose(list, 'Add Post')

	expect(document.activeElement).toBe(listGroup())
})

test('keeps the note of the control that opened a dialog through a move into another dialog and back', () => {
	const list = renderList('post publish')
	focusOn('Add Post')
	focusOn('Cancel')
	focusOn('Beside the dialog')
	focusOn('Title')
	focusOn('Cancel')

	runThenClose(list, 'Add Post')

	expect(document.activeElement).toBe(listGroup())
})

test('leaves the focus on a control that opened an earlier dialog when a later one took it from the page', () => {
	const list = renderList('post publish')
	focusOn('Add Post')
	focusOn('Cancel')
	list.closeConfirm()
	list.openConfirm()

	runThenClose(list, 'Add Post')

	expect(document.activeElement).toBe(control('Add Post'))
})

test('takes the focus from the control that opened the dialog on show, not one that opened an earlier dialog', () => {
	const list = renderList('post publish')
	focusOn('Add Post')
	focusOn('Cancel')
	list.closeConfirm()
	focusOn('Beside the dialog')
	list.openConfirm()

	runThenClose(list, 'Beside the dialog')

	expect(document.activeElement).toBe(listGroup())
})

test('takes the focus from the control that opened an alert dialog once that alert dialog left the page', () => {
	const list = renderList('post publish', true, 'alertdialog')
	focusOn('Add Post')

	runThenClose(list, 'Add Post')

	expect(document.activeElement).toBe(listGroup())
})

test('takes the focus from the control that opened a dialog for a second run started in that dialog', () => {
	const list = renderList('post publish')
	focusOn('Add Post')
	start('Move to trash')
	settle(list.log.settles[0], false)

	runThenClose(list, 'Add Post')

	expect(list.log.settles).toHaveLength(2)
	expect(document.activeElement).toBe(listGroup())
})

test('takes the focus from the control that opened a dialog when a handler stops its focusout event', () => {
	const list = renderList('post publish')
	control('Add Post').addEventListener('focusout', (event) => event.stopPropagation())
	focusOn('Add Post')

	runThenClose(list, 'Add Post')

	expect(document.activeElement).toBe(listGroup())
})

test('leaves the focus on a control inside another dialog that opened the dialog the run started in', () => {
	const list = renderList('post publish')
	focusOn('Delete permanently')

	runThenClose(list, 'Delete permanently')

	expect(document.activeElement).toBe(control('Delete permanently'))
})

test('leaves the focus on a control that once opened a dialog during a run started outside every dialog', () => {
	const { log } = renderList('post publish')
	focusOn('Add Post')
	focusOn('Cancel')
	start()
	focusOn('Add Post')

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Add Post'))
})

test('leaves the focus on the control that opened a dialog the reader moved back to while it stays open', () => {
	const { log } = renderList('post publish')
	focusOn('Add Post')
	start('Move to trash')
	focusOn('Add Post')

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Add Post'))
})

test('stops noting what the focus leaves once the screen goes', () => {
	const added = vi.spyOn(document, 'addEventListener')
	const removed = vi.spyOn(document, 'removeEventListener')
	onTestFinished(() => {
		added.mockRestore()
		removed.mockRestore()
	})
	const { unmount } = renderList('post publish')

	unmount()

	const focusout = (calls: unknown[][]) => calls.filter(([type]) => type === 'focusout')
	expect(focusout(added.mock.calls).length).toBeGreaterThan(0)
	expect(focusout(removed.mock.calls)).toEqual(expect.arrayContaining(focusout(added.mock.calls)))
})

test('leaves the focus on the control that opened a later dialog after the one the run started in closed', async () => {
	const { settles } = await emptyTrash()
	focusOn('Add Post')
	focusOn('Title')
	focusOn('Add Post')

	settle(settles[0], true)

	expect(document.activeElement).toBe(control('Add Post'))
})

test('leaves the focus on a control the reader moved to out of a dialog that then closed', () => {
	const { log, closeConfirm } = renderList('post publish')
	start('Move to trash')
	focusOn('Add Post')
	closeConfirm()

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Add Post'))
})

test('leaves the focus on a control the reader moved to out of a dialog a control of the list opened', () => {
	const list = renderList('post publish')
	focusOn('Trash')
	focusOn('Cancel')
	focusOn('Beside the dialog')

	runThenClose(list, 'Beside the dialog')

	expect(document.activeElement).toBe(control('Beside the dialog'))
})

test('leaves the focus in a dialog the reader moved to before the dialog the run started in closed', () => {
	const { log, closeConfirm } = renderList('post publish')
	start('Move to trash')
	focusOn('Title')
	closeConfirm()

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Title'))
})

test('leaves the focus alone when a run moved nothing', () => {
	const { log } = renderList('post publish')
	start()

	settle(log.settles[0], false)

	expect(document.activeElement).toBe(control('Trash'))
})

test('ignores a run that is no longer the latest, though the focus sits inside the list', () => {
	const { log } = renderList('post publish')
	start()
	start()

	settle(log.settles[1], false)
	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Trash'))
})

test('ignores a run that is no longer the latest, though the focus fell to the page', () => {
	const { log } = renderList('post publish')
	start()
	start()
	dropFocus()

	settle(log.settles[1], false)
	settle(log.settles[0], true)

	expect(document.activeElement).toBe(document.body)
})

test('ignores a run started before the list changed, and leaves the focus alone', () => {
	const { log, show } = renderList('post publish')
	start()
	show('post trash')

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Trash'))
})

test('clears the ticked rows once another list is shown, and only then', () => {
	const { log, onTicks, show } = renderList('post publish')
	show('post publish')
	expect(onTicks).not.toHaveBeenCalled()

	show('post trash')

	expect(onTicks).toHaveBeenCalledExactlyOnceWith([])
	expect(log.selections.at(-1)).toEqual([])
})

/**
 * Runs a list run with the selection setter a parent handed down.
 * @param props - The list on show and the parent's setter.
 * @returns Nothing.
 */
function ChildList({ scope, onChangeSelection }: { scope: string; onChangeSelection: (selection: string[]) => void }) {
	useListRun(scope, onChangeSelection)
	return null
}

/**
 * Holds the ticked rows and hands their setter to a child list.
 * @param props - The list on show and the ticked rows seen on each render.
 * @returns The child list.
 */
function ParentList({ scope, selections }: { scope: string; selections: string[][] }) {
	const [rows, setRows] = useState(['1', '2'])
	selections.push(rows)
	return <ChildList scope={scope} onChangeSelection={setRows} />
}

test('clears ticked rows a parent holds once another list is shown, with no warning from React', () => {
	const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
	onTestFinished(() => {
		errors.mockRestore()
	})
	const selections: string[][] = []
	const { rerender } = renderAdmin(<ParentList scope="post publish" selections={selections} />)

	rerender(<ParentList scope="post trash" selections={selections} />)

	expect(errors.mock.calls.filter(([message]) => /Cannot update a component/.test(String(message)))).toEqual([])
	expect(selections.at(-1)).toEqual([])
})

test('hands the same run for as long as the screen stays, whichever list it shows', () => {
	const { log, show } = renderList('post publish')
	show('post publish')
	expect(log.runs.at(-1)).toBe(log.runs[0])

	show('post trash')

	expect(log.runs.at(-1)).toBe(log.runs[0])
})

/**
 * Starts a reload of the list through the run a render handed.
 * @param run - The run the list handed.
 * @returns What ends that reload.
 */
function reload(run: ListRun): () => void {
	let end = () => {}
	act(() => {
		end = run.onRefresh()
	})
	return end
}

/**
 * Ends a reload of the list.
 * @param end - What ends the reload.
 */
function endReload(end: () => void): void {
	act(() => end())
}

/**
 * Reports whether the list reloads on its latest render.
 * @param log - What the list screen recorded.
 * @returns The refreshing flag of the latest render.
 */
function isReloading(log: ListScreenLog): boolean {
	return (log.states.at(-1) as ListRunState).refreshing
}

test('reports no reload before a run starts one', () => {
	const { log } = renderList('post publish')
	const isReloadingBeforeRun = isReloading(log)
	start()
	const isReloadingDuringRun = isReloading(log)

	settle(log.settles[0], true)

	expect([isReloadingBeforeRun, isReloadingDuringRun, isReloading(log)]).toEqual([false, false, false])
})

test('reports a reload from onRefresh until its end', () => {
	const { log } = renderList('post publish')
	const end = reload(log.runs[0])
	const isReloadingBeforeEnd = isReloading(log)

	endReload(end)

	expect([isReloadingBeforeEnd, isReloading(log)]).toEqual([true, false])
})

test('keeps reporting while a second reload still runs', () => {
	const { log } = renderList('post publish')
	const endFirstReload = reload(log.runs[0])
	const endSecondReload = reload(log.runs[0])
	endReload(endFirstReload)
	const isReloadingAfterFirstEnd = isReloading(log)

	endReload(endSecondReload)

	expect([isReloadingAfterFirstEnd, isReloading(log)]).toEqual([true, false])
})

test('counts an end called twice once', () => {
	const { log } = renderList('post publish')
	const end = reload(log.runs[0])
	endReload(end)

	endReload(end)

	expect(isReloading(log)).toBe(false)
})

test('drops the reloads of the list before when the list on show changes, and ignores their ends', () => {
	const { log, show } = renderList('post publish')
	const endEarlierReload = reload(log.runs[0])
	const isReloadingBeforeSwitch = isReloading(log)
	show('post trash')
	const isReloadingAfterSwitch = isReloading(log)
	const endCurrentReload = reload(log.runs[0])

	endReload(endEarlierReload)

	expect([isReloadingBeforeSwitch, isReloadingAfterSwitch, isReloading(log)]).toEqual([true, false, true])
	endReload(endCurrentReload)
	expect(isReloading(log)).toBe(false)
})

test('hands the same run, with onRefresh, across renders', () => {
	const { log, show } = renderList('post publish')
	show('post publish')
	const [firstRun] = log.runs

	const end = reload(firstRun)

	expect(log.runs.at(-1)).toBe(firstRun)
	expect(isReloading(log)).toBe(true)
	endReload(end)
})

test('ignores a run started before the list changed, even once the first list is shown again', () => {
	const { log, show } = renderList('post publish')
	start()
	show('post trash')
	show('post publish')

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(control('Trash'))
})

test('settles a run on a screen that draws no list group, with nothing to focus', () => {
	const { log } = renderList('post publish', false)
	start()
	dropFocus()

	settle(log.settles[0], true)

	expect(document.activeElement).toBe(document.body)
})

test('reports a dialog holding the focus, and no dialog while the focus sits on the page or in the list', () => {
	renderList('post publish')
	const focusInDialogResults: boolean[] = [focusInDialog()]
	focusOn('Trash')
	focusInDialogResults.push(focusInDialog())
	focusOn('Title')
	focusInDialogResults.push(focusInDialog())
	focusOn('Delete permanently')
	focusInDialogResults.push(focusInDialog())

	expect(focusInDialogResults).toEqual([false, false, true, true])
})

/** The titles of the posts the rows screen shows at first, one row each. */
const TITLES = ['Hello', 'Maria Perez', 'Goodbye']

/** The control a row can draw first in place of its box, each named after the row's title. */
const LEADS = {
	'button title': (name: string) => <div role="button" tabIndex={0} aria-label={name} />,
	link: (name: string) => <a href="#post" aria-label={name} />,
	select: (name: string) => <select aria-label={name} />,
	'text area': (name: string) => <textarea aria-label={name} />,
	'plain button': (name: string) => <button type="button" aria-label={name} />,
	'title field': (name: string) => (
		<div className="dataviews-title-field" role="button" tabIndex={0} aria-label={name} />
	),
}

/** What a test reads back from the rows screen. */
interface RowsScreenLog {
	/** The settle function of each run started, in the order started. */
	settles: RunSettled[]
	/** The run the list handed on each render, in the order rendered. */
	runs: ListRun[]
}

/** What each row draws beside its title and its actions menu button. */
interface RowParts {
	/** Whether the row draws its box, true unless told. */
	hasBoxes?: boolean
	/** The control the row draws before its title, none unless told. */
	lead?: keyof typeof LEADS
	/** Whether the row draws Restore as a primary action, true unless told. */
	hasPrimaryAction?: boolean
	/** Whether the title cell carries the id of its item, false unless told. */
	isTitleMarked?: boolean
	/** Whether a row that moves is drawn anew, as a grid draws a card sent to another grid row, false unless told. */
	isRedrawnOnMove?: boolean
}

/** Returns each row with its key, a new one for a row drawn anew once it moves, and the mark of its title cell. */
function rowsOf({ shownTitles, isTitleMarked, isRedrawnOnMove }: { shownTitles: string[] } & RowParts) {
	return shownTitles.map((title, index) => ({
		title,
		key: isRedrawnOnMove === true ? `${index} ${title}` : title,
		mark: isTitleMarked === true ? { 'data-item-id': title } : {},
	}))
}

/**
 * Renders post rows, each with its title and its actions as DataViews draws them, a bulk bar, a confirm and a menu.
 * @param props - The list and the rows on show, whether the bar and the named list show, the row's parts, the log.
 * @returns The page with its list group, Add Post in its header, the confirm once asked, and the menu.
 */
function RowsScreen({
	scope,
	shownTitles,
	hasBulkBar,
	isList = true,
	hasBoxes = true,
	lead,
	hasPrimaryAction = true,
	isTitleMarked,
	isRedrawnOnMove,
	log,
}: {
	scope: string
	shownTitles: string[]
	hasBulkBar: boolean
	isList?: boolean
	log: RowsScreenLog
} & RowParts) {
	const [isConfirmOpen, setIsConfirmOpen] = useState(false)
	const { run, region: listRef } = useListRun(scope, keepTicks)
	log.runs.push(run)
	const startRun = () => log.settles.push(run.onStart())
	const openConfirm = () => setIsConfirmOpen(true)
	return (
		<>
			<Page
				title="Posts"
				isList={isList}
				listLabel="Posts"
				listRef={listRef}
				actions={
					<button type="button" onClick={openConfirm}>
						Add Post
					</button>
				}
			>
				<input type="search" aria-label="Search posts" />
				<table>
					<tbody>
						{rowsOf({ shownTitles, isTitleMarked, isRedrawnOnMove }).map(({ title, key, mark }) => (
							<tr key={key} className="dataviews-view-table__row">
								{hasBoxes ? (
									<td>
										<input type="checkbox" aria-label={title} />
									</td>
								) : null}
								{lead === undefined ? null : <td>{LEADS[lead](`Open ${title}`)}</td>}
								<td {...mark}>{title}</td>
								<td>
									<div className="dataviews-item-actions">
										{hasPrimaryAction ? (
											<button type="button" onClick={startRun}>
												Restore
											</button>
										) : null}
										<button
											type="button"
											className="dataviews-all-actions-button"
											aria-label="Actions"
											aria-haspopup="menu"
											onClick={startRun}
										/>
									</div>
								</td>
							</tr>
						))}
					</tbody>
				</table>
				{hasBulkBar ? (
					<div className="dataviews-bulk-actions">
						<button type="button" onClick={startRun}>
							Trash
						</button>
						<button type="button" onClick={openConfirm}>
							Permanently delete
						</button>
					</div>
				) : null}
			</Page>
			{isConfirmOpen ? (
				<div role="dialog" aria-label="Delete posts">
					<button type="button" onClick={startRun}>
						Delete
					</button>
				</div>
			) : null}
			<div role="menu" tabIndex={-1} aria-label="Post actions" />
		</>
	)
}

/**
 * Renders the rows screen with every post and its bulk bar.
 * @param parts - What each row draws.
 * @returns What the screen recorded, and rerenders with the rows left, onto another list and with no list group.
 */
function renderRows(parts: RowParts = {}) {
	const log: RowsScreenLog = { settles: [], runs: [] }
	const props = { ...parts, log }
	const { rerender } = renderAdmin(<RowsScreen scope="post trash" shownTitles={TITLES} hasBulkBar {...props} />)
	return {
		log,
		rerenderWithRows: (shownTitles: string[], hasBulkBar = true) =>
			rerender(<RowsScreen scope="post trash" shownTitles={shownTitles} hasBulkBar={hasBulkBar} {...props} />),
		show: (scope: string) => rerender(<RowsScreen scope={scope} shownTitles={TITLES} hasBulkBar {...props} />),
		hide: () =>
			rerender(<RowsScreen scope="post trash" shownTitles={TITLES} hasBulkBar isList={false} {...props} />),
	}
}

/**
 * Returns a button of the row that shows a post.
 * @param title - The title of the post, the text of its title cell.
 * @param name - The name of the button, Restore or Actions.
 * @returns The button.
 */
function rowButton(title: string, name: string): HTMLElement {
	const row = screen.getByText(title).closest('tr') as HTMLElement
	return within(row).getByRole('button', { name })
}

/**
 * Presses a control the reader reached by keyboard, focused first.
 * @param pressedControl - The control.
 */
function press(pressedControl: HTMLElement): void {
	act(() => pressedControl.focus())
	fireEvent.click(pressedControl)
}

/**
 * Runs a one row write from the control the reader presses: the run starts, the list is marked, the run settles.
 * @param log - What the rows screen recorded.
 * @param pressedControl - The control the reader presses.
 * @returns What ends the reload.
 */
function writeFrom(log: RowsScreenLog, pressedControl: HTMLElement): () => void {
	press(pressedControl)
	const end = reload(log.runs[0])
	settle(log.settles.at(-1) as RunSettled, true)
	return end
}

/**
 * Runs a one row write in the order a run built by hand takes: the run starts, the run settles, the list is marked.
 * @param log - What the rows screen recorded.
 * @returns What ends the reload.
 */
function settleThenMark(log: RowsScreenLog): () => void {
	settle(log.settles.at(-1) as RunSettled, true)
	return reload(log.runs[0])
}

test('puts the focus back on the control the reader pressed once the list has reloaded', () => {
	const { log } = renderRows()
	const restore = rowButton('Maria Perez', 'Restore')
	const end = writeFrom(log, restore)
	const focusDuringReload = document.activeElement

	endReload(end)

	expect([focusDuringReload, document.activeElement]).toEqual([listGroup(), restore])
})

test('moves the focus to the box of the row that took the place of the removed row once it reloaded', () => {
	const { log, rerenderWithRows } = renderRows()
	const end = writeFrom(log, rowButton('Maria Perez', 'Restore'))
	rerenderWithRows(['Hello', 'Goodbye'])

	endReload(end)

	expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Goodbye' }))
})

test('follows an item its save moved, to the actions menu the reader pressed', () => {
	const { log, rerenderWithRows } = renderRows({ isTitleMarked: true, isRedrawnOnMove: true })
	const end = writeFrom(log, rowButton('Maria Perez', 'Actions'))
	rerenderWithRows(['Goodbye', 'Hello', 'Maria Perez'])

	endReload(end)

	expect(document.activeElement).toBe(rowButton('Maria Perez', 'Actions'))
})

test('follows an item its save moved, to the title the reader pressed', () => {
	const { log, rerenderWithRows } = renderRows({ isTitleMarked: true, isRedrawnOnMove: true, lead: 'title field' })
	const title = screen.getByRole('button', { name: 'Open Maria Perez' })
	act(() => title.focus())
	log.settles.push(log.runs[0].onStart())
	const end = settleThenMark(log)
	rerenderWithRows(['Goodbye', 'Hello', 'Maria Perez'])

	endReload(end)

	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open Maria Perez' }))
})

test('follows an item its save moved, to its actions menu from a control with no trigger of its own', () => {
	const { log, rerenderWithRows } = renderRows({ isTitleMarked: true, isRedrawnOnMove: true })
	const end = writeFrom(log, rowButton('Maria Perez', 'Restore'))
	rerenderWithRows(['Goodbye', 'Hello', 'Maria Perez'])

	endReload(end)

	expect(document.activeElement).toBe(rowButton('Maria Perez', 'Actions'))
})

test('moves the focus to the row in its place once the item left the list', () => {
	const { log, rerenderWithRows } = renderRows({ isTitleMarked: true, isRedrawnOnMove: true })
	const end = writeFrom(log, rowButton('Maria Perez', 'Actions'))
	rerenderWithRows(['Hello', 'Goodbye'])

	endReload(end)

	expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Goodbye' }))
})

test('moves the focus to the row in its place when the list marks no item', () => {
	const { log, rerenderWithRows } = renderRows({ isRedrawnOnMove: true })
	const end = writeFrom(log, rowButton('Maria Perez', 'Actions'))
	rerenderWithRows(['Goodbye', 'Hello', 'Maria Perez'])

	endReload(end)

	expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Hello' }))
})

test('moves the focus to the row in its place for an item that lost every trigger', () => {
	const { log, rerenderWithRows } = renderRows({ isTitleMarked: true, isRedrawnOnMove: true })
	const end = writeFrom(log, rowButton('Maria Perez', 'Actions'))
	const row = () => screen.getByText('Maria Perez').closest('tr') as HTMLElement
	rerenderWithRows(['Goodbye', 'Hello', 'Maria Perez'])
	row().querySelector('[aria-haspopup]')?.remove()

	endReload(end)

	expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Hello' }))
})

test('moves the focus to the box of the last row when fewer rows came back', () => {
	const { log, rerenderWithRows } = renderRows()
	const end = writeFrom(log, rowButton('Goodbye', 'Actions'))
	rerenderWithRows(['Hello'])

	endReload(end)

	expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Hello' }))
})

test('moves the focus to the box of the row now last when the last row left', () => {
	const { log, rerenderWithRows } = renderRows()
	const end = writeFrom(log, rowButton('Goodbye', 'Restore'))
	rerenderWithRows(['Hello', 'Maria Perez'])

	endReload(end)

	expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Maria Perez' }))
})

test('keeps the focus on the list group when the first control of the row in its place is an action button', () => {
	const { log, rerenderWithRows } = renderRows({ hasBoxes: false })
	const end = writeFrom(log, rowButton('Maria Perez', 'Actions'))
	rerenderWithRows(['Hello', 'Goodbye'])

	endReload(end)

	expect(document.activeElement).toBe(listGroup())
})

test('keeps the focus on the list group when the row now last starts with an action button', () => {
	const { log, rerenderWithRows } = renderRows({ hasBoxes: false })
	const end = writeFrom(log, rowButton('Goodbye', 'Actions'))
	rerenderWithRows(['Hello', 'Maria Perez'])

	endReload(end)

	expect(document.activeElement).toBe(listGroup())
})

test('moves the focus to the actions menu button of the row in its place when the rows draw only that menu', () => {
	const { log, rerenderWithRows } = renderRows({ hasBoxes: false, hasPrimaryAction: false })
	const end = writeFrom(log, rowButton('Maria Perez', 'Actions'))
	rerenderWithRows(['Hello', 'Goodbye'])

	endReload(end)

	expect(document.activeElement).toBe(rowButton('Goodbye', 'Actions'))
})

test('puts the focus back on the action button the reader pressed when its row stays in a list with no box', () => {
	const { log } = renderRows({ hasBoxes: false })
	const restore = rowButton('Maria Perez', 'Restore')
	const end = writeFrom(log, restore)

	endReload(end)

	expect(document.activeElement).toBe(restore)
})

test.each(Object.keys(LEADS) as (keyof typeof LEADS)[])(
	'moves the focus to the first control of the row in its place when that control is a %s',
	(lead) => {
		const { log, rerenderWithRows } = renderRows({ hasBoxes: false, lead })
		const end = writeFrom(log, rowButton('Maria Perez', 'Actions'))
		rerenderWithRows(['Hello', 'Goodbye'])

		endReload(end)

		expect(document.activeElement).toBe(screen.getByLabelText('Open Goodbye'))
	},
)

test('puts the focus back on the control the reader pressed when the run settled before it marked the list', () => {
	const { log } = renderRows()
	const restore = rowButton('Maria Perez', 'Restore')
	press(restore)
	const end = settleThenMark(log)
	const focusDuringReload = document.activeElement

	endReload(end)

	expect([focusDuringReload, document.activeElement]).toEqual([listGroup(), restore])
})

test('moves the focus to the box of the row in its place when the run settled before it marked the list', () => {
	const { log, rerenderWithRows } = renderRows()
	press(rowButton('Maria Perez', 'Restore'))
	const end = settleThenMark(log)
	rerenderWithRows(['Hello', 'Goodbye'])

	endReload(end)

	expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Goodbye' }))
})

test('puts the focus back on a control of the list the reader moved to before the run settled', () => {
	const { log } = renderRows()
	press(rowButton('Maria Perez', 'Restore'))
	const otherRowButton = rowButton('Hello', 'Restore')
	act(() => otherRowButton.focus())
	const end = settleThenMark(log)

	endReload(end)

	expect(document.activeElement).toBe(otherRowButton)
})

test('moves the focus to the box of the first row of the page that shows before the reload ends', () => {
	const { log, rerenderWithRows } = renderRows()
	rerenderWithRows(['Goodbye'])
	const end = writeFrom(log, rowButton('Goodbye', 'Restore'))
	rerenderWithRows(['Hello', 'Maria Perez'])

	endReload(end)

	expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Hello' }))
})

test('keeps the focus on the list group when the rows of another page show only after the reload ended', () => {
	const { log, rerenderWithRows } = renderRows()
	rerenderWithRows(['Goodbye'])
	const end = writeFrom(log, rowButton('Goodbye', 'Restore'))
	rerenderWithRows([])
	endReload(end)

	rerenderWithRows(['Hello', 'Maria Perez'])

	expect(document.activeElement).toBe(listGroup())
})

test('keeps the focus on the list group when no row came back', () => {
	const { log, rerenderWithRows } = renderRows()
	const end = writeFrom(log, rowButton('Maria Perez', 'Restore'))
	rerenderWithRows([])

	endReload(end)

	expect(document.activeElement).toBe(listGroup())
})

test('keeps the focus on the list group when the bulk bar the reader pressed in is gone', () => {
	const { log, rerenderWithRows } = renderRows()
	const end = writeFrom(log, screen.getByRole('button', { name: 'Trash' }))
	rerenderWithRows(['Hello'], false)

	endReload(end)

	expect(document.activeElement).toBe(listGroup())
})

test('puts the focus back on the button a confirm opened from once a run from that confirm has reloaded', () => {
	const { log } = renderRows()
	const opener = screen.getByRole('button', { name: 'Permanently delete' })
	press(opener)
	const end = writeFrom(log, screen.getByRole('button', { name: 'Delete' }))
	const focusDuringReload = document.activeElement

	endReload(end)

	expect([focusDuringReload, document.activeElement]).toEqual([listGroup(), opener])
})

test('keeps the focus on the list group after a run from a confirm the reader opened outside the list', () => {
	const { log } = renderRows()
	act(() => rowButton('Hello', 'Restore').focus())
	press(screen.getByRole('button', { name: 'Add Post' }))
	const end = writeFrom(log, screen.getByRole('button', { name: 'Delete' }))

	endReload(end)

	expect(document.activeElement).toBe(listGroup())
})

test('keeps the focus on the list group after a run from a confirm opened outside the list from a menu', () => {
	const { log } = renderRows()
	act(() => rowButton('Maria Perez', 'Actions').focus())
	act(() => screen.getByRole('menu').focus())
	press(screen.getByRole('button', { name: 'Add Post' }))
	const end = writeFrom(log, screen.getByRole('button', { name: 'Delete' }))

	endReload(end)

	expect(document.activeElement).toBe(listGroup())
})

test('leaves a focus the reader moved while the list reloaded where it is', () => {
	const { log } = renderRows()
	const end = writeFrom(log, rowButton('Maria Perez', 'Restore'))
	const search = screen.getByRole('searchbox', { name: 'Search posts' })
	act(() => search.focus())

	endReload(end)

	expect(document.activeElement).toBe(search)
})

test('drops the place the reader stood in once another list is shown', () => {
	const { log, show } = renderRows()
	writeFrom(log, rowButton('Maria Perez', 'Restore'))

	show('post publish')

	expect(document.activeElement).toBe(listGroup())
})

test('puts the focus back once per run, and leaves it on the list group after a later reload', () => {
	const { log } = renderRows()
	const restore = rowButton('Maria Perez', 'Restore')
	endReload(writeFrom(log, restore))
	const focusAfterFirstReload = document.activeElement
	act(() => listGroup().focus())
	const endLaterReload = reload(log.runs[0])

	endReload(endLaterReload)

	expect([focusAfterFirstReload, document.activeElement]).toEqual([restore, listGroup()])
})

/**
 * Runs a write whose reload ends before React draws the list busy, marked, settled and ended in one update.
 * @param log - What the rows screen recorded.
 * @param pressedControl - The control the reader presses.
 */
function writeInOneUpdate(log: RowsScreenLog, pressedControl: HTMLElement): void {
	press(pressedControl)
	const settleRun = log.settles.at(-1) as RunSettled
	act(() => {
		const end = log.runs[0].onRefresh()
		settleRun(true)
		end()
	})
}

test('puts the focus back on the pressed bulk action when its reload ended before the list showed busy', () => {
	const { log } = renderRows()
	const trash = screen.getByRole('button', { name: 'Trash' })

	writeInOneUpdate(log, trash)

	expect(document.activeElement).toBe(trash)
})

test('leaves the focus on the list group after a later reload once a reload that ended unseen put it back', () => {
	const { log } = renderRows()
	writeInOneUpdate(log, rowButton('Maria Perez', 'Restore'))
	act(() => listGroup().focus())
	const endLaterReload = reload(log.runs[0])

	endReload(endLaterReload)

	expect(document.activeElement).toBe(listGroup())
})

test('puts the focus back on the pressed control when a row above it left', () => {
	const { log, rerenderWithRows } = renderRows()
	const restore = rowButton('Maria Perez', 'Restore')
	const end = writeFrom(log, restore)
	rerenderWithRows(['Maria Perez', 'Goodbye'])

	endReload(end)

	expect(document.activeElement).toBe(restore)
})

test('forgets the opener of a confirm once a run from that confirm moved nothing', () => {
	const { log } = renderRows()
	press(screen.getByRole('button', { name: 'Permanently delete' }))
	press(screen.getByRole('button', { name: 'Delete' }))
	settle(log.settles.at(-1) as RunSettled, false)
	const end = reload(log.runs[0])
	act(() => listGroup().focus())

	endReload(end)

	expect(document.activeElement).toBe(listGroup())
})

test('drops the place of an earlier run once a run starts outside every dialog', () => {
	const { log } = renderRows()
	const endFirstReload = writeFrom(log, rowButton('Maria Perez', 'Restore'))
	act(() => {
		log.settles.push(log.runs[0].onStart())
	})
	settle(log.settles.at(-1) as RunSettled, true)
	const endSecondReload = reload(log.runs[0])

	endReload(endFirstReload)
	endReload(endSecondReload)

	expect(document.activeElement).toBe(listGroup())
})

test('forgets the opener of a confirm once the focus leaves the list for a control outside every dialog', () => {
	const { log } = renderRows()
	const opener = screen.getByRole('button', { name: 'Permanently delete' })
	press(opener)
	act(() => screen.getByRole('button', { name: 'Delete' }).focus())
	act(() => opener.focus())
	press(screen.getByRole('button', { name: 'Add Post' }))
	const end = writeFrom(log, screen.getByRole('button', { name: 'Delete' }))

	endReload(end)

	expect(document.activeElement).toBe(listGroup())
})

test('puts nothing back once the list group left while the list reloaded', () => {
	const { log, hide } = renderRows()
	const end = writeFrom(log, rowButton('Maria Perez', 'Restore'))
	hide()

	endReload(end)

	expect(document.activeElement).toBe(document.body)
	expect(screen.queryByRole('button', { name: 'Add Post' })).not.toBeNull()
})
