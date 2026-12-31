// SPDX-License-Identifier: Apache-2.0

import { useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

import { ROUNDING_SLACK, useSizeWatch } from './size-watch.js'

/** The class of a list wider than its space, whose checkbox and title the stylesheet freezes. */
export const WIDE_LIST_CLASS = 'godmin-page__list--wide'

/** The box DataViews scrolls its rows in, both ways. */
const SCROLL_BOX = '.dataviews-layout__container'

/**
 * Returns the boxes whose size decides whether a list is wide: the list, its scroll box and what the box holds.
 * @param list - The list.
 * @returns The list, then the scroll box and its children when the list holds one.
 */
function listBoxes(list: HTMLElement): Element[] {
	const scrollBox = list.querySelector(SCROLL_BOX)
	return scrollBox === null ? [list] : [list, scrollBox, ...scrollBox.children]
}

/** The title cell of a row, after the one of its checkbox. */
const TITLE_CELL = 'td.dataviews-view-table__checkbox-column + td'

/** A cell of the table, or the bar DataViews draws beside the table while rows are ticked. */
const CELL_OR_BULK_ACTIONS = 'td, th, .dataviews-view-table__bulk-actions-overlay'

/** The widths of a list in pixels, as it was last measured. */
interface ListWidths {
	/** The width the rows take with nothing frozen, the width of the box when they fit in it. */
	rows: number
	/** The width the scroll box shows with nothing frozen. */
	scrollBox: number
	/** The width the rows take beside a frozen title, undefined until a list marked wide is on screen. */
	frozenRows?: number | undefined
}

/**
 * Returns the widths of a list, which stays marked and scrolled as it was.
 * @param list - The list.
 * @param scrollBox - The box DataViews scrolls the rows in.
 * @returns The widths with nothing frozen, and the one of the rows beside a frozen title for a list marked wide.
 */
function listWidths(list: HTMLElement, scrollBox: Element): ListWidths {
	const isMarkedWide = list.classList.contains(WIDE_LIST_CLASS)
	const { scrollLeft, scrollTop } = scrollBox
	list.classList.remove(WIDE_LIST_CLASS)
	const unfrozenWidths = { rows: scrollBox.scrollWidth, scrollBox: scrollBox.clientWidth }
	if (!isMarkedWide) {
		return unfrozenWidths
	}
	list.classList.add(WIDE_LIST_CLASS)
	scrollBox.scrollLeft = scrollLeft
	scrollBox.scrollTop = scrollTop
	return { ...unfrozenWidths, frozenRows: scrollBox.scrollWidth }
}

/**
 * Tells whether a change to a list adds or takes away rows, columns or the table, or changes what a title cell holds.
 * @param change - The change.
 * @returns Whether it does, false for a tick, for any other cell and for a text around the table.
 */
function isRowsOrTitleChange({ type, target }: MutationRecord): boolean {
	const element = target instanceof Element ? target : target.parentElement
	const part = element?.closest(CELL_OR_BULK_ACTIONS) ?? null
	return part === null ? type === 'childList' : part.matches(TITLE_CELL)
}

/**
 * Tells whether a list marked wide needs another measure: its rows changed, take another width or seem to fit.
 * @param scrollBox - The box DataViews scrolls the rows in.
 * @param widths - The widths of the list as it was last measured.
 * @param changes - The changes to the list since.
 * @returns Whether to measure again.
 */
function needsMeasure(scrollBox: Element, widths: ListWidths, changes: MutationRecord[]): boolean {
	return (
		changes.some(isRowsOrTitleChange) ||
		scrollBox.scrollWidth !== widths.frozenRows ||
		widths.rows - scrollBox.clientWidth <= ROUNDING_SLACK
	)
}

/**
 * Watches the DataViews list inside the list of a page and reports while its rows, with nothing frozen, are wider than
 * its space.
 * @param listRef - The ref to the list of a page.
 * @returns Whether the list is wider than its space, false until it is first measured.
 */
export function useWideList(listRef: RefObject<HTMLElement | null>): boolean {
	const [isWide, setIsWide] = useState(false)
	const lastWidths = useRef<ListWidths>({ rows: 0, scrollBox: 0 })
	const measure = (list: HTMLElement, changes: MutationRecord[]) => {
		const scrollBox = list.querySelector(SCROLL_BOX)
		if (scrollBox === null) {
			setIsWide(false)
			return
		}
		if (!list.classList.contains(WIDE_LIST_CLASS) || needsMeasure(scrollBox, lastWidths.current, changes)) {
			lastWidths.current = listWidths(list, scrollBox)
		}
		setIsWide(lastWidths.current.rows - lastWidths.current.scrollBox > ROUNDING_SLACK)
	}
	useSizeWatch(listRef, listBoxes, measure, true)
	useLayoutEffect(() => {
		if (isWide) {
			const list = listRef.current as HTMLElement
			lastWidths.current.frozenRows = list.querySelector(SCROLL_BOX)?.scrollWidth
		}
		return () => {
			lastWidths.current.frozenRows = undefined
		}
	}, [listRef, isWide])
	return isWide
}
