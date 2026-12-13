// SPDX-License-Identifier: Apache-2.0

import { expect, test } from 'vitest'

import { ruleOf, unlayered } from './css-rules.js'

/** The row of a more items separator. */
const SEPARATOR = '.godmin-more-items-separator'

/** The selector list of the two rules the row draws beside its button. */
const RULES = `${SEPARATOR}::before,\n\t${SEPARATOR}::after`

test('draws each rule as an empty box that takes an equal share of the free room, as WordPress does', () => {
	const rules = ruleOf(RULES)

	expect(rules).toMatch(/content:\s*'';/)
	expect(rules).toMatch(/flex:\s*1;/)
})

test('draws each rule 1px tall in the stroke colour of a line between parts', () => {
	const rules = ruleOf(RULES)

	expect(rules).toMatch(/block-size:\s*var\(--wpds-border-width-xs\);/)
	expect(rules).toMatch(/background-color:\s*var\(--wpds-color-stroke-surface-neutral\);/)
})

test('keeps the rules of a more items separator inside the godmin layer', () => {
	expect(unlayered(RULES)).toBe(false)
})
