// SPDX-License-Identifier: Apache-2.0

import { useCallback, useSyncExternalStore } from 'react'

import type { NoticeDismissal } from './notice.js'

/** The start of the storage key of every close, before the notice id and the user id. */
const STORAGE_KEY_PREFIX = 'godmin-notice-dismissal'

/** The storage keys of the closes only this page holds, since the browser storage rejected their write. */
const pageOnlyDismissalKeys = new Set<string>()

/** The functions that read the closes again once one is stored or forgotten. */
const changeListeners = new Set<() => void>()

/**
 * Returns the storage key of one reader's close of one notice.
 * @param userId - The id of the reader.
 * @param noticeId - The id of the notice.
 * @returns The key, the notice id before the user id.
 */
function dismissalStorageKey(userId: string, noticeId: string): string {
	return `${STORAGE_KEY_PREFIX}:${noticeId}:${userId}`
}

/**
 * Tells whether a value read from storage is one reader's close of one notice.
 * @param value - The value parsed from storage.
 * @param userId - The id of the reader.
 * @param noticeId - The id of the notice.
 * @returns Whether the value holds both ids and the time of the close.
 */
function isDismissalOf(value: unknown, userId: string, noticeId: string): boolean {
	if (typeof value !== 'object' || value === null) {
		return false
	}
	const dismissal = value as Partial<NoticeDismissal>
	return (
		dismissal.userId === userId && dismissal.noticeId === noticeId && typeof dismissal.dismissedAt === 'string'
	)
}

/**
 * Tells whether the browser storage holds one reader's close of one notice.
 * @param userId - The id of the reader.
 * @param noticeId - The id of the notice.
 * @returns Whether the close is stored, never when storage throws or the stored value does not parse.
 */
function hasStoredDismissal(userId: string, noticeId: string): boolean {
	try {
		const storedText = window.localStorage.getItem(dismissalStorageKey(userId, noticeId))
		return storedText !== null && isDismissalOf(JSON.parse(storedText), userId, noticeId)
	} catch {
		return false
	}
}

/**
 * Tells whether one reader closed one notice, in the browser storage or on this page alone.
 * @param userId - The id of the reader.
 * @param noticeId - The id of the notice.
 * @returns Whether the notice is closed for the reader.
 */
function hasDismissal(userId: string, noticeId: string): boolean {
	return hasStoredDismissal(userId, noticeId) || pageOnlyDismissalKeys.has(dismissalStorageKey(userId, noticeId))
}

/**
 * Stores a close in the browser storage, or keeps it for this page when the storage rejects the write.
 * @param dismissal - The close to store.
 */
function storeDismissal(dismissal: NoticeDismissal): void {
	const storageKey = dismissalStorageKey(dismissal.userId, dismissal.noticeId)
	try {
		window.localStorage.setItem(storageKey, JSON.stringify(dismissal))
	} catch {
		pageOnlyDismissalKeys.add(storageKey)
	}
}

/**
 * Removes one reader's close of one notice from the browser storage, which may reject the removal.
 * @param userId - The id of the reader.
 * @param noticeId - The id of the notice.
 */
function removeStoredDismissal(userId: string, noticeId: string): void {
	try {
		window.localStorage.removeItem(dismissalStorageKey(userId, noticeId))
	} catch {
		return
	}
}

/**
 * Calls every function that reads the closes again.
 */
function notifyChangeListeners(): void {
	for (const listener of [...changeListeners]) {
		listener()
	}
}

/**
 * Adds a function to call once a close is stored or forgotten, on this page or in another tab.
 * @param listener - The function to call.
 * @returns The function that removes it.
 */
function subscribeToDismissals(listener: () => void): () => void {
	changeListeners.add(listener)
	window.addEventListener('storage', listener)
	return () => {
		changeListeners.delete(listener)
		window.removeEventListener('storage', listener)
	}
}

/**
 * Returns whether one reader closed one notice, with the functions that store the close and forget it.
 * @param userId - The id of the reader.
 * @param noticeId - The id of the notice.
 * @returns isDismissed, dismiss, which stores the close, and clearDismissal, which forgets it.
 */
export function useNoticeDismissal(
	userId: string,
	noticeId: string,
): {
	/** Whether this reader closed this notice. */
	isDismissed: boolean
	/** Stores the close. */
	dismiss: () => void
	/** Forgets the close, and does nothing when there is none. */
	clearDismissal: () => void
} {
	const isDismissed = useSyncExternalStore(subscribeToDismissals, () => hasDismissal(userId, noticeId))
	const dismiss = useCallback(() => {
		storeDismissal({ userId, noticeId, dismissedAt: new Date().toISOString() })
		notifyChangeListeners()
	}, [userId, noticeId])
	const clearDismissal = useCallback(() => {
		if (!hasDismissal(userId, noticeId)) {
			return
		}
		pageOnlyDismissalKeys.delete(dismissalStorageKey(userId, noticeId))
		removeStoredDismissal(userId, noticeId)
		notifyChangeListeners()
	}, [userId, noticeId])
	return { isDismissed, dismiss, clearDismissal }
}
