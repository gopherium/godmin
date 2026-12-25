// SPDX-License-Identifier: Apache-2.0

import { expect, test } from 'vitest'

import { EDGE_BREAKPOINT } from '../src/breakpoints.js'
import { blockOf, tokensOf } from './css-rules.js'
import { base, components, dataviews, installedFile } from './styles.js'

/** The installed DataViews module that draws the table, its rows, its checkbox cells and its actions. */
const tableModule = installedFile('@wordpress/dataviews/build-module/components/dataviews-layouts/table/index.mjs')

/** The cells DataViews draws before every row, and after a row with no actions, to keep its gutter. */
const gutterCellsSelector = '.dataviews-view-table tr::before, .dataviews-view-table:not(.has-actions) tr::after'

/** The installed DataViews module that draws the title, the media and the description of a row. */
const primaryModule = installedFile(
	'@wordpress/dataviews/build-module/components/dataviews-layouts/table/column-primary.mjs',
)

/**
 * Returns the declarations of the first rule a selector list opens in a stylesheet.
 * @param css - The stylesheet source to search.
 * @param selector - The exact selector list the rule starts with.
 * @returns The text between the rule's braces.
 */
function ruleIn(css: string, selector: string): string {
	const start = css.indexOf(`${selector} {`)

	expect(start, `the stylesheet has no ${selector} rule`).toBeGreaterThan(-1)

	return css.slice(start + selector.length + 2, css.indexOf('}', start))
}

/** Returns the declarations of every rule a selector list opens in a stylesheet, joined in source order. */
function rulesIn(css: string, selector: string): string {
	const opener = `${selector} {`
	const bodies: string[] = []
	for (let at = css.indexOf(opener); at > -1; at = css.indexOf(opener, at + 1)) {
		bodies.push(css.slice(at + opener.length, css.indexOf('}', at)))
	}

	expect(bodies, `the stylesheet has no ${selector} rule`).not.toEqual([])

	return bodies.join('\n')
}

/** Returns the declarations of a stylesheet that read the WordPress admin colour with no colour token before it. */
function adminColorDeclarationsWithoutColorToken(css: string): string[] {
	const adminColorDeclarations = css.match(/[\w-]+:[^;{}]*var\(--wp-admin-theme-color[,)][^;{}]*/g) ?? []
	return adminColorDeclarations.filter((declaration) => !/--wpds-color-.*--wp-admin-theme-color/.test(declaration))
}

