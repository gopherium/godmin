// SPDX-License-Identifier: Apache-2.0

import { screen, waitFor, within } from '@testing-library/react'
import { resetLocaleData, setLocaleData } from '@wordpress/i18n'
import { Text } from '@wordpress/ui'
import { createRef } from 'react'
import type { ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'

import spanish from '../src/list-chrome/es-ES.js'
import { PageBreadcrumb, PageBreadcrumbs } from '../src/page-breadcrumbs.js'
import { ErrorNotice, LoadMore, Page, PageTitle, SectionTitle } from '../src/page.js'
import { installTestEnvironment, renderAdmin } from '../src/testing.js'

installTestEnvironment()

afterEach(() => {
	vi.restoreAllMocks()
	resetLocaleData()
})

/**
 * Gives the DataViews scroll box the widths a browser would measure, which jsdom leaves at zero.
 * @param layout - The width the box shows and the width of everything in it, read again on every measure.
 */
function measureScrollBox(layout: { shown: number; full: number }): void {
	const isBox = (element: Element) => element.classList.contains('dataviews-layout__container')
	vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
		return isBox(this) ? layout.shown : 0
	})
	vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
		return isBox(this) ? layout.full : 0
	})
}

/**
 * Renders a list page holding a DataViews scroll box with what it is given.
 * @param props - What the scroll box holds.
 * @returns The page element.
 */
function ReportsPage({ children }: { children: ReactNode }) {
	return (
		<Page title="Reports" isList>
			<div className="dataviews-wrapper">
				<div className="dataviews-layout__container">{children}</div>
			</div>
		</Page>
	)
}

/**
 * Returns the class tokens the design system gives a sampled element.
 * @param element - The element to sample, carrying id="sample".
 * @returns The class tokens.
 */
function sampledClasses(element: React.ReactElement): string[] {
	const { container } = renderAdmin(element)
	return [...(container.querySelector('#sample') as Element).classList]
}

test('renders a section title as a level 2 heading at the large heading size', () => {
	const large = sampledClasses(<Text id="sample" variant="heading-lg" />)

	renderAdmin(<SectionTitle>Identities</SectionTitle>)

	const heading = screen.getByRole('heading', { level: 2, name: 'Identities' })
	expect([...heading.classList]).toEqual(expect.arrayContaining(large))
})

test('renders a level 3 section title at the medium heading size', () => {
	const medium = sampledClasses(<Text id="sample" variant="heading-md" />)

	renderAdmin(<SectionTitle level={3}>Sub fields</SectionTitle>)

	const heading = screen.getByRole('heading', { level: 3, name: 'Sub fields' })
	expect([...heading.classList]).toEqual(expect.arrayContaining(medium))
})

test('sets a section title apart from a field label', () => {
	const label = sampledClasses(<Text id="sample" variant="heading-sm" />)

	renderAdmin(<SectionTitle>Identities</SectionTitle>)

	const heading = screen.getByRole('heading', { level: 2, name: 'Identities' })
	expect([...heading.classList].sort()).not.toEqual([...label].sort())
})

test('passes an id and a tab index through, so a screen can move focus to a section', () => {
	renderAdmin(
		<SectionTitle id="fields" tabIndex={-1}>
			Fields
		</SectionTitle>,
	)

	const heading = screen.getByRole('heading', { level: 2, name: 'Fields' })
	expect(heading.getAttribute('id')).toBe('fields')
	expect(heading.getAttribute('tabindex')).toBe('-1')
})

test('renders the title as the page heading', () => {
	renderAdmin(<Page title="Reports">body</Page>)

	expect(screen.getByRole('heading', { level: 1, name: 'Reports' })).not.toBeNull()
	expect(screen.getByText('body')).not.toBeNull()
})

test('renders the title as a level 2 heading on a screen beside the sidebar, as admin-ui takes headingLevel', () => {
	renderAdmin(
		<Page title="Reports" headingLevel={2}>
			body
		</Page>,
	)

	expect(screen.getByRole('heading', { level: 2, name: 'Reports' })).not.toBeNull()
	expect(screen.queryByRole('heading', { level: 1 })).toBeNull()
})

