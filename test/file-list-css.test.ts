// SPDX-License-Identifier: Apache-2.0

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import { blocksOf, ruleOf, unlayered } from './css-rules.js'

/** The media query the tile grows at, the one godmin writes for Jetpack's medium break plus one pixel. */
const ABOVE_MEDIUM_QUERY = '@media (width > 782px)'

/** The stylesheet of design tokens the installed design system ships, with the pixels of each size token. */
const tokenSheet = readFileSync(createRequire(import.meta.url).resolve('@wordpress/theme/design-tokens.css'), 'utf8')

/** The FileRowList section of the screens page, its spaces made single, empty when the page has none. */
const fileRowListSection = (
	readFileSync(resolve(import.meta.dirname, '../docs/screens.md'), 'utf8')
		.split('\n## ')
		.find((section) => section.startsWith('FileRowList\n')) ?? ''
).replace(/\s+/g, ' ')

/** The rules of the file list and its rows, each by the selector that opens it. */
const FILE_ROW_SELECTORS = [
	'.godmin-file-list',
	'.godmin-file-row',
	'.godmin-file-row__summary',
	'.godmin-file-row__tile',
	'.godmin-file-row__icon',
	'.godmin-file-row__text',
	'.godmin-file-row__reason',
	'.godmin-file-row__actions',
	'.godmin-file-row__actions:empty',
	'.godmin-file-row__download',
]

/** Returns the one block above 782px that grows the tile of a file row. */
function tileGrowthBlock(): string {
	const growthBlocks = blocksOf(ABOVE_MEDIUM_QUERY).filter((body) => body.includes('.godmin-file-row__tile {'))

	expect(growthBlocks, 'one block grows the tile above 782px').toHaveLength(1)

	return growthBlocks[0]
}

/** Returns the inline size a rule sets, as written. */
function inlineSizeOf(rule: string): string {
	return /(?:^|\s)inline-size:\s*([^;]+);/.exec(rule)?.[1] ?? 'no inline size'
}

/** Returns the design token a size reads, such as --wpds-dimension-size-md. */
function designTokenOf(size: string): string {
	return /^var\((--wpds-[\w-]+)\)$/.exec(size)?.[1] ?? `no design token in ${size}`
}

/** Returns the pixels a size comes to, such as 32px for var(--wpds-dimension-size-md). */
function sizeInPixels(size: string): string {
	return size.endsWith('px')
		? size
		: (new RegExp(`${designTokenOf(size)}:\\s*(\\d+px);`).exec(tokenSheet)?.[1] ?? `no pixels for ${size}`)
}

test('stacks the rows of a file list 12px apart with no markers, margin or padding', () => {
	const list = ruleOf('.godmin-file-list')

	expect(list).toMatch(/display:\s*flex;/)
	expect(list).toMatch(/flex-direction:\s*column;/)
	expect(list).toMatch(/gap:\s*var\(--wpds-dimension-gap-md\);/)
	expect(list).toMatch(/margin:\s*0;/)
	expect(list).toMatch(/padding:\s*0;/)
	expect(list).toMatch(/list-style:\s*none;/)
})

test('sets the summary and the controls of a row at its two ends, 12px apart', () => {
	const row = ruleOf('.godmin-file-row')

	expect(row).toMatch(/display:\s*flex;/)
	expect(row).toMatch(/justify-content:\s*space-between;/)
	expect(row).toMatch(/gap:\s*var\(--wpds-dimension-gap-md\);/)
})

test('lets the summary and the name column narrow below their longest word, and wraps the name anywhere', () => {
	const summary = ruleOf('.godmin-file-row__summary')
	const text = ruleOf('.godmin-file-row__text')

	expect(summary).toMatch(/display:\s*flex;/)
	expect(summary).toMatch(/gap:\s*var\(--wpds-dimension-gap-md\);/)
	expect(summary).toMatch(/min-inline-size:\s*0;/)
	expect(text).toMatch(/min-inline-size:\s*0;/)
	expect(text).toMatch(/overflow-wrap:\s*anywhere;/)
})

