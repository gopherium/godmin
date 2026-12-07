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
	/** Returns the ids of the rows on screen. */
	idsOnScreen: () => string[]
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
 * Saves an order, then the order on screen once it worked and differs, or puts back the fallback order once it failed.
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
	const currentIds = saveFunctions.idsOnScreen()
	if (failure === undefined && !isShallowEqualArrays(currentIds, ids)) {
		return saveOneAtATime(currentIds, ids, isSavingRef, saveFunctions)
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
	const saveOrder = useEvent(options.saveOrder)
	const onSuccess = useEvent(() => {
		if (options.successMessage !== undefined) {
			speak(options.successMessage)
		}
		return options.onSuccess()
	})
	const onError = useEvent(options.onError)
	const idsOnScreen = useEvent(() => idsToShow)
	const move = (id: string, offset: number) => {
		const fromIndex = idsToShow.indexOf(id)
		const toIndex = fromIndex + offset
		if (offset === 0 || fromIndex < 0 || toIndex < 0 || toIndex >= idsToShow.length) {
			return
		}
		const nextOrder = arrayMove(idsToShow, fromIndex, toIndex)
		setLocalOrder(nextOrder)
		if (!isSavingRef.current) {
			const saveFunctions = { saveOrder, onSuccess, onError, idsOnScreen, setLocalOrder, setIsSaving }
			void saveOneAtATime(nextOrder, localOrder, isSavingRef, saveFunctions)
		}
	}
	return { rows: rowsToShow, move }
}