test('renders a page title on its own at the level given', () => {
	renderAdmin(<PageTitle level={2}>Maria Perez</PageTitle>)

	expect(screen.getByRole('heading', { level: 2, name: 'Maria Perez' })).not.toBeNull()
})

test('renders a section title one level deeper inside a level 2 page, keeping the size of the level given', () => {
	renderAdmin(
		<>
			<SectionTitle>Large outside</SectionTitle>
			<SectionTitle level={3}>Medium outside</SectionTitle>
			<Page title="Reports" headingLevel={2} aside={<SectionTitle>Details</SectionTitle>}>
				<SectionTitle>Identities</SectionTitle>
				<SectionTitle level={3}>Sub fields</SectionTitle>
			</Page>
		</>,
	)

	const classesOf = (level: number, name: string) => [...screen.getByRole('heading', { level, name }).classList]
	expect(classesOf(3, 'Identities')).toEqual(classesOf(2, 'Large outside'))
	expect(classesOf(4, 'Sub fields')).toEqual(classesOf(3, 'Medium outside'))
	expect(screen.getByRole('heading', { level: 3, name: 'Details' })).not.toBeNull()
})

test('renders a section title at the level given inside a level 1 page, as outside any page', () => {
	renderAdmin(
		<Page title="Reports">
			<SectionTitle>Identities</SectionTitle>
			<SectionTitle level={3}>Sub fields</SectionTitle>
		</Page>,
	)

	expect(screen.getByRole('heading', { level: 1, name: 'Reports' })).not.toBeNull()
	expect(screen.getByRole('heading', { level: 2, name: 'Identities' })).not.toBeNull()
	expect(screen.getByRole('heading', { level: 3, name: 'Sub fields' })).not.toBeNull()
})

test('renders the subtitle under the title', () => {
	renderAdmin(
		<Page title="Reports" subtitle="Friday, Aug 1">
			body
		</Page>,
	)

	expect(screen.getByText('Friday, Aug 1')).not.toBeNull()
})

test('omits the subtitle when a screen gives none', () => {
	const { container } = renderAdmin(<Page title="Reports">body</Page>)

	expect(container.querySelector('.godmin-page__subtitle')).toBeNull()
})

test('renders the actions beside the title', () => {
	renderAdmin(
		<Page title="Reports" actions={<button type="button">New report</button>}>
			body
		</Page>,
	)

	expect(screen.getByRole('button', { name: 'New report' })).not.toBeNull()
})

test('renders the title and the actions on a server', () => {
	const html = renderToString(
		<Page title="Contacts" actions={<button type="button">Add</button>}>
			rows
		</Page>,
	)

	expect(html).toContain('Contacts</h1>')
	expect(html).toContain('<button type="button">Add</button>')
})

test('renders the title of a page with breadcrumbs once on a server', () => {
	const html = renderToString(
		<Page title="Maria Perez" breadcrumbs={CONTACTS_TRAIL}>
			body
		</Page>,
	)

	expect(html.match(/<h1/g)).toHaveLength(1)
	expect(html).toContain('Maria Perez</h1>')
})

test('sets the title and the actions in the page head, the first row of the page header', () => {
	const { container } = renderAdmin(
		<Page title="Reports" actions={<button type="button">New report</button>}>
			body
		</Page>,
	)

	const header = container.querySelector('.godmin-page > .godmin-page__header:first-child')
	const head = header?.querySelector(':scope > .godmin-page__head:first-child')
	expect(head?.querySelector('h1')?.textContent).toBe('Reports')
	expect(head?.textContent).toContain('New report')
})

test('wraps the actions of the page head under the title once they no longer fit beside it', () => {
	const { container } = renderAdmin(
		<Page title="Reports" actions={<button type="button">New report</button>}>
			body
		</Page>,
	)

	expect((container.querySelector('.godmin-page__head') as HTMLElement).style.flexWrap).toBe('wrap')
})

/** The trail an app gives a record page: one link back to the contacts. */
const CONTACTS_TRAIL = (
	<PageBreadcrumbs label="Breadcrumbs">
		<PageBreadcrumb href="/contacts">Contacts</PageBreadcrumb>
	</PageBreadcrumbs>
)

