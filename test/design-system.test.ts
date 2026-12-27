// SPDX-License-Identifier: Apache-2.0

import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import * as breakpoints from '../src/breakpoints'
import { TITLE_WAIT } from '../src/screen-title'
import { blocksOf, ruleOf, tokensOf } from './css-rules.js'
import { dataviews, installedFile, installedModuleWithStyles, ruleValue } from './styles.js'

/** The folder of Design System pages. */
const folder = resolve(import.meta.dirname, '../docs/design-system')

/** Every Design System page, by its file name. */
const pages = new Map(
	readdirSync(folder)
		.filter((name) => name.endsWith('.md'))
		.map((name) => [name, readFileSync(resolve(folder, name), 'utf8')]),
)

/** The text of every Design System page together. */
const allPages = [...pages.values()].join('\n')

/** The godmin stylesheet. */
const stylesheet = readFileSync(resolve(import.meta.dirname, '../src/base.css'), 'utf8')

/** The text of every godmin source file together. */
const source = readdirSync(resolve(import.meta.dirname, '../src'))
	.filter((name) => /\.(css|ts|tsx)$/.test(name))
	.map((name) => readFileSync(resolve(import.meta.dirname, '../src', name), 'utf8'))
	.join('\n')
	.toLowerCase()

/** The stylesheet of design tokens the installed design system ships. */
const tokenSheet = readFileSync(createRequire(import.meta.url).resolve('@wordpress/theme/design-tokens.css'), 'utf8')

/** The toaster source, where each toast default is set. */
const toaster = readFileSync(resolve(import.meta.dirname, '../src/toaster.tsx'), 'utf8')

/** The usage page of loading and the toasts. */
const usage = readFileSync(resolve(import.meta.dirname, '../docs/loading-and-feedback.md'), 'utf8')

/** The usage page of lists. */
const listsPage = readFileSync(resolve(import.meta.dirname, '../docs/lists.md'), 'utf8')

/** The usage page that opens the docs. */
const overviewPage = readFileSync(resolve(import.meta.dirname, '../docs/overview.md'), 'utf8')

/** The usage page of screens and the stylesheet helpers. */
const screensPage = readFileSync(resolve(import.meta.dirname, '../docs/screens.md'), 'utf8')

/** The usage page of the frame, its sidebar menu and its routes. */
const framingPage = readFileSync(resolve(import.meta.dirname, '../docs/framing-an-application.md'), 'utf8')

/** The module of the installed design system that draws the empty state, importing its stylesheet. */
const EMPTY_STATE_MODULE = '@wordpress/ui/build-module/empty-state/root.mjs'

/** The module of the installed design system that draws a confirm, importing the dialog stylesheet. */
const CONFIRM_MODULE = '@wordpress/ui/build-module/alert-dialog/popup.mjs'

/** The module of the installed design system that draws the card of a form dialog. */
const DIALOG_MODULE = '@wordpress/ui/build-module/dialog/popup.mjs'

/** The source of godmin's form dialog. */
const formDialog = readFileSync(resolve(import.meta.dirname, '../src/form-dialog.tsx'), 'utf8')

/** The source of the dialog that asks before a move leaves unsaved work. */
const unsavedDialog = readFileSync(resolve(import.meta.dirname, '../src/unsaved-changes-dialog.tsx'), 'utf8')

/** The source of the parts every dialog shares, where the words of a write past its time limit are set. */
const dialogOpen = readFileSync(resolve(import.meta.dirname, '../src/dialog-open.tsx'), 'utf8')

/** The module of the installed design system that turns the gap of a stack into a design token. */
const STACK_MODULE = '@wordpress/ui/build-module/stack/stack.mjs'

/** The module of the installed design system that gives each text variant its size, importing its stylesheet. */
const TEXT_MODULE = '@wordpress/ui/build-module/text/text.mjs'

/** The module of the installed design system that draws the spinner, importing its stylesheet. */
const UI_SPINNER_MODULE = '@wordpress/ui/build-module/spinner/spinner.mjs'

/** The module of the installed design system that draws a checkbox, importing its stylesheet. */
const CHECKBOX_MODULE = '@wordpress/ui/build-module/form/primitives/checkbox/checkbox.mjs'

/** A section of the dialogs page that gives a value of the installed design system. */
type DialogSection = 'Size and place' | 'Inside the card' | 'Motion' | 'A failed write'

