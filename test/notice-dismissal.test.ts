// SPDX-License-Identifier: Apache-2.0

import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { NoticeDismissal } from '../src/notice.js'
import { useNoticeDismissal } from '../src/notice-dismissal.js'
import { installTestEnvironment } from '../src/testing.js'

installTestEnvironment()

afterEach(() => {
	vi.restoreAllMocks()
	vi.useRealTimers()
	window.localStorage.clear()
})

/** The id of the reader most tests close a notice as. */
const USER_ID = '42'

/** How many notice ids the tests have taken so far. */
let noticeIdCount = 0

/**
 * Returns a notice id no earlier test used, since a close the storage rejects holds until the page reloads.
 * @returns The notice id.
 */
function unusedNoticeId(): string {
	noticeIdCount += 1
	return `storage/notice-${noticeIdCount}`
}

/**
 * Returns the storage key of one reader's close of one notice.
 * @param userId - The id of the reader.
 * @param noticeId - The id of the notice.
 * @returns The key.
 */
function storageKeyOf(userId: string, noticeId: string): string {
	return `godmin-notice-dismissal:${noticeId}:${userId}`
}

/**
 * Puts one reader's close of one notice in the browser storage, as an earlier page load left it.
 * @param userId - The id of the reader.
 * @param noticeId - The id of the notice.
 */
function seedDismissal(userId: string, noticeId: string): void {
	const dismissal: NoticeDismissal = { userId, noticeId, dismissedAt: '2026-12-06T10:15:30.000Z' }
	window.localStorage.setItem(storageKeyOf(userId, noticeId), JSON.stringify(dismissal))
}

/**
 * Makes one method of the browser storage throw, as a browser that blocks storage does.
 * @param method - The storage method to block.
 * @returns The spy on the blocked method.
 */
function blockStorage(method: 'getItem' | 'setItem' | 'removeItem') {
	return vi.spyOn(Storage.prototype, method).mockImplementation(() => {
		throw new DOMException('The operation is insecure.', 'SecurityError')
	})
}

test('answers not dismissed when nothing is stored', () => {
	const noticeId = unusedNoticeId()
	const { result } = renderHook(() => useNoticeDismissal(USER_ID, noticeId))

	expect(result.current.isDismissed).toBe(false)
})

test('answers dismissed for a close the browser storage already holds', () => {
	const noticeId = unusedNoticeId()
	seedDismissal(USER_ID, noticeId)

	const { result } = renderHook(() => useNoticeDismissal(USER_ID, noticeId))

	expect(result.current.isDismissed).toBe(true)
})

test('dismiss stores one NoticeDismissal with both ids and an RFC 3339 time in UTC, and isDismissed turns true', () => {
	vi.useFakeTimers({ now: new Date('2026-12-06T10:15:30.000Z') })
	const { result } = renderHook(() => useNoticeDismissal(USER_ID, 'storage/space-warning'))

	act(() => result.current.dismiss())

	expect(result.current.isDismissed).toBe(true)
	expect(window.localStorage).toHaveLength(1)
	expect(JSON.parse(window.localStorage.getItem('godmin-notice-dismissal:storage/space-warning:42') as string)).toEqual({
		userId: USER_ID,
		noticeId: 'storage/space-warning',
		dismissedAt: '2026-12-06T10:15:30.000Z',
	})
})

test('a close holds after a remount for the same user and the same notice', () => {
	const noticeId = unusedNoticeId()
	const firstMount = renderHook(() => useNoticeDismissal(USER_ID, noticeId))
	act(() => firstMount.result.current.dismiss())
	firstMount.unmount()

	const secondMount = renderHook(() => useNoticeDismissal(USER_ID, noticeId))

	expect(secondMount.result.current.isDismissed).toBe(true)
})

test('a close of one notice does not close another, and one user closing it does not close it for another', () => {
	const noticeId = unusedNoticeId()
	const closingHook = renderHook(() => useNoticeDismissal(USER_ID, noticeId))
	act(() => closingHook.result.current.dismiss())

	const otherNoticeId = unusedNoticeId()
	const otherNoticeHook = renderHook(() => useNoticeDismissal(USER_ID, otherNoticeId))
	const otherUserHook = renderHook(() => useNoticeDismissal('43', noticeId))

	expect([otherNoticeHook.result.current.isDismissed, otherUserHook.result.current.isDismissed]).toEqual([false, false])
})

test('answers for the notice it is given once that notice changes', () => {
	const { result, rerender } = renderHook(({ noticeId }) => useNoticeDismissal(USER_ID, noticeId), {
		initialProps: { noticeId: unusedNoticeId() },
	})
	act(() => result.current.dismiss())

	rerender({ noticeId: unusedNoticeId() })

	expect(result.current.isDismissed).toBe(false)
})

test('storage that throws on a read answers not dismissed, and nothing is thrown', () => {
	const noticeId = unusedNoticeId()
	seedDismissal(USER_ID, noticeId)
	blockStorage('getItem')

	const { result } = renderHook(() => useNoticeDismissal(USER_ID, noticeId))

	expect(result.current.isDismissed).toBe(false)
})