test('draws a page with no breadcrumbs as a navigation named Breadcrumbs that holds only its title', () => {
	const { container } = renderAdmin(<Page title="Reports">body</Page>)

	const trail = screen.getByRole('navigation', { name: 'Breadcrumbs' })
	const items = within(trail).getAllByRole('listitem')
	expect(container.querySelector('.godmin-page__head > .godmin-page__breadcrumbs:first-child')).toBe(trail)
	expect(items).toHaveLength(1)
	expect(items[0].firstElementChild).toBe(screen.getByRole('heading', { level: 1, name: 'Reports' }))
	expect(within(trail).queryByRole('link')).toBeNull()
})

test.each([[false], [null]])('treats breadcrumbs given as %s as none, naming its own trail', (breadcrumbs) => {
	renderAdmin(
		<Page title="Reports" breadcrumbs={breadcrumbs}>
			body
		</Page>,
	)

	expect(screen.getAllByRole('navigation').map((nav) => nav.getAttribute('aria-label'))).toEqual(['Breadcrumbs'])
})

test('names its own trail in the reader language from the words godmin ships', () => {
	setLocaleData(spanish)
	renderAdmin(<Page title="Reports">body</Page>)

	expect(screen.getByRole('navigation', { name: 'Migas de pan' })).not.toBeNull()
})

test('ends the trail an app gives with the page title, after the links and their slashes', () => {
	const { container } = renderAdmin(
		<Page title="Maria Perez" breadcrumbs={CONTACTS_TRAIL}>
			body
		</Page>,
	)

	const trail = screen.getByRole('navigation', { name: 'Breadcrumbs' })
	const items = within(trail).getAllByRole('listitem')
	expect(container.querySelector('.godmin-page__head > :first-child')).toBe(trail)
	expect(items.map((item) => item.textContent)).toEqual(['Contacts/', 'Maria Perez'])
	expect(items[1].firstElementChild).toBe(screen.getByRole('heading', { level: 1, name: 'Maria Perez' }))
	expect(within(items[1]).queryByRole('link')).toBeNull()
	expect(screen.getAllByRole('navigation')).toHaveLength(1)
})

test('lets the title row wrap beside breadcrumbs, as on any page', () => {
	const { container } = renderAdmin(
		<Page title="Maria Perez" breadcrumbs={CONTACTS_TRAIL}>
			body
		</Page>,
	)

	expect((container.querySelector('.godmin-page__head') as HTMLElement).style.flexWrap).toBe('wrap')
})

test('keeps the heading level beside breadcrumbs', () => {
	renderAdmin(
		<Page title="Maria Perez" headingLevel={2} breadcrumbs={CONTACTS_TRAIL}>
			body
		</Page>,
	)

	const title = screen.getByRole('heading', { level: 2, name: 'Maria Perez' })
	expect(title.parentElement?.parentElement?.parentElement).toBe(screen.getByRole('navigation'))
	expect(screen.queryByRole('heading', { level: 1 })).toBeNull()
})

test('sets no direction on the trail or its title, as admin-ui sets none', () => {
	const { container } = renderAdmin(
		<Page title="Maria Perez" breadcrumbs={CONTACTS_TRAIL}>
			body
		</Page>,
	)

	expect(container.querySelector('[dir]')).toBeNull()
})

test('sets the subtitle under the row of the title and the actions, as the WordPress page header does', () => {
	const { container } = renderAdmin(
		<Page title="Reports" subtitle="Friday, Aug 1" actions={<button type="button">New report</button>}>
			body
		</Page>,
	)

	const subtitle = screen.getByText('Friday, Aug 1')
	expect(subtitle.tagName).toBe('P')
	expect(subtitle.closest('.godmin-page__head')).toBeNull()
	expect(container.querySelector('.godmin-page__header > .godmin-page__head + .godmin-page__subtitle')).toBe(subtitle)
})

test('sets the subtitle at the body size, 13px like the WordPress page subtitle', () => {
	const body = sampledClasses(<Text id="sample" variant="body-md" />)

	renderAdmin(
		<Page title="Reports" subtitle="Friday, Aug 1">
			body
		</Page>,
	)

	expect([...screen.getByText('Friday, Aug 1').classList]).toEqual(expect.arrayContaining(body))
})

