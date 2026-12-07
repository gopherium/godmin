// SPDX-License-Identifier: Apache-2.0

import { expect, test } from 'vitest'

import { arrayMove } from '../src/array-move.js'

/** The ids of four sample fields, in the order they show. */
const FIELD_IDS = ['name', 'phone', 'email', 'website'] as const

test('returns a copy with the item moved from one place to another and leaves the list as it was', () => {
	const idsAfterMove = arrayMove(FIELD_IDS, 1, 2)

	expect(idsAfterMove).toEqual(['name', 'email', 'phone', 'website'])
	expect(idsAfterMove).not.toBe(FIELD_IDS)
	expect(FIELD_IDS).toEqual(['name', 'phone', 'email', 'website'])
})

test('moves an item to the end and to the start', () => {
	expect(arrayMove(FIELD_IDS, 0, 3)).toEqual(['phone', 'email', 'website', 'name'])
	expect(arrayMove(FIELD_IDS, 3, 0)).toEqual(['website', 'name', 'phone', 'email'])
})
