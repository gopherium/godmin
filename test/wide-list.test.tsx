// SPDX-License-Identifier: Apache-2.0

import { act, render, waitFor } from '@testing-library/react'
import { Activity, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { installTestEnvironment } from '../src/testing.js'
import { WIDE_LIST_CLASS, useWideList } from '../src/wide-list.js'

installTestEnvironment()

afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

/** The class of the box DataViews scrolls its rows in. */
const SCROLL_BOX = 'dataviews-layout__container'

/** The widths a browser would measure for the DataViews scroll box. */
interface ScrollBoxWidths {
	/** The width the box shows with nothing frozen. */
	boxWidth: number
	/** The width the rows take with nothing frozen. */
	rowsWidth: number
	/** The width the box shows while the title is frozen, the same when absent. */
	frozenBoxWidth?: number
	/** The width the rows take while the title is frozen, the same when absent. */
	frozenRowsWidth?: number
}

/** A mutation observer as a test sees it: whether it still watches. */
interface Watcher {
	/** Whether the observer watches an element. */
	watching: boolean
}

/**
 * Gives the DataViews scroll box the widths a browser would measure, which jsdom leaves at zero.
 * @param widths - The widths, read again on every measure so a test may change them.
 */
function setScrollBoxWidths(widths: ScrollBoxWidths): void {
	const currentWidths = (element: Element) => {
		if (!element.classList.contains(SCROLL_BOX)) {
			return { box: 0, rows: 0 }
		}
		const { boxWidth, rowsWidth, frozenBoxWidth = boxWidth, frozenRowsWidth = rowsWidth } = widths
		const isFrozen = element.closest(`.${WIDE_LIST_CLASS}`) !== null
		return isFrozen ? { box: frozenBoxWidth, rows: frozenRowsWidth } : { box: boxWidth, rows: rowsWidth }
	}
	vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
		return currentWidths(this).box
	})
	vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
		const { box, rows } = currentWidths(this)
		return Math.max(box, rows)
	})
}

/**
 * Swaps in a resize observer that records what it watches and lets a test report a resize.
 * @returns The elements watched and a function reporting a resize to every observer.
 */
function recordResizes(): { watched: Set<Element>; resize: () => void } {
	const watched = new Set<Element>()
	const callbacks: (() => void)[] = []
	vi.stubGlobal(
		'ResizeObserver',
		class {
			/**
			 * Keeps the callback a resize reports to.
			 * @param callback - The callback.
			 */
			constructor(callback: () => void) {
				callbacks.push(callback)
			}

			/**
			 * Watches an element.
			 * @param element - The element.
			 */
			observe(element: Element) {
				watched.add(element)
			}

			/** Stops watching an element. */
			unobserve() {}

			/** Stops watching every element. */
			disconnect() {
				watched.clear()
			}
		},
	)
	return { watched, resize: () => act(() => callbacks.forEach((callback) => callback())) }
}

/**
 * Swaps in a mutation observer that records whether each one still watches.
 * @returns Every observer made, in the order made.
 */
function recordMutations(): Watcher[] {
	const made: Watcher[] = []
	vi.stubGlobal(
		'MutationObserver',
		class {
			/** Whether this observer watches. */
			watcher: Watcher = { watching: false }

			/** Records the observer. */
			constructor() {
				made.push(this.watcher)
			}

			/** Starts watching. */
			observe() {
				this.watcher.watching = true
			}

			/** Stops watching. */
			disconnect() {
				this.watcher.watching = false
			}

			/**
			 * Hands over the changes not yet reported, none here.
			 * @returns No changes.
			 */
			takeRecords() {
				return []
			}
		},
	)
	return made
}

/**
 * Renders the list of a page, marked while its DataViews list is wide as Page marks it.
 * @param props - What the list holds.
 * @returns The list element.
 */
