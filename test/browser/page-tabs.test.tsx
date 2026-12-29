// SPDX-License-Identifier: Apache-2.0

import { render } from '@testing-library/react'
import { Tabs } from '@wordpress/ui'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { PageTab, PageTabs } from '../../src/page-tabs.js'
import { ROUNDING_SLACK } from '../../src/size-watch.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** The tab under test on the page, and the same tab as WordPress draws it. */
const PAGE_TAB = '.godmin-page-tabs__tab'
const WORDPRESS_TAB = '[role="tab"]'

/** What each side of the comparison draws behind a tab, read from a pseudo element. */
const PSEUDO_STYLES = [
	'backgroundColor',
	'boxShadow',
	'borderRadius',
	'opacity',
	'outlineColor',
	'outlineOffset',
	'outlineStyle',
	'outlineWidth',
	'position',
	'zIndex',
] as const

/** What the comparison reads of a tab itself. */
const TAB_STYLES = ['color', 'cursor', 'fontSize', 'fontWeight', 'lineHeight', 'whiteSpace'] as const

/** How long to wait for the shade of a tab to fade in, were it to show. */
const PAST_THE_FADE = 200

/** The room a label leaves around itself, read as edges from the box of its tab. */
const EDGES = ['top', 'bottom', 'left', 'right'] as const

/** One side of a box. */
type Edge = (typeof EDGES)[number]

/** A focus ring as the comparison reads it, each edge given as its distance inside the same edge of the tab. */
interface TabRing {
	insets: Record<Edge, number>
	color: string
	width: number
	isShown: boolean
}

/** The labels of two tabs too long to fit side by side in a narrow window. */
const LONG_LABELS = ['Published posts and pages', 'Drafts waiting for a review'] as const

/** Renders a row of WordPress's minimal tabs above a row of page tabs with the same labels. */
function BothRows() {
	return (
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Tabs.Root defaultValue="drafts">
				<Tabs.List variant="minimal">
					<Tabs.Tab value="drafts">Drafts</Tabs.Tab>
					<Tabs.Tab value="pending">Pending</Tabs.Tab>
				</Tabs.List>
				<Tabs.Panel value="drafts" />
				<Tabs.Panel value="pending" />
			</Tabs.Root>
			<PageTabs label="Status">
				<PageTab href="#drafts" current>
					Drafts
				</PageTab>
				<PageTab href="#pending">Pending</PageTab>
			</PageTabs>
		</AdminRoot>
	)
}

/** Renders a row of WordPress's minimal tabs above a row of page tabs, both with labels too long to fit. */
function BothScrollingRows() {
	const [first, second] = LONG_LABELS
	return (
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Tabs.Root defaultValue="first">
				<Tabs.List variant="minimal">
					<Tabs.Tab value="first">{first}</Tabs.Tab>
					<Tabs.Tab value="second">{second}</Tabs.Tab>
				</Tabs.List>
				<Tabs.Panel value="first" />
				<Tabs.Panel value="second" />
			</Tabs.Root>
			<PageTabs label="Status">
				<PageTab href="#first" current>
					{first}
				</PageTab>
				<PageTab href="#second">{second}</PageTab>
			</PageTabs>
		</AdminRoot>
	)
}

/** Returns the tab of a row that reads as given. */
function tabIn(selector: string, label: string): HTMLElement {
	const found = [...document.querySelectorAll<HTMLElement>(selector)].find((tab) => tab.textContent === label)
	if (found === undefined) {
		throw new Error(`no tab reads ${label}`)
	}
	return found
}

/** Returns the named computed styles of an element or of one of its pseudo elements. */
function computedStyles(element: Element, names: readonly string[], pseudo?: string): Record<string, string> {
	const style = getComputedStyle(element, pseudo) as unknown as Record<string, string>
	return Object.fromEntries(names.map((name) => [name, style[name]]))
}

/** Waits for what a tab draws on one of its pseudo elements to fade fully in. */
async function waitForFadeIn(tab: Element, pseudo: string) {
	await expect.poll(() => getComputedStyle(tab, pseudo).opacity).toBe('1')
}

/** Focuses a tab after a key press, as a reader moving by keyboard does, and waits for its shade. */
async function focusByKeyboard(tab: HTMLElement) {
	await userEvent.keyboard('{Shift}')
	tab.focus()
	await waitForFadeIn(tab, '::after')
}

/** Returns how far each edge of a box lies inside the same edge of a tab, in pixels. */
function insetsInTab(tab: Element, box: DOMRect): Record<Edge, number> {
	const tabBox = tab.getBoundingClientRect()
	return {
		top: box.top - tabBox.top,
		bottom: tabBox.bottom - box.bottom,
		left: box.left - tabBox.left,
		right: tabBox.right - box.right,
	}
}

