// SPDX-License-Identifier: Apache-2.0

import { useCallback, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

/** Finds each cell an app marks with the id DataViews keys its item by, the title cell at least. */
const MARKED = '[data-item-id]'

/** Finds the card of a grid, the row of a phone list or the row of a table holding an item. */
export const HOLDERS = '.dataviews-view-grid__card, .dataviews-view-list__item-wrapper, .dataviews-view-table__row'

/** Finds each trigger a dialog on an item opens from, inside the card or the row holding the item. */
const TRIGGERS = {
	title: '.dataviews-title-field[role="button"]',
	media: '.dataviews-view-grid__media[role="button"], .dataviews-column-primary__media[role="button"]',
	row: '.dataviews-view-list__item',
	actions: '[aria-haspopup="menu"]',
}

/** Finds the bar DataViews draws the actions on the ticked items in. */
const BULK_BAR = '.dataviews-bulk-actions'

/** Finds the open menu button of the bulk bar, whose menu DataViews draws outside the bar on a narrow screen. */
const BULK_MENU_OPEN = `${BULK_BAR} [aria-haspopup="menu"][aria-expanded="true"]`

/** A trigger on a card or a row a dialog on its item opens from. */
type ItemTrigger = keyof typeof TRIGGERS

/** The trigger a list dialog opened from: an item's title, media, phone row or actions menu, or the bulk bar. */
export type Trigger = ItemTrigger | 'bulk'

/** One request to put the focus back on the trigger a dialog opened from, a new one each time it is asked. */
export interface FocusBack {
	/** The item the dialog acted on. */
	id: string
	/** The trigger the dialog opened from. */
	trigger: Trigger
}

/**
 * Reports whether a control sits in a menu while the menu button of the bulk bar is open.
 * @param control - The control.
 * @returns Whether it does, as a bulk action chosen on a narrow screen does.
 */
function inBulkMenu(control: Element): boolean {
	return control.closest('[role="menu"]') !== null && document.querySelector(BULK_MENU_OPEN) !== null
}

/**
 * Returns the trigger a control stands for.
 * @param control - The control.
 * @returns The bulk bar, the media, the title or the phone row holding the control, the actions menu otherwise.
 */
function triggerAt(control: Element): Trigger {
	if (control.closest(BULK_BAR) !== null || inBulkMenu(control)) {
		return 'bulk'
	}
	const triggers: ItemTrigger[] = ['media', 'title', 'row']
	return triggers.find((trigger) => control.closest(TRIGGERS[trigger]) !== null) ?? 'actions'
}

/**
 * Returns the trigger a click, a tap or a key opened a dialog from, read from the focus it left there.
 * @returns The bulk bar, the media, the title or the phone row holding the focus, the actions menu otherwise.
 */
export function focusedTrigger(): Trigger {
	return triggerAt(document.activeElement as Element)
}

/**
 * Returns the item a control sits on and the trigger it stands for.
 * @param control - The control.
 * @returns The item and the trigger, none for a control in no card or row, or in one the app marks with no id.
 */
export function itemAt(control: Element): FocusBack | null {
	const id = control.closest(HOLDERS)?.querySelector<HTMLElement>(MARKED)?.dataset.itemId
	return id === undefined ? null : { id, trigger: triggerAt(control) }
}

/**
 * Returns the card or the row holding an item inside the list, found through the mark on its cells.
 * @param list - The list.
 * @param id - The id DataViews keys the item by.
 * @returns The card or the row, none once the item left the list or its mark sits outside every card and row.
 */
function holderOf(list: HTMLElement, id: string): Element | null {
	const markedCell = [...list.querySelectorAll<HTMLElement>(MARKED)].find((cell) => cell.dataset.itemId === id)
	return markedCell?.closest(HOLDERS) ?? null
}

/**
 * Returns a trigger on an item, found wherever its card or row now sits.
 * @param list - The list.
 * @param focusRequest - The item and the trigger.
 * @returns The trigger, else the item's actions menu, none for a bulk action or an item with neither in the list.
 */
export function triggerOnItem(list: HTMLElement, { id, trigger }: FocusBack): HTMLElement | null {
	const holder = holderOf(list, id)
	if (trigger === 'bulk' || holder === null) {
		return null
	}
	return holder.querySelector<HTMLElement>(TRIGGERS[trigger]) ?? holder.querySelector<HTMLElement>(TRIGGERS.actions)
}

/**
 * Returns the trigger a dialog on an item opened from, found wherever its card or row now sits, else the list.
 * @param list - The list.
 * @param focusRequest - The item and the trigger.
 * @returns The trigger, else the item's actions menu, else the list, which a bulk action always gets.
 */
function triggerOrList(list: HTMLElement, focusRequest: FocusBack): HTMLElement {
	return triggerOnItem(list, focusRequest) ?? list
}

/** Stops nothing, for a focus put on the list, which no layout of the list takes off the page. */
function stopNothing(): void {}

/**
 * Reports whether a batch of changes to the list took an element off the page, to draw it anew or to move it.
 * @param records - The changes to the list.
 * @param element - The element.
 * @returns Whether a change removed the element or a node holding it.
 */
function isElementRemoved(records: MutationRecord[], element: Element): boolean {
	return records.some((record) => [...record.removedNodes].some((node) => node.contains(element)))
}

/**
 * Puts the focus on the trigger a dialog on an item opened from, again on each redraw, on the list once the item left.
 * @param list - The list.
 * @param focusRequest - The item and the trigger.
 * @returns What stops it, which also stops once the reader moves the focus or presses elsewhere, or the list takes it.
 */
function keepFocusOn(list: HTMLElement, focusRequest: FocusBack): () => void {
	let focusTarget = triggerOrList(list, focusRequest)
	focusTarget.focus()
	if (focusTarget === list) {
		return stopNothing
	}
	const redrawObserver = new MutationObserver((records) => {
		if (!isElementRemoved(records, focusTarget)) {
			return
		}
		focusTarget = triggerOrList(list, focusRequest)
		focusTarget.focus()
		if (focusTarget === list) {
			stop()
		}
	})
	const stopIfOutside = (event: Event) => {
		if (!focusTarget.contains(event.target as Node)) {
			stop()
		}
	}
	const stop = () => {
		redrawObserver.disconnect()
		document.removeEventListener('focusin', stopIfOutside, true)
		document.removeEventListener('pointerdown', stopIfOutside, true)
	}
	redrawObserver.observe(list, { childList: true, subtree: true })
	document.addEventListener('focusin', stopIfOutside, true)
	document.addEventListener('pointerdown', stopIfOutside, true)
	return stop
}

/**
 * Returns the handler putting a focus the page lost back on the trigger a list dialog opened from, once drawn again.
 * @param isLoading - Whether the list reads its items again, its cards and rows then out of reach of the focus.
 * @param listRef - The ref to the list, whose cells carry the `data-item-id` mark, none while the screen draws no list.
 * @returns The handler, given the id of the item and the trigger the dialog opened from.
 */
export function useFocusBack(
	isLoading: boolean,
	listRef: RefObject<HTMLElement | null>,
): (id: string, trigger: Trigger) => void {
	const [focusRequest, setFocusRequest] = useState<FocusBack>()
	const handledRequest = useRef<FocusBack>(undefined)
	const stopKeepingFocus = useRef(stopNothing)
	useEffect(() => () => stopKeepingFocus.current(), [])
	useEffect(() => {
		if (isLoading || focusRequest === handledRequest.current) {
			return
		}
		handledRequest.current = focusRequest
		const list = listRef.current
		if (list !== null && document.activeElement === document.body) {
			stopKeepingFocus.current = keepFocusOn(list, focusRequest as FocusBack)
		}
	}, [focusRequest, isLoading, listRef])
	return useCallback((id: string, trigger: Trigger) => {
		stopKeepingFocus.current()
		setFocusRequest({ id, trigger })
	}, [])
}
