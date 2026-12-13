// SPDX-License-Identifier: Apache-2.0

import { speak } from '@wordpress/a11y'
import { useCopyToClipboard, useEvent } from '@wordpress/compose'
import { __ } from '@wordpress/i18n'
import { check, copy, error } from '@wordpress/icons'
import { IconButton } from '@wordpress/ui'
import { useEffect, useRef, useState } from 'react'

/** How long the check or the error icon stays after a copy, in milliseconds. */
const FEEDBACK_TIMEOUT = 2000

/** What the last copy did: none yet, the text reached the clipboard, or the copy failed. */
type CopyResult = 'idle' | 'copied' | 'error'

/** The icon the button draws for each copy result. */
const RESULT_ICON = { idle: copy, copied: check, error }

/** The copy result the button shows, and a number that grows with each copy. */
interface CopyFeedback {
	result: CopyResult
	id: number
}

/** The feedback of a button that has not copied its current text. */
const IDLE_FEEDBACK: CopyFeedback = { result: 'idle', id: 0 }

/** The props of a button that puts a text on the clipboard. */
export interface CopyButtonProps {
	/** The text the button puts on the clipboard. */
	text: string
}

/**
 * Renders an icon button that puts a text on the clipboard, then shows and speaks how the copy went.
 * @param props - The text to copy.
 * @returns The button element.
 */
export function CopyButton({ text }: CopyButtonProps) {
	const [feedback, setFeedback] = useState(IDLE_FEEDBACK)
	const [previousText, setPreviousText] = useState(text)
	const pendingCopyTextsRef = useRef<string[]>([])
	if (text !== previousText) {
		setPreviousText(text)
		setFeedback(IDLE_FEEDBACK)
	}
	useEffect(() => {
		if (feedback.result === 'idle') {
			return
		}
		const timeoutId = setTimeout(() => setFeedback(IDLE_FEEDBACK), FEEDBACK_TIMEOUT)
		return () => clearTimeout(timeoutId)
	}, [feedback])
	const queueCopyText = useEvent(() => {
		pendingCopyTextsRef.current.push(text)
		return text
	})
	const reportResult = useEvent((result: Exclude<CopyResult, 'idle'>, message: string) => {
		const textOfCopy = pendingCopyTextsRef.current.shift()
		if (textOfCopy === text) {
			setFeedback((currentFeedback) => ({ result, id: currentFeedback.id + 1 }))
		}
		speak(message)
	})
	const copyRef = useCopyToClipboard<HTMLButtonElement>(
		queueCopyText,
		() => reportResult('copied', __('Copied to clipboard')),
		() => reportResult('error', __("Couldn't copy to clipboard.")),
	)
	return (
		<IconButton
			ref={copyRef}
			label={__('Copy')}
			icon={RESULT_ICON[feedback.result]}
			variant="minimal"
			tone="neutral"
			size="compact"
		/>
	)
}