test('renders the page title at the large heading size, 15px like the WordPress page title', () => {
	const large = sampledClasses(<Text id="sample" variant="heading-lg" />)

	renderAdmin(<Page title="Reports">body</Page>)

	expect([...screen.getByRole('heading', { level: 1, name: 'Reports' }).classList]).toEqual(
		expect.arrayContaining(large),
	)
})

test('carries the shared page class, with a screen class when given one', () => {
	const { container: plain } = renderAdmin(<Page title="Reports">body</Page>)
	expect(plain.querySelector('.godmin-page')).not.toBeNull()

	const { container: classed } = renderAdmin(
		<Page title="Reports" className="acme-reports">
			body
		</Page>,
	)
	expect(classed.querySelector('.godmin-page.acme-reports')).not.toBeNull()
})

test('renders the aside beside the content, under a title spanning both', () => {
	const { container } = renderAdmin(
		<Page title="Reports" aside={<p>Details</p>}>
			<p>body</p>
		</Page>,
	)

	const split = container.querySelector('.godmin-page__split')
	expect(split?.querySelector('.godmin-page__main')?.textContent).toBe('body')
	expect(split?.querySelector('.godmin-page__aside')?.textContent).toBe('Details')
	expect(split?.contains(screen.getByRole('heading', { level: 1, name: 'Reports' }))).toBe(false)
})

