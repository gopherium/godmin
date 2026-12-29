// SPDX-License-Identifier: Apache-2.0

import { expect, test } from 'vitest'

import { blockOf, ruleOf } from './css-rules.js'
import { base } from './styles.js'

/** The selector of the rule both columns of a record page share. */
const recordColumns = '.godmin-page__main,\n\t.godmin-page__aside'

test('lays the aside beside the content and wraps it under on a narrow page', () => {
	const split = ruleOf('.godmin-page__split')

	expect(split).toMatch(/display:\s*flex/)
	expect(split).toMatch(/flex-wrap:\s*wrap/)
	expect(split).toMatch(/align-items:\s*flex-start/)
	expect(split, 'a short stacked record keeps the gap').toMatch(/align-content:\s*flex-start/)
})

test('lets the main work take what the details leave', () => {
	expect(ruleOf('.godmin-page__main')).toMatch(/flex:\s*1 1 0;/)
})

test('holds the details at the medium surface width, and a whole line once stacked', () => {
	const width = 'var(--wpds-dimension-surface-width-md) + 2 * var(--wpds-dimension-padding-xs)'

	expect(ruleOf('.godmin-page__aside')).toContain(`flex: 0 1 min(100%, max(${width}, var(--godmin-page-stacked)));`)
})

test('keeps a focus ring whole inside a scrolling column, the content still at the page edges', () => {
	const split = ruleOf('.godmin-page__split')

	expect(ruleOf(recordColumns)).toMatch(/padding-inline:\s*var\(--wpds-dimension-padding-xs\)/)
	expect(split).toMatch(
		/padding-inline:\s*calc\(var\(--godmin-canvas-gutter, 0px\) - var\(--wpds-dimension-padding-xs\)\)/,
	)
	expect(split).toMatch(/column-gap:\s*calc\(var\(--wpds-dimension-gap-xl\) - 2 \* var\(--wpds-dimension-padding-xs\)\)/)
})

test('lets the details fill the page once they move under', () => {
	expect(ruleOf('.godmin-page__aside')).not.toMatch(/max-inline-size/)
})

test('lets a long unbroken value wrap in either column instead of spilling past the page', () => {
	expect(ruleOf(recordColumns)).toMatch(/overflow-wrap:\s*anywhere/)
})

test('keeps the words of a table whole, so a wide table scrolls and a word never breaks', () => {
	expect(ruleOf('.godmin-table')).toMatch(/overflow-wrap:\s*normal/)
})

test('holds a list inside a column, since the column clips what reaches past it', () => {
	expect(ruleOf('.godmin-page__main .godmin-list,\n\t.godmin-page__aside .godmin-list')).toMatch(
		/margin-inline:\s*0;/,
	)
})

test('stops a page with an aside at the canvas height', () => {
	const page = ruleOf('.godmin-page:has(> .godmin-page__split)')

	expect(page).toMatch(/flex:\s*1 1 0/)
	expect(page, 'a classic scrollbar keeps the columns beside each other at the fold').toMatch(/min-block-size:\s*0/)
})

test('lets the split take the height under the header and read its own width', () => {
	const split = ruleOf('.godmin-page__split')

	expect(split).toMatch(/container-type:\s*inline-size/)
	expect(split).toMatch(/flex:\s*1 1 auto/)
})

test('works out from the tokens alone whether the columns are stacked', () => {
	const sum = [
		'2 * var(--wpds-dimension-surface-width-md)',
		'var(--wpds-dimension-gap-xl)',
		'2 * var(--wpds-dimension-padding-xs)',
	].join(' + ')

	expect(ruleOf('.godmin-page__split')).toContain(`--godmin-page-stacked: calc((${sum} - 100cqi) * 999999);`)
})

test('scrolls each column alone beside the other and leaves a stacked pair to the split', () => {
	const columns = ruleOf(recordColumns)

	expect(columns).toMatch(/max-block-size:\s*max\(100%, var\(--godmin-page-stacked\)\)/)
	expect(columns).toMatch(/overflow:\s*hidden auto/)
	expect(ruleOf('.godmin-page__split')).toMatch(/overflow:\s*hidden auto/)
})

test('runs the columns out to the canvas edges and foot', () => {
	const split = ruleOf('.godmin-page__split')

	expect(split).toMatch(/margin-inline:\s*calc\(-1 \* var\(--godmin-canvas-gutter, 0px\)\)/)
	expect(split).toMatch(/margin-block-end:\s*calc\(-1 \* var\(--godmin-canvas-gutter-block, 0px\)\)/)
	expect(ruleOf(recordColumns)).toMatch(/padding-block-end:\s*var\(--godmin-canvas-gutter-block, 0px\)/)
})

