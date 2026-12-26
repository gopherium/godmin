// SPDX-License-Identifier: Apache-2.0

import { useBlocker, useRouter } from '@tanstack/react-router'
import { useEffect, useEffectEvent, useRef } from 'react'

import { ConfirmDialog } from './confirm-dialog.js'

/** The props of the dialog that asks before a move leaves a page holding unsaved work. */
export interface UnsavedChangesDialogProps {
	/** Whether the page holds unsaved work, so a move away asks first. */
	isDirty: boolean
	/** Whether a save runs, during which a move away waits for it, false when left out. */
	isSaving?: boolean
	/** The question, such as "Discard unsaved changes?". */
	title: string
	/** What the reader loses, such as "If you leave, your changes will be lost.". */
	description: string
	/** The label of the red button that drops the work and leaves. */
	discardLabel: string
	/** The label of the button that stays with the work. */
	keepLabel: string
}

/** The places a move goes between, as a blocker reads them. */
interface Move {
	/** Where the reader is. */
	current: { pathname: string }
	/** Where the move goes. */
	next: { pathname: string }
}

/**
 * Reports whether a move leaves the page, and not only changes its search.
 * @param move - Where the reader is and where the move goes.
 * @returns True when the move goes to another path.
 */
function leavesPage({ current, next }: Move): boolean {
	return current.pathname !== next.pathname
}

/**
 * Lets a move that waits for a save go on once its page unmounts, unless the app moved elsewhere or unmounts too.
 * @param blocker - The blocker of the page, with the move it stopped.
 * @param isSaving - Whether a save runs.
 */
function useProceedOnUnmountDuringSave(blocker: ReturnType<typeof useBlocker>, isSaving: boolean): void {
	const router = useRouter()
	const proceedWithMoveBlockedBySave = useEffectEvent(() => {
		if (!isSaving || blocker.status !== 'blocked') {
			return
		}
		const isRouterMounted = router.history.subscribers.has(router.load)
		const hasAppMoved = leavesPage({ current: blocker.current, next: router.state.location })
		if (isRouterMounted && !hasAppMoved) {
			blocker.proceed()
		}
	})
	useEffect(() => () => proceedWithMoveBlockedBySave(), [])
}

/**
 * Renders an irreversible confirm while a move away from a page holding unsaved work waits on the reader.
 * @param props - Whether work is unsaved, whether a save runs, and the words of the question and its buttons.
 * @returns The confirm while a move waits on the reader, otherwise nothing.
 */
export function UnsavedChangesDialog({
	isDirty,
	isSaving = false,
	title,
	description,
	discardLabel,
	keepLabel,
}: UnsavedChangesDialogProps) {
	const isDiscardingRef = useRef(false)
	const blocker = useBlocker({ shouldBlockFn: leavesPage, disabled: !isDirty && !isSaving, withResolver: true })
	const isMoveBlocked = blocker.status === 'blocked'
	const canMoveGoOn = !isSaving && !isDirty
	const isAskingReader = isMoveBlocked && isDirty && !isSaving
	useEffect(() => {
		if (isMoveBlocked && canMoveGoOn) {
			blocker.proceed()
		}
	}, [blocker, isMoveBlocked, canMoveGoOn])
	useProceedOnUnmountDuringSave(blocker, isSaving)
	if (!isAskingReader) {
		return null
	}
	const { proceed, reset } = blocker
	return (
		<ConfirmDialog
			intent="irreversible"
			title={title}
			description={description}
			confirmLabel={discardLabel}
			cancelLabel={keepLabel}
			onConfirm={() => {
				isDiscardingRef.current = true
			}}
			onClose={() => {
				const settleMove = isDiscardingRef.current ? proceed : reset
				isDiscardingRef.current = false
				settleMove()
			}}
		/>
	)
}