function PageList({ children }: { children: ReactNode }) {
	const listRef = useRef<HTMLDivElement>(null)
	const isWide = useWideList(listRef)
	return (
		<div ref={listRef} className={isWide ? `godmin-page__list ${WIDE_LIST_CLASS}` : 'godmin-page__list'}>
			{children}
		</div>
	)
}

/** What the DataViews list of a test shows. */
interface DataViewsListProps {
	/** The titles of the rows, one row when absent. */
	titles?: string[]
	/** Whether every row is ticked. */
	isTicked?: boolean
	/** The state each row names after its title. */
	state?: string
}

/**
 * Renders a DataViews list: the wrapper, the scroll box with the bar of the ticked rows and a table of one titled row
 * each, or with the empty state, and the count of the ticked rows under it.
 * @param props - The titles of the rows, whether they are ticked and the state each names.
 * @returns The wrapper element.
 */
function DataViewsList({ titles = ['Report 1'], isTicked = false, state }: DataViewsListProps) {
	return (
		<div className="dataviews-wrapper">
			<div className={SCROLL_BOX}>
				{titles.length > 0 ? (
					<>
						<div className="dataviews-view-table__bulk-actions-overlay">{isTicked && <button>Restore</button>}</div>
						<table className="dataviews-view-table">
							<tbody>
								{titles.map((title, index) => (
									<tr key={index}>
										<td className="dataviews-view-table__checkbox-column">{isTicked && <i>Ticked</i>}</td>
										<td>
											{title}
											{state !== undefined && <span>{state}</span>}
										</td>
										<td className="owner">Maria Perez</td>
										<td className="dataviews-view-table__actions-column">{isTicked && <i>Restore</i>}</td>
									</tr>
								))}
							</tbody>
						</table>
					</>
				) : (
					<div className="dataviews-no-results">No reports yet</div>
				)}
			</div>
			<p>{`${isTicked ? titles.length : 0} selected`}</p>
		</div>
	)
}

/**
 * Returns the list of the page on screen.
 * @param container - The element the page rendered into.
 * @returns The list element.
 */
function listIn(container: HTMLElement): HTMLElement {
	return container.querySelector('.godmin-page__list') as HTMLElement
}

/**
 * Reports whether the list of the page on screen is marked wide.
 * @param container - The element the page rendered into.
 * @returns Whether the list carries the wide class.
 */
function isMarkedWide(container: HTMLElement): boolean {
	return listIn(container).classList.contains(WIDE_LIST_CLASS)
}

test('marks a list wide while its DataViews scroll box holds more than its width', () => {
	setScrollBoxWidths({ boxWidth: 964, rowsWidth: 1980 })
	const { container } = render(
		<PageList>
			<DataViewsList />
		</PageList>,
	)

	expect(isMarkedWide(container)).toBe(true)
})

test('keeps a list that overflows by one pixel or less as fitting, as DataViews rounds a scroll end', () => {
	setScrollBoxWidths({ boxWidth: 964, rowsWidth: 965 })
	const { container } = render(
		<PageList>
			<DataViewsList />
		</PageList>,
	)

	expect(isMarkedWide(container)).toBe(false)
})

test('measures again when the scroll box or its table resizes', () => {
	const { watched, resize } = recordResizes()
	const widths = { boxWidth: 1604, rowsWidth: 1604 }
	setScrollBoxWidths(widths)
	const { container } = render(
		<PageList>
			<DataViewsList />
		</PageList>,
	)
	const scrollBox = container.querySelector(`.${SCROLL_BOX}`) as HTMLElement

	expect(isMarkedWide(container)).toBe(false)
	expect(watched).toEqual(new Set([listIn(container), scrollBox, ...scrollBox.children]))

	widths.boxWidth = 964
	resize()

	expect(isMarkedWide(container)).toBe(true)
})

