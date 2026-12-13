// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { expect, test } from 'vitest'

import { Page, useListRun } from '../src/index'
import type { ListRun, RunSettled } from '../src/index'
import { installTestEnvironment, renderAdmin } from '../src/testing.js'

installTestEnvironment()

/** Keeps the ticked rows as they are. */
const keepTicks = () => {}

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
