// SPDX-License-Identifier: Apache-2.0

/**
 * Returns a copy of a list with the item at one place moved to another.
 * @param list - The list to move within.
 * @param from - The place of the item to move.
 * @param to - The place the item ends at.
 * @returns The reordered copy.
 */
export function arrayMove<T>(list: readonly T[], from: number, to: number): T[] {
	const copy = [...list]
	const [item] = copy.splice(from, 1) as [T]
	copy.splice(to, 0, item)
	return copy
}