test('takes the mark off once the space holds the rows with nothing frozen, though a frozen title takes more', () => {
	const { resize } = recordResizes()
	const widths = { boxWidth: 776, rowsWidth: 985, frozenRowsWidth: 1141 }
	setScrollBoxWidths(widths)
	const { container } = render(
		<PageList>
			<DataViewsList />
		</PageList>,
	)
	resize()
	expect(isMarkedWide(container)).toBe(true)

	widths.boxWidth = 984
	resize()
	expect(isMarkedWide(container), 'one pixel short, inside the rounding slack').toBe(false)

	widths.boxWidth = 983
	resize()
	expect(isMarkedWide(container), 'two pixels short').toBe(true)
})

test('measures the rows of a wide list with nothing frozen each time rows come and go', async () => {
	const { resize } = recordResizes()
	const widths = { boxWidth: 900, rowsWidth: 985, frozenRowsWidth: 1141 }
	setScrollBoxWidths(widths)
	const { container, rerender } = render(
		<PageList>
			<DataViewsList titles={['Report 1', 'Report 2']} />
		</PageList>,
	)
	resize()
	expect(isMarkedWide(container)).toBe(true)

	widths.rowsWidth = 860
	rerender(
		<PageList>
			<DataViewsList titles={['Report 3']} />
		</PageList>,
	)

	await waitFor(() => expect(isMarkedWide(container)).toBe(false))
})

test.each([
	{ change: 'a shorter title', before: { titles: ['Report of the year'] }, after: { titles: ['Report'] } },
	{ change: 'no state after the title', before: { state: 'Draft' }, after: {} },
])('takes the mark off once the same rows hold $change and every column fits', async ({ before, after }) => {
	const widths = { boxWidth: 900, rowsWidth: 985, frozenRowsWidth: 1141 }
	setScrollBoxWidths(widths)
	const { container, rerender } = render(
		<PageList>
			<DataViewsList {...before} />
		</PageList>,
	)
	expect(isMarkedWide(container)).toBe(true)

	widths.rowsWidth = 860
	rerender(
		<PageList>
			<DataViewsList {...after} />
		</PageList>,
	)

	await waitFor(() => expect(isMarkedWide(container)).toBe(false))
})

test('takes the mark off once the same rows take less width, such as in a denser table, and every column fits', () => {
	const { resize } = recordResizes()
	const widths = { boxWidth: 900, rowsWidth: 985, frozenRowsWidth: 1141 }
	setScrollBoxWidths(widths)
	const { container } = render(
		<PageList>
			<DataViewsList />
		</PageList>,
	)
	expect(isMarkedWide(container)).toBe(true)

	widths.rowsWidth = 860
	widths.frozenRowsWidth = 1016
	resize()

	expect(isMarkedWide(container)).toBe(false)
})

test('keeps the mark while the rows fit beside a frozen title alone, whose lower rows need no scrollbar', () => {
	const { resize } = recordResizes()
	setScrollBoxWidths({ boxWidth: 975, rowsWidth: 985, frozenBoxWidth: 990, frozenRowsWidth: 1141 })
	const { container } = render(
		<PageList>
			<DataViewsList />
		</PageList>,
	)
	expect(isMarkedWide(container)).toBe(true)

	resize()

	expect(isMarkedWide(container)).toBe(true)
})

test('leaves the mark of a wide list on through a tick, with no other measure of its rows', async () => {
	setScrollBoxWidths({ boxWidth: 776, rowsWidth: 985, frozenRowsWidth: 1141 })
	const { container, rerender } = render(
		<PageList>
			<DataViewsList />
		</PageList>,
	)
	const removeClass = vi.spyOn(listIn(container).classList, 'remove')

	rerender(
		<PageList>
			<DataViewsList isTicked />
		</PageList>,
	)
	await act(async () => {})

	expect(container.querySelector('p')?.textContent).toBe('1 selected')
	expect(isMarkedWide(container)).toBe(true)
	expect(removeClass).not.toHaveBeenCalled()
})

