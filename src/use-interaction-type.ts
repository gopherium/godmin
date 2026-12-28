// SPDX-License-Identifier: Apache-2.0

import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/**
 * Holds how the reader last used the page: with a touch, a mouse, a pen or the keyboard.
 * @returns The ref that holds it, in the words Base UI uses, empty until the first press.
 */
export function useInteractionType(): RefObject<string> {
	const interactionType = useRef('')
	useEffect(() => {
		const recordPointer = (event: PointerEvent) => {
			interactionType.current = event.pointerType
		}
		const recordKeyboard = () => {
			interactionType.current = 'keyboard'
		}
		document.addEventListener('pointerdown', recordPointer, true)
		document.addEventListener('keydown', recordKeyboard, true)
		return () => {
			document.removeEventListener('pointerdown', recordPointer, true)
			document.removeEventListener('keydown', recordKeyboard, true)
		}
	}, [])
	return interactionType
}