test('parts the stacked columns by the gap', () => {
	const head = 'var(--wpds-dimension-padding-lg)'

	expect(ruleOf('.godmin-page__split')).toMatch(
		/row-gap:\s*calc\(var\(--wpds-dimension-gap-xl\) - var\(--godmin-canvas-gutter-block, 0px\)\)/,
	)
	expect(ruleOf('.godmin-page__main')).toContain(`padding-block-start: ${head};`)
	expect(ruleOf('.godmin-page__aside')).toContain(
		`padding-block-start: clamp(0px, calc(${head} - var(--godmin-page-stacked)), ${head});`,
	)
})

test('keeps what a column holds at its own height', () => {
	expect(ruleOf('.godmin-page__main > *,\n\t.godmin-page__aside > *')).toMatch(/flex-shrink:\s*0/)
})

/** The trail of a page header that holds links before its title. */
const LINKED_TRAIL = '.godmin-page__breadcrumbs:has(.godmin-page__current:not(:only-child))'

/** The title item of a page header trail that holds links before it. */
const TITLE_AFTER_LINKS = '.godmin-page__current:not(:only-child)'

test('sets the breadcrumbs and the title on one line, only the title shrinking', () => {
	const floor = /flex:\s*1 1 calc\(var\(--wpds-dimension-surface-width-xs\) \/ 2\)/
	const title = ruleOf(`${TITLE_AFTER_LINKS} > .godmin-page__title`)

	expect(ruleOf(LINKED_TRAIL)).toMatch(floor)
	expect(ruleOf(LINKED_TRAIL)).toMatch(/min-inline-size:\s*0/)
	expect(ruleOf('.godmin-page__breadcrumbs li:not(.godmin-page__current)')).toMatch(/flex:\s*none/)
	expect(ruleOf(TITLE_AFTER_LINKS)).toMatch(floor)
	expect(ruleOf(TITLE_AFTER_LINKS)).toMatch(/min-inline-size:\s*0/)
	expect(title).toMatch(/overflow:\s*hidden/)
	expect(title).toMatch(/text-overflow:\s*ellipsis/)
	expect(title).toMatch(/white-space:\s*nowrap/)
})

test('wraps a trail too long for the row, as the WordPress Forms trail does', () => {
	expect(ruleOf('.godmin-page__breadcrumbs li:not(.godmin-page__current)')).toMatch(/max-inline-size:\s*100%/)
	expect(ruleOf('.godmin-page__breadcrumbs ul')).toMatch(/flex-wrap:\s*wrap/)
})

test('lets a title with no links before it wrap as any heading does, with no floor and no ellipsis', () => {
	expect(base).not.toMatch(/\.godmin-page__heading\b/)
	expect(ruleOf('.godmin-page__breadcrumbs')).not.toMatch(/flex:|white-space|text-overflow/)
})

/** The rules of the stylesheet below 782px. */
const smallViewportRules = () => blockOf('@media (max-width: 781px)')

/** The column of the trail in the box of the bar. */
const TRAIL_COLUMN = '.godmin-bar__box-trail'

/** The trail inside the box of the bar. */
const BOX_TRAIL = `${TRAIL_COLUMN} > .godmin-page__breadcrumbs`

test('names the width of the box on the root, 480px or two fifths of the window, as the new admin sizes it', () => {
	expect(ruleOf(':root')).toMatch(/--godmin-bar-box-width:\s*min\(480px, 40vw\);/)
	expect(ruleOf(':root', smallViewportRules())).not.toMatch(/--godmin-bar-box-width/)
})

test('centres the box on the whole bar, 40px tall at the width named on the root', () => {
	const box = ruleOf('.godmin-bar__box')

	expect(box).toMatch(/position:\s*absolute;/)
	expect(box).toMatch(/inset:\s*0;/)
	expect(box).toMatch(/margin:\s*auto;/)
	expect(box).toMatch(/box-sizing:\s*border-box;/)
	expect(box).toMatch(/inline-size:\s*var\(--godmin-bar-box-width\);/)
	expect(box).toMatch(/block-size:\s*var\(--wpds-dimension-size-lg\);/)
})

