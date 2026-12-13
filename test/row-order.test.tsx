// SPDX-License-Identifier: Apache-2.0

import { act, renderHook } from '@testing-library/react'
import { speak } from '@wordpress/a11y'
import { beforeEach, expect, expectTypeOf, test, vi } from 'vitest'

import { useRowOrder } from '../src/row-order.js'
import type { RowOrderOptions } from '../src/row-order.js'
import { getAnnouncement, installTestEnvironment } from '../src/testing.js'

vi.mock('@wordpress/a11y', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@wordpress/a11y')>()
	return { ...actual, speak: vi.fn(actual.speak) }
})

installTestEnvironment()
beforeEach(() => {
	vi.mocked(speak).mockClear()
})

/** A field of a form, saved under its string id. */
interface Field {
	/** The id the field is saved under. */
	id: string
	/** The words the field shows. */
	label: string
}

/** A field of a form, saved under its key, with no id. */
interface FieldWithKey {
	/** The key the field is saved under. */
	key: string
	/** The words the field shows. */
	label: string
}

/** The name field. */
const NAME_FIELD: Field = { id: 'name', label: 'Name' }

/** The phone field. */
const PHONE_FIELD: Field = { id: 'phone', label: 'Phone' }

/** The email field. */
const EMAIL_FIELD: Field = { id: 'email', label: 'Email' }

/** The website field. */
const WEBSITE_FIELD: Field = { id: 'website', label: 'Website' }

/** Two fields saved under their keys. */
const FIELDS_WITH_KEYS: FieldWithKey[] = [
	{ key: 'name', label: 'Name' },
	{ key: 'phone', label: 'Phone' },
]

/** The error a failed save rejects with. */
const SAVE_ERROR = new Error('The server rejected the order.')

/** The words the app hands the hook for a screen reader to hear once the order saved. */
const ORDER_SUCCESS_MESSAGE = 'The order was saved.'

/** A save for each way a call counts as failed, by how it fails. */
const FAILING_SAVES: [string, (ids: string[]) => Promise<unknown>][] = [
	['rejects', async () => Promise.reject(SAVE_ERROR)],
	[
		'throws at once',
		() => {
			throw SAVE_ERROR
		},
	],
	['answers with an error', async () => ({ error: SAVE_ERROR })],
]

/**
 * Runs an action inside act, then waits until the save answers it set off land.
 * @param action - The action, such as answering a save or moving a row.
 * @returns Nothing, once the answers landed.
 */
async function settle(action: () => void): Promise<void> {
	await act(async () => {
		action()
		await new Promise((resolve) => setTimeout(resolve, 0))
	})
}

/**
 * Returns a saveOrder spy whose saves the test resolves or rejects by hand, in the order they were made.
 * @returns The spy, what resolves or rejects each save in the order of its calls, and that same step run inside act.
 */
function manualSaveOrder() {
	const pendingSaves: { resolve: (answer?: unknown) => void; reject: (error: unknown) => void }[] = []
	const saveOrder = vi.fn(
		async (_ids: string[]) =>
			new Promise<unknown>((resolve, reject) => {
				pendingSaves.push({ resolve, reject })
			}),
	)
	return {
		saveOrder,
		pendingSaves,
		resolveSave: async (saveIndex: number, answer?: unknown) => settle(() => pendingSaves[saveIndex]?.resolve(answer)),
		rejectSave: async (saveIndex: number, error: unknown) => settle(() => pendingSaves[saveIndex]?.reject(error)),
	}
}

/**
 * Renders the hook over the rows with a manual saveOrder and spies for its answers.
 * @param initialRows - The rows the server holds at first.
 * @param optionOverrides - Options set on top of the manual save and the spies, none by default.
 * @returns The hook result, a way to hand in other rows, the save controls and the answer spies.
 */
function renderRowOrder(initialRows: readonly Field[], optionOverrides: Partial<RowOrderOptions<Field>> = {}) {
	const saveControls = manualSaveOrder()
	const onSuccess = vi.fn()
	const onError = vi.fn()
	const hook = renderHook(
		({ rows }) => useRowOrder(rows, { saveOrder: saveControls.saveOrder, onSuccess, onError, ...optionOverrides }),
		{ initialProps: { rows: initialRows } },
	)
	return { ...hook, ...saveControls, onSuccess, onError }
}

