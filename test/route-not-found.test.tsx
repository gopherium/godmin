// SPDX-License-Identifier: Apache-2.0

import { render, screen, within } from '@testing-library/react'
import { Text } from '@wordpress/ui'
import { expect, test } from 'vitest'

import { Frame } from '../src/frame.js'
import { ErrorNotice, Page, SectionTitle } from '../src/page.js'
import { RouteNotFound } from '../src/route-not-found.js'
import { installTestEnvironment, renderAdmin, setViewport } from '../src/testing.js'
import { ruleOf } from './css-rules.js'

installTestEnvironment()

/** The line the not found screen shows when it is given no content of its own. */
const NOT_FOUND_LINE = "The page you're looking for does not exist"

/** The rule that lets a bleed canvas scroll the not found screen it shows. */
const BLEED_CANVAS_WITH_NOT_FOUND = '.godmin-layout__canvas--bleed:has(.godmin-not-found)'

/**
 * Returns the header band of the not found screen.
 * @returns The band element.
 */
function notFoundHeader(): HTMLElement {
	return document.querySelector('.godmin-not-found__header') as HTMLElement
}

/**
 * Returns the content of the not found screen, under its band.
 * @returns The content element.
 */
function notFoundContent(): HTMLElement {
	return document.querySelector('.godmin-not-found__content') as HTMLElement
}

/**
 * Returns the classes WPDS Text gives its body text.
 * @returns The class names of the element it draws.
 */
function bodyTextClasses(): string[] {
	const { container, unmount } = render(<Text variant="body-md" />)
	const classes = [...(container.firstElementChild as Element).classList]
	unmount()
	return classes
}

test('draws a header band holding the h1 Route not found, then the line as a paragraph under it', () => {
	renderAdmin(<RouteNotFound />)

	expect(notFoundHeader().tagName).toBe('DIV')
	expect(within(notFoundHeader()).getByRole('heading', { level: 1, name: 'Route not found' })).not.toBeNull()
	expect(within(notFoundContent()).getByText(NOT_FOUND_LINE).tagName).toBe('P')
	expect(screen.queryByRole('banner')).toBeNull()
})

test('draws the title it is given as the h1 and the content it is given in place of the line', () => {
	renderAdmin(
		<RouteNotFound title="Add Post">
			<ErrorNotice>The draft could not be created.</ErrorNotice>
		</RouteNotFound>,
	)

	expect(within(notFoundHeader()).getByRole('heading', { level: 1, name: 'Add Post' })).not.toBeNull()
	expect(within(notFoundContent()).getByRole('alert').textContent).toContain('The draft could not be created.')
	expect(screen.queryByText(NOT_FOUND_LINE)).toBeNull()
})

