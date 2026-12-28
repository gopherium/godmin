// SPDX-License-Identifier: Apache-2.0

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, ReactPortal, RefCallback } from 'react'
import { createPortal } from 'react-dom'

/** The actions of a page and the ref of their place. */
interface PageActions {
	/** The actions, for a page to draw after their place. */
	actionsPortal: ReactPortal
	/** The ref of the element the actions sit in. */
	actionsPlaceRef: RefCallback<HTMLElement>
}

/**
 * Creates the element the actions of a page are drawn into.
 * @returns The element, outside the document.
 */
function createActionsElement(): HTMLElement {
	const element = document.createElement('div')
	element.className = 'godmin-page__actions'
	return element
}

/**
 * Returns the middle of the bar that holds the actions of a page, the last one while the frame draws none.
 * @param slot - The middle of the bar, null while the frame draws none.
 * @returns The middle of the bar, null until the frame draws one.
 */
export function useActionsSlot(slot: HTMLElement | null): HTMLElement | null {
	const [lastSlot, setLastSlot] = useState(slot)
	if (slot !== null && slot !== lastSlot) {
		setLastSlot(slot)
	}
	return slot ?? lastSlot
}

/**
 * Draws the actions of a page into one element that moves to each new place with their state and their focus.
 * @param actions - The actions.
 * @param slot - The middle of the bar, which holds the actions in the React tree wherever they sit on the page.
 * @returns The actions and the ref of their place.
 */
export function usePageActions(actions: ReactNode, slot: HTMLElement): PageActions {
	const [element] = useState(createActionsElement)
	const focusedAction = useRef<HTMLElement | null>(null)
	const nextFocusedElement = useRef<HTMLElement | null>(null)
	const actionsPlaceRef = useCallback(
		(place: HTMLElement) => {
			if (element.parentElement !== place) {
				place.append(element)
			}
			if (element.contains(document.activeElement)) {
				focusedAction.current = null
			}
			return () => {
				const { activeElement } = document
				focusedAction.current = element.contains(activeElement) ? (activeElement as HTMLElement) : null
				nextFocusedElement.current = null
			}
		},
		[element],
	)
	useEffect(() => {
		const recordFocusedElement = ({ target }: FocusEvent) => {
			nextFocusedElement.current = target as HTMLElement
		}
		document.addEventListener('focusin', recordFocusedElement, { capture: true })
		return () => document.removeEventListener('focusin', recordFocusedElement, { capture: true })
	}, [])
	useLayoutEffect(() => {
		if (document.activeElement === document.body && !nextFocusedElement.current?.isConnected) {
			focusedAction.current?.focus({ preventScroll: true })
		}
		focusedAction.current = null
	})
	return { actionsPortal: createPortal(createPortal(actions, element), slot), actionsPlaceRef }
}
