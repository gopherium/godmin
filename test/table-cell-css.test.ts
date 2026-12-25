// SPDX-License-Identifier: Apache-2.0

import { expect, test } from 'vitest'

import { atRuleBodies, blocksOf, ruleOf } from './css-rules.js'
import { base } from './styles.js'

/** The rule every cell of a table shares, and the rule of the body cells of that table alone. */
const CELLS = '.godmin-table th,\n\t.godmin-table td'
const BODY_CELLS = '.godmin-table > tbody > tr > th,\n\t.godmin-table > tbody > tr > td'

/** A rule that sets how a cell of a table or what it holds lines up down its row, with its selector caught. */
const ALIGNMENT_RULE = /([^{}]*godmin-table[^{}]*)\{[^}]*\b(?:vertical-align|align-content)\s*:/g

/** The box inside a body cell that holds what the cell shows. */
const BOX = '.godmin-table__cell'

/** A row of a table in a region under 640px wide, its parts, its first cell and the box of that cell. */
const ITEM = '.godmin-table > tbody > tr:not(.godmin-table__detail)'
const FIRST = `${ITEM} > :first-child`
const FIRST_BOX = `${FIRST} > ${BOX}`

/** The box of the actions cell of a list item, a button in it, and a text button there, one with no aria-label. */
const ACTIONS_BOX = `${ITEM} > .godmin-table__actions > ${BOX}`
const ACTIONS_BUTTON = `${ITEM} > .godmin-table__actions button`
const ACTIONS_TEXT_BUTTON = `${ACTIONS_BUTTON}:not([aria-label])`

/** A value cell of a list item that is not hidden, one that holds a note after its box, that box, and the note. */
const VALUE_CELL = `${ITEM}\n\t\t\t> :not(:first-child, .godmin-table__actions, [hidden])`
const NOTE_CELL = `${VALUE_CELL}:has(> ${BOX}:first-child ~ *)`
const BOX_BEFORE_NOTE = `${VALUE_CELL}\n\t\t\t> ${BOX}:first-child:has(~ *)`
const NOTE = `${VALUE_CELL}\n\t\t\t> ${BOX}:first-child ~ *`

/** Returns the one block of rules that draws the rows of a narrow region as a list. */
function listBlock(): string {
	const found = blocksOf('@container godmin-table (max-width: 639px)').filter((body) => body.includes(`${ITEM} {`))

	expect(found, 'one block draws the rows of a narrow region as a list').toHaveLength(1)

	return found[0]
}

test('keeps the header cells of a table in the middle of their row', () => {
	expect(ruleOf(CELLS)).toMatch(/vertical-align:\s*middle/)
	expect(ruleOf('.godmin-table thead th')).not.toMatch(/vertical-align/)
})

test('sets the body cells of a table at the top of their row, as both WordPress tables do', () => {
	expect(ruleOf(BODY_CELLS)).toMatch(/vertical-align:\s*top/)
})

test('centres what a body cell holds down a box at least a medium control tall, as the DataViews cell does', () => {
	const box = ruleOf(BOX)

	expect(box).toMatch(/min-block-size:\s*var\(--wpds-dimension-size-md\)/)
	expect(box).toMatch(/align-content:\s*center/)
})