test('draws the box with a 1px line, 8px corners and the surface the bar shows, padded 8px then 4px', () => {
	const box = ruleOf('.godmin-bar__box')

	expect(box).toMatch(/border:\s*var\(--wpds-border-width-xs\) solid var\(--wpds-color-stroke-surface-neutral\);/)
	expect(box).toMatch(/border-radius:\s*var\(--wpds-border-radius-lg\);/)
	expect(box).toMatch(/background:\s*var\(--wpds-color-background-surface-neutral-weak\);/)
	expect(box).toMatch(/padding-inline:\s*var\(--wpds-dimension-padding-sm\) var\(--wpds-dimension-padding-xs\);/)
	expect(box).not.toMatch(/padding-block|padding:/)
})

test('takes a hidden box out of the bar, as its grid would otherwise draw it', () => {
	expect(ruleOf('.godmin-bar__box[hidden]')).toMatch(/display:\s*none;/)
})

test('lays the box out in three columns 8px apart, the two ends equal so the trail keeps to the middle', () => {
	const box = ruleOf('.godmin-bar__box')

	expect(box).toMatch(/display:\s*grid;/)
	expect(box).toMatch(
		/grid-template-columns:\s*minmax\(max-content, 1fr\) minmax\(0, auto\) minmax\(max-content, 1fr\);/,
	)
	expect(box).toMatch(/align-items:\s*center;/)
	expect(box).toMatch(/gap:\s*var\(--wpds-dimension-gap-sm\);/)
})

test('sets the actions at the end of the box in a row 4px apart, the start column a row too', () => {
	const start = ruleOf('.godmin-bar__box-start')
	const end = ruleOf('.godmin-bar__box-end')

	for (const column of [start, end]) {
		expect(column).toMatch(/display:\s*flex;/)
		expect(column).toMatch(/align-items:\s*center;/)
	}
	expect(end).toMatch(/justify-content:\s*flex-end;/)
	expect(end).toMatch(/gap:\s*var\(--wpds-dimension-gap-xs\);/)
})

test('lays the actions out as items of the row they sit in, the element that moves them drawing no box', () => {
	expect(ruleOf('.godmin-page__actions')).toMatch(/display:\s*contents;/)
})

test('keeps the trail in the box on one line, which may shrink to nothing', () => {
	expect(ruleOf(BOX_TRAIL)).toMatch(/min-inline-size:\s*0;/)
	expect(ruleOf(`${BOX_TRAIL} ul`)).toMatch(/flex-wrap:\s*nowrap;/)
})

test('cuts a trail too long for the box at the end of its column, which scrolls with no scrollbar', () => {
	const column = ruleOf(TRAIL_COLUMN)

	expect(column).toMatch(/overflow:\s*auto hidden;/)
	expect(column).toMatch(/scrollbar-width:\s*none;/)
	expect(ruleOf(`${BOX_TRAIL} ul`)).not.toMatch(/justify-content/)
})

test('leaves 4px around the trail in its column for the ring of a link, and 8px beside one it scrolls to', () => {
	const column = ruleOf(TRAIL_COLUMN)

	expect(column).toMatch(/margin:\s*calc\(-1 \* var\(--wpds-dimension-padding-xs\)\);/)
	expect(column).toMatch(/\spadding:\s*var\(--wpds-dimension-padding-xs\);/)
	expect(column).toMatch(/scroll-padding-inline:\s*var\(--wpds-dimension-padding-sm\);/)
})

test('keeps links an app draws itself in the row of the title, in the box and in the page header', () => {
	const column = ruleOf(TRAIL_COLUMN)

	expect(column).toMatch(/display:\s*flex;/)
	expect(column).toMatch(/align-items:\s*center;/)
	expect(column).toMatch(/gap:\s*var\(--wpds-dimension-gap-sm\);/)
	expect(column).toMatch(/white-space:\s*nowrap;/)
	expect(ruleOf('.godmin-page__head > .godmin-page__breadcrumbs')).toMatch(/margin-inline-end:\s*auto;/)
})

test('keeps every link of the trail in the box whole, so only the title shrinks', () => {
	expect(ruleOf(`${BOX_TRAIL} li:not(.godmin-page__current)`)).toMatch(/max-inline-size:\s*none;/)
	expect(ruleOf(`${BOX_TRAIL} .godmin-page__current`)).toMatch(/flex:\s*0 1 auto;/)
	expect(ruleOf(`${BOX_TRAIL} .godmin-page__current`)).toMatch(/min-inline-size:\s*0;/)
})

test('sets the links and the slashes in the box at 13px and weight 400 on a 20px line, as the title is drawn', () => {
	const linksAndSlashesRule = ruleOf(`${BOX_TRAIL} :is(a, .godmin-page__separator)`)

	expect(linksAndSlashesRule).toMatch(/font-size:\s*var\(--wpds-typography-font-size-md\);/)
	expect(linksAndSlashesRule).toMatch(/font-weight:\s*var\(--wpds-typography-font-weight-default\);/)
	expect(linksAndSlashesRule).toMatch(/line-height:\s*var\(--wpds-typography-line-height-sm\);/)
})