/** Returns the focus ring a page tab draws as an outline inside its box before the label. */
function pageTabRing(tab: Element): TabRing {
	const style = getComputedStyle(tab, '::before')
	expect(style.outlineOffset, 'the ring lies inside its box').toBe(`-${style.outlineWidth}`)
	return {
		insets: Object.fromEntries(EDGES.map((edge) => [edge, Number.parseFloat(style[edge])])) as Record<Edge, number>,
		color: style.outlineColor,
		width: Number.parseFloat(style.outlineWidth),
		isShown: style.opacity === '1' && style.outlineStyle === 'solid',
	}
}

/** Returns the focus ring WordPress draws in a row that fits, the inner half of a stroke clipped to its rectangle. */
function wordpressTabRing(tab: Element): TabRing {
	const ring = tab.querySelector('svg > rect')
	if (ring === null) {
		throw new Error('the WordPress tab holds no ring')
	}
	const style = getComputedStyle(ring)
	return {
		insets: insetsInTab(tab, ring.getBoundingClientRect()),
		color: style.stroke,
		width: Number.parseFloat(style.strokeWidth) / 2,
		isShown: ring.checkVisibility(),
	}
}

/** Checks the page tab and the WordPress tab with one label draw the same thing. */
function drawsTheSame(label: string) {
	const mine = tabIn(PAGE_TAB, label)
	const theirs = tabIn(WORDPRESS_TAB, label)

	expect(computedStyles(mine, TAB_STYLES), `the ${label} tab`).toEqual(computedStyles(theirs, TAB_STYLES))
	expect(computedStyles(mine, [...PSEUDO_STYLES, ...EDGES], '::after'), `what the ${label} tab draws`).toEqual(
		computedStyles(theirs, [...PSEUDO_STYLES, ...EDGES], '::after'),
	)
}

test('draws a resting tab as WordPress draws one', () => {
	render(<BothRows />)

	drawsTheSame('Pending')
})

test('draws the current tab as WordPress draws a selected tab', () => {
	render(<BothRows />)

	drawsTheSame('Drafts')
})

test('draws a tab under the pointer as WordPress does', async () => {
	render(<BothRows />)

	await userEvent.hover(tabIn(WORDPRESS_TAB, 'Pending'))
	await waitForFadeIn(tabIn(WORDPRESS_TAB, 'Pending'), '::after')
	const theirs = computedStyles(tabIn(WORDPRESS_TAB, 'Pending'), [...PSEUDO_STYLES, ...EDGES], '::after')
	await userEvent.hover(tabIn(PAGE_TAB, 'Pending'))
	await waitForFadeIn(tabIn(PAGE_TAB, 'Pending'), '::after')

	expect(computedStyles(tabIn(PAGE_TAB, 'Pending'), [...PSEUDO_STYLES, ...EDGES], '::after')).toEqual(theirs)
})

test('leaves the current tab plain under the pointer, as WordPress does', async () => {
	render(<BothRows />)

	await userEvent.hover(tabIn(PAGE_TAB, 'Drafts'))
	await new Promise((done) => setTimeout(done, PAST_THE_FADE))

	expect(getComputedStyle(tabIn(PAGE_TAB, 'Drafts'), '::after').opacity).toBe('0')
})

test('shades a tab the keyboard reaches as WordPress does', async () => {
	render(<BothRows />)
	await focusByKeyboard(tabIn(WORDPRESS_TAB, 'Drafts'))
	const theirs = computedStyles(tabIn(WORDPRESS_TAB, 'Drafts'), [...PSEUDO_STYLES, ...EDGES], '::after')
	await focusByKeyboard(tabIn(PAGE_TAB, 'Drafts'))

	expect(computedStyles(tabIn(PAGE_TAB, 'Drafts'), [...PSEUDO_STYLES, ...EDGES], '::after')).toEqual(theirs)
})

test('rings a tab the keyboard reaches in a row that fits where WordPress rings its tab', async () => {
	render(<BothRows />)
	await focusByKeyboard(tabIn(WORDPRESS_TAB, 'Drafts'))
	const theirs = wordpressTabRing(tabIn(WORDPRESS_TAB, 'Drafts'))
	await focusByKeyboard(tabIn(PAGE_TAB, 'Drafts'))
	await waitForFadeIn(tabIn(PAGE_TAB, 'Drafts'), '::before')

	expect(theirs.isShown).toBe(true)
	expect(pageTabRing(tabIn(PAGE_TAB, 'Drafts'))).toEqual(theirs)
})