/** Each value the dialogs page gives from the installed sheet: its section, its words and the pattern finding it. */
const DIALOG_SHEET: [DialogSection, string, RegExp][] = [
	['Size and place', 'from each window edge', /--viewport-inset:var\((--wpds-[\w-]+)/],
	['Size and place', 'never narrower', /\bmin-width:var\((--wpds-[\w-]+)/],
	['Size and place', 'its floor', /@media \(min-width:480px\)\{\.[\w-]+__popup\{min-width:var\((--wpds-[\w-]+)/],
	['Inside the card', 'The corners', /__popup\{[^{]*?border-radius:var\((--wpds-[\w-]+)/],
	['Inside the card', 'border sits inside', /__popup\{[^{]*?border:var\((--wpds-[\w-]+)/],
	['Inside the card', 'The body text', /__popup\{[^{]*?font-size:var\((--wpds-[\w-]+)/],
	['Inside the card', 'inside that', /__footer\{justify-content:flex-end.padding-block:\S+ var\((--wpds-[\w-]+)/],
	['Inside the card', 'sits between', /__footer\{justify-content:flex-end.padding-block:var\((--wpds-[\w-]+)/],
	['Motion', 'dimmed layer', /transition:opacity var\((--wpds-motion-duration-[\w-]+)/],
	[
		'Motion',
		'dimmed layer',
		/transition:opacity var\(--wpds-motion-duration-md,[^)]*\) var\((--wpds-motion-easing-subtle)/,
	],
	[
		'Motion',
		'grows from',
		/transition:opacity var\(--wpds-motion-duration-md,[^)]*\) var\((--wpds-motion-easing-expressive)/,
	],
]

/** The values the dialogs page gives that no usage section on a dialog may repeat. */
const DIALOG_NUMBERS = [
	/\b320px\b/,
	/\b400px\b/,
	/\b480px\b/,
	/\b560px\b/,
	/\b600px\b/,
	/\b24px\b/,
	/\b20px\b/,
	/\b16px\b/,
	/\b13px\b/,
	/\b12px\b/,
	/\b8px\b/,
	/\b200ms\b/,
]

/** The usage sections on a dialog, each by its page and heading, that leave every value to the dialogs page. */
const DIALOG_LOOKS = ['Confirming an action', 'Renaming an item', 'A form dialog', 'A failure from a dialog'].map(
	(heading) => ['usage/lists.md', heading],
)

/** The rule of the installed DataViews sheet that draws the line beside the pinned actions of a header cell. */
const ACTIONS_LINE_SELECTOR = '.dataviews-view-table th.dataviews-view-table__actions-column::after'

/** The rule of the installed DataViews sheet that draws the edge at the end of a table with no row actions. */
const NO_ACTIONS_EDGE_SELECTOR = '\n.dataviews-view-table:not(.has-actions) tr::after'

/** The rule of the installed DataViews sheet that keeps a table column between two widths. */
const COLUMN_WIDTH_SELECTOR =
	'.dataviews-view-table__cell-content-wrapper:not(.dataviews-column-primary__media),\n' +
	'.dataviews-view-table__primary-column-content:not(.dataviews-column-primary__media)'

/** The rule of the installed DataViews sheet that cuts a long value of a table. */
const LONG_VALUE_SELECTOR = '.dataviews-truncated-value__text:not(.is-expanded)'

/** The selector every frozen column rule of a wide list table starts with. */
const WIDE_TABLE = '.godmin-page__list--wide:has(td .dataviews-title-field) .dataviews-view-table.has-bulk-actions'

/** The checkbox cell and the title cell after it, the two cells a wide list table freezes. */
const FROZEN_CELLS = ':is(.dataviews-view-table__checkbox-column, .dataviews-view-table__checkbox-column + *)'

/** The box godmin sets the title and description of a list row in. */
const PRIMARY = '.godmin-page__list .dataviews-view-table tbody .dataviews-view-table__primary-column-content'

/** The WordPress region ring a list draws while it holds a keyboard focus. */
const REGION_RING = '.godmin-page__list:focus-visible::after'

/** The list itself while it holds a keyboard focus. */
const LIST_FOCUS_VISIBLE = '.godmin-page__list:focus-visible'

/** The module of the installed DataViews that waits before the spinner of a first load. */
const LAYOUT_MODULE = '@wordpress/dataviews/build-module/components/dataviews-layout/index.mjs'

/** The module of the installed DataViews that waits before a later load pulses. */
const DELAY_MODULE = '@wordpress/dataviews/build-module/hooks/use-delayed-loading.mjs'

/** The module of the installed DataViews that draws the table, the bulk bar over its head included. */
const TABLE_MODULE = '@wordpress/dataviews/build-module/components/dataviews-layouts/table/index.mjs'

/** The module of the installed DataViews that draws the footer under a list. */
const FOOTER_MODULE = '@wordpress/dataviews/build-module/components/dataviews-footer/index.mjs'

/** The module of the installed DataViews that draws the select all box, the bulk actions and their Actions menu. */
const BULK_MODULE = '@wordpress/dataviews/build-module/components/dataviews-bulk-actions/index.mjs'

/** The types of the installed DataViews, where it says how to write an action label. */
const DATAVIEWS_TYPES = '@wordpress/dataviews/build-types/types/dataviews.d.ts'

/** The module of the installed components package that draws the WordPress snackbar. */
const SNACKBAR_MODULE = '@wordpress/components/build-module/snackbar/index.mjs'

/** The module of the installed components package that draws the spinner DataViews shows on a first load. */
const SPINNER_MODULE = '@wordpress/components/build-module/spinner/index.mjs'

/** The bulk bar of a table while its list reloads, as the installed DataViews sheet selects it. */
const BULK_BAR_REFRESHING = '.dataviews-view-table__bulk-actions-overlay.is-refreshing > .dataviews-bulk-actions'

/** How the installed DataViews sheet opens a rule that runs only when the reader allows motion. */
const MOTION_ALLOWED = '@media not (prefers-reduced-motion) {\n  '

/** Finds the raw timings a stylesheet value holds, the CSS easing keywords among them. */
const TIMINGS = /\b\d+ms\b|cubic-bezier\([^)]*\)|\bease(?:-in-out|-in|-out)?\b(?!-)/g

/** A value a Design System page gives: its rule and property, then the section and words of its passage. */
interface PageValue {
	selector: string
	property: string
	heading: string
	phrase: string
}

/** The values one Design System page gives, by the file name of the page. */
interface ValueTable {
	page: string
	values: PageValue[]
}

/** Returns the values a page gives, each from its rule, property, section and words. */
function valuesOf(rows: string[][]): PageValue[] {
	return rows.map(([selector, property, heading, phrase]) => ({ selector, property, heading, phrase }))
}

/** Each toast value the toasts page gives. */
const TOASTS: ValueTable = { page: 'toasts.md', values: valuesOf([
	['.godmin-toasts', 'bottom', 'Where a toast sits', 'above the bottom'],
	['.godmin-toasts__item-inner > .godmin-toast', 'margin-block-start', 'Where a toast sits', 'apart'],
	['.godmin-toasts', 'padding-inline', 'Where a toast sits', 'on each side'],
	['.godmin-toast', 'max-width', 'Size', 'as wide as its message'],
	['.godmin-toast', 'padding', 'Size', 'above and below'],
	['.godmin-toast', 'background', 'Colors, corners and shadow', 'The box is'],
	['.godmin-toast', 'border', 'Colors, corners and shadow', 'runs around its edge'],
	['.godmin-toast', 'color', 'Colors, corners and shadow', 'The text is'],
	['.godmin-toast--plain:focus-visible', 'outline', 'Colors, corners and shadow', 'A focused toast with no action'],
	[
		'.godmin-toast--plain:focus-visible',
		'outline-offset',
		'Colors, corners and shadow',
		'A focused toast with no action',
	],
	['.godmin-toast', 'border-radius', 'Colors, corners and shadow', 'The corners'],
	['.godmin-toast', 'box-shadow', 'Colors, corners and shadow', 'The shadow'],
	['.godmin-toast', 'font-family', 'Text', 'The message takes'],
	['.godmin-toast', 'font-size', 'Text', 'The message takes'],
	['.godmin-toast', 'line-height', 'Text', 'The message takes'],
	['.godmin-toast__action', 'color', 'Text', 'The action is a link'],
	['.godmin-toast__action:active', 'color', 'Text', 'The action is a link'],
	['.godmin-toast__action', 'margin-inline-start', 'Text', 'first line'],
	['.godmin-toast__action', 'text-underline-offset', 'Text', 'underlined'],
	['.godmin-toasts__item', 'animation', 'Motion', 'grows its space'],
	['.godmin-toast', 'animation', 'Motion', 'fades in'],
	['.godmin-toast--leaving', 'animation', 'Motion', 'fades out'],
	['.godmin-toasts__item--leaving', 'animation', 'Motion', 'closes over'],
	['.godmin-toast', 'cursor', 'Clearing a toast', 'The pointer'],
	['.godmin-toast__action::after', 'inset', 'Clearing a toast', 'past its words'],
	['.godmin-toast--plain:focus-visible', 'outline', 'Keyboard', 'one button'],
	['.godmin-toast__action:focus-visible', 'outline', 'Keyboard', 'focus ring of the action'],
	['.godmin-toast__action:focus-visible', 'outline-offset', 'Keyboard', 'focus ring of the action'],
	['.godmin-toast__action:focus-visible', 'border-radius', 'Keyboard', 'focus ring of the action'],
]) }

/** Each loading value the loading page gives. */
const LOADING: ValueTable = { page: 'loading.md', values: valuesOf([
	['.godmin-loading-screen', 'animation', 'A screen', 'Directly in the canvas'],
	['.godmin-loading-screen', 'padding', 'A screen', 'free on every side'],
	['.godmin-loading-screen', 'min-block-size', 'A screen', 'Outside the frame'],
]) }

/** The label that opens a row of a custom table. */
const TOGGLE = '.godmin-table__toggle'

/** The one cell of the row that opens under a row of a custom table. */
const DETAIL_CELL = '.godmin-table tbody tr.godmin-table__detail > td'

/** The open part inside that cell, drawn as a card. */
const DETAIL_BODY = '.godmin-table__detail-body'

/** The open row of a list page's own table, never one of a table nested in an open part, and its card. */
const LIST_OPEN_ROW = '.godmin-page > .godmin-page__list tr.godmin-table__detail:where(:not(.godmin-table__detail *))'
const LIST_CARD = `${LIST_OPEN_ROW} > td > .godmin-table__detail-motion > * > ${DETAIL_BODY}`

/** The rows of a list page's own table, past an open row and a table nested in one, and their first cell. */
const OUTER_ROW_FILTER = ':where(:not(.godmin-table__detail, .godmin-table__detail *))'
const LIST_FIRST_CELL = `.godmin-page > .godmin-page__list .godmin-table tr${OUTER_ROW_FILTER} > :first-child`

/** The cells of a table's actions column, its header cell included. */
const ACTIONS_CELL = '.godmin-table .godmin-table__actions'

/** A list page's own table that holds no row actions, and the last cell of its rows. */
const TABLE_WITH_NO_ACTIONS = '.godmin-table:where(:not(:has(> * > tr > .godmin-table__actions)))'
const LAST_CELL_WITH_NO_ACTIONS =
	`.godmin-page > .godmin-page__list ${TABLE_WITH_NO_ACTIONS} tr${OUTER_ROW_FILTER} > :last-child`

/** The rule that pads the open part in a narrow scroll box, from the container query that opens it. */
const NARROW_DETAIL = `@container godmin-table (max-width: ${breakpoints.DENSE_BREAKPOINT - 1}px) {\n\t\t${DETAIL_BODY}`

/** A row of a table in a scroll box under 640px wide, drawn as an item of the DataViews list. */
const LIST_ITEM = '.godmin-table > tbody > tr:not(.godmin-table__detail)'

/** That list item while under the pointer or while it holds the keyboard focus. */
const LIST_ITEM_HOVER_OR_FOCUS = `${LIST_ITEM}:is(:hover, :has(:focus-visible))`

/** The box of the first cell of a list item, the box of its actions cell, a button in it, and a text button there. */
const FIRST_BOX = `${LIST_ITEM} > :first-child > .godmin-table__cell`
const ACTIONS_BOX = `${LIST_ITEM} > .godmin-table__actions > .godmin-table__cell`
const ACTIONS_BUTTON = `${LIST_ITEM} > .godmin-table__actions button`
const ACTIONS_TEXT_BUTTON = `${ACTIONS_BUTTON}:not([aria-label])`

/** The box of a value of a list item, a cell neither the first nor the actions. */
const VALUE_BOX = `${LIST_ITEM}\n\t\t\t> :not(:first-child, .godmin-table__actions)\n\t\t\t> .godmin-table__cell`

/** A value cell of a list item that is not hidden, the box a note follows in it, and that note. */
const VALUE_CELL = `${LIST_ITEM}\n\t\t\t> :not(:first-child, .godmin-table__actions, [hidden])`
const BOX_BEFORE_NOTE = `${VALUE_CELL}\n\t\t\t> .godmin-table__cell:first-child:has(~ *)`
const NOTE = `${VALUE_CELL}\n\t\t\t> .godmin-table__cell:first-child ~ *`

/** The passage of the lists page that gives the values of a list item. */
const VALUES = 'Every other cell of a list item'

/** Each list value the lists page gives. */
const LISTS: ValueTable = { page: 'lists.md', values: valuesOf([
	['.godmin-page:has(> .godmin-page__list) > .godmin-page__header', 'padding-inline', 'A list page', 'title row'],
	[
		'.godmin-page > .godmin-page__list > :not(.dataviews-wrapper, .godmin-table-scroll, .godmin-table)',
		'margin-inline',
		'A list page',
		'A notice',
	],
	['.godmin-page > .godmin-page__list,\n\t.godmin-page__main > .godmin-page__list', 'gap', 'A list page', 'between a'],
	[
		'.godmin-page > .godmin-page__tabs + .godmin-page__list:has(> .dataviews-wrapper:first-child)',
		'margin-block-start',
		'A list page',
		'Under page tabs',
	],
	[WIDE_TABLE, '--godmin-list-frozen-start', 'A wide table', 'checkbox column'],
	[`${WIDE_TABLE} .dataviews-view-table__checkbox-column`, 'background-color', 'A wide table', 'list background'],
	[
		`${WIDE_TABLE} .dataviews-view-table__row.is-selected > ${FROZEN_CELLS}`,
		'background-color',
		'A wide table',
		'list background',
	],
	[`${WIDE_TABLE} .dataviews-view-table__checkbox-column + *`, 'min-inline-size', 'A wide table', 'at least'],
	[`${WIDE_TABLE} .dataviews-view-table__checkbox-column + *`, 'padding-inline-end', 'A wide table', 'at least'],
	[`${WIDE_TABLE} .dataviews-view-table__checkbox-column + *::after`, 'inline-size', 'A wide table', 'at least'],
	[`${WIDE_TABLE} .dataviews-view-table__checkbox-column + *::after`, 'background-color', 'A wide table', 'at least'],
	[`${PRIMARY} > .dataviews-title-field`, 'line-height', 'Rows', 'The title is'],
	[PRIMARY, 'font-size', 'Rows', 'The description'],
	[PRIMARY, 'line-height', 'Rows', 'The description'],
	[PRIMARY, 'gap', 'Rows', 'The description'],
	[PRIMARY, 'min-block-size', 'Rows', 'on its own'],
	['.godmin-empty', 'padding-block', 'An empty list', '48px'],
	[REGION_RING, 'outline', 'After a write of your own', 'draws the ring'],
	[REGION_RING, 'outline-offset', 'After a write of your own', 'draws the ring'],
	[REGION_RING, 'box-shadow', 'After a write of your own', 'draws the ring'],
	[LIST_FOCUS_VISIBLE, 'outline', 'After a write of your own', "browser's own ring"],
	['.godmin-table', 'font-size', 'Tables that stay custom', 'Text in'],
	['.godmin-table', 'line-height', 'Tables that stay custom', 'Text in'],
	['.godmin-table', 'color', 'Tables that stay custom', 'A body cell draws'],
	['.godmin-table thead th', 'color', 'Tables that stay custom', 'A body cell draws'],
	['.godmin-table__title', 'color', 'Tables that stay custom', 'A body cell draws'],
	['.godmin-table th,\n\t.godmin-table td', 'padding', 'Tables that stay custom', 'Every cell'],
	['.godmin-table', 'text-align', 'Tables that stay custom', 'Every cell'],
	[ACTIONS_CELL, 'padding-inline-start', 'Tables that stay custom', '36px at its start'],
	[ACTIONS_CELL, 'text-align', 'Tables that stay custom', '36px at its start'],
	['.godmin-table thead th', 'padding-block', 'Tables that stay custom', 'A header cell'],
	['.godmin-table thead th', 'font-size', 'Tables that stay custom', 'A header cell'],
	['.godmin-table thead th', 'font-weight', 'Tables that stay custom', 'A header cell'],
	['.godmin-table tbody td', 'height', 'Tables that stay custom', 'A body cell is'],
	[
		'.godmin-table > tbody > tr > th,\n\t.godmin-table > tbody > tr > td',
		'vertical-align',
		'Tables that stay custom',
		'A body cell sits',
	],
	['.godmin-table th,\n\t.godmin-table td', 'vertical-align', 'Tables that stay custom', 'A body cell sits'],
	['.godmin-table__cell', 'min-block-size', 'Tables that stay custom', 'godmin-table__cell'],
	['.godmin-table__cell', 'align-content', 'Tables that stay custom', 'godmin-table__cell'],
	['.godmin-table tbody tr', 'border-block-start', 'Tables that stay custom', 'runs above'],
	['.godmin-table tbody tr:is(:hover, :has(:focus-visible)) > *', 'background', 'Tables that stay custom', 'under the'],
	[LIST_FIRST_CELL, 'padding-inline-start', 'Tables that stay custom', 'first and last'],
	[LAST_CELL_WITH_NO_ACTIONS, 'padding-inline-end', 'Tables that stay custom', 'first and last'],
	[LIST_ITEM, 'padding', 'Tables that stay custom', 'item of the DataViews list'],
	[`${LIST_ITEM} > :first-child`, 'line-height', 'Tables that stay custom', 'item of the DataViews list'],
	[FIRST_BOX, 'min-block-size', 'Tables that stay custom', 'item of the DataViews list'],
	[ACTIONS_BOX, 'min-block-size', 'Tables that stay custom', 'item of the DataViews list'],
	[ACTIONS_BUTTON, '--wp-ui-button-height', 'Tables that stay custom', 'item of the DataViews list'],
	[ACTIONS_TEXT_BUTTON, '--wp-ui-button-padding-inline', 'Tables that stay custom', 'item of the DataViews list'],
	[LIST_ITEM, 'column-gap', 'Tables that stay custom', VALUES],
	[`${LIST_ITEM} > *`, 'margin-block-start', 'Tables that stay custom', VALUES],
	[VALUE_BOX, 'min-block-size', 'Tables that stay custom', VALUES],
	[`${LIST_ITEM} > *`, 'font-size', 'Tables that stay custom', VALUES],
	[`${LIST_ITEM} > *`, 'line-height', 'Tables that stay custom', VALUES],
	[`${LIST_ITEM} > *`, 'color', 'Tables that stay custom', VALUES],
	[LIST_ITEM_HOVER_OR_FOCUS, 'background', 'Tables that stay custom', VALUES],
	[`${LIST_ITEM_HOVER_OR_FOCUS} > *`, 'color', 'Tables that stay custom', VALUES],
	[BOX_BEFORE_NOTE, 'margin-block-start', 'Tables that stay custom', 'takes a line of its own after the values'],
	[NOTE, 'margin-block-start', 'Tables that stay custom', 'takes a line of its own after the values'],
	[TOGGLE, 'line-height', 'Tables that stay custom', 'The label that opens a row'],
	[TOGGLE, 'color', 'Tables that stay custom', 'The label that opens a row'],
	[`${TOGGLE}:hover`, 'color', 'Tables that stay custom', 'The label that opens a row'],
	[`${TOGGLE}:hover`, 'text-decoration', 'Tables that stay custom', 'The label that opens a row'],
	[TOGGLE, 'cursor', 'Tables that stay custom', 'The label that opens a row'],
	[TOGGLE, 'gap', 'Tables that stay custom', 'A chevron sits before the label'],
	[`${TOGGLE}[data-panel-open] .godmin-table__toggle-icon`, 'rotate', 'Tables that stay custom', 'A chevron sits'],
	[DETAIL_CELL, 'padding', 'Tables that stay custom', 'Its one cell spans'],
	[`.godmin-table__detail-motion > * > ${DETAIL_BODY}`, 'margin', 'Tables that stay custom', 'Its one cell spans'],
	[LIST_CARD, 'margin-inline', 'Tables that stay custom', 'On a list page the sides'],
	[DETAIL_BODY, 'padding', 'Tables that stay custom', 'drawn as the WPDS `Card`'],
	[DETAIL_BODY, 'border', 'Tables that stay custom', 'drawn as the WPDS `Card`'],
	[DETAIL_BODY, 'border-radius', 'Tables that stay custom', 'drawn as the WPDS `Card`'],
	[DETAIL_BODY, 'background-color', 'Tables that stay custom', 'drawn as the WPDS `Card`'],
	[DETAIL_BODY, 'color', 'Tables that stay custom', 'drawn as the WPDS `Card`'],
	[DETAIL_BODY, 'overflow', 'Tables that stay custom', 'Like the card it clips'],
	[DETAIL_BODY, 'overflow-wrap', 'Tables that stay custom', 'Like the card it clips'],
	[DETAIL_BODY, 'text-align', 'Tables that stay custom', 'Like the card it clips'],
	[NARROW_DETAIL, 'padding', 'Tables that stay custom', 'In a box under'],
	[DETAIL_BODY, 'position', 'Tables that stay custom', 'stays inside the width'],
	[DETAIL_BODY, 'inset-inline-start', 'Tables that stay custom', 'stays inside the width'],
	[DETAIL_BODY, 'max-inline-size', 'Tables that stay custom', 'stays inside the width'],
	[LIST_CARD, 'inset-inline-start', 'Tables that stay custom', 'stays inside the width'],
	[LIST_CARD, 'max-inline-size', 'Tables that stay custom', 'stays inside the width'],
]) }

/** The selector of the rule both columns of a record page share. */
const RECORD_COLUMNS = '.godmin-page__main,\n\t.godmin-page__aside'

/** Each record page value the record pages page gives. */
const RECORDS: ValueTable = { page: 'record-pages.md', values: valuesOf([
	['.godmin-page__head', 'min-block-size', 'The page header', 'title row'],
	['.godmin-page__subtitle', 'color', 'The page header', 'subtitle'],
	['.godmin-page__subtitle', 'padding-block-end', 'The page header', 'subtitle'],
	['.godmin-page__separator', 'color', 'The page header', 'slash'],
	['.godmin-page__separator', 'margin-inline', 'The page header', 'slash'],
	[
		'.godmin-page__breadcrumbs:has(.godmin-page__current:not(:only-child))',
		'flex',
		'The page header',
		'The title keeps',
	],
	['.godmin-page__current:not(:only-child)', 'flex', 'The page header', 'The title keeps'],
	['.godmin-page__breadcrumbs', 'overflow-wrap', 'The page header', 'long word'],
	['.godmin-page__aside', 'flex', 'The two columns', 'details are'],
	[DETAIL_BODY, 'position', 'The two columns', 'opens under its row'],
	['.godmin-page__split', 'column-gap', 'The two columns', 'The columns sit'],
	[RECORD_COLUMNS, 'padding-inline', 'The two columns', 'Each column keeps'],
	[RECORD_COLUMNS, 'overflow-wrap', 'The two columns', 'long word'],
	['.godmin-page__split', 'row-gap', 'When both do not fit', 'move under'],
	[RECORD_COLUMNS, 'overflow', 'What scrolls', 'scrolls on its own'],
	['.godmin-page__split', 'border-block-start', 'What scrolls', 'A line'],
	['.godmin-page__main', 'padding-block-start', 'What scrolls', 'above its'],
	['.godmin-page__aside', 'padding-block-start', 'What scrolls', 'above its'],
	['.godmin-form', 'max-width', 'Forms on a page', 'stops at'],
	['.godmin-form', 'gap', 'Forms on a page', 'stops at'],
	['.godmin-form__row > *', 'flex', 'Forms on a page', 'starts from'],
	['.godmin-form__row', 'align-items', 'Forms on a page', 'line up at their top'],
	['.godmin-form__row', 'gap', 'Forms on a page', 'line up at their top'],
]) }

/** The rule that times the phone drawer while the reader allows motion, from the guard that opens it. */
const DRAWER_MOTION = '@media not (prefers-reduced-motion) {\n\t\t.godmin-layout__drawer'

/** The rule that lets the backdrop of the phone drawer follow a finger that drags the drawer. */
const BACKDROP_SWIPING = "[role='presentation'][data-swiping]:has(+ * > .godmin-layout__drawer)"

/** The rule that lets a bleed canvas scroll the not found screen it shows. */
const BLEED_CANVAS_WITH_NOT_FOUND = '.godmin-layout__canvas--bleed:has(.godmin-not-found)'

/** Each frame value the frame page gives. */
const FRAME: ValueTable = { page: 'frame.md', values: valuesOf([
	['.godmin-sidebar__identity', 'padding', 'The menu', 'The block is padded'],
	['.godmin-sidebar__identity', 'gap', 'The menu', 'The block is padded'],
	['.godmin-sidebar__name', 'font-weight', 'The menu', 'The app name takes'],
	['.godmin-sidebar__address', 'color', 'The menu', 'The host takes'],
	['.godmin-navigation__root', 'padding-block-start', 'The menu', 'On the root screen'],
	['.godmin-navigation-group__label', 'color', 'The menu', "A group's label"],
	['.godmin-navigation-group__label', 'font-weight', 'The menu', "A group's label"],
	['.godmin-navigation-group__label', 'margin-block-end', 'The menu', "A group's label"],
	['.godmin-navigation-item', 'min-height', 'The menu', 'at least 32px tall'],
	['.godmin-navigation-item', 'margin-block-end', 'The menu', 'at least 32px tall'],
	['.godmin-navigation-item', 'color', 'The menu', 'at rest'],
	['.godmin-navigation-item:is(:hover, :focus)', 'color', 'The menu', 'at rest'],
	[".godmin-navigation-item[aria-current='page']", 'color', 'The menu', 'The current row rests'],
	[".godmin-navigation-item[aria-current='page']", 'font-weight', 'The menu', 'The current row rests'],
	['.godmin-navigation-item__icon', 'inline-size', 'The menu', "A row's 24px icon"],
	[':root', '--godmin-navigation-slide-distance', 'The sidebar slide', 'to one side'],
	[':root', '--godmin-navigation-slide-duration', 'The sidebar slide', 'curve'],
	['.godmin-navigation__screen-wrapper', 'animation-timing-function', 'The sidebar slide', 'curve'],
	[DRAWER_MOTION, 'transition-duration', 'The drawer', 'from the start edge'],
	[DRAWER_MOTION, 'transition-timing-function', 'The drawer', 'from the start edge'],
	['.godmin-layout__drawer[data-ending-style]', 'transition-duration', 'The drawer', 'lets go'],
	[BACKDROP_SWIPING, 'transition-duration', 'The drawer', 'drags'],
	['.godmin-layout', 'height', 'The frame on a phone', 'the browser leaves'],
	[BLEED_CANVAS_WITH_NOT_FOUND, 'overflow-y', 'The not found screen', 'A bleed canvas hides'],
	['.godmin-not-found__header', 'padding', 'The not found screen', 'The band is padded'],
	['.godmin-not-found__header', 'border-block-end', 'The not found screen', 'A line runs under the band'],
	['.godmin-not-found__header', 'background-color', 'The not found screen', 'Behind the band'],
	['.godmin-not-found__head', 'min-block-size', 'The not found screen', 'The row of the title'],
	['.godmin-not-found__content', 'padding', 'The not found screen', 'Under the band'],
]) }

/** The rule that times the sidebar while a press of Menu hides or shows it. */
const MENU_MOVING = '.godmin-layout--menu-moving > .godmin-layout__sidebar'

/** The rule that times the sidebar while a press of Menu hides it. */
const MENU_HIDING = '.godmin-layout--menu-moving > .godmin-layout__sidebar--hidden'

/** The rule that moves the start of the canvas while a press of Menu hides or shows the sidebar. */
const CANVAS_MOVING = ':where(.godmin-layout--menu-moving) .godmin-layout__canvas'

/** A frame with a bar. */
const BAR_FRAME = '.godmin-layout:has(> .godmin-bar)'

/** The rule that keeps the canvas off the start edge in a frame with a bar and no sidebar. */
const BAR_CANVAS_WITHOUT_SIDEBAR = `:where(${BAR_FRAME}:not(:has(> .godmin-layout__sidebar))) .godmin-layout__canvas`

/** The trail of the screen inside the title box. */
const BOX_TRAIL = '.godmin-bar__box-trail > .godmin-page__breadcrumbs'

/** The rule that gives the bar its height below `EDGE_BREAKPOINT`, from the block that opens it. */
const PHONE_BAR = '@media (max-width: 781px) {\n\t\t:root'

/** The rule that gives Menu and each place their slot in the bar below `EDGE_BREAKPOINT`. */
const PHONE_SLOT = '.godmin-layout__menu,\n\t\t.godmin-bar__button'

/** Each admin bar value the admin bar page gives. */
const ADMIN_BAR: ValueTable = { page: 'admin-bar.md', values: valuesOf([
	[':root', '--godmin-bar-height', 'The bar', 'From 782px up the bar'],
	[MENU_MOVING, 'transition-duration', 'Hiding the menu', 'A hide moves'],
	[MENU_MOVING, 'transition-timing-function', 'Hiding the menu', 'A hide moves'],
	[MENU_HIDING, 'transition-timing-function', 'Hiding the menu', 'A hide moves'],
	[MENU_HIDING, 'transition-delay', 'Hiding the menu', 'A hide moves'],
	[`${BAR_FRAME} > .godmin-layout__sidebar--hidden`, 'transform', 'Hiding the menu', 'A hide moves'],
	[CANVAS_MOVING, 'transition', 'Hiding the menu', 'The canvas start moves'],
	[':root', '--godmin-bar-box-width', 'The title box', 'The box is'],
	['.godmin-bar__box', 'block-size', 'The title box', 'tall, 12px'],
	['.godmin-bar__box', 'border', 'The title box', 'Its border'],
	['.godmin-bar__box', 'border-radius', 'The title box', 'Its corners'],
	['.godmin-bar__box', 'padding-inline', 'The title box', 'at its start and'],
	['.godmin-bar__box', 'gap', 'The title box', 'three columns'],
	['.godmin-bar__box', 'background', 'The title box', 'Behind it'],
	[`${BOX_TRAIL} :is(a, .godmin-page__separator)`, 'font-size', 'The title box', 'Its links and slashes'],
	[`${BOX_TRAIL} :is(a, .godmin-page__separator)`, 'font-weight', 'The title box', 'Its links and slashes'],
	[`${BOX_TRAIL} :is(a, .godmin-page__separator)`, 'line-height', 'The title box', 'Its links and slashes'],
	[`${BOX_TRAIL} .godmin-page__separator`, 'color', 'The title box', 'Each slash paints'],
	['.godmin-bar__box-end', 'gap', 'Actions in the box', 'after the main'],
	['.godmin-bar__global', 'gap', 'The places', 'from the next'],
	['.godmin-bar__global', 'padding-inline', 'The places', 'The group of places'],
	['.godmin-bar__global', 'margin-inline-start', 'The places', 'The group of places'],
	['.godmin-bar__end', 'padding-inline-start', 'The places', 'The end of the bar pads'],
	[BAR_CANVAS_WITHOUT_SIDEBAR, 'margin-inline-start', 'The canvas under the bar', 'start edge too'],
	[PHONE_BAR, '--godmin-bar-height', 'On a phone', 'The bar is'],
	[PHONE_SLOT, 'inline-size', 'On a phone', 'Each slot is'],
	[PHONE_SLOT, 'block-size', 'On a phone', 'Each slot is'],
]) }

/** The section of the frame page on what a screen reader hears when the screen changes. */
const SPOKEN = 'What a screen reader hears when the screen changes'

/** The sections of other pages that speak of the frame, by page and heading, that point to the frame page instead. */
const FRAME_LOOKS = [
	['motion.md', 'The sidebar slide'],
	['motion.md', 'The phone drawer'],
	['motion.md', 'Between screens'],
	['motion.md', 'Reduced motion'],
	['layout.md', 'The frame'],
	['layout.md', 'Breakpoints'],
	['layout.md', 'Right-to-left languages'],
	['accessibility.md', 'Where focus goes'],
	['accessibility.md', 'Landmarks and names'],
	['accessibility.md', 'What a screen reader hears'],
	['custom-properties.md', 'Public custom properties'],
	['color.md', 'Raw colors on purpose'],
	['radius-and-elevation.md', 'Elevation'],
	['record-pages.md', 'While a record loads'],
	['loading.md', 'Moving between pages'],
	['loading.md', 'What a screen reader hears'],
	['usage/framing-an-application.md', 'The sidebar menu'],
	['usage/framing-an-application.md', 'What happens on a small screen'],
	['usage/framing-an-application.md', 'Routes and the frame'],
	['usage/screens.md', 'Page'],
	['usage/screens.md', 'NavigationScreen'],
]

/** The sections of other pages that speak of the bar, by page and heading, that point to the admin bar page instead. */
const SECTIONS_ABOUT_BAR = [
	['layout.md', 'The frame'],
	['layout.md', 'Breakpoints'],
	['layout.md', 'Right-to-left languages'],
	['motion.md', 'Hiding the menu'],
	['motion.md', 'Reduced motion'],
	['accessibility.md', 'The focus ring'],
	['accessibility.md', 'Where focus goes'],
	['usage/framing-an-application.md', 'The admin bar'],
	['usage/framing-an-application.md', 'What happens on a small screen'],
	['usage/screens.md', 'Page'],
]

/** The value tables of the Design System pages that give values the stylesheet sets. */
const VALUE_TABLES = [TOASTS, LOADING, LISTS, RECORDS, FRAME, ADMIN_BAR]

/** The pixel values the lists page gives that no usage section on how a list looks may repeat. */
const LIST_NUMBERS = [24, 48, 16, 8, 13, 12, 20, 64, 32, 4, 640, 782, 783, 280].map(
	(pixels) => new RegExp(`\\b${pixels}px\\b`),
)

/** The usage sections on how a list looks, each by its page and heading, that leave every value to the lists page. */
const LIST_LOOKS = [
	...[
		'A list page',
		'The view in the address',
		'Columns',
		'Tabs above a list',
		'Notices above a list',
		'The title field',
		'Lists that stay custom',
	].map((heading) => ['usage/lists.md', heading]),
	['usage/screens.md', 'Stylesheet helpers'],
]

/** The pixel values the record pages page gives that no usage section on a page may repeat. */
const RECORD_NUMBERS = [13, 15, 32, 40, 160, 240, 400, 560, 824, 832].map(
	(pixels) => new RegExp(`\\b${pixels}px\\b`),
)

/** The usage sections on how a page looks, each by its page and heading, that leave every value to that page. */
const RECORD_LOOKS = ['Page', 'Stylesheet helpers'].map((heading) => ['usage/screens.md', heading])

/** The values the loading page gives that no usage page or other section may repeat. */
const LOADING_NUMBERS = [
	/\b150ms\b/,
	/\b200ms\b/,
	/\b300ms\b/,
	/\b400ms\b/,
	/\b500ms\b/,
	/\b0\.5\b/,
	/\b1s\b/,
	/\b100dvh\b/,
]

/** The motion tokens of the fade WordPress gives an image after its skeleton. */
const IMAGE_FADE = ['--wpds-motion-duration-lg', '--wpds-motion-easing-subtle']

/** Finds a design token a page names with its value in brackets after it, such as `--wpds-border-width-xs` (1px). */
const TOKEN_WITH_VALUE = /`(--wpds-[a-z0-9-]+)` \(([^()`\s]+)\)/g

/**
 * Returns the value a constant of the toaster source holds, as written.
 * @param name - The constant, such as `DISMISS_AFTER`.
 * @returns The text after the equals sign.
 */
function toasterValue(name: string): string {
	const found = new RegExp(`const ${name} = (.+)`).exec(toaster)
	if (found === null) {
		throw new Error(`the toaster sets no ${name}`)
	}
	return found[1]
}

/**
 * Returns the words of the hint a plain toast gives a screen reader, as the toaster sets them.
 * @returns The hint without its quotes.
 */
function toastHint(): string {
	return toasterValue('DISMISS_LABEL').slice(1, -1)
}

/** A value with what its page and the stylesheet give for it. */
interface ValuePassage extends PageValue {
	/** The file name of the page. */
	page: string
	/** The bullet or paragraph of the page that gives the value, its spaces made single, empty when missing. */
	passage: string
	/** The design tokens and raw timings the stylesheet sets for the value, or else each of its layers, spaces single. */
	parts: string[]
}

/** Each Design System page by file name and each usage page by `usage/` and file name, split by heading. */
const sections = new Map(
	[
		...pages,
		['usage/lists.md', listsPage],
		['usage/screens.md', screensPage],
		['usage/framing-an-application.md', framingPage],
	].map(([name, text]) => [
		name,
		new Map(text.split('\n## ').map((part) => [part.slice(0, part.indexOf('\n')), part])),
	]),
)

/** The sections of the loading page, each by its heading, the heading line included. */
const loading = sections.get('loading.md') ?? new Map<string, string>()

/** Returns the first group of a match, failing when the pattern found nothing. */
function groupOf(found: RegExpExecArray | null): string {
	if (found === null) {
		throw new Error('the pattern found nothing')
	}
	return found[1]
}

/** The width of a record column, the gap between two and the room at their sides, in pixels, as the tokens set them. */
const [COLUMN_WIDTH, COLUMN_GAP, SIDE_ROOM] = ['surface-width-md', 'gap-xl', 'padding-xs'].map((name) =>
	Number(groupOf(new RegExp(`--wpds-dimension-${name}:\\s*(\\d+)px;`).exec(tokenSheet))),
)

/** Returns the bullets and paragraphs of a section, spaces made single, none when the page has no such section. */
function passagesOf(section: string | undefined): string[] {
	return (section ?? '').split(/\n(?:- |\n)/).map((passage) => passage.replace(/\s+/g, ' '))
}

/** Returns each value of a page with the passage that gives it and the parts the stylesheet sets. */
function valuePassagesOf({ page, values }: ValueTable): ValuePassage[] {
	return values.map((value) => {
		const passages = passagesOf(sections.get(page)?.get(value.heading))
		const declaredValue = (ruleValue(value.selector, value.property) ?? '').replace(/\s+/g, ' ').trim()
		const tokensAndTimings = [
			...(declaredValue.match(/--wpds-[a-z0-9-]*[a-z0-9]/g) ?? []),
			...(declaredValue.match(TIMINGS) ?? []),
		]
		return {
			...value,
			page,
			passage: passages.find((passage) => passage.includes(value.phrase)) ?? '',
			parts: tokensAndTimings.length > 0 ? tokensAndTimings : declaredValue.split(',').map((layer) => layer.trim()),
		}
	})
}

/**
 * Returns the custom properties a text uses or declares that start with a prefix.
 * @param text - The text to search.
 * @param prefix - The start of the names, such as `--wpds-`.
 * @returns The names, each once.
 */
function namesIn(text: string, prefix: string): Set<string> {
	return new Set(text.match(new RegExp(`${prefix}[a-z0-9-]*[a-z0-9]`, 'g')) ?? [])
}

/**
 * Returns the custom properties a stylesheet declares that start with a prefix.
 * @param sheet - The stylesheet text.
 * @param prefix - The start of the names, such as `--godmin-`.
 * @returns The names, each once.
 */
function declaredIn(sheet: string, prefix: string): Set<string> {
	return new Set([...sheet.matchAll(new RegExp(`(${prefix}[a-z0-9-]+)\\s*:`, 'g'))].map((found) => found[1]))
}

/**
 * Returns the hex colours a text names, short or long, leaving out heading links such as `#bad-add`.
 * @param text - The text to search.
 * @returns The colours in lower case, each once.
 */
function coloursIn(text: string): string[] {
	const found = text.match(/(?<![\w(])#(?:[0-9a-f]{6}|[0-9a-f]{3})\b(?!-)/gi) ?? []
	return [...new Set(found.map((colour) => colour.toLowerCase()))]
}

test.each([
	'overview.md',
	'color.md',
	'layout.md',
	'radius-and-elevation.md',
	'typography.md',
	'motion.md',
	'accessibility.md',
	'custom-properties.md',
	'toasts.md',
	'notices.md',
	'loading.md',
	'lists.md',
	'record-pages.md',
	'dialogs.md',
	'frame.md',
	'admin-bar.md',
])('the Design System holds %s', (name) => {
	expect([...pages.keys()]).toContain(name)
})

test('every design token a page names exists in the design system', () => {
	const tokens = declaredIn(tokenSheet, '--wpds-')

	expect([...namesIn(allPages, '--wpds-')].filter((name) => !tokens.has(name))).toEqual([])
})

test('every value a page gives in brackets after a design token is the value the design system sets', () => {
	const given = [...allPages.replace(/\s+/g, ' ').matchAll(TOKEN_WITH_VALUE)]
	const set = (token: string) => groupOf(new RegExp(`${token}:\\s*([^;]+);`).exec(tokenSheet))

	expect(given.length, 'the pages give values after design tokens').toBeGreaterThan(0)
	expect(given.filter(([, token, value]) => set(token) !== value).map(([pair]) => pair)).toEqual([])
})

test('the overview page names every kind of design token the installed theme sets', () => {
	const tokenKinds = new Set([...declaredIn(tokenSheet, '--wpds-')].map((token) => token.split('-')[3]))
	const tokenNameSection = sections.get('overview.md')?.get('Reading a token name') ?? ''

	expect([...tokenKinds].filter((kind) => !tokenNameSection.includes(`\`${kind}\``))).toEqual([])
})

test('the pages give a ticked checkbox the accent and a selected row none, as the installed packages do', () => {
	const tickedCheckboxRule = groupOf(
		/\[aria-checked=true\]\{([^}]*)\}/.exec(installedModuleWithStyles(CHECKBOX_MODULE)),
	)
	const accentPassages = [overviewPage, pages.get('overview.md'), listsPage].map((page) =>
		passagesOf(page).find((passage) => /accents?\b.*focus ring/.test(passage)),
	)

	expect(tickedCheckboxRule).toContain('background-color:var(--wpds-color-background-interactive-brand-strong,')
	expect(ruleOf('.dataviews-view-table tr.is-selected', dataviews)).not.toContain('interactive-brand')
	for (const accentPassage of accentPassages) {
		expect(accentPassage).toContain('ticked checkbox')
		expect(accentPassage).not.toContain('selected row')
	}
})

test('every godmin custom property a page names is declared in the stylesheet', () => {
	const declared = declaredIn(stylesheet, '--godmin-')

	expect([...namesIn(allPages, '--godmin-')].filter((name) => !declared.has(name))).toEqual([])
})

test('the custom properties page names every custom property the stylesheet declares', () => {
	const named = namesIn(pages.get('custom-properties.md') ?? '', '--godmin-')

	expect([...declaredIn(stylesheet, '--godmin-')].filter((name) => !named.has(name))).toEqual([])
})

test.each(Object.entries(breakpoints))('the layout page gives %s its value', (name, value) => {
	expect(pages.get('layout.md') ?? '').toContain(`| \`${name}\` | \`${value}\` |`)
})

test('the colour reader finds short and long hex colours but no heading link', () => {
	const text = 'Text is `#fff` on `#26292b`, see [the canvas](#the-canvas), [a bad add](#bad-add) and [face](#face).'

	expect(coloursIn(text)).toEqual(['#fff', '#26292b'])
})

test('every colour a page names is set in the source', () => {
	expect(coloursIn(allPages).filter((colour) => !source.includes(colour))).toEqual([])
})

test('the toasts page gives how long each kind of toast stays, as the toaster sets it', () => {
	const page = pages.get('toasts.md') ?? ''

	expect(page).toContain(`${Number(toasterValue('DISMISS_AFTER')) / 1000} seconds`)
	expect(page).toContain(`${Number(toasterValue('ACTION_DISMISS_AFTER')) / 1000} seconds`)
})

test.each(VALUE_TABLES.flatMap(valuePassagesOf))(
	'the $page page gives the $selector $property as the stylesheet sets it',
	(pageValue) => {
		expect(ruleValue(pageValue.selector, pageValue.property), 'the stylesheet sets the value').toBeDefined()
		expect(pageValue.passage, `the ${pageValue.heading} section says nothing with "${pageValue.phrase}"`).not.toBe('')
		expect(pageValue.parts.filter((part) => !pageValue.passage.includes(part))).toEqual([])
	},
)

test.each(VALUE_TABLES)('the $page page names no design token beside a value the stylesheet lacks', (table) => {
	const used = new Map<string, string[]>()
	for (const { passage, parts } of valuePassagesOf(table)) {
		used.set(passage, [...(used.get(passage) ?? []), ...parts])
	}
	const extra = [...used].flatMap(([passage, parts]) =>
		[...namesIn(passage, '--wpds-')].filter((token) => !parts.includes(token)),
	)

	expect(extra).toEqual([])
})

test('the loading page gives the waits and the pulse of a list as the installed DataViews sets them', () => {
	const pulse = ruleOf(`${MOTION_ALLOWED}.dataviews-view-table.is-refreshing`, dataviews)
	const footer = ruleOf(`${MOTION_ALLOWED}.dataviews-footer .is-refreshing`, dataviews)
	const still = ruleOf('.dataviews-view-table.is-refreshing', dataviews)
	const given = [
		`${groupOf(/delay: (\d+)/.exec(installedFile(LAYOUT_MODULE)))}ms`,
		`${groupOf(/options = \{ delay: (\d+) \}/.exec(installedFile(DELAY_MODULE)))}ms`,
		groupOf(/animation: dataviews-pulse (\S+) /.exec(pulse)),
		`\`${groupOf(/animation: dataviews-pulse \S+ (\S+) /.exec(pulse))}\``,
		`\`${groupOf(/@keyframes dataviews-pulse \{[^@]*?50% \{\s*opacity: ([\d.]+)/.exec(dataviews))}\``,
	]
	const list = loading.get('A list') ?? ''

	expect(footer, 'the footer pulses as the table does').toBe(pulse)
	expect(given.filter((part) => !list.includes(part))).toEqual([])
	expect(new Set(list.match(/\b\d+ms\b/g)), 'a wait DataViews does not set').toEqual(new Set(given.slice(0, 2)))
	expect(loading.get('Reduced motion')).toContain(`\`${groupOf(/opacity: ([\d.]+)/.exec(still))}\``)
})

test('the loading page pulses the bulk bar with the rows and the footer, as the installed DataViews sheet does', () => {
	const pulse = ruleOf(`${MOTION_ALLOWED}.dataviews-view-table.is-refreshing`, dataviews)
	const bar = ruleOf(`${MOTION_ALLOWED}${BULK_BAR_REFRESHING}`, dataviews)
	const still = ruleOf(BULK_BAR_REFRESHING, dataviews)
	const list = (loading.get('A list') ?? '').replace(/\s+/g, ' ')

	expect(bar, 'the bulk bar pulses as the table does').toBe(pulse)
	expect(still).toMatch(/opacity: 0\.5;/)
	expect(dataviews, 'the bulk bar of a grid pulses').not.toContain('.dataviews-view-grid__bulk-actions-header.is-')
	expect(list).toContain('The old rows, the bulk bar and the footer stay on screen.')
	expect(list).toContain('the rows and the footer pulse, and in a table the bulk bar too.')
	expect(loading.get('Reduced motion')?.replace(/\s+/g, ' ')).toContain('its footer and the bulk bar of a table stay')
})

test('the loading page says the first load spinner of a list is the ui Spinner the installed components draw', () => {
	const spinnerSource = installedFile(SPINNER_MODULE)
	const spinnerAlias = groupOf(/import \{ Spinner as (\S+) \} from "@wordpress\/ui";/.exec(spinnerSource))
	const spinnerPassage = passagesOf(loading.get('A list')).find((text) => text.includes('`@wordpress/components`')) ?? ''

	expect(spinnerSource).toContain(`return /* @__PURE__ */ jsx(${spinnerAlias}, {`)
	expect(spinnerPassage).toContain('the `Spinner` of `@wordpress/ui`')
	expect(spinnerPassage).not.toMatch(/quarter circle|accent color|grey ring/)
})

test('the loading page names the size and color the installed design system spinner draws with', () => {
	const spinner = installedModuleWithStyles(UI_SPINNER_MODULE)
	const tokens = [/[{;]height:var\((--wpds-[\w-]+)/, /[{;]color:var\((--wpds-[\w-]+)/].map((pattern) =>
		groupOf(pattern.exec(spinner)),
	)

	const screen = loading.get('A screen') ?? ''

	expect(tokens.filter((token) => !screen.includes(token))).toEqual([])
})

test('the loading page gives the image fade after a skeleton with the motion tokens the installed theme sets', () => {
	const section = loading.get('A preview whose shape is known') ?? ''
	const given = IMAGE_FADE.flatMap((token) => [
		`\`${token}\``,
		groupOf(new RegExp(`${token}:\\s*([^;]+);`).exec(tokenSheet)),
	])

	expect(given.filter((part) => !section.includes(part))).toEqual([])
})

test('the usage pages leave every loading value to the loading page', () => {
	const usageLoading = usage.slice(0, usage.indexOf('## Toasts\n'))
	const lists = sections.get('usage/lists.md')?.get('A list that loads') ?? ''

	expect(lists, 'the lists page has a section on a list that loads').not.toBe('')
	expect(LOADING_NUMBERS.filter((value) => value.test(usageLoading) || value.test(lists))).toEqual([])
})

test('the motion page leaves every loading value to the loading page', () => {
	const section = sections.get('motion.md')?.get('Loading') ?? ''

	expect(section, 'the motion page has a Loading section').not.toBe('')
	expect(LOADING_NUMBERS.filter((value) => value.test(section))).toEqual([])
})

test('the toasts page says each toast corner follows the corner radius setting, as the toaster sets no preset', () => {
	const toastCorners = valuePassagesOf(TOASTS).filter((pageValue) => pageValue.property === 'border-radius')

	expect(toaster, 'the toaster sets no corner preset of its own').not.toMatch(/cornerRadius=/)
	expect(toastCorners.map((pageValue) => pageValue.selector)).toEqual([
		'.godmin-toast',
		'.godmin-toast__action:focus-visible',
	])
	expect(toastCorners.filter((pageValue) => !pageValue.passage.includes('corner radius setting'))).toEqual([])
})

test('the motion page leaves the toast timings to the toasts page, and the corner page fixes no toast corner', () => {
	const motionTokenRows = (pages.get('motion.md') ?? '').split('\n').filter((line) => /^\| `--wpds-motion-/.test(line))
	const toastMotionRows = motionTokenRows.filter((row) => /toast/i.test(row))
	const toastCornerPassages = (pages.get('radius-and-elevation.md') ?? '')
		.split('\n\n')
		.filter((passage) => /toast/i.test(passage))

	expect(toastMotionRows.length, 'the motion page names the tokens of the toast motion').toBeGreaterThan(0)
	expect(toastMotionRows.filter((row) => !row.endsWith('| Toast motion, see [Motion](./toasts.md#motion) |'))).toEqual(
		[],
	)
	expect(toastCornerPassages.filter((passage) => /every preset|keeps? the corners/.test(passage))).toEqual([])
})

test('the toasts page gives the hint a plain toast speaks, as the toaster sets it', () => {
	expect(pages.get('toasts.md') ?? '').toContain(`"${toastHint()}"`)
})

test('the toasts page gives how long the snackbar of the installed components release stays', () => {
	const snackbar = installedFile(SNACKBAR_MODULE)
	const { version } = JSON.parse(installedFile('@wordpress/components/package.json')) as { version: string }
	const seconds = ['NOTICE_TIMEOUT', 'NOTICE_TIMEOUT_WITH_ACTIONS'].map(
		(name) => `${Number(groupOf(new RegExp(`const ${name} = ([\\d.e]+);`).exec(snackbar))) / 1000} seconds`,
	)
	const passage = passagesOf(sections.get('toasts.md')?.get('How long a toast stays')).find((text) =>
		text.includes("WordPress's own snackbar"),
	)

	expect(passage, 'the toasts page says nothing on the WordPress snackbar').toBeDefined()
	expect([`\`@wordpress/components\` ${version}`, ...seconds].filter((part) => !passage?.includes(part))).toEqual([])
})

test('the usage page leaves every toast value to the toasts page', () => {
	const section = usage.slice(usage.indexOf('## Toasts\n')).split('\n## ')[0]
	const values = ['6000', '10000', '6 seconds', '10 seconds', toastHint(), 'white']

	expect(section, 'the usage page has a Toasts section').toMatch(/^## Toasts\n/)
	expect(values.filter((value) => section.includes(value))).toEqual([])
})

test('the usage pages leave every list value to the lists page', () => {
	const found = LIST_LOOKS.map(([page, heading]) => {
		const section = sections.get(page)?.get(heading)
		const values = section === undefined ? ['no such section'] : LIST_NUMBERS.filter((value) => value.test(section))
		return `${page} ${heading}: ${values.map(String).join(' ')}`
	})

	expect(found.filter((line) => !line.endsWith(': '))).toEqual([])
})

test('the usage pages leave every record value to the record pages page', () => {
	const found = RECORD_LOOKS.map(([page, heading]) => {
		const section = sections.get(page)?.get(heading)
		const values = section === undefined ? ['no such section'] : RECORD_NUMBERS.filter((value) => value.test(section))
		return `${page} ${heading}: ${values.map(String).join(' ')}`
	})

	expect(found.filter((line) => !line.endsWith(': '))).toEqual([])
})

test('the screens page matches every router link of its tabs and breadcrumbs examples on its own address only', () => {
	const found = ['PageTabs', 'PageBreadcrumbs'].map((heading) => {
		const section = sections.get('usage/screens.md')?.get(heading) ?? ''
		const links = [...section.matchAll(/<Link [^>]*\/>/g)].map(([link]) => link)
		const loose = links.filter((link) => !link.includes('activeOptions={{ exact: true }}'))
		return `${heading}: ${(links.length === 0 ? ['no router link'] : loose).join(' ')}`
	})

	expect(found.filter((line) => !line.endsWith(': '))).toEqual([])
})

test('the record pages page gives the width the columns fold at, as the tokens add up', () => {
	const fold = COLUMN_WIDTH * 2 + COLUMN_GAP

	expect(sections.get('record-pages.md')?.get('When both do not fit')).toContain(`${fold}px`)
})

test('the record pages page gives the width the columns fold at on a bleed canvas, as the tokens add up', () => {
	const fold = COLUMN_WIDTH * 2 + COLUMN_GAP + 2 * SIDE_ROOM
	const passage = passagesOf(sections.get('record-pages.md')?.get('When both do not fit')).find((text) =>
		text.includes('bleed canvas'),
	)

	expect(passage).toContain(`${fold}px`)
	expect(passage).toContain(`${SIDE_ROOM}px`)
})

test('the record pages page keeps the padding above the details to the columns side by side', () => {
	const passage = passagesOf(sections.get('record-pages.md')?.get('What scrolls')).find((text) =>
		text.includes('above its'),
	)

	expect(ruleValue('.godmin-page__aside', 'padding-block-start')).toContain('--godmin-page-stacked')
	expect(passage).toContain('side by side')
	expect(passage).toContain('only the main work does')
})

test('counts the ring room of both columns in the width they fold at', () => {
	expect(ruleValue('.godmin-page__split', '--godmin-page-stacked')).toContain('2 * var(--wpds-dimension-padding-xs)')
})

test('the record pages page gives the gap inside each column, as Page sets it', () => {
	const page = readFileSync(resolve(import.meta.dirname, '../src/page.tsx'), 'utf8')
	const passage = passagesOf(sections.get('record-pages.md')?.get('The two columns')).find((text) =>
		text.includes('Inside each column'),
	)

	expect(page).toMatch(/gap="lg" className="godmin-page__main"/)
	expect(page).toMatch(/gap="lg" className="godmin-page__aside"/)
	expect(passage).toContain('`--wpds-dimension-gap-lg`')
})

/** The phrases the Saving section of the record pages page holds, each a point of WordPress's settings pages. */
const SAVING_PHRASES = [
	'Save sits in the page actions on every record page',
	'It reads "Save changes" on a record that exists',
	'A field that fails its check never turns Save off',
	'`loadingAnnouncement`',
	'so the reader can keep typing',
	'stays unsaved once the save ends',
	'A notice at the top of the main work',
	'waits for the save, then asks only if something is still unsaved',
]

test.each(SAVING_PHRASES)("the Saving section of the record pages page says %s, as WordPress's settings pages do", (
	phrase,
) => {
	const section = (sections.get('record-pages.md')?.get('Saving') ?? '').replace(/\s+/g, ' ')

	expect(section).toContain(phrase)
})

test('the toast and error notice sections send a failed record save to the Saving rules', () => {
	const toastSection = usage.slice(usage.indexOf('### What goes in a toast\n')).split(/\n##+ /)[0]
	const errorNoticeSection = sections.get('usage/screens.md')?.get('ErrorNotice') ?? ''

	expect(toastSection).toContain('](./design-system/record-pages.md#saving)')
	expect(errorNoticeSection).toContain('](./design-system/record-pages.md#saving)')
})

test('the lists page names the line DataViews draws beside its pinned actions, as the installed sheet sets it', () => {
	const actionsLineRule = ruleOf(ACTIONS_LINE_SELECTOR, dataviews)
	const lineValues = [
		groupOf(/^\s*width: var\(--wpds-[\w-]+, (\d+px)\);/m.exec(actionsLineRule)),
		`\`${groupOf(/^\s*background-color: var\((--wpds-[\w-]+)/m.exec(actionsLineRule))}\``,
	]
	const pinnedActionsPassage = passagesOf(sections.get('lists.md')?.get('A wide table')).find((passage) =>
		passage.includes('actions column stays pinned'),
	)

	expect(pinnedActionsPassage, 'the A wide table section says the actions column stays pinned').toBeDefined()
	expect(lineValues.filter((lineValue) => !(pinnedActionsPassage ?? '').includes(lineValue))).toEqual([])
})

test('the lists page gives the edge a table with no row actions ends at, as the installed sheet sets it', () => {
	const [endEdgeToken] = tokensOf(ruleOf(NO_ACTIONS_EDGE_SELECTOR, dataviews), 'width')
	const listEdgesPassage = passagesOf(sections.get('lists.md')?.get('A list page')).find((passage) =>
		passage.includes('table with no row actions'),
	)

	expect(listEdgesPassage).toContain(`\`${endEdgeToken}\``)
})

test('the lists page gives how wide a column draws and where a long value ends, as the installed sheet does', () => {
	const columnWidthRule = ruleOf(COLUMN_WIDTH_SELECTOR, dataviews)
	const columnWidths = [/min-width: (\d+)ch;/, /max-width: (\d+)ch;/].map((pattern) =>
		groupOf(pattern.exec(columnWidthRule)),
	)
	const columnsPassage = passagesOf(sections.get('lists.md')?.get('Columns')).find((passage) =>
		passage.includes('title column takes the free room'),
	)

	expect(ruleOf(LONG_VALUE_SELECTOR, dataviews), 'DataViews cuts a long value after three lines').toMatch(
		/\sline-clamp: 3;/,
	)
	expect(columnsPassage).toContain(`from ${columnWidths.join(' to ')} characters`)
	expect(columnsPassage).toContain('past three lines')
	expect(columnsPassage).toContain('"Show more"')
})

test('the lists page gives the empty state values the installed design system sets', () => {
	const sheet = installedModuleWithStyles(EMPTY_STATE_MODULE)
	const tokens = [
		/[{;]max-width:var\((--wpds-[\w-]+)/,
		/__icon\{background-color:var\((--wpds-[\w-]+)/,
		/__root\{[^}]*?;gap:var\((--wpds-[\w-]+)/,
		/[{;]margin-block-start:var\((--wpds-[\w-]+)/,
	].map((pattern) => `\`${groupOf(pattern.exec(sheet))}\``)
	const sideBySidePhrase = `side by side from ${groupOf(/@media \(min-width:(\d+px)\)/.exec(sheet))} wide`
	const section = (sections.get('lists.md')?.get('An empty list') ?? '').replace(/\s+/g, ' ')

	expect([...tokens, sideBySidePhrase].filter((part) => !section.includes(part))).toEqual([])
})

test('the lists page names the breakpoint and the list width the frozen columns start above, as the sheet does', () => {
	const blockStart = stylesheet.lastIndexOf('@media (', stylesheet.indexOf('.godmin-page__list--wide'))
	const windowWidth = Number(groupOf(/^@media \(width > (\d+)px\)/.exec(stylesheet.slice(blockStart))))
	const breakpointName = Object.entries(breakpoints).find(([, value]) => value === windowWidth)?.[0]
	const listWidth = groupOf(/@container dataviews-wrapper \(width > (\d+px)\)/.exec(stylesheet))
	const section = (sections.get('lists.md')?.get('A wide table') ?? '').replace(/\s+/g, ' ')

	expect(breakpointName, `no breakpoint is ${windowWidth}, the widest window the block leaves out`).toBeDefined()
	expect(section).toContain(`In a window wider than \`${breakpointName}\``)
	expect(section).toContain(`a list wider than ${listWidth}`)
})

test('the pages name the breakpoint an open part pads less below, as the stylesheet opens its container query', () => {
	const below = Number(groupOf(/@container godmin-table \(max-width: (\d+)px\)/.exec(stylesheet)))
	const edge = Object.entries(breakpoints).find(([, value]) => value === below + 1)?.[0]
	const custom = (sections.get('lists.md')?.get('Tables that stay custom') ?? '').replace(/\s+/g, ' ')
	const row = (pages.get('layout.md') ?? '').split('\n').find((line) => line.startsWith(`| \`${edge}\` |`))

	expect(edge, `no breakpoint is ${below + 1}, the narrowest box an open part pads in full`).toBeDefined()
	expect(custom).toContain(`In a box under \`${edge}\``)
	expect(row).toContain('(./lists.md#tables-that-stay-custom)')
})

/** One property of the rule a selector opens in the stylesheet. */
interface RuleProperty {
	selector: string
	property: string
}

/**
 * Returns the pixels of the first design token a rule gives a property, as the installed theme sets it.
 * @param declared - The selector the rule starts with, and the property, such as padding.
 * @returns The token in pixels.
 */
function tokenPixels(declared: RuleProperty): number {
	const token = groupOf(/var\((--wpds-[\w-]+)\)/.exec(ruleValue(declared.selector, declared.property) ?? ''))
	return Number(groupOf(new RegExp(`${token}:\\s*(\\d+)px;`).exec(tokenSheet)))
}

test('the lists page gives the step of each nested table as the frame of the card around it adds up', () => {
	const frame = [
		{ selector: DETAIL_CELL, property: 'padding' },
		{ selector: DETAIL_BODY, property: 'border' },
	].reduce((sum, declared) => sum + tokenPixels(declared), 0)
	const steps = [DETAIL_BODY, NARROW_DETAIL].map((selector) => frame + tokenPixels({ selector, property: 'padding' }))
	const nested = passagesOf(sections.get('lists.md')?.get('Tables that stay custom')).find((text) =>
		text.includes('steps in'),
	)

	expect(nested, 'the Tables that stay custom section says how far a nested table steps in').toBeDefined()
	expect(steps.filter((step) => !nested?.includes(`${step}px`))).toEqual([])
})

/** The table rows of other pages that name the open part of a table row: the page, how the row starts, the tokens. */
const DETAIL_TOKENS: [string, string, string][] = [
	['color.md', '| The open part of a row', '--wpds-color-'],
	['radius-and-elevation.md', '| `--wpds-border-radius-lg`', '--wpds-border-radius-'],
]

test.each(DETAIL_TOKENS)(
	'the %s row "%s" names the open part of a table row and its %s tokens',
	(page, start, kind) => {
		const row = (pages.get(page) ?? '').split('\n').find((line) => line.startsWith(start)) ?? ''
		const tokens = [...namesIn(ruleOf(DETAIL_BODY, stylesheet), kind)]

		expect(tokens.length, 'the stylesheet paints the open part with such tokens').toBeGreaterThan(0)
		expect(row).toContain('`godmin-table__detail-body`')
		expect(tokens.filter((name) => !row.includes(`\`${name}\``))).toEqual([])
	},
)

/** Returns the table row of a page that starts with the given text, none when the page has no such row. */
function tableRowOf(pageName: string, rowStart: string): string | undefined {
	return pages.get(pageName)?.split('\n').find((line) => line.startsWith(rowStart))
}

test('the ring and corner pages place the ring of a table title link and row label as the stylesheet draws it', () => {
	const ringRow = tableRowOf('accessibility.md', '| The title link of a `godmin-table`')
	const cornerRow = tableRowOf('radius-and-elevation.md', '| `--wpds-border-radius-sm`')

	for (const part of ['.godmin-table__title a', TOGGLE]) {
		expect(ruleValue(`${part}:focus-visible`, 'outline-offset'), part).toBe('var(--wpds-border-width-focus)')
		expect(ruleValue(`${part}:focus-visible`, 'border-radius'), part).toBe('var(--wpds-border-radius-sm)')
	}
	expect(ringRow).toContain('the label that opens one of its rows | Outside the part, as far out as the ring is wide')
	expect(cornerRow).toContain('the title link of a `godmin-table` and the label that opens one of its rows')
})

test('the lists page leaves the reload timing to the loading page', () => {
	const section = sections.get('lists.md')?.get('After a write of your own') ?? ''

	expect(section, 'the lists page has a section on a write of your own').not.toBe('')
	expect(LOADING_NUMBERS.filter((value) => value.test(section))).toEqual([])
})

test('the lists pages put the bulk bar over the table head and the count in the footer, as DataViews does', () => {
	const footer = installedFile(FOOTER_MODULE)
	const overlay = /"dataviews-view-table__bulk-actions-overlay"[\s\S]*?jsx\(BulkActionToolbar\b/
	const listPage = passagesOf(sections.get('lists.md')?.get('A list page'))
	const filling = passagesOf(sections.get('usage/lists.md')?.get('The list fills the page'))
	const bar = listPage.find((text) => text.includes('bulk bar')) ?? ''
	const fills = filling.find((text) => text.includes('footer')) ?? ''

	expect(installedFile(TABLE_MODULE)).toMatch(overlay)
	expect(footer).toMatch(/jsx\(DataViewsItemCount\b/)
	expect(footer).not.toMatch(/\bBulk(?:ActionToolbar|SelectionCheckbox)\b/)
	expect(bar).toContain('covers the table head')
	expect(fills).toContain('item count')
	expect(fills).not.toMatch(/select all/i)
})

test('the pages name the bulk bar among the parts of a list that DataViews makes inert as it reloads', () => {
	const overlay = /"dataviews-view-table__bulk-actions-overlay"[\s\S]*?inert: inertValue\(([^)]+)\)/
	const passages = [...pages.values(), listsPage].flatMap(passagesOf)
	const inert = passages.filter((text) => /\binert\b/.test(text) && /\bfooter\b/.test(text))

	expect(groupOf(overlay.exec(installedFile(TABLE_MODULE)))).toBe('!!isLoading')
	expect(inert.length, 'no page says what turns inert').toBeGreaterThan(0)
	expect(inert.filter((text) => !text.includes('bulk bar'))).toEqual([])
	expect(passages.filter((text) => /\btable (?:or|and) the footer\b/.test(text))).toEqual([])
})

test('the lists pages put the bulk actions of a narrow list in one Actions menu, as DataViews does', () => {
	const bulk = installedFile(BULK_MODULE)
	const narrow = passagesOf(sections.get('lists.md')?.get('Columns')).find((text) =>
		text.startsWith('From `DENSE_BREAKPOINT`'),
	)
	const columns = sections.get('usage/lists.md')?.get('Columns')?.replace(/\s+/g, ' ')
	const back = passagesOf(sections.get('usage/lists.md')?.get('Putting the focus back on a row')).find((text) =>
		text.includes('reads `bulk`'),
	)

	expect(bulk).toContain('const isMobile = useViewportMatch("medium", "<");')
	expect(bulk).toMatch(/isMobile \? actionsToShow\.length > 0 && \/\* @__PURE__ \*\/ jsxs\(Menu\.Root\b/)
	expect(bulk).toContain('children: [__("Actions"),')
	expect([narrow, columns, back].filter((text) => !text?.includes('one Actions menu'))).toEqual([])
})

/** Returns the passage of a dialogs page section that holds some words, spaces single, empty when none does. */
function dialogPassage(heading: DialogSection, phrase: string): string {
	return passagesOf(sections.get('dialogs.md')?.get(heading)).find((passage) => passage.includes(phrase)) ?? ''
}

test.each(DIALOG_SHEET)('the dialogs page gives in %s, beside "%s", the token %s finds in the installed sheet', (
	heading,
	phrase,
	pattern,
) => {
	const token = groupOf(pattern.exec(installedModuleWithStyles(CONFIRM_MODULE)))
	const passage = dialogPassage(heading, phrase)

	expect(passage, `the ${heading} section says nothing with "${phrase}"`).not.toBe('')
	expect(passage).toContain(`\`${token}\``)
})

test('the dialogs page gives the dimmed layer as the installed sheet paints it', () => {
	const alpha = groupOf(
		/__backdrop\{background-color:rgba\(0,0,0,\.(\d+)\)/.exec(installedModuleWithStyles(CONFIRM_MODULE)),
	)

	expect(dialogPassage('Inside the card', 'dimmed with')).toContain(`\`rgba(0, 0, 0, 0.${alpha})\``)
})

test('the dialogs page gives the scale the card grows from', () => {
	const scale = groupOf(/scale\(\.(\d)\)/.exec(installedModuleWithStyles(CONFIRM_MODULE)))

	expect(dialogPassage('Motion', 'grows from')).toContain(`grows from 0.${scale} of its size`)
})

test('the dialogs page says the dimmed layer appears at once, as the installed sheet orders it', () => {
	const sheet = installedModuleWithStyles(CONFIRM_MODULE)
	const backdrop = sheet.slice(sheet.indexOf('__backdrop{'), sheet.indexOf('__popup{'))
	const startingRuleAt = backdrop.indexOf('[data-starting-style]{opacity:0}')

	expect(startingRuleAt, 'the backdrop starts hidden').toBeGreaterThan(-1)
	expect(backdrop.indexOf('[data-open]{opacity:1}'), 'the open rule wins as it comes later').toBeGreaterThan(
		startingRuleAt,
	)
	expect(dialogPassage('Motion', 'dimmed layer')).toContain('appears at once')
})

test('the dialogs page gives the floor width at the width the sheet switches', () => {
	const sheet = installedModuleWithStyles(CONFIRM_MODULE)
	const switchWidth = groupOf(/@media \(min-width:(\d+)px\)\{\.[\w-]+__popup\{min-width:var\(--wpds-/.exec(sheet))

	expect(dialogPassage('Size and place', 'its floor')).toContain(`From ${switchWidth}px wide`)
})

test('the dialogs page gives the shadow token and its layers as the installed sheet paints them', () => {
	const sheet = installedModuleWithStyles(CONFIRM_MODULE)
	const shadowToken = groupOf(/box-shadow:var\((--wpds-[\w-]+),/.exec(sheet))
	const shadowFallback = groupOf(/box-shadow:var\(--wpds-[\w-]+,([^)]+)\)/.exec(sheet))
	const layers = [...shadowFallback.matchAll(/(0 \d+px \d+px) #000000([0-9a-f]{2})/g)].map(
		([, offsets, alpha]) => `\`${offsets}\` at ${Math.round((Number.parseInt(alpha, 16) / 255) * 100)}%`,
	)
	const shadowPassage = dialogPassage('Inside the card', 'shadow')

	expect(layers).toHaveLength(4)
	expect(shadowPassage).toContain(`\`${shadowToken}\``)
	expect(layers.filter((layer) => !shadowPassage.includes(layer))).toEqual([])
})

test('the dialogs page gives the gap between the buttons of a confirm, as the installed alert dialog sets it', () => {
	const step = groupOf(/direction: "row",\s*gap: "(\w+)",\s*justify: "flex-end"/.exec(installedFile(CONFIRM_MODULE)))
	const token = groupOf(new RegExp(`\\b${step}: "var\\((--wpds-[\\w-]+)`).exec(installedFile(STACK_MODULE)))

	expect(dialogPassage('Inside the card', 'Cancel first')).toContain(`\`${token}\``)
})

test('the dialogs page gives the Cancel of a confirm, as the installed alert dialog draws it', () => {
	const close =
		/\b_?AlertDialog\.Close,\s*\{\s*render: [^\n]*jsx\(Button, \{\s*variant: "minimal",\s*tone: "neutral"\s*\}\)/

	expect(installedFile(CONFIRM_MODULE)).toMatch(close)
	expect(dialogPassage('Inside the card', 'In a confirm Cancel')).toContain('no border and takes the neutral tone')
})

/** A text of a confirm, named as the installed alert dialog draws it. */
type ConfirmText = 'title' | 'description' | 'failure'

/** The patterns finding the text variant the installed alert dialog gives each text of a confirm. */
const VARIANT_OF: Record<ConfirmText, RegExp> = {
	title: /variant: "([\w-]+)",\s*render: [^\n]*\b_?AlertDialog\.Title\b/,
	description: /variant: "([\w-]+)",\s*render: [^\n]*\b_?AlertDialog\.Description\b/,
	failure: /variant: "([\w-]+)",\s*className: \w+\["error-message"\]/,
}

/** Returns the variant the installed alert dialog gives a text of a confirm, and that variant's font size token. */
function textStyleOf(text: ConfirmText): { variant: string; sizeToken: string } {
	const variant = groupOf(VARIANT_OF[text].exec(installedFile(CONFIRM_MODULE)))
	const fontSizePattern = new RegExp(`__${variant}\\{[^}]*?--_wp-ui-text-font-size:var\\((--wpds-[\\w-]+)`)
	return { variant, sizeToken: groupOf(fontSizePattern.exec(installedModuleWithStyles(TEXT_MODULE))) }
}

test('the dialogs page gives the text sizes of a confirm, as the installed alert dialog draws them', () => {
	const [title, body, failure] = (['title', 'description', 'failure'] as const).map(textStyleOf)

	expect(dialogPassage('Inside the card', 'The title is')).toContain(`\`${title.variant}\`, at \`${title.sizeToken}\``)
	expect(dialogPassage('Inside the card', 'The body text')).toContain(`The body text is at \`${body.sizeToken}\``)
	expect(dialogPassage('A failed write', 'under the buttons')).toContain(`\`${failure.sizeToken}\``)
})

test('the dialogs page gives the width of the one size the installed alert dialog draws', () => {
	const popup = installedModuleWithStyles(CONFIRM_MODULE)
	const sizeClassPattern = /className: clsx\(\s*\w+\.popup,\s*className,\s*\w+\["([\w-]+)"\]\s*\)/
	const size = groupOf(sizeClassPattern.exec(popup))
	const token = groupOf(new RegExp(`__${size}\\{max-width:var\\((--wpds-[\\w-]+)`).exec(popup))

	expect(dialogPassage('Size and place', 'A confirm is at most')).toContain(`\`${token}\``)
})

test('the dialogs page gives the gap between the fields of a form dialog, as the form sets it', () => {
	const step = groupOf(/render=\{<form [^>]*\/>\} direction="column" gap="(\w+)"/.exec(formDialog))
	const token = groupOf(new RegExp(`\\b${step}: "var\\((--wpds-[\\w-]+)`).exec(installedFile(STACK_MODULE)))

	expect(dialogPassage('Inside the card', 'fields of a form dialog')).toContain(`\`${token}\``)
})

test('the dialogs page gives a form dialog the width of a confirm, the default of the installed dialog', () => {
	const sizeClassPattern = /className: clsx\(\s*\w+\.popup,\s*className,\s*\w+\["is-([\w-]+)"\]\s*\)/
	const confirmSize = groupOf(sizeClassPattern.exec(installedFile(CONFIRM_MODULE)))

	expect(formDialog).not.toMatch(/<Dialog\.Popup[^>]*\bsize=/)
	expect(groupOf(/\bsize = "(\w+)"/.exec(installedFile(DIALOG_MODULE)))).toBe(confirmSize)
	expect(dialogPassage('Size and place', 'A form dialog')).toContain('takes the same width')
})

test('the dialogs page says unsaved work asks in red, and that a save that leaves passes the guard', () => {
	const section = sections.get('dialogs.md')?.get('Leaving with unsaved work') ?? ''

	expect(unsavedDialog).toMatch(/<ConfirmDialog\s+intent="irreversible"/)
	expect(section).toContain('irreversible confirm')
	expect(section).toContain('`ignoreBlocker: true`')
	expect(pages.get('record-pages.md')).toContain('](./dialogs.md#leaving-with-unsaved-work)')
})

test('the dialogs page says a move while a save runs waits for it, as isSaving tells the dialog', () => {
	const section = sections.get('dialogs.md')?.get('Leaving with unsaved work') ?? ''

	expect(unsavedDialog).toMatch(/\bisSaving\b/)
	expect(section).toContain('Pass `isSaving` while a save runs')
})

test('the dialogs page gives the Cancel of a form dialog, as the form draws it', () => {
	expect(formDialog).toMatch(/<Dialog\.Action variant="outline" tone="neutral"/)
	expect(dialogPassage('Inside the card', 'In a form dialog Cancel')).toContain('an outline and takes the neutral tone')
})

test('the dialogs page gives the rule the installed DataViews states for an action label, with no ellipsis', () => {
	const words = passagesOf(sections.get('dialogs.md')?.get('The words'))

	expect(installedFile(DATAVIEWS_TYPES)).toContain('Provide the label without an ellipsis.')
	expect(words.filter((passage) => passage.includes('label carries no ellipsis'))).toHaveLength(1)
	expect(words.filter((passage) => passage.includes('ends with an ellipsis'))).toEqual([])
})

/** Returns the words a dialog shows once its write ran past the time limit, online then offline, as the source asks. */
function timeOutWords(): [string, string] {
	const found = /navigator\.onLine\s*\?\s*__\('([^']+)'\)\s*:\s*__\('([^']+)'\)/.exec(dialogOpen)
	if (found === null) {
		throw new Error('the dialogs pick no time-out words by navigator.onLine')
	}
	return [found[1], found[2]]
}

test('the dialogs page gives the time-out words online and offline as the dialogs ask for them', () => {
	const [online, offline] = timeOutWords()
	const passages = passagesOf(sections.get('dialogs.md')?.get('While a write runs'))
	const saying = (words: string) => passages.filter((passage) => passage.includes(`"${words}"`))

	expect(saying(online), 'the page never gives the online words').not.toEqual([])
	expect(saying(offline).filter((passage) => passage.includes('offline')), 'no offline words').not.toEqual([])
})

test('the dialogs page takes the time limit from AdminRoot and hands the signal to the write', () => {
	const section = (sections.get('dialogs.md')?.get('While a write runs') ?? '').replace(/\s+/g, ' ')

	expect(section).toContain('`writeTimeout` of `AdminRoot`')
	expect(section).toContain('`fetch(url, { signal })`')
})

test('the dialogs page says a dialog taken off the page keeps the limit of its write and speaks nothing', () => {
	const section = (sections.get('dialogs.md')?.get('While a write runs') ?? '').replace(/\s+/g, ' ')

	expect(section).toContain('takes a dialog off the page while its write runs, the write keeps its time limit')
	expect(section).toContain('Nothing the write answers is shown or spoken')
	expect(section).toContain('shows what the write answered while it was hidden')
})

test('the dialogs page says the signal stops the request while the server may still finish the write', () => {
	const section = (sections.get('dialogs.md')?.get('While a write runs') ?? '').replace(/\s+/g, ' ')

	expect(section).toContain('so the request stops once the time limit runs out')
	expect(section).toContain('The server may still finish a write it already received')
	expect(section).toContain('make a write safe to send twice')
})

test('the dialogs page reads any rejection after the signal fired as the time-out', () => {
	const section = (sections.get('dialogs.md')?.get('While a write runs') ?? '').replace(/\s+/g, ' ')

	expect(section).toContain('Once the signal fired, any rejection counts as the time-out')
	expect(section).not.toContain('Any other rejection still goes on to your app')
})

test('the dialogs page gives Infinity as no limit and says any other value no timer holds throws', () => {
	const section = (sections.get('dialogs.md')?.get('While a write runs') ?? '').replace(/\s+/g, ' ')

	expect(section).toContain('Pass `Infinity` to set no limit')
	expect(section).toContain('makes `AdminRoot` throw as it renders, in every build')
})

test('the dialogs page gives a row for a write past the time limit in the table of when a dialog closes', () => {
	const rows = (sections.get('dialogs.md')?.get('When a dialog closes') ?? '').split('\n')

	expect(rows.filter((row) => row.startsWith('| ') && row.includes('time limit'))).toHaveLength(1)
})

test("the frame usage page names the time-out words among godmin's own words", () => {
	const section = (sections.get('usage/framing-an-application.md')?.get("godmin's own words") ?? '').replace(
		/\s+/g,
		' ',
	)

	expect(timeOutWords().filter((words) => !section.includes(`"${words}"`))).toEqual([])
})

test('the usage pages leave every dialog value to the dialogs page', () => {
	const found = DIALOG_LOOKS.map(([page, heading]) => {
		const section = sections.get(page)?.get(heading)
		const values = section === undefined ? ['no such section'] : DIALOG_NUMBERS.filter((value) => value.test(section))
		return `${page} ${heading}: ${values.map(String).join(' ')}`
	})

	expect(found.filter((line) => !line.endsWith(': '))).toEqual([])
})

/** Tells whether a value stands in a text as a whole word, spaces made single. */
function standsIn(value: string, text: string): boolean {
	const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
	return new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`).test(text.replace(/\s+/g, ' '))
}

test('the value reader finds a value as a whole word only', () => {
	expect(['0ms', '50px', 'ease-out'].map((value) => standsIn(value, 'over 200ms on `ease-in-out`, 150px'))).toEqual([
		false,
		false,
		false,
	])
	expect(['0ms', '1 second'].map((value) => standsIn(value, 'takes `0ms` after 1\nsecond'))).toEqual([true, true])
})

test('the other pages leave every frame value, as the stylesheet sets it by selector, to the frame page', () => {
	const parts = valuePassagesOf(FRAME).flatMap((pageValue) => pageValue.parts.filter((part) => part !== ''))
	const values = [...new Set(parts), `${TITLE_WAIT / 1000} second`]
	const found = FRAME_LOOKS.map(([page, heading]) => {
		const section = sections.get(page)?.get(heading)
		const repeatedValues =
			section === undefined ? ['no such section'] : values.filter((value) => standsIn(value, section))
		const missingLink = section !== undefined && !section.includes('frame.md#') ? ['no link to the frame page'] : []
		return `${page} ${heading}: ${[...repeatedValues, ...missingLink].join(' ')}`
	})

	expect(values, 'the frame values the guard looks for').toContain('100dvh')
	expect(found.filter((line) => !line.endsWith(': '))).toEqual([])
})

test('the other pages leave every bar value, as the stylesheet sets it by selector, to the admin bar page', () => {
	const values = [
		...new Set(valuePassagesOf(ADMIN_BAR).flatMap((pageValue) => pageValue.parts.filter((part) => part !== ''))),
	]
	const problemsBySection = SECTIONS_ABOUT_BAR.map(([page, heading]) => {
		const section = sections.get(page)?.get(heading)
		const repeatedValues =
			section === undefined ? ['no such section'] : values.filter((value) => standsIn(value, section))
		const missingLink = section !== undefined && !section.includes('admin-bar.md#') ? ['no link to the bar page'] : []
		return `${page} ${heading}: ${[...repeatedValues, ...missingLink].join(' ')}`
	})

	expect(values, 'the admin bar values the guard looks for').toContain('46px')
	expect(problemsBySection.filter((line) => !line.endsWith(': '))).toEqual([])
})

test('the frame page gives how long a record may hold its title, as the screen title store sets it', () => {
	const passage = passagesOf(sections.get('frame.md')?.get(SPOKEN)).find((text) =>
		text.includes('loads after it opens'),
	)

	expect(passage, `the ${SPOKEN} section says nothing on a record that loads after it opens`).toBeDefined()
	expect(passage).toContain(`${TITLE_WAIT / 1000} second`)
})

test('the frame page names the width the sidebar slide stops below, as the stylesheet opens its block', () => {
	const stop = stylesheet.lastIndexOf('.godmin-navigation__screen-wrapper {')
	const opens = stylesheet.lastIndexOf('@media (', stop)
	const below = Number(groupOf(/^@media \(max-width: (\d+)px\)/.exec(stylesheet.slice(opens))))
	const edge = Object.entries(breakpoints).find(([, value]) => value === below + 1)?.[0]
	const section = (sections.get('frame.md')?.get('The sidebar slide') ?? '').replace(/\s+/g, ' ')

	expect(stylesheet.slice(stop, stylesheet.indexOf('}', stop)), 'the last wrapper rule stops the slide').toMatch(
		/animation-duration: 0s;/,
	)
	expect(edge, `no breakpoint is ${below + 1}, the first width the slide plays at`).toBeDefined()
	expect(section).toContain(`\`${edge}\` (${below + 1}px)`)
})

/** Returns the motion tokens the values of a value table hold, each once. */
function motionTokensOf(table: ValueTable): string[] {
	const parts = valuePassagesOf(table).flatMap((pageValue) => pageValue.parts)
	return [...new Set(parts.filter((part) => part.startsWith('--wpds-motion-')))]
}

/** Returns the rows of the motion page's token table that start with one of some tokens. */
function motionRowsOf(tokens: string[]): string[] {
	return (pages.get('motion.md') ?? '')
		.split('\n')
		.filter((line) => tokens.some((token) => line.startsWith(`| \`${token}\``)))
}

/** The link a motion token row gives to the section of the admin bar page on hiding the menu. */
const HIDING_MENU_LINK = '[Hiding the menu](./admin-bar.md#hiding-the-menu)'

test('the motion page points the tokens the drawer shares with hiding the menu to the frame and bar pages', () => {
	const menuHidingTokens = motionTokensOf(ADMIN_BAR)
	const tokens = motionTokensOf(FRAME)
	const rows = motionRowsOf(tokens)
	const expectedRowEnd =
		`| The phone drawer and hiding the menu, see [The drawer](./frame.md#the-drawer) and ${HIDING_MENU_LINK} |`

	expect(tokens.filter((token) => !menuHidingTokens.includes(token)), 'a drawer token that hides no menu').toEqual([])
	expect(rows.length, 'the motion page names the tokens of the drawer motion').toBeGreaterThan(0)
	expect(rows.filter((row) => !row.endsWith(expectedRowEnd))).toEqual([])
})

test('the motion page gives the turn, the fade and the growth of a row that opens as the stylesheet times them', () => {
	const moves = blocksOf('@media not (prefers-reduced-motion)').filter((body) => body.includes('.godmin-table__detail'))
	const timings = moves.flatMap((body) => [...body.matchAll(/transition: \S+ ([^;]+);/g)]).flatMap(([, timing]) =>
		timing.split(' '),
	)
	const section = sections.get('motion.md')?.get('Rows that open') ?? ''

	expect(timings, 'the chevron, the fade and the growth each take a duration and a curve').toHaveLength(6)
	expect(timings.filter((timing) => !standsIn(timing, section))).toEqual([])
})

test('the motion page names a row that opens among what the stylesheet animates and what reduced motion stills', () => {
	const page = pages.get('motion.md') ?? ''
	const opening = page.slice(0, page.indexOf('\n## '))
	const still = sections.get('motion.md')?.get('Reduced motion') ?? ''

	expect([opening, still].filter((text) => !text.includes('](#rows-that-open)'))).toEqual([])
})

/** The link the motion page gives to the frame page's section on the crossfade between screens. */
const CROSSFADE_LINK = '](./frame.md#the-crossfade-between-screens)'

test('the motion page names the crossfade between screens among what it times and what reduced motion stills', () => {
	const page = pages.get('motion.md') ?? ''
	const opening = page.slice(0, page.indexOf('\n## '))
	const still = sections.get('motion.md')?.get('Reduced motion') ?? ''

	expect([opening, still].filter((text) => !text.includes(CROSSFADE_LINK))).toEqual([])
})

/** A sentence that has the APG or the disclosure pattern ask for something, in either order. */
const FOCUS_ASKED = /\b(?:APG|disclosure)\b[^.]*\basks?\b|\basks?\b[^.]*\b(?:APG|disclosure)\b/i

test('the pages say the disclosure pattern moves no focus, never that it asks for one', () => {
	const passages = [...pages.values(), listsPage, screensPage].flatMap(passagesOf)
	const focus = passagesOf(sections.get('accessibility.md')?.get('Where focus goes'))

	expect(focus.filter((text) => text.includes('The WAI-ARIA disclosure pattern moves no focus'))).toHaveLength(1)
	expect(passages.filter((text) => FOCUS_ASKED.test(text))).toEqual([])
})

test('the motion page points the tokens only hiding the menu takes to the bar page, with their values', () => {
	const drawerTokens = motionTokensOf(FRAME)
	const tokens = motionTokensOf(ADMIN_BAR).filter((token) => !drawerTokens.includes(token))
	const rows = motionRowsOf(tokens)
	const tokenValueOf = (token: string) => groupOf(new RegExp(`${token}:\\s*([^;]+);`).exec(tokenSheet))
	const expectedRowStarts = tokens.map((token) => `| \`${token}\` | \`${tokenValueOf(token)}\` |`)

	expect(tokens, 'the tokens only hiding the menu takes').toContain('--wpds-motion-easing-balanced')
	expect(rows, 'the motion page names each token once').toHaveLength(tokens.length)
	expect(rows.filter((row) => !row.endsWith(`| Hiding the menu, see ${HIDING_MENU_LINK} |`))).toEqual([])
	expect(expectedRowStarts.filter((start) => !rows.some((row) => row.startsWith(start)))).toEqual([])
})