test('storage that throws on a write still answers dismissed on this page, after a remount too', () => {
	const noticeId = unusedNoticeId()
	const setItemSpy = blockStorage('setItem')
	const firstMount = renderHook(() => useNoticeDismissal(USER_ID, noticeId))

	act(() => firstMount.result.current.dismiss())

	expect(setItemSpy).toHaveBeenCalledTimes(1)
	expect(window.localStorage).toHaveLength(0)
	expect(firstMount.result.current.isDismissed).toBe(true)
	firstMount.unmount()
	expect(renderHook(() => useNoticeDismissal(USER_ID, noticeId)).result.current.isDismissed).toBe(true)
})

test.each([
	['text that is no JSON', () => 'dismissed'],
	['a JSON value that is no object', () => '5'],
	['JSON null', () => 'null'],
	['a close with no time', (noticeId: string) => JSON.stringify({ userId: USER_ID, noticeId })],
	[
		'the close of another reader',
		(noticeId: string) => JSON.stringify({ userId: '43', noticeId, dismissedAt: '2026-12-06T10:15:30.000Z' }),
	],
	[
		'the close of another notice',
		() => JSON.stringify({ userId: USER_ID, noticeId: 'storage/other', dismissedAt: '2026-12-06T10:15:30.000Z' }),
	],
])('a stored value that does not parse answers not dismissed: %s', (_name, storedValueFor) => {
	const noticeId = unusedNoticeId()
	window.localStorage.setItem(storageKeyOf(USER_ID, noticeId), storedValueFor(noticeId))

	const { result } = renderHook(() => useNoticeDismissal(USER_ID, noticeId))

	expect(result.current.isDismissed).toBe(false)
})

test('clearDismissal forgets a stored close, and isDismissed turns false', () => {
	const noticeId = unusedNoticeId()
	const { result } = renderHook(() => useNoticeDismissal(USER_ID, noticeId))
	act(() => result.current.dismiss())

	act(() => result.current.clearDismissal())

	expect(result.current.isDismissed).toBe(false)
	expect(window.localStorage).toHaveLength(0)
})

test('clearDismissal forgets a close left by an earlier page load', () => {
	const noticeId = unusedNoticeId()
	seedDismissal(USER_ID, noticeId)
	const { result } = renderHook(() => useNoticeDismissal(USER_ID, noticeId))

	act(() => result.current.clearDismissal())

	expect(result.current.isDismissed).toBe(false)
	expect(window.localStorage).toHaveLength(0)
})

test('clearDismissal forgets a close the storage rejected, even when the storage rejects the removal', () => {
	const noticeId = unusedNoticeId()
	blockStorage('setItem')
	const removeItemSpy = blockStorage('removeItem')
	const { result } = renderHook(() => useNoticeDismissal(USER_ID, noticeId))
	act(() => result.current.dismiss())

	act(() => result.current.clearDismissal())

	expect(removeItemSpy).toHaveBeenCalledTimes(1)
	expect(result.current.isDismissed).toBe(false)
})

test('clearDismissal does nothing when nothing is stored, with no write and no removal reaching storage', () => {
	const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')
	const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem')
	const noticeId = unusedNoticeId()
	const { result } = renderHook(() => useNoticeDismissal(USER_ID, noticeId))

	act(() => result.current.clearDismissal())

	expect([setItemSpy.mock.calls.length, removeItemSpy.mock.calls.length]).toEqual([0, 0])
	expect(result.current.isDismissed).toBe(false)
})

test('a close stored in another tab closes the notice here, and its removal there shows it again', () => {
	const noticeId = unusedNoticeId()
	const storageKey = storageKeyOf(USER_ID, noticeId)
	const { result } = renderHook(() => useNoticeDismissal(USER_ID, noticeId))

	act(() => {
		seedDismissal(USER_ID, noticeId)
		window.dispatchEvent(new StorageEvent('storage', { key: storageKey }))
	})
	expect(result.current.isDismissed).toBe(true)

	act(() => {
		window.localStorage.removeItem(storageKey)
		window.dispatchEvent(new StorageEvent('storage', { key: storageKey }))
	})
	expect(result.current.isDismissed).toBe(false)
})

test('a close made by one part closes the notice for every part that reads it', () => {
	const noticeId = unusedNoticeId()
	const closingHook = renderHook(() => useNoticeDismissal(USER_ID, noticeId))
	const readingHook = renderHook(() => useNoticeDismissal(USER_ID, noticeId))

	act(() => closingHook.result.current.dismiss())

	expect(readingHook.result.current.isDismissed).toBe(true)
})

test('stops listening for closes once it leaves the page', () => {
	const addListenerSpy = vi.spyOn(window, 'addEventListener')
	const removeListenerSpy = vi.spyOn(window, 'removeEventListener')
	const noticeId = unusedNoticeId()
	const { unmount } = renderHook(() => useNoticeDismissal(USER_ID, noticeId))
	const listener = addListenerSpy.mock.calls.find(([type]) => type === 'storage')?.[1]

	unmount()

	expect(listener).toBeDefined()
	expect(removeListenerSpy).toHaveBeenCalledWith('storage', listener)
})

test('hands out the same dismiss and clearDismissal while the user and the notice stay the same', () => {
	const noticeId = unusedNoticeId()
	const { result, rerender } = renderHook(() => useNoticeDismissal(USER_ID, noticeId))
	const { dismiss, clearDismissal } = result.current

	rerender()

	expect([result.current.dismiss === dismiss, result.current.clearDismissal === clearDismissal]).toEqual([true, true])
})