test('rings a tab the keyboard reaches in a scrolling row inside the row, as WordPress does', async () => {
	await page.viewport(240, 600)
	render(<BothScrollingRows />)
	const [label] = LONG_LABELS
	const row = document.querySelector('.godmin-page-tabs') as HTMLElement
	const wordpressRow = document.querySelector('[role="tablist"]') as HTMLElement
	await expect.poll(() => row.classList.contains('godmin-page-tabs--scrolling')).toBe(true)
	await expect.poll(() => wordpressRow.className).toContain('is-scrolling')

	await focusByKeyboard(tabIn(WORDPRESS_TAB, label))
	await waitForFadeIn(tabIn(WORDPRESS_TAB, label), '::before')
	const theirs = computedStyles(tabIn(WORDPRESS_TAB, label), [...PSEUDO_STYLES, ...EDGES], '::before')
	await focusByKeyboard(tabIn(PAGE_TAB, label))
	await waitForFadeIn(tabIn(PAGE_TAB, label), '::before')

	expect(theirs.outlineStyle).toBe('solid')
	expect(computedStyles(tabIn(PAGE_TAB, label), [...PSEUDO_STYLES, ...EDGES], '::before')).toEqual(theirs)
})

test('underlines the current tab as wide as its label, in the colour of the WordPress line', () => {
	render(<BothRows />)
	const tab = tabIn(PAGE_TAB, 'Drafts').getBoundingClientRect()
	const line = document.querySelector('.godmin-page-tabs__line') as HTMLElement
	const indicator = document.querySelector('[role="tablist"] > [class*="indicator"]') as HTMLElement
	const box = line.getBoundingClientRect()

	expect(box.left).toBe(tab.left)
	expect(box.right).toBe(tab.right)
	expect(box.bottom).toBe(tab.bottom)
	expect(box.height).toBe(indicator.getBoundingClientRect().height)
	expect(getComputedStyle(line).backgroundColor).toBe(getComputedStyle(indicator).backgroundColor)
})

test('keeps the row of a narrow window scrolling, with the ring inside the tab', async () => {
	await page.viewport(240, 600)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<PageTabs label="Status">
				<PageTab href="#one" current>
					Published posts and pages
				</PageTab>
				<PageTab href="#two">Drafts waiting for a review</PageTab>
			</PageTabs>
		</AdminRoot>,
	)
	const row = document.querySelector('.godmin-page-tabs') as HTMLElement

	await expect.poll(() => row.classList.contains('godmin-page-tabs--scrolling')).toBe(true)
	expect(getComputedStyle(row).overflowX).toBe('auto')
	expect(getComputedStyle(tabIn(PAGE_TAB, 'Published posts and pages'), '::before').content).toBe('""')
})

test('opens a row too wide for its space on its current tab', async () => {
	await page.viewport(240, 600)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<PageTabs label="Status">
				<PageTab href="#one">Published posts and pages</PageTab>
				<PageTab href="#two" current>
					Drafts waiting for a review
				</PageTab>
			</PageTabs>
		</AdminRoot>,
	)
	const row = document.querySelector('.godmin-page-tabs') as HTMLElement
	const tab = tabIn(PAGE_TAB, 'Drafts waiting for a review')

	await expect.poll(() => row.classList.contains('godmin-page-tabs--scrolling')).toBe(true)
	expect(tab.getBoundingClientRect().right).toBeLessThanOrEqual(row.getBoundingClientRect().right + ROUNDING_SLACK)
	await expect.poll(() => row.classList.contains('godmin-page-tabs--overflowing-first')).toBe(true)
})

test('shows the current tab once a row narrows past it', async () => {
	await page.viewport(900, 600)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<PageTabs label="Status">
				<PageTab href="#one">Published posts and pages</PageTab>
				<PageTab href="#two" current>
					Drafts waiting for a review
				</PageTab>
			</PageTabs>
		</AdminRoot>,
	)
	const row = document.querySelector('.godmin-page-tabs') as HTMLElement
	expect(row.classList.contains('godmin-page-tabs--scrolling')).toBe(false)

	await page.viewport(240, 600)
	await expect.poll(() => row.classList.contains('godmin-page-tabs--scrolling')).toBe(true)

	await expect
		.poll(() => tabIn(PAGE_TAB, 'Drafts waiting for a review').getBoundingClientRect().right)
		.toBeLessThanOrEqual(row.getBoundingClientRect().right + ROUNDING_SLACK)
})

test('lets the shade of a row that fits run past its first label', () => {
	render(<BothRows />)

	expect(getComputedStyle(document.querySelector('.godmin-page-tabs') as HTMLElement).overflowX).toBe('visible')
})
