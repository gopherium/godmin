// SPDX-License-Identifier: Apache-2.0

import { render } from '@testing-library/react'
import { expect, test } from 'vitest'

import { AdminRoot } from '../../src/admin-root.js'
import { MoreItemsSeparator } from '../../src/more-items-separator.js'
import { find, middleAcross } from '../../stories/measure.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** How far apart two positions may sit, in pixels. */
const TOLERANCE_PX = 0.5

/** The width of a column too narrow for the long label on one line, in pixels. */
const NARROW_WIDTH = 120

/** The label of the button that fits on one line of a wide column. */
const SHORT_LABEL = '2 older messages'

/** The label of the button that takes more than one line of a narrow column. */
const LONG_LABEL = '12 older messages from the sales desk'

/**
 * Renders a separator in a column of a width, and a probe painted with a token beside it.
 * @param width - The width of the column, in pixels.
 * @param label - The label of the button.
 * @param token - The custom property the probe paints its background with.
 */
async function drawSeparator(width: number, label: string, token: string) {
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<div style={{ inlineSize: width }}>
				<MoreItemsSeparator onClick={() => {}}>{label}</MoreItemsSeparator>
			</div>
			<div data-probe="" style={{ backgroundColor: `var(${token})` }} />
		</AdminRoot>,
	)
	await document.fonts.ready
}

/**
 * Returns the computed style of one rule of the separator.
 * @param side - The pseudo element that draws the rule.
 * @returns The computed style of that pseudo element.
 */
function ruleStyleOf(side: '::before' | '::after'): CSSStyleDeclaration {
	return getComputedStyle(find('.godmin-more-items-separator'), side)
}

/**
 * Returns the colour the probe paints with its token.
 * @returns The computed background colour of the probe.
 */
function probeColour(): string {
	return getComputedStyle(find('[data-probe]')).backgroundColor
}

test.each(['::before', '::after'] as const)(
	'draws the %s rule 1px tall in the stroke colour of a line between parts',
	async (side) => {
		await drawSeparator(600, SHORT_LABEL, '--wpds-color-stroke-surface-neutral')

		expect(ruleStyleOf(side).height).toBe('1px')
		expect(ruleStyleOf(side).backgroundColor).toBe(probeColour())
	},
)

test('sets the button in the middle of the row, the two rules sharing the room beside it', async () => {
	await drawSeparator(600, SHORT_LABEL, '--wpds-color-stroke-surface-neutral')
	const row = find('.godmin-more-items-separator').getBoundingClientRect()
	const button = find('.godmin-more-items-separator button').getBoundingClientRect()
	const beforeWidth = parseFloat(ruleStyleOf('::before').width)
	const afterWidth = parseFloat(ruleStyleOf('::after').width)

	expect(Math.abs(middleAcross(button) - middleAcross(row))).toBeLessThanOrEqual(TOLERANCE_PX)
	expect(Math.abs(beforeWidth - afterWidth)).toBeLessThanOrEqual(TOLERANCE_PX)
	expect(Math.abs(beforeWidth + button.width + afterWidth - row.width)).toBeLessThanOrEqual(TOLERANCE_PX)
})

test('draws the button 32px tall with 13px text at weight 600 in the brand colour on no fill', async () => {
	await drawSeparator(600, SHORT_LABEL, '--wpds-color-foreground-interactive-brand')
	const button = find('.godmin-more-items-separator button')
	const style = getComputedStyle(button)

	expect(button.getBoundingClientRect().height).toBe(32)
	expect(style.fontSize).toBe('13px')
	expect(style.fontWeight).toBe('600')
	expect(style.color).toBe(probeColour())
	expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)')
})

test('keeps a long label inside a narrow column', async () => {
	await drawSeparator(NARROW_WIDTH, LONG_LABEL, '--wpds-color-stroke-surface-neutral')
	const row = find('.godmin-more-items-separator')
	const button = find('.godmin-more-items-separator button').getBoundingClientRect()

	expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth)
	expect(button.right).toBeLessThanOrEqual(row.getBoundingClientRect().right + TOLERANCE_PX)
})