test('cuts the title in the box with an ellipsis on one line, with no margin or padding of its own', () => {
	const title = ruleOf(`${BOX_TRAIL} .godmin-page__title`)

	expect(title).toMatch(/margin:\s*0;/)
	expect(title).toMatch(/padding:\s*0;/)
	expect(title).toMatch(/overflow:\s*hidden;/)
	expect(title).toMatch(/text-overflow:\s*ellipsis;/)
	expect(title).toMatch(/white-space:\s*nowrap;/)
})

test('paints the slash in the box in the weak content role, the page header slash keeping the stroke role', () => {
	expect(ruleOf(`${BOX_TRAIL} .godmin-page__separator`)).toMatch(
		/color:\s*var\(--wpds-color-foreground-content-neutral-weak\);/,
	)
	expect(ruleOf('.godmin-page__separator')).toMatch(/color:\s*var\(--wpds-color-stroke-surface-neutral\);/)
})

/** A Page held by no other Page, whose content can open the canvas. */
const OUTER_PAGE = '.godmin-page:not(.godmin-page .godmin-page)'

test('starts the columns of a record that opens the page at the canvas top edge, with no line above them', () => {
	const rule = ruleOf(`${OUTER_PAGE} > .godmin-page__split:first-child`)

	expect(rule).toMatch(/margin-block-start:\s*calc\(-1 \* var\(--godmin-canvas-gutter-block, 0px\)\);/)
	expect(rule).toMatch(/border-block-start:\s*none;/)
})

test('starts a list that opens the page at the canvas top edge, as its own 16px sits above its search', () => {
	expect(ruleOf(`${OUTER_PAGE} > .godmin-page__list:first-child:has(> .dataviews-wrapper:first-child)`)).toMatch(
		/margin-block-start:\s*calc\(-1 \* var\(--godmin-canvas-gutter-block, 0px\)\);/,
	)
})

test('keeps the content of a Page inside another Page clear of the outer header, pulling up no nested content', () => {
	expect(base).not.toMatch(/(?:^|\s)\.godmin-page > \.godmin-page__(?:split|list):first-child/m)
})

test('sets the subtitle that opens a list page in line with the list, as it was inside the header', () => {
	expect(ruleOf('.godmin-page:has(> .godmin-page__list) > .godmin-page__subtitle')).toMatch(
		/padding-inline:\s*calc\(var\(--wpds-dimension-padding-2xl\) - var\(--godmin-canvas-gutter, 0px\)\);/,
	)
})

test('breaks a long word in a breadcrumb instead of spilling past the row', () => {
	expect(ruleOf('.godmin-page__breadcrumbs')).toMatch(/overflow-wrap:\s*anywhere/)
})

test('lays the breadcrumbs out on one line with no list markers', () => {
	const list = ruleOf('.godmin-page__breadcrumbs ul')

	expect(list).toMatch(/display:\s*flex/)
	expect(list).toMatch(/align-items:\s*center/)
	expect(list).toMatch(/margin:\s*0/)
	expect(list).toMatch(/padding:\s*0/)
	expect(list).toMatch(/list-style:\s*none/)
})

test('parts the breadcrumbs with a slash from the tokens', () => {
	const slash = ruleOf('.godmin-page__separator')

	expect(slash).toMatch(/margin-inline:\s*var\(--wpds-dimension-gap-sm\)/)
	expect(slash).toMatch(/color:\s*var\(--wpds-color-stroke-surface-neutral\);/)
	expect(slash).toMatch(/user-select:\s*none/)
})

test('draws the line under the header of a record', () => {
	expect(ruleOf('.godmin-page__split')).toMatch(
		/border-block-start:\s*var\(--wpds-border-width-xs\) solid var\(--wpds-color-stroke-surface-neutral-weak\)/,
	)
})

test('leaves the line to the tab row under tabs', () => {
	const rule = ruleOf('.godmin-page > .godmin-page__tabs + .godmin-page__split')

	expect(rule).toMatch(/margin-block-start:\s*calc\(-1 \* var\(--wpds-dimension-gap-lg\)\)/)
	expect(rule).toMatch(/border-block-start:\s*none/)
})

test('hides an aside that renders nothing', () => {
	expect(ruleOf('.godmin-page__aside:empty')).toMatch(/display:\s*none/)
})