test('draws a 32px round tile 8px down on the weak neutral surface, its icon 18px, at every width', () => {
	const tile = ruleOf('.godmin-file-row__tile')
	const icon = ruleOf('.godmin-file-row__icon')

	expect(tile).toMatch(/flex:\s*none;/)
	expect(tile).toMatch(/inline-size:\s*var\(--wpds-dimension-size-md\);/)
	expect(tile).toMatch(/block-size:\s*var\(--wpds-dimension-size-md\);/)
	expect(tile).toMatch(/margin-block-start:\s*var\(--wpds-dimension-gap-sm\);/)
	expect(tile).toMatch(/border-radius:\s*50%;/)
	expect(tile).toMatch(/background:\s*var\(--wpds-color-background-surface-neutral-weak\);/)
	expect(icon).toMatch(/inline-size:\s*18px;/)
	expect(icon).toMatch(/block-size:\s*18px;/)
})

test(
	'grows the tile to 40px with a 24px icon and no offset only above 782px, the width Jetpack Forms grows it at',
	() => {
		const block = tileGrowthBlock()
		const tile = ruleOf('.godmin-file-row__tile', block)
		const icon = ruleOf('.godmin-file-row__icon', block)

		expect(tile).toMatch(/inline-size:\s*var\(--wpds-dimension-size-lg\);/)
		expect(tile).toMatch(/block-size:\s*var\(--wpds-dimension-size-lg\);/)
		expect(tile).toMatch(/margin-block-start:\s*0;/)
		expect(icon).toMatch(/inline-size:\s*var\(--wpds-dimension-size-sm\);/)
		expect(icon).toMatch(/block-size:\s*var\(--wpds-dimension-size-sm\);/)
		expect(
			blocksOf('@media (max-width: 781px)').some((body) => body.includes('godmin-file-row')),
			'no narrow block sizes the tile',
		).toBe(false)
	},
)

test('keeps the controls at their full width, 4px apart, and hides a box with none', () => {
	const actions = ruleOf('.godmin-file-row__actions')

	expect(actions).toMatch(/display:\s*flex;/)
	expect(actions).toMatch(/flex:\s*none;/)
	expect(actions).toMatch(/gap:\s*var\(--wpds-dimension-gap-xs\);/)
	expect(ruleOf('.godmin-file-row__actions:empty')).toMatch(/display:\s*none;/)
})

test("draws the Download link square with the three properties WPDS's icon-only link sets", () => {
	const download = ruleOf('.godmin-file-row__download')

	expect(download).toMatch(/--wp-ui-button-aspect-ratio:\s*1;/)
	expect(download).toMatch(/--wp-ui-button-padding-inline:\s*0px;/)
	expect(download).toMatch(/--wp-ui-button-min-width:\s*unset;/)
})

test('writes the reason in the emphasis weight and the muted text colour', () => {
	const reason = ruleOf('.godmin-file-row__reason')

	expect(reason).toMatch(/margin:\s*0;/)
	expect(reason).toMatch(/font-weight:\s*var\(--wpds-typography-font-weight-emphasis\);/)
	expect(reason).toMatch(/color:\s*var\(--wpds-color-foreground-content-neutral-weak\);/)
})

test('sets every file row rule inside the godmin layer', () => {
	const growthBlock = tileGrowthBlock()

	for (const selector of FILE_ROW_SELECTORS) {
		expect(unlayered(selector), selector).toBe(false)
	}
	expect(blocksOf('@layer godmin').some((layer) => layer.includes(growthBlock))).toBe(true)
})

test('the screens page gives the tile sizes, the icon sizes and the 783px width as the stylesheet sets them', () => {
	const growthBlock = tileGrowthBlock()
	const [smallTileSize, largeTileSize] = [
		ruleOf('.godmin-file-row__tile'),
		ruleOf('.godmin-file-row__tile', growthBlock),
	].map(inlineSizeOf)
	const [smallIconSize, largeIconSize] = [
		ruleOf('.godmin-file-row__icon'),
		ruleOf('.godmin-file-row__icon', growthBlock),
	].map(inlineSizeOf)
	const mediumBreak = Number(/(\d+)px/.exec(ABOVE_MEDIUM_QUERY)?.[1])
	const phrases = [
		`The tile is ${sizeInPixels(smallTileSize)} (\`${designTokenOf(smallTileSize)}\`)`,
		`${sizeInPixels(smallIconSize)} icon`,
		`up to ${mediumBreak}px wide`,
		`From ${mediumBreak + 1}px it is ${sizeInPixels(largeTileSize)} (\`${designTokenOf(largeTileSize)}\`)`,
		`${sizeInPixels(largeIconSize)} icon`,
	]

	expect(phrases.filter((phrase) => !fileRowListSection.includes(phrase))).toEqual([])
})
