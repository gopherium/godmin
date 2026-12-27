// SPDX-License-Identifier: Apache-2.0

import { useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'

/** The pixels a box may run past an edge and still rest on it, for sub-pixel rounding. */
export const ROUNDING_SLACK = 1

/**
 * Measures once, then again whenever the element or a box it names resizes, or its children change.
 * @param ref - The element to watch.
 * @param boxesOf - Names the boxes whose size the measure reads, given the element.
 * @param measure - Reads the element, given the changes inside it that call for it, none the first time or on a
 * resize. The one of the latest render runs.
 * @param subtree - Whether a change deeper than the element's own children, or to a text, wires the boxes again.
 */
export function useSizeWatch(
	ref: RefObject<HTMLElement | null>,
	boxesOf: (element: HTMLElement) => Element[],
	measure: (element: HTMLElement, changes: MutationRecord[]) => void,
	subtree: boolean,
): void {
	const latestMeasure = useRef(measure)
	useLayoutEffect(() => {
		latestMeasure.current = measure
	})
	useLayoutEffect(() => {
		const element = ref.current as HTMLElement
		const resizes = new ResizeObserver(() => latestMeasure.current(element, []))
		const watch = (changes: MutationRecord[]) => {
			resizes.disconnect()
			for (const box of boxesOf(element)) {
				resizes.observe(box)
			}
			latestMeasure.current(element, changes)
		}
		const mutations = new MutationObserver(watch)
		mutations.observe(element, { childList: true, characterData: subtree, subtree })
		watch([])
		return () => {
			mutations.disconnect()
			resizes.disconnect()
		}
	}, [ref, boxesOf, subtree])
}