test('sets the background variable DataViews paints its list with', () => {
	expect(ruleIn(dataviews, '.dataviews-wrapper,\n.dataviews-picker-wrapper')).toMatch(
		/background-color:\s*var\(--wp-dataviews-color-background,/,
	)
	expect(ruleIn(base, '.godmin-layout__canvas')).toMatch(/--wp-dataviews-color-background:/)
})

test('bleeds a list by the 24px gutter DataViews pads its toolbar, table and footer with', () => {
	const gutterPattern = /var\(--wpds-dimension-padding-2xl, 24px\)/

	expect(ruleIn(dataviews, '.dataviews__view-actions,\n.dataviews-filters__container')).toMatch(gutterPattern)
	expect(ruleIn(dataviews, '.dataviews-footer')).toMatch(gutterPattern)
	expect(ruleIn(dataviews, gutterCellsSelector)).toMatch(gutterPattern)
	expect(ruleIn(base, '.godmin-layout__canvas')).toMatch(/--godmin-canvas-gutter:\s*24px/)
})

test('leaves the title field link to DataViews, which draws it with no underline at rest', () => {
	expect(ruleIn(dataviews, '.dataviews-title-field a')).toMatch(/text-decoration:\s*none/)
})

/** Each rule godmin copies from a DataViews title a reader can click: its state there, its state here, a property. */
const TITLE_RULES = [
	['', '', 'color'],
	[':hover', ':hover', 'color'],
	[':focus', ':focus-visible', 'outline'],
	[':focus', ':focus-visible', 'outline-offset'],
	[':focus', ':focus-visible', 'border-radius'],
]

test.each(['.godmin-table__title a', '.godmin-table__toggle'])(
	'draws %s with the tokens the installed DataViews names for a title a reader can click',
	(godminSelector) => {
		for (const [dataviewsState, godminState, property] of TITLE_RULES) {
			const dataviewsRule = ruleIn(dataviews, `.dataviews-title-field--clickable${dataviewsState}`)
			const dataviewsTokens = tokensOf(dataviewsRule, property)

			expect(dataviewsTokens, `DataViews names no token for the ${property}`).not.toEqual([])
			expect(tokensOf(ruleIn(base, `${godminSelector}${godminState}`), property), property).toEqual(dataviewsTokens)
		}
	},
)

test('leaves the loading look of a list to DataViews', () => {
	expect(base).not.toMatch(/\.is-refreshing|\.dataviews-loading|\.dataviews-no-results/)
})

test('names only DataViews classes the installed table modules draw, the title class only inside a cell', () => {
	const frozen = blockOf(`@media (width > ${EDGE_BREAKPOINT}px)`)
	const named = new Set([...frozen.matchAll(/\.((?:dataviews-|has-|is-)[\w-]+)/g)].map((found) => found[1]))
	const drawn = (name: string) => new RegExp(`["\\s]${name}["\\s]`).test(`${tableModule}${primaryModule}`)
	const row = tableModule.slice(tableModule.indexOf('function TableRow('), tableModule.indexOf('function ViewTable('))
	const checkboxCell = row.search(/jsx\("td", \{\s*className: "dataviews-view-table__checkbox-column"/)
	const titleCell = row.search(/jsx\("td", \{ children: \/\* @__PURE__ \*\/ jsx\(\s*ColumnPrimary/)

	expect(named).toContain('dataviews-title-field')
	expect([...named].filter((name) => !drawn(name))).toEqual([])
	expect(primaryModule).toMatch(/className: "dataviews-view-table__cell-content-wrapper dataviews-title-field"/)
	expect(tableModule).not.toMatch(/dataviews-title-field/)
	expect(tableModule.match(/jsx\(\s*ColumnPrimary/g)).toHaveLength(1)
	expect(checkboxCell).toBeGreaterThan(-1)
	expect(titleCell).toBeGreaterThan(checkboxCell)
	expect(row.slice(checkboxCell + 1, titleCell)).not.toMatch(/jsx\("td"/)
})

test('leaves the actions column to DataViews, which pins it at the end and draws its own 1px line', () => {
	const actionsCellSelector = (pseudoElement: string) =>
		`.dataviews-view-table td.dataviews-view-table__actions-column${pseudoElement},\n` +
		`.dataviews-view-table th.dataviews-view-table__actions-column${pseudoElement}`
	const actionsCellRule = ruleIn(dataviews, actionsCellSelector(''))
	const actionsLineRule = ruleIn(dataviews, actionsCellSelector('::after'))
	const actionsEdgeRuleWithColumnsAfter = ruleIn(
		dataviews,
		'.dataviews-view-table.has-columns-after .dataviews-view-table__actions-column::before, ' +
			'.dataviews-view-table.has-columns-after .dataviews-view-table__actions-column::after',
	)

	expect(base).not.toMatch(/__actions-column/)
	expect(actionsCellRule).toMatch(/position:\s*sticky/)
	expect(actionsCellRule).toMatch(/inset-inline-end:\s*0/)
	expect(actionsLineRule).toMatch(/width:\s*var\(--wpds-border-width-xs, 1px\)/)
	expect(actionsLineRule).toMatch(/background-color:\s*var\(--wpds-color-stroke-surface-neutral-weak,/)
	expect(actionsEdgeRuleWithColumnsAfter).toMatch(/opacity:\s*1/)
})

test('names a colour token before the WordPress admin colour in every DataViews accent, not in every component', () => {
	expect(dataviews).toMatch(/var\(--wp-admin-theme-color,/)
	expect(adminColorDeclarationsWithoutColorToken(dataviews)).toEqual([])
	expect(adminColorDeclarationsWithoutColorToken(components)).not.toEqual([])
})

test('draws the table header like the DataViews header, at the extra small size in capitals', () => {
	const header = rulesIn(dataviews, '.dataviews-view-table thead th')
	const own = ruleIn(base, '.godmin-table thead th')

	expect(header).toMatch(/font-size:\s*11px/)
	expect(own).toMatch(/font-size:\s*var\(--wpds-typography-font-size-xs\)/)
	expect(header).toMatch(/text-transform:\s*uppercase/)
	expect(own).toMatch(/text-transform:\s*uppercase/)
	expect(header).toMatch(/font-weight:\s*var\(--wpds-typography-font-weight-emphasis,/)
	expect(own).toMatch(/font-weight:\s*var\(--wpds-typography-font-weight-emphasis\)/)
	expect(header).toMatch(/padding-top:\s*var\(--wpds-dimension-padding-sm,/)
	expect(own).toMatch(/padding-block:\s*var\(--wpds-dimension-padding-sm\)/)
})

test('pads and divides the table rows like the DataViews rows', () => {
	expect(ruleIn(dataviews, '.dataviews-view-table td,\n.dataviews-view-table th')).toMatch(
		/padding:\s*var\(--wpds-dimension-padding-md,/,
	)
	expect(ruleIn(base, '.godmin-table th,\n\t.godmin-table td')).toMatch(/padding:\s*var\(--wpds-dimension-padding-md\)/)
	expect(ruleIn(dataviews, '.dataviews-view-table tr')).toMatch(
		/--dataviews-view-table-row-stroke:\s*var\(--wpds-color-stroke-surface-neutral-weak,/,
	)
	expect(
		ruleIn(
			dataviews,
			'.dataviews-view-table tbody tr > *,\n.dataviews-view-table tbody tr::before, ' +
				'.dataviews-view-table:not(.has-actions) tbody tr::after',
		),
	).toMatch(/background-size:\s*100% var\(--wpds-border-width-xs, 1px\)/)
	expect(ruleIn(base, '.godmin-table tbody tr')).toMatch(
		/border-block-start:\s*var\(--wpds-border-width-xs\) solid var\(--wpds-color-stroke-surface-neutral-weak\)/,
	)
	expect(ruleIn(dataviews, '.dataviews-view-table tbody .dataviews-view-table__cell-content-wrapper')).toMatch(
		/min-height:\s*var\(--wpds-dimension-size-md,/,
	)
	expect(ruleIn(base, '.godmin-table tbody td')).toMatch(/height:\s*var\(--wpds-dimension-size-md\)/)
})

test('starts the text of a table at the start edge like the DataViews table, in either reading direction', () => {
	const godminHeaderCellRule = ruleIn(base, '.godmin-table > * > tr > th')
	const godminCellRule = ruleIn(base, '.godmin-table th,\n\t.godmin-table td')

	expect(rulesIn(dataviews, '.dataviews-view-table th')).toMatch(/text-align:\s*start;/)
	expect(ruleIn(base, '.godmin-table')).toMatch(/text-align:\s*start;/)
	expect(godminHeaderCellRule, 'a browser centres a header cell').toMatch(/text-align:\s*inherit;/)
	expect(godminCellRule, 'a table in a cell keeps its own side').not.toMatch(/text-align/)
})

test('pads and aligns the actions column like the DataViews actions column', () => {
	const actionsPaddingRule = ruleIn(
		dataviews,
		'.dataviews-view-table tr > td.dataviews-view-table__actions-column,\n' +
			'.dataviews-view-table tr > th.dataviews-view-table__actions-column',
	)
	const actionsAlignmentRule = ruleIn(
		dataviews,
		'.dataviews-view-table td.dataviews-view-table__actions-column,\n' +
			'.dataviews-view-table th.dataviews-view-table__actions-column',
	)
	const godminActionsRule = ruleIn(base, '.godmin-table .godmin-table__actions')

	expect(actionsPaddingRule).toMatch(
		/padding-inline:\s*calc\(var\(--wpds-dimension-padding-2xl, 24px\) \+ var\(--wpds-dimension-padding-md, 12px\)\) /,
	)
	expect(godminActionsRule).toMatch(
		/padding-inline-start:\s*calc\(var\(--wpds-dimension-padding-2xl\) \+ var\(--wpds-dimension-padding-md\)\);/,
	)
	expect(actionsAlignmentRule).toMatch(/text-align:\s*end;/)
	expect(godminActionsRule).toMatch(/text-align:\s*end;/)
})

test('sets the body cells at the top and the header cells in the middle like the DataViews table', () => {
	expect(ruleIn(dataviews, '.dataviews-view-table tbody td')).toMatch(/vertical-align:\s*top/)
	expect(ruleIn(base, '.godmin-table > tbody > tr > th,\n\t.godmin-table > tbody > tr > td')).toMatch(
		/vertical-align:\s*top/,
	)
	expect(ruleIn(dataviews, '.dataviews-view-table thead th')).toMatch(/vertical-align:\s*middle/)
	expect(ruleIn(base, '.godmin-table th,\n\t.godmin-table td')).toMatch(/vertical-align:\s*middle/)
})

test('darkens the values of a narrow table item under the pointer with the token the DataViews list names', () => {
	const focusedItemFieldSelector =
		'.dataviews-view-list div[role=article]:not(.is-selected):focus-within .dataviews-view-list__field'
	const valuesSelector = '.godmin-table > tbody > tr:not(.godmin-table__detail):is(:hover, :has(:focus-visible)) > *'
	const dataviewsTokens = tokensOf(ruleIn(dataviews, focusedItemFieldSelector), 'color')

	expect(dataviewsTokens, 'the DataViews list names a token for its values').not.toEqual([])
	expect(tokensOf(ruleIn(base, valuesSelector), 'color')).toEqual(dataviewsTokens)
})

test('centres what a body cell holds down a box a medium control tall like the DataViews cell', () => {
	const wrapper = ruleIn(dataviews, '.dataviews-view-table tbody .dataviews-view-table__cell-content-wrapper')
	const cell = ruleIn(base, '.godmin-table__cell')

	expect(wrapper).toMatch(/min-height:\s*var\(--wpds-dimension-size-md,/)
	expect(wrapper).toMatch(/align-items:\s*center/)
	expect(cell).toMatch(/min-block-size:\s*var\(--wpds-dimension-size-md\)/)
	expect(cell).toMatch(/align-content:\s*center/)
})
