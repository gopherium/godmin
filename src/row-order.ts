// SPDX-License-Identifier: Apache-2.0

import { speak } from '@wordpress/a11y'
import { useEvent } from '@wordpress/compose'
import { isShallowEqualArrays } from '@wordpress/is-shallow-equal'
import { useRef, useState } from 'react'
import type { RefObject } from 'react'

import { arrayMove } from './array-move.js'
import { runEach } from './bulk.js'

/** A row with a string `id`, which the hook reads when no `getItemId` is given. */
type RowWithId = { id: string }

/** What `useRowOrder` needs, `getItemId` optional when each row has a string `id`. */
export type RowOrderOptions<T> = {
	/** Saves the row ids in a new order, failing when it rejects, throws or answers with an error. */
	saveOrder: (ids: string[]) => Promise<unknown>
	/** Runs once the last save worked and the rows show the order it saved. */
	onSuccess: () => void | Promise<void>
	/** Runs with the error of a failed save, once the rows are back in the order before it. */
	onError: (error: unknown) => void | Promise<void>
	/** The words a screen reader hears politely once the last save worked, none when left out. */
	successMessage?: string
} & (T extends RowWithId ? { getItemId?: (item: T) => string } : { getItemId: (item: T) => string })

/** The rows in the order to show and the move that changes it. */
export interface RowOrder<T> {
	/** The rows in the order to show. */
	rows: readonly T[]
	/** Moves the row an id names by an offset at once and saves the new order, ignoring a move that changes nothing. */
	move: (id: string, offset: number) => void
}

/** The functions a save calls once its answer lands, each one reading the last commit. */
interface SaveFunctions {
	/** Saves the row ids in a new order. */
	saveOrder: (ids: string[]) => Promise<unknown>
	/** Runs once the last save worked. */
	onSuccess: () => void | Promise<void>
	/** Runs with the error of a failed save. */
	onError: (error: unknown) => void | Promise<void>
	/** Returns the ids of the latest rows in the order the last move asked for. */
	idsInRequestedOrder: () => string[]
	/** Sets the ids in the order the reader set, or null for the order handed in. */
	setLocalOrder: (order: string[] | null) => void
	/** Sets whether a save is on its way. */
	setIsSaving: (isSaving: boolean) => void
}

/**
 * Returns the id of a row that has a string `id`.
 * @param row - The row.
 * @returns Its id.
 */
function defaultGetItemId(row: RowWithId): string {
	return row.id
}

/**
 * Returns the rows in a local order, rows the order does not name last.
 * @param rows - The rows in the order handed in.
 * @param localOrder - The ids in the order the reader set, or null for the order handed in.
 * @param getItemId - Returns the id of a row.
 * @returns The rows to show.
 */
function rowsInOrder<T>(
	rows: readonly T[],
	localOrder: readonly string[] | null,
	getItemId: (item: T) => string,
): readonly T[] {
	if (localOrder === null) {
		return rows
	}
	const indexInOrder = (row: T) => localOrder.indexOf(getItemId(row))
	const rowsInLocalOrder = rows
		.filter((row) => indexInOrder(row) >= 0)
		.sort((firstRow, secondRow) => indexInOrder(firstRow) - indexInOrder(secondRow))
	return [...rowsInLocalOrder, ...rows.filter((row) => indexInOrder(row) < 0)]
}

/**
 * Returns the ids in a new order with one id moved by an offset, or null when the move changes nothing.
 * @param ids - The ids in their order.
 * @param id - The id to move.
 * @param offset - How many places to move it, toward the start when below zero.
 * @returns The new order, or null for a move by no places, of an id the order does not hold or past either end.
 */
function orderAfterMove(ids: readonly string[], id: string, offset: number): string[] | null {
	const fromIndex = ids.indexOf(id)
	if (offset === 0 || fromIndex < 0) {
		return null
	}
	const toIndex = fromIndex + offset
	return toIndex >= 0 && toIndex < ids.length ? arrayMove(ids, fromIndex, toIndex) : null
}

/**
 * Saves an order and then the last order a move asked for when it differs, putting back the fallback when one fails.
 * @param ids - The ids to save, in order.
 * @param fallbackOrder - The order to show again when this save fails, null for the order handed in.
 * @param isSavingRef - Whether a save is on its way.
 * @param saveFunctions - The functions this save calls.
 * @returns Nothing, once the last save and its callback ended.
 */
async function saveOneAtATime(
	ids: string[],
	fallbackOrder: string[] | null,
	isSavingRef: RefObject<boolean>,
	saveFunctions: SaveFunctions,
): Promise<void> {
	isSavingRef.current = true
	saveFunctions.setIsSaving(true)
	const [failure] = (await runEach([ids], saveFunctions.saveOrder)).failures
	const requestedIds = saveFunctions.idsInRequestedOrder()
	if (failure === undefined && !isShallowEqualArrays(requestedIds, ids)) {
		return saveOneAtATime(requestedIds, ids, isSavingRef, saveFunctions)
	}
	isSavingRef.current = false
	saveFunctions.setIsSaving(false)
	if (failure === undefined) {
		return saveFunctions.onSuccess()
	}
	saveFunctions.setLocalOrder(fallbackOrder)
	return saveFunctions.onError(failure.error)
}

/**
 * Returns the rows in the order to show and the move that shows a new order at once and saves one order at a time.
 * @param rows - The rows in the order the server holds, a new array after each read.
 * @param options - How to read a row's id, save an order, answer a save and speak a save that worked.
 * @returns The rows and the move.
 */
export function useRowOrder<T>(rows: readonly T[], options: RowOrderOptions<T>): RowOrder<T> {
	const getItemId = (options.getItemId ?? defaultGetItemId) as (item: T) => string
	const [localOrder, setLocalOrder] = useState<string[] | null>(null)
	const [isSaving, setIsSaving] = useState(false)
	const [previousRows, setPreviousRows] = useState(rows)
	if (previousRows !== rows) {
		setPreviousRows(rows)
		if (!isSaving) {
			setLocalOrder(null)
		}
	}
	const rowsToShow = rowsInOrder(rows, localOrder, getItemId)
	const idsToShow = rowsToShow.map((row) => getItemId(row))
	const isSavingRef = useRef(false)
	const requestedOrderRef = useRef<string[]>([])
	const saveOrder = useEvent(options.saveOrder)
	const onSuccess = useEvent(() => {
		if (options.successMessage !== undefined) {
			speak(options.successMessage)
		}
		return options.onSuccess()
	})
	const onError = useEvent(options.onError)
	const idsInRequestedOrder = useEvent(() =>
		rowsInOrder(rows, requestedOrderRef.current, getItemId).map((row) => getItemId(row)),
	)
	const move = (id: string, offset: number) => {
		const nextOrder = orderAfterMove(isSavingRef.current ? idsInRequestedOrder() : idsToShow, id, offset)
		if (nextOrder === null) {
			return
		}
		requestedOrderRef.current = nextOrder
		setLocalOrder(nextOrder)
		if (!isSavingRef.current) {
			const saveFunctions = { saveOrder, onSuccess, onError, idsInRequestedOrder, setLocalOrder, setIsSaving }
			void saveOneAtATime(nextOrder, localOrder, isSavingRef, saveFunctions)
		}
	}
	return { rows: rowsToShow, move }
}