/**
 * Returns the ids of rows in their order.
 * @param rows - The rows.
 * @returns Their ids.
 */
function idsOf(rows: readonly Field[]): string[] {
	return rows.map((row) => row.id)
}

test('shows the rows in the order handed in until a row moves', () => {
	const { result } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])

	expect(idsOf(result.current.rows)).toEqual(['name', 'phone', 'email'])
	act(() => result.current.move('name', 1))
	expect(idsOf(result.current.rows)).toEqual(['phone', 'name', 'email'])
})

test('moves a row at once and saves the ids of every row in the new order', () => {
	const { result, saveOrder } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD, WEBSITE_FIELD])

	act(() => result.current.move('email', -1))

	expect(idsOf(result.current.rows)).toEqual(['name', 'email', 'phone', 'website'])
	expect(saveOrder).toHaveBeenCalledExactlyOnceWith(['name', 'email', 'phone', 'website'])
})

test('moves a row by the whole offset', () => {
	const { result } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD, WEBSITE_FIELD])

	act(() => result.current.move('name', 3))
	expect(idsOf(result.current.rows)).toEqual(['phone', 'email', 'website', 'name'])
	act(() => result.current.move('name', -2))
	expect(idsOf(result.current.rows)).toEqual(['phone', 'name', 'email', 'website'])
})

test('ignores a move past either end, a move by no places and an id no row holds, saving nothing', () => {
	const { result, saveOrder } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])

	act(() => result.current.move('name', -1))
	act(() => result.current.move('email', 1))
	act(() => result.current.move('name', 3))
	act(() => result.current.move('phone', 0))
	act(() => result.current.move('address', 1))

	expect(idsOf(result.current.rows)).toEqual(['name', 'phone', 'email'])
	expect(saveOrder).not.toHaveBeenCalled()
})

test('reads each row id through getItemId when the rows have no id', () => {
	const { saveOrder } = manualSaveOrder()
	const { result } = renderHook(() =>
		useRowOrder(FIELDS_WITH_KEYS, { getItemId: (field) => field.key, saveOrder, onSuccess: vi.fn(), onError: vi.fn() }),
	)

	act(() => result.current.move('phone', -1))

	expect(result.current.rows.map((field) => field.key)).toEqual(['phone', 'name'])
	expect(saveOrder).toHaveBeenCalledExactlyOnceWith(['phone', 'name'])
})

test('saves one order at a time, then the order shown once the save on its way worked', async () => {
	const { result, saveOrder, resolveSave, onSuccess } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])
	act(() => result.current.move('name', 1))
	act(() => result.current.move('name', 1))

	expect(saveOrder).toHaveBeenCalledOnce()
	await resolveSave(0)

	expect(saveOrder).toHaveBeenLastCalledWith(['phone', 'email', 'name'])
	expect(onSuccess).not.toHaveBeenCalled()
	await resolveSave(1)
	expect(onSuccess).toHaveBeenCalledOnce()
	expect(saveOrder).toHaveBeenCalledTimes(2)
})

test('moves a row twice in one handler and saves the order both moves ask for', async () => {
	const { result, saveOrder, resolveSave } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])

	act(() => {
		result.current.move('name', 1)
		result.current.move('name', 1)
	})
	expect(idsOf(result.current.rows)).toEqual(['phone', 'email', 'name'])
	await resolveSave(0)

	expect(saveOrder).toHaveBeenCalledTimes(2)
	expect(saveOrder).toHaveBeenLastCalledWith(['phone', 'email', 'name'])
	expect(idsOf(result.current.rows)).toEqual(['phone', 'email', 'name'])
})

test('saves a move made in the same step as the answer of the save on its way', async () => {
	const { result, saveOrder, pendingSaves, resolveSave, onSuccess } = renderRowOrder([
		NAME_FIELD,
		PHONE_FIELD,
		EMAIL_FIELD,
	])
	act(() => result.current.move('name', 1))

	await settle(() => {
		result.current.move('email', -1)
		pendingSaves[0]?.resolve()
	})

	expect(saveOrder).toHaveBeenCalledTimes(2)
	expect(saveOrder).toHaveBeenLastCalledWith(['phone', 'email', 'name'])
	expect(onSuccess).not.toHaveBeenCalled()
	await resolveSave(1)
	expect(onSuccess).toHaveBeenCalledOnce()
})

