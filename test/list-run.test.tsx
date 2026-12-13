// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, screen, waitFor } from '@testing-library/react'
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
