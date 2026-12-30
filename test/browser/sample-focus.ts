// SPDX-License-Identifier: Apache-2.0

/** Records the element that holds the focus on every frame until stopped. */
export function sampleFocus(): { focusedElements: Set<Element | null>; stop: () => void } {
	const focusedElements = new Set<Element | null>()
	let isSampling = true
	const sample = () => {
		focusedElements.add(document.activeElement)
		if (isSampling) {
			requestAnimationFrame(sample)
		}
	}
	sample()
	return { focusedElements, stop: () => (isSampling = false) }
}