test('draws the link back it is given in a paragraph of body text after its content, and none when given none', () => {
	const bodyClasses = bodyTextClasses()
	const renderResult = renderAdmin(<RouteNotFound backLink={<a href="#posts">View Posts</a>} />)
	const link = within(notFoundContent()).getByRole('link', { name: 'View Posts' })
	const line = within(notFoundContent()).getByText(NOT_FOUND_LINE)
	const linkParagraph = link.parentElement as HTMLElement

	expect(line.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
	expect(linkParagraph.tagName).toBe('P')
	expect([...linkParagraph.classList]).toEqual(bodyClasses)

	renderResult.rerender(<RouteNotFound />)

	expect(screen.queryByRole('link')).toBeNull()
	expect(notFoundContent().querySelectorAll('p')).toHaveLength(1)
})

test.each([
	{ nodeKind: 'false', emptyNode: false },
	{ nodeKind: 'null', emptyNode: null },
	{ nodeKind: 'an empty string', emptyNode: '' },
])(
	'draws the line alone when its content and its link back are $nodeKind',
	({ emptyNode }) => {
		renderAdmin(<RouteNotFound backLink={emptyNode}>{emptyNode}</RouteNotFound>)

		const paragraphs = [...notFoundContent().querySelectorAll('p')]
		expect(paragraphs.map((paragraph) => paragraph.textContent)).toEqual([NOT_FOUND_LINE])
	},
)

test('reports its title one level under the Page around it, drawing no box and leaving that Page its header', () => {
	renderAdmin(
		<Frame.Root appName="Acme">
			<Frame.Bar />
			<Frame.Canvas>
				<Page title="Section">
					<RouteNotFound />
				</Page>
			</Frame.Canvas>
		</Frame.Root>,
	)

	expect(document.querySelector('.godmin-bar__middle')?.childNodes).toHaveLength(0)
	expect(within(notFoundHeader()).getByRole('heading', { level: 1, name: 'Route not found' })).not.toBeNull()
	const pageHeader = document.querySelector('.godmin-page__header') as HTMLElement
	expect(within(pageHeader).getByRole('heading', { level: 2, name: 'Section' })).not.toBeNull()
	expect(screen.getByRole('region', { name: 'Route not found' })).not.toBeNull()
	expect(document.title).toBe('Route not found ‹ Acme')
})

test('draws its sections as h2 under its h1, also inside a Page whose own title is an h2', () => {
	const notFoundScreen = (
		<RouteNotFound>
			<SectionTitle>What you can do</SectionTitle>
		</RouteNotFound>
	)
	const { unmount } = renderAdmin(notFoundScreen)
	expect(screen.getByRole('heading', { level: 2, name: 'What you can do' })).not.toBeNull()
	unmount()

	renderAdmin(
		<Page title="Posts" headingLevel={2}>
			<SectionTitle>Drafts</SectionTitle>
			{notFoundScreen}
		</Page>,
	)

	expect(screen.getByRole('heading', { level: 3, name: 'Drafts' })).not.toBeNull()
	expect(screen.getByRole('heading', { level: 2, name: 'What you can do' })).not.toBeNull()
})

test.each([781, 1280])('keeps its band and its h1 in the page at %ipx in a frame with a bar', (width) => {
	setViewport({ width })
	renderAdmin(
		<Frame.Root>
			<Frame.Bar />
			<Frame.Canvas>
				<RouteNotFound />
			</Frame.Canvas>
		</Frame.Root>,
	)

	expect(notFoundHeader().closest('.godmin-layout__canvas')).not.toBeNull()
	expect(within(notFoundHeader()).getByRole('heading', { level: 1, name: 'Route not found' })).not.toBeNull()
	expect(document.querySelector('.godmin-bar__box')).toBeNull()
})

test('pads the band 16px by 24px over a 1px weak line on the strong surface, sticky at the canvas top', () => {
	const header = ruleOf('.godmin-not-found__header')

	expect(header).toContain('padding: var(--wpds-dimension-padding-lg) var(--wpds-dimension-padding-2xl);')
	expect(header).toContain(
		'border-block-end: var(--wpds-border-width-xs) solid var(--wpds-color-stroke-surface-neutral-weak);',
	)
	expect(header).toContain('background-color: var(--wpds-color-background-surface-neutral-strong);')
	expect(header).toContain('position: sticky;')
	expect(header).toContain('inset-block-start: calc(-1 * var(--godmin-canvas-gutter-block, 0px));')
	expect(header).toContain('z-index: 1;')
	expect(ruleOf('.godmin-not-found__head')).toContain('min-block-size: var(--wpds-dimension-size-md);')
})

test('cancels the canvas gutters so the band reaches the edges, keeping the gap under notices and in a Page', () => {
	const screenRule = ruleOf('.godmin-not-found')
	const underNotices = ':where(.godmin-layout__notices:not(:empty)) + .godmin-not-found'
	const insidePage = '.godmin-page .godmin-not-found:not(.godmin-page__main > :first-child)'

	expect(screenRule).toContain('margin-inline: calc(-1 * var(--godmin-canvas-gutter, 0px));')
	expect(screenRule).toContain('margin-block-start: calc(-1 * var(--godmin-canvas-gutter-block, 0px));')
	expect(ruleOf(`${underNotices},\n\t${insidePage}`).trim()).toBe('margin-block-start: 0;')
	expect(ruleOf('.godmin-page > .godmin-page__list > .godmin-not-found').trim()).toBe('margin-inline: 0;')
})

test('lets a bleed canvas scroll the not found screen as a padded canvas does, and hide any other overflow', () => {
	expect(ruleOf(BLEED_CANVAS_WITH_NOT_FOUND).trim()).toBe('overflow-y: auto;')
	expect(ruleOf('.godmin-layout__canvas')).toContain('overflow-y: auto;')
	expect(ruleOf('.godmin-layout__canvas--bleed')).toContain('overflow: hidden;')
})

test('pads the content 16px by 24px and cuts the title to one line with an ellipsis', () => {
	const title = ruleOf('.godmin-not-found__title')

	expect(ruleOf('.godmin-not-found__content')).toContain(
		'padding: var(--wpds-dimension-padding-lg) var(--wpds-dimension-padding-2xl);',
	)
	expect(title).toContain('overflow: hidden;')
	expect(title).toContain('text-overflow: ellipsis;')
	expect(title).toContain('white-space: nowrap;')
	expect(title).not.toContain('font-size')
	expect(title).not.toContain('font-weight')
})