test('saves nothing more and runs onSuccess once when the order shown is the one that worked', async () => {
	const { result, saveOrder, resolveSave, onSuccess, onError } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])
	act(() => result.current.move('name', 1))

	await resolveSave(0)

	expect(saveOrder).toHaveBeenCalledOnce()
	expect(onSuccess).toHaveBeenCalledOnce()
	expect(onError).not.toHaveBeenCalled()
	expect(speak).not.toHaveBeenCalled()
	expect(idsOf(result.current.rows)).toEqual(['phone', 'name', 'email'])
})

test('saves the order shown when a move lands while onSuccess runs', async () => {
	const { result, saveOrder, resolveSave, onSuccess } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])
	onSuccess.mockImplementation(async () => new Promise<void>(() => {}))
	act(() => result.current.move('name', 1))
	await resolveSave(0)

	act(() => result.current.move('email', -1))

	expect(onSuccess).toHaveBeenCalledOnce()
	expect(saveOrder).toHaveBeenCalledTimes(2)
	expect(saveOrder).toHaveBeenLastCalledWith(['phone', 'email', 'name'])
})

test('puts back the order handed in and reports the error when the first save fails', async () => {
	const { result, rejectSave, onSuccess, onError } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])
	act(() => result.current.move('name', 1))

	await rejectSave(0, SAVE_ERROR)

	expect(idsOf(result.current.rows)).toEqual(['name', 'phone', 'email'])
	expect(onError).toHaveBeenCalledExactlyOnceWith(SAVE_ERROR)
	expect(onSuccess).not.toHaveBeenCalled()
})

test.each(FAILING_SAVES)('counts a save that %s as failed', async (_failureKind, failingSave) => {
	const { result, onSuccess, onError } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD], {
		saveOrder: failingSave,
	})

	await settle(() => result.current.move('name', 1))

	expect(idsOf(result.current.rows)).toEqual(['name', 'phone', 'email'])
	expect(onError).toHaveBeenCalledExactlyOnceWith(SAVE_ERROR)
	expect(onSuccess).not.toHaveBeenCalled()
})

test('counts an answer whose error is null as a save that worked', async () => {
	const { result, resolveSave, onSuccess, onError } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])
	act(() => result.current.move('name', 1))

	await resolveSave(0, { error: null })

	expect(idsOf(result.current.rows)).toEqual(['phone', 'name', 'email'])
	expect(onSuccess).toHaveBeenCalledOnce()
	expect(onError).not.toHaveBeenCalled()
})

test('drops the moves made while a failed save was on its way', async () => {
	const { result, saveOrder, rejectSave } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])
	act(() => result.current.move('name', 1))
	act(() => result.current.move('name', 1))

	await rejectSave(0, SAVE_ERROR)

	expect(idsOf(result.current.rows)).toEqual(['name', 'phone', 'email'])
	expect(saveOrder).toHaveBeenCalledOnce()
})

test('puts back the order an earlier save stored when the next save fails', async () => {
	const networkError = new TypeError('Failed to fetch')
	const { result, resolveSave, rejectSave, onSuccess, onError } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])
	act(() => result.current.move('name', 1))
	act(() => result.current.move('name', 1))
	await resolveSave(0)

	await rejectSave(1, networkError)

	expect(idsOf(result.current.rows)).toEqual(['phone', 'name', 'email'])
	expect(onError).toHaveBeenCalledExactlyOnceWith(networkError)
	expect(onSuccess).not.toHaveBeenCalled()
})

test('keeps the order the reader set while new rows arrive during a save, new rows last and gone rows left out', () => {
	const { result, rerender } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])
	act(() => result.current.move('email', -2))

	rerender({ rows: [PHONE_FIELD, NAME_FIELD, WEBSITE_FIELD] })

	expect(idsOf(result.current.rows)).toEqual(['name', 'phone', 'website'])
})

test('saves the rows that arrived during a save in the next save of the order shown', async () => {
	const { result, rerender, saveOrder, resolveSave } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])
	act(() => result.current.move('email', -2))
	rerender({ rows: [NAME_FIELD, EMAIL_FIELD, WEBSITE_FIELD] })

	await resolveSave(0)

	expect(saveOrder).toHaveBeenCalledTimes(2)
	expect(saveOrder).toHaveBeenLastCalledWith(['email', 'name', 'website'])
})