test('lines up the cells of a table the same at every width but the first line of a list', () => {
	const bodies = atRuleBodies(['media', 'container']).map((body) => body.replace(/\/\*[\s\S]*?\*\//g, ''))
	const alignmentSelectors = bodies.flatMap((body) => [...body.matchAll(ALIGNMENT_RULE)].map((match) => match[1].trim()))

	expect(bodies.length, 'the collector found no at-rule to inspect').toBeGreaterThan(0)
	expect(alignmentSelectors).toEqual([FIRST_BOX])
})

test('turns every table region into a size container named for the table, so only its rows measure its width', () => {
	expect(ruleOf('\n\t.godmin-table-scroll')).toMatch(/container:\s*godmin-table \/ inline-size;/)
	expect(base, 'a query of a table names its container').not.toMatch(/@container \(/)
})

test('draws a row of a narrow region as a DataViews list item: padded, its parts wrapping with the list gaps', () => {
	const item = ruleOf(ITEM, listBlock())

	expect(item).toMatch(/display:\s*flex/)
	expect(item).toMatch(/flex-wrap:\s*wrap/)
	expect(item).toMatch(/column-gap:\s*var\(--wpds-dimension-gap-md\)/)
	expect(item).not.toMatch(/row-gap/)
	expect(item).toMatch(/padding:\s*var\(--wpds-dimension-padding-lg\) var\(--wpds-dimension-padding-2xl\)/)
	expect(ruleOf(`${ITEM} > *`, listBlock())).toMatch(/margin-block-start:\s*var\(--wpds-dimension-gap-xs\)/)
})

test('tints a list item under the pointer or holding the focus and darkens its values, as the DataViews list', () => {
	const activeItem = `${ITEM}:is(:hover, :has(:focus-visible))`
	const tint = /background:\s*var\(--wpds-color-background-interactive-neutral-weak-active\)/
	const textColour = /color:\s*var\(--wpds-color-foreground-interactive-neutral-active\)/

	expect(ruleOf(activeItem, listBlock())).toMatch(tint)
	expect(ruleOf(`${activeItem} > *`, listBlock())).toMatch(textColour)
})

test('sets the values of a list item in the small weak text of the DataViews list, its first cell in body text', () => {
	const values = ruleOf(`${ITEM} > *`, listBlock())
	const first = ruleOf(FIRST, listBlock())

	expect(values).toMatch(/font-size:\s*var\(--wpds-typography-font-size-sm\)/)
	expect(values).toMatch(/color:\s*var\(--wpds-color-foreground-content-neutral-weak\)/)
	expect(values).toMatch(/text-align:\s*start/)
	expect(values).toMatch(/overflow-wrap:\s*anywhere/)
	expect(first).toMatch(/font-size:\s*var\(--wpds-typography-font-size-md\)/)
	expect(first).toMatch(/line-height:\s*var\(--wpds-typography-line-height-md\)/)
	expect(first).toMatch(/color:\s*var\(--wpds-color-foreground-content-neutral\)/)
})

test('puts the first cell and the actions of a list item on its first line, and every other cell after them', () => {
	const block = listBlock()

	expect(ruleOf(FIRST, block)).toMatch(/order:\s*0/)
	expect(ruleOf(`${ITEM} > .godmin-table__actions`, block)).toMatch(/order:\s*1/)
	expect(ruleOf(`${ITEM}::after`, block)).toMatch(/flex-basis:\s*100%/)
	expect(ruleOf(`${ITEM} > *`, block)).toMatch(/order:\s*2/)
})

test('draws the first line of a list item and its buttons a small control tall, as the DataViews list', () => {
	const block = listBlock()
	const firstBoxRule = ruleOf(FIRST_BOX, block)
	const buttonRule = ruleOf(ACTIONS_BUTTON, block)
	const smallControlHeight = /min-block-size:\s*var\(--wpds-dimension-size-sm\)/

	expect(firstBoxRule).toMatch(smallControlHeight)
	expect(firstBoxRule).not.toMatch(/padding-block-start/)
	expect(ruleOf(ACTIONS_BOX, block)).toMatch(smallControlHeight)
	expect(buttonRule).toMatch(/--wp-ui-button-height:\s*var\(--wpds-dimension-size-sm\)/)
	expect(buttonRule).toMatch(/--wp-ui-button-padding-block:\s*0px/)
})

test('gives a text button of a list item the small side padding of WPDS, an icon button keeping its own', () => {
	const block = listBlock()
	const smallSidePadding = /--wp-ui-button-padding-inline:\s*var\(--wpds-dimension-padding-sm\)/

	expect(ruleOf(ACTIONS_TEXT_BUTTON, block)).toMatch(smallSidePadding)
	expect(ruleOf(ACTIONS_BUTTON, block)).not.toMatch(/--wp-ui-button-padding-inline/)
})

test(
	'lets a note after the box of a list value take a line of its own after the values, its cell as wide as the box',
	() => {
		const block = listBlock()
		const box = ruleOf(BOX_BEFORE_NOTE, block)
		const note = ruleOf(NOTE, block)
		const gap = /margin-block-start:\s*var\(--wpds-dimension-gap-xs\)/

		expect(ruleOf(NOTE_CELL, block)).toMatch(/display:\s*contents/)
		expect(box).toMatch(/order:\s*2/)
		expect(box).toMatch(/max-inline-size:\s*100%/)
		expect(box).toMatch(gap)
		expect(note).toMatch(/flex-basis:\s*100%/)
		expect(note).toMatch(/order:\s*3/)
		expect(note).toMatch(gap)
	},
)

test('hides the column headers of a list from sight alone, so screen readers still name each value', () => {
	const head = ruleOf('.godmin-table > thead', listBlock())

	expect(head).toMatch(/clip-path:\s*inset\(50%\)/)
	expect(head).not.toMatch(/display:\s*none/)
})
