// SPDX-License-Identifier: Apache-2.0

import { useState } from 'react'
import type { RefObject } from 'react'

import { ROUNDING_SLACK, useSizeWatch } from './size-watch.js'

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

/**
 * Reports whether the DataViews scroll box inside a list holds content wider than itself.
 * @param list - The list.
 * @returns Whether the content runs past the box by more than the rounding slack.
 */
function isContentWiderThanBox(list: HTMLElement): boolean {
	const scrollBox = list.querySelector(SCROLL_BOX)
	return scrollBox !== null && scrollBox.scrollWidth - scrollBox.clientWidth > ROUNDING_SLACK
}

/**
 * Watches the DataViews list inside the list of a page and reports while its content is wider than its space.
 * @param listRef - The ref to the list of a page.
 * @returns Whether the list is wider than its space, false until it is first measured.
 */
export function useWideList(listRef: RefObject<HTMLElement | null>): boolean {
	const [isWide, setIsWide] = useState(false)
	useSizeWatch(listRef, listBoxes, (list) => setIsWide(isContentWiderThanBox(list)), true)
	return isWide
}