test('moves a row that arrived during a save and saves it in the next save', async () => {
	const { result, rerender, saveOrder, resolveSave } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])
	act(() => result.current.move('email', -2))
	rerender({ rows: [NAME_FIELD, EMAIL_FIELD, WEBSITE_FIELD] })

	act(() => result.current.move('website', -1))
	await resolveSave(0)

	expect(idsOf(result.current.rows)).toEqual(['email', 'website', 'name'])
	expect(saveOrder).toHaveBeenLastCalledWith(['email', 'website', 'name'])
})

test('follows the rows handed in again once no save is on its way', async () => {
	const { result, rerender, resolveSave } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])
	act(() => result.current.move('name', 1))
	await resolveSave(0)

	rerender({ rows: [EMAIL_FIELD, NAME_FIELD, PHONE_FIELD] })

	expect(idsOf(result.current.rows)).toEqual(['email', 'name', 'phone'])
})

test('saves again on the next move after a failed save', async () => {
	const { result, saveOrder, rejectSave } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD])
	act(() => result.current.move('name', 1))
	await rejectSave(0, SAVE_ERROR)

	act(() => result.current.move('phone', 1))

	expect(saveOrder).toHaveBeenCalledTimes(2)
	expect(saveOrder).toHaveBeenLastCalledWith(['name', 'email', 'phone'])
})

test('calls the latest saveOrder, onSuccess and onError it was given', async () => {
	const rows = [NAME_FIELD, PHONE_FIELD, EMAIL_FIELD]
	const firstSaveControls = manualSaveOrder()
	const latestSaveControls = manualSaveOrder()
	const firstCallbacks = { onSuccess: vi.fn(), onError: vi.fn() }
	const latestCallbacks = { onSuccess: vi.fn(), onError: vi.fn() }
	const { result, rerender } = renderHook((options: RowOrderOptions<Field>) => useRowOrder(rows, options), {
		initialProps: { saveOrder: firstSaveControls.saveOrder, ...firstCallbacks },
	})
	act(() => result.current.move('name', 1))
	act(() => result.current.move('name', 1))
	rerender({ saveOrder: latestSaveControls.saveOrder, ...latestCallbacks })

	await firstSaveControls.resolveSave(0)
	await latestSaveControls.resolveSave(0)
	act(() => result.current.move('name', -1))
	await latestSaveControls.rejectSave(1, SAVE_ERROR)

	expect(latestSaveControls.saveOrder).toHaveBeenNthCalledWith(1, ['phone', 'email', 'name'])
	expect(latestCallbacks.onSuccess).toHaveBeenCalledOnce()
	expect(latestCallbacks.onError).toHaveBeenCalledExactlyOnceWith(SAVE_ERROR)
	expect(firstSaveControls.saveOrder).toHaveBeenCalledOnce()
	expect(firstCallbacks.onSuccess).not.toHaveBeenCalled()
	expect(firstCallbacks.onError).not.toHaveBeenCalled()
})

test('asks for getItemId only when the rows have no string id', () => {
	expectTypeOf<RowOrderOptions<Field>['getItemId']>().toEqualTypeOf<((item: Field) => string) | undefined>()
	expectTypeOf<RowOrderOptions<FieldWithKey>['getItemId']>().toEqualTypeOf<(item: FieldWithKey) => string>()
})

test('speaks the success message politely once the last save worked', async () => {
	const { result, resolveSave, onSuccess } = renderRowOrder([NAME_FIELD, PHONE_FIELD, EMAIL_FIELD], {
		successMessage: ORDER_SUCCESS_MESSAGE,
	})
	act(() => result.current.move('name', 1))
	act(() => result.current.move('name', 1))

	await resolveSave(0)
	expect(speak).not.toHaveBeenCalled()
	await resolveSave(1)

	expect(speak).toHaveBeenCalledExactlyOnceWith(ORDER_SUCCESS_MESSAGE)
	expect(getAnnouncement('polite').trim()).toBe(ORDER_SUCCESS_MESSAGE)
	expect(vi.mocked(speak).mock.invocationCallOrder[0]).toBeLessThan(onSuccess.mock.invocationCallOrder[0])
})