test('leaves the mark of a wide list on as a cell after its title changes, with no other measure', async () => {
	setScrollBoxWidths({ boxWidth: 776, rowsWidth: 985, frozenRowsWidth: 1141 })
	const { container } = render(
		<PageList>
			<DataViewsList />
		</PageList>,
	)
	const removeClass = vi.spyOn(listIn(container).classList, 'remove')

	container.querySelector('.owner')?.append(document.createElement('span'))
	await act(async () => {})

	expect(isMarkedWide(container)).toBe(true)
	expect(removeClass).not.toHaveBeenCalled()
})

test('takes the mark off a list whose titles got shorter while it was hidden, once it shows again', () => {
	const widths = { boxWidth: 900, rowsWidth: 985, frozenRowsWidth: 1141 }
	setScrollBoxWidths(widths)
	const listTree = (mode: 'visible' | 'hidden', title: string) => (
		<Activity mode={mode}>
			<PageList>
				<DataViewsList titles={[title]} />
			</PageList>
		</Activity>
	)
	const { container, rerender } = render(listTree('visible', 'Report of the year'))
	expect(isMarkedWide(container)).toBe(true)

	rerender(listTree('hidden', 'Report of the year'))
	widths.rowsWidth = 860
	rerender(listTree('hidden', 'Report'))
	rerender(listTree('visible', 'Report'))

	expect(isMarkedWide(container)).toBe(false)
})

test('draws what takes the place of a wide list that leaves as soon as it is drawn', async () => {
	setScrollBoxWidths({ boxWidth: 776, rowsWidth: 985 })
	/**
	 * Renders a list that gives way to a message once it is on screen.
	 * @returns The list, then the message in its place.
	 */
	function DeniedReports() {
		const [isDenied, setIsDenied] = useState(false)
		useEffect(() => setIsDenied(true), [])
		return <PageList>{isDenied ? <p>You cannot see the reports.</p> : <DataViewsList />}</PageList>
	}

	const { container } = render(<DeniedReports />)

	expect(listIn(container).textContent).toBe('You cannot see the reports.')
	await waitFor(() => expect(isMarkedWide(container)).toBe(false))
})

test('keeps the mark of a wide list as a text in it changes and leaves at once', async () => {
	setScrollBoxWidths({ boxWidth: 776, rowsWidth: 985, frozenRowsWidth: 1141 })
	const { container } = render(
		<PageList>
			<DataViewsList />
		</PageList>,
	)
	const countText = container.querySelector('p')?.firstChild as Text

	countText.data = '1 selected'
	countText.remove()
	await act(async () => {})

	expect(isMarkedWide(container)).toBe(true)
})

test('measures again when the table gives way to the empty state', async () => {
	const widths = { boxWidth: 964, rowsWidth: 1980 }
	setScrollBoxWidths(widths)
	const { container, rerender } = render(
		<PageList>
			<DataViewsList />
		</PageList>,
	)
	expect(isMarkedWide(container)).toBe(true)

	widths.rowsWidth = 964
	rerender(
		<PageList>
			<DataViewsList titles={[]} />
		</PageList>,
	)

	await waitFor(() => expect(isMarkedWide(container)).toBe(false))
})

test('reports a list with no DataViews list in it as fitting', () => {
	setScrollBoxWidths({ boxWidth: 964, rowsWidth: 1980 })
	const { container } = render(
		<PageList>
			<p>Loading the reports.</p>
		</PageList>,
	)

	expect(isMarkedWide(container)).toBe(false)
})

test('stops watching once the list goes', () => {
	const { watched } = recordResizes()
	const mutations = recordMutations()
	setScrollBoxWidths({ boxWidth: 964, rowsWidth: 1980 })
	const { unmount } = render(
		<PageList>
			<DataViewsList />
		</PageList>,
	)

	unmount()

	expect(watched.size).toBe(0)
	expect(mutations.filter((observer) => observer.watching)).toEqual([])
})