test('keeps the aside after the content in reading order', () => {
	const { container } = renderAdmin(
		<Page title="Reports" aside={<p>Details</p>}>
			<p>body</p>
		</Page>,
	)

	const main = container.querySelector('.godmin-page__main')
	const aside = container.querySelector('.godmin-page__aside')

	expect(main).not.toBeNull()
	expect(aside).not.toBeNull()
	expect(main?.compareDocumentPosition(aside as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
})

/**
 * Renders nothing, as a panel with nothing to show does.
 * @returns Nothing.
 */
function Nothing() {
	return null
}

test('leaves an aside that renders nothing empty, so the stylesheet hides it', () => {
	const { container } = renderAdmin(
		<Page title="Reports" aside={<Nothing />}>
			<p>body</p>
		</Page>,
	)

	expect(container.querySelector('.godmin-page__aside:empty')).not.toBeNull()
})

test('draws the page header as a div, so a Page draws no banner', () => {
	const { container } = renderAdmin(
		<Page title="Contacts">
			<p>Rows</p>
		</Page>,
	)

	expect(container.querySelector('.godmin-page__header')?.tagName).toBe('DIV')
	expect(screen.queryByRole('banner')).toBeNull()
})

test('names the details as a region when given a label', () => {
	renderAdmin(
		<Page title="Invoice 1042" aside={<p>Details</p>} asideLabel="Invoice details">
			<p>Lines</p>
		</Page>,
	)

	const region = screen.getByRole('region', { name: 'Invoice details' })
	expect(region.classList.contains('godmin-page__aside')).toBe(true)
	expect(region.textContent).toBe('Details')
})

test('leaves the details a plain column with no label', () => {
	const { container } = renderAdmin(
		<Page title="Invoice 1042" aside={<p>Details</p>}>
			<p>Lines</p>
		</Page>,
	)

	const aside = container.querySelector('.godmin-page__aside')
	expect(aside?.hasAttribute('role')).toBe(false)
	expect(aside?.hasAttribute('aria-label')).toBe(false)
	expect(aside?.hasAttribute('tabindex')).toBe(false)
})

test('keeps a named details column out of reach of a script focus', () => {
	renderAdmin(
		<Page title="Invoice 1042" aside={<p>Details</p>} asideLabel="Invoice details">
			<p>Lines</p>
		</Page>,
	)

	expect(screen.getByRole('region', { name: 'Invoice details' }).hasAttribute('tabindex')).toBe(false)
})

test('renders one column when a screen gives no aside', () => {
	const { container } = renderAdmin(<Page title="Reports">body</Page>)

	expect(container.querySelector('.godmin-page__split')).toBeNull()
	expect(screen.getByText('body')).not.toBeNull()
})

test('sets a list body in the list wrapper, a child of the page the stylesheet takes to the canvas edges', () => {
	const { container } = renderAdmin(
		<Page title="Users" isList>
			<p>rows</p>
		</Page>,
	)

	expect(container.querySelector('.godmin-page > .godmin-page__list')?.textContent).toBe('rows')
})

test('sets no list wrapper around a body that is not a list', () => {
	const { container } = renderAdmin(<Page title="Reports">body</Page>)

	expect(container.querySelector('.godmin-page__list')).toBeNull()
})

test('names the list group with the label given, keeps it out of the tab order and lets code focus it', () => {
	const listRef = createRef<HTMLDivElement>()
	renderAdmin(
		<Page title="Posts" isList listLabel="Posts" listRef={listRef}>
			<p>rows</p>
		</Page>,
	)

	const listGroup = screen.getByRole('group', { name: 'Posts' })
	expect(listGroup.classList.contains('godmin-page__list')).toBe(true)
	expect(listGroup.tabIndex).toBe(-1)
	expect(listGroup.getAttribute('tabindex')).toBe('-1')
	expect(screen.queryByRole('region', { name: 'Posts' })).toBeNull()
	listRef.current?.focus()
	expect(document.activeElement).toBe(listGroup)
})

test('names the list a group and the details column a region on one page', () => {
	renderAdmin(
		<Page title="Invoice 1042" isList listLabel="Lines" aside={<p>Details</p>} asideLabel="Invoice details">
			<p>rows</p>
		</Page>,
	)

	expect(screen.getByRole('group', { name: 'Lines' }).classList.contains('godmin-page__list')).toBe(true)
	expect(screen.getByRole('region', { name: 'Invoice details' }).classList.contains('godmin-page__aside')).toBe(true)
	expect(screen.queryByRole('region', { name: 'Lines' })).toBeNull()
})

test('draws a list given no label and no ref as a plain wrapper, with no group role and no tab index', () => {
	const { container } = renderAdmin(
		<Page title="Users" isList>
			<p>rows</p>
		</Page>,
	)

	const list = container.querySelector('.godmin-page__list') as HTMLElement
	expect(list.hasAttribute('role')).toBe(false)
	expect(list.hasAttribute('aria-label')).toBe(false)
	expect(list.hasAttribute('tabindex')).toBe(false)
})

test('lets code focus a list given a ref and no label, still with no group role', () => {
	const listRef = createRef<HTMLDivElement>()
	const { container } = renderAdmin(
		<Page title="Users" isList listRef={listRef}>
			<p>rows</p>
		</Page>,
	)

	const list = container.querySelector('.godmin-page__list') as HTMLElement
	expect(listRef.current).toBe(list)
	expect(list.hasAttribute('role')).toBe(false)
	expect(list.hasAttribute('aria-label')).toBe(false)
	listRef.current?.focus()
	expect(document.activeElement).toBe(list)
	expect(list.getAttribute('tabindex')).toBe('-1')
})

test('sets no group around a body that is not a list, even given a label', () => {
	const listRef = createRef<HTMLDivElement>()
	const { container } = renderAdmin(
		<Page title="Reports" listLabel="Reports" listRef={listRef}>
			<p>body</p>
		</Page>,
	)

	expect(screen.queryByRole('group')).toBeNull()
	expect(container.querySelector('.godmin-page__list')).toBeNull()
	expect(listRef.current).toBeNull()
})

test('marks the list wrapper wide while its table is wider than its space, and drops the mark as it fits', async () => {
	const layout = { shown: 964, full: 1980 }
	measureScrollBox(layout)
	const { container, rerender } = renderAdmin(
		<ReportsPage>
			<table className="dataviews-view-table" />
		</ReportsPage>,
	)
	const list = container.querySelector('.godmin-page > .godmin-page__list') as HTMLElement

	expect(list.className).toBe('godmin-page__list godmin-page__list--wide')

	layout.full = 964
	rerender(
		<ReportsPage>
			<div className="dataviews-no-results">No reports yet</div>
		</ReportsPage>,
	)

	await waitFor(() => expect(list.className).toBe('godmin-page__list'))
})

test('hands the list wrapper to a ref object and to a ref function alike', () => {
	const refObject = createRef<HTMLDivElement>()
	const refFunction = vi.fn()
	const { container } = renderAdmin(
		<>
			<Page title="Reports" isList listRef={refObject}>
				<p>rows</p>
			</Page>
			<Page title="Users" isList listRef={refFunction}>
				<p>rows</p>
			</Page>
		</>,
	)

	const [reportsList, usersList] = container.querySelectorAll('.godmin-page__list')
	expect(refObject.current).toBe(reportsList)
	expect(refFunction).toHaveBeenLastCalledWith(usersList)
})

test('runs the cleanup a ref function returns as the list wrapper leaves, in place of handing it null', () => {
	const cleanup = vi.fn()
	const refFunction = vi.fn(() => cleanup)
	const { unmount } = renderAdmin(
		<Page title="Users" isList listRef={refFunction}>
			<p>rows</p>
		</Page>,
	)

	expect(cleanup).not.toHaveBeenCalled()

	unmount()

	expect(cleanup).toHaveBeenCalledOnce()
	expect(refFunction).toHaveBeenCalledOnce()
})

test('hands null to a ref function with no cleanup and to a ref object as the list wrapper leaves', () => {
	const refObject = createRef<HTMLDivElement>()
	const refFunction = vi.fn()
	const { unmount } = renderAdmin(
		<>
			<Page title="Reports" isList listRef={refObject}>
				<p>rows</p>
			</Page>
			<Page title="Users" isList listRef={refFunction}>
				<p>rows</p>
			</Page>
		</>,
	)

	unmount()

	expect(refObject.current).toBeNull()
	expect(refFunction).toHaveBeenLastCalledWith(null)
})

test('moves the list wrapper to a new ref, running the cleanup of the old one', () => {
	const cleanup = vi.fn()
	const firstRefFunction = vi.fn(() => cleanup)
	const secondRefFunction = vi.fn()
	const { container, rerender } = renderAdmin(
		<Page title="Users" isList listRef={firstRefFunction}>
			<p>rows</p>
		</Page>,
	)

	rerender(
		<Page title="Users" isList listRef={secondRefFunction}>
			<p>rows</p>
		</Page>,
	)

	expect(cleanup).toHaveBeenCalledOnce()
	expect(secondRefFunction).toHaveBeenCalledWith(container.querySelector('.godmin-page__list'))
})

test('keeps a list inside the main column beside an aside', () => {
	const { container } = renderAdmin(
		<Page title="Users" isList aside={<p>Details</p>}>
			<p>rows</p>
		</Page>,
	)

	expect(container.querySelector('.godmin-page__main > .godmin-page__list')?.textContent).toBe('rows')
	expect(container.querySelector('.godmin-page > .godmin-page__list')).toBeNull()
})

test('renders a page title on its own for a screen building its own chrome', () => {
	renderAdmin(<PageTitle variant="heading-md">Maria Perez</PageTitle>)

	expect(screen.getByRole('heading', { level: 1, name: 'Maria Perez' })).not.toBeNull()
})

test('load more renders nothing without a next page', () => {
	renderAdmin(
		<LoadMore query={{ hasNextPage: false, isFetchingNextPage: false, fetchNextPage: vi.fn() }}>
			Load more
		</LoadMore>,
	)

	expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull()
})

test('load more fetches the next page on click', () => {
	const fetchNextPage = vi.fn().mockResolvedValue(undefined)
	renderAdmin(
		<LoadMore query={{ hasNextPage: true, isFetchingNextPage: false, fetchNextPage }}>
			Load more
		</LoadMore>,
	)

	screen.getByRole('button', { name: 'Load more' }).click()

	expect(fetchNextPage).toHaveBeenCalledOnce()
})

test('load more disables while a page is in flight', () => {
	renderAdmin(
		<LoadMore query={{ hasNextPage: true, isFetchingNextPage: true, fetchNextPage: vi.fn() }}>
			Load more
		</LoadMore>,
	)

	expect(screen.getByRole('button', { name: 'Load more' }).getAttribute('aria-disabled')).toBe(
		'true',
	)
})

test('error notices announce themselves to a screen reader', () => {
	renderAdmin(<ErrorNotice>Reports could not be loaded.</ErrorNotice>)

	expect(screen.getByRole('alert').textContent).toContain('Reports could not be loaded.')
})
