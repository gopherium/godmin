// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { resetLocaleData, setLocaleData } from '@wordpress/i18n'
import { Text } from '@wordpress/ui'
import { Suspense, createRef, use, useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { Frame } from '../src/frame.js'
import spanish from '../src/list-chrome/es-ES.js'
import { LoadingScreen } from '../src/loading.js'
import { NavigationScreen } from '../src/navigation-screen.js'
import { PageBreadcrumb, PageBreadcrumbs } from '../src/page-breadcrumbs.js'
import { ErrorNotice, LoadMore, Page, PageTitle, SectionTitle } from '../src/page.js'
import { ScreenTitleContext, createScreenTitles } from '../src/screen-title.js'
import type { ScreenTitles } from '../src/screen-title.js'
import { installTestEnvironment, renderAdmin, setViewport, textClasses } from '../src/testing.js'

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

test('sets a list body in the list region, a direct child of the page the stylesheet takes to the canvas edges', () => {
	const { container } = renderAdmin(
		<Page title="Users" isList>
			<p>rows</p>
		</Page>,
	)

	expect(container.querySelector('.godmin-page > .godmin-page__list')?.textContent).toBe('rows')
})

test('sets no list region around a body that is not a list', () => {
	const { container } = renderAdmin(<Page title="Reports">body</Page>)

	expect(container.querySelector('.godmin-page__list')).toBeNull()
})

test('names the list region with the label given, keeps it out of the tab order and lets code focus it', () => {
	const listRef = createRef<HTMLDivElement>()
	renderAdmin(
		<Page title="Posts" isList listLabel="Posts" listRef={listRef}>
			<p>rows</p>
		</Page>,
	)

	const region = screen.getByRole('region', { name: 'Posts' })
	expect(region.classList.contains('godmin-page__list')).toBe(true)
	expect(region.tabIndex).toBe(-1)
	expect(region.getAttribute('tabindex')).toBe('-1')
	listRef.current?.focus()
	expect(document.activeElement).toBe(region)
})

test('draws a list given no label and no ref as a plain wrapper, with no region role and no tab index', () => {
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

test('lets code focus a list given a ref and no label, still with no region role', () => {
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

test('sets no region around a body that is not a list, even given a label', () => {
	const listRef = createRef<HTMLDivElement>()
	const { container } = renderAdmin(
		<Page title="Reports" listLabel="Reports" listRef={listRef}>
			<p>body</p>
		</Page>,
	)

	expect(screen.queryByRole('region')).toBeNull()
	expect(container.querySelector('.godmin-page__list')).toBeNull()
	expect(listRef.current).toBeNull()
})

test('marks the list region wide while its table is wider than its space, and drops the mark as it fits', async () => {
	const layout = { shown: 964, full: 1980 }
	measureScrollBox(layout)
	const { container, rerender } = renderAdmin(
		<ReportsPage>
			<table className="dataviews-view-table" />
		</ReportsPage>,
	)
	const region = container.querySelector('.godmin-page > .godmin-page__list') as HTMLElement

	expect(region.className).toBe('godmin-page__list godmin-page__list--wide')

	layout.full = 964
	rerender(
		<ReportsPage>
			<div className="dataviews-no-results">No reports yet</div>
		</ReportsPage>,
	)

	await waitFor(() => expect(region.className).toBe('godmin-page__list'))
})

test('hands the list region to a ref object and to a ref function alike', () => {
	const object = createRef<HTMLDivElement>()
	const handed = vi.fn()
	const { container } = renderAdmin(
		<>
			<Page title="Reports" isList listRef={object}>
				<p>rows</p>
			</Page>
			<Page title="Users" isList listRef={handed}>
				<p>rows</p>
			</Page>
		</>,
	)

	const [reports, users] = container.querySelectorAll('.godmin-page__list')
	expect(object.current).toBe(reports)
	expect(handed).toHaveBeenLastCalledWith(users)
})

test('runs the cleanup a ref function returns as the list region leaves, in place of handing it null', () => {
	const cleanup = vi.fn()
	const handed = vi.fn(() => cleanup)
	const { unmount } = renderAdmin(
		<Page title="Users" isList listRef={handed}>
			<p>rows</p>
		</Page>,
	)

	expect(cleanup).not.toHaveBeenCalled()

	unmount()

	expect(cleanup).toHaveBeenCalledOnce()
	expect(handed).toHaveBeenCalledOnce()
})

test('hands null to a ref function with no cleanup and to a ref object as the list region leaves', () => {
	const object = createRef<HTMLDivElement>()
	const handed = vi.fn()
	const { unmount } = renderAdmin(
		<>
			<Page title="Reports" isList listRef={object}>
				<p>rows</p>
			</Page>
			<Page title="Users" isList listRef={handed}>
				<p>rows</p>
			</Page>
		</>,
	)

	unmount()

	expect(object.current).toBeNull()
	expect(handed).toHaveBeenLastCalledWith(null)
})

test('moves the list region to a new ref, running the cleanup of the old one', () => {
	const cleanup = vi.fn()
	const first = vi.fn(() => cleanup)
	const second = vi.fn()
	const { container, rerender } = renderAdmin(
		<Page title="Users" isList listRef={first}>
			<p>rows</p>
		</Page>,
	)

	rerender(
		<Page title="Users" isList listRef={second}>
			<p>rows</p>
		</Page>,
	)

	expect(cleanup).toHaveBeenCalledOnce()
	expect(second).toHaveBeenCalledWith(container.querySelector('.godmin-page__list'))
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

/** A tree drawn inside the store of titles a frame holds: the store, and how to draw it again or remove it. */
interface InFrame {
	titles: ScreenTitles
	rerender: (tree: ReactNode) => void
	unmount: () => void
}

/** Renders a tree inside the store of titles a frame holds. */
function renderInFrame(tree: ReactNode): InFrame {
	const titles = createScreenTitles()
	const frame = (inner: ReactNode) => <ScreenTitleContext.Provider value={titles}>{inner}</ScreenTitleContext.Provider>
	const drawn = renderAdmin(frame(tree))
	return { titles, rerender: (next) => drawn.rerender(frame(next)), unmount: drawn.unmount }
}

test('reports its title to the frame around it while mounted, and withdraws it once it leaves', () => {
	const { titles, unmount } = renderInFrame(
		<Page title="Contacts">
			<p>rows</p>
		</Page>,
	)

	expect(titles.deepest()).toEqual({ title: 'Contacts', depth: 1, isRecordLoading: false })
	unmount()
	expect(titles.deepest()).toBeUndefined()
})

test('reports to no frame when drawn outside one', () => {
	const titles = createScreenTitles()
	renderAdmin(
		<>
			<ScreenTitleContext.Provider value={titles}>
				<p>Frame</p>
			</ScreenTitleContext.Provider>
			<Page title="Contacts">
				<p>rows</p>
			</Page>
		</>,
	)

	expect(titles.deepest()).toBeUndefined()
})

test('reports a new title in place of the old one when its title changes', () => {
	const { titles, rerender } = renderInFrame(
		<Page title="Contact">
			<p>details</p>
		</Page>,
	)

	rerender(
		<Page title="Maria Perez">
			<p>details</p>
		</Page>,
	)

	expect(titles.deepest()).toEqual({ title: 'Maria Perez', depth: 1, isRecordLoading: false })
})

test('lets the deepest of two nested Pages give the title', () => {
	const { titles } = renderInFrame(
		<Page title="Settings">
			<Page title="General">
				<p>fields</p>
			</Page>
		</Page>,
	)

	expect(titles.deepest()).toEqual({ title: 'General', depth: 2, isRecordLoading: false })
})

test('reports the text of a PageTitle drawn outside any Page, under every Page', () => {
	const { titles } = renderInFrame(<PageTitle>Contacts</PageTitle>)

	expect(titles.deepest()).toEqual({ title: 'Contacts', depth: 0, isRecordLoading: false })
})

test('reports nothing for a PageTitle whose child is not text', () => {
	const { titles } = renderInFrame(
		<PageTitle>
			<span>Contacts</span>
		</PageTitle>,
	)

	expect(titles.deepest()).toBeUndefined()
})

test('reports once for a Page, never for a PageTitle inside it', () => {
	const titles = createScreenTitles()
	const report = vi.spyOn(titles, 'report')
	renderAdmin(
		<ScreenTitleContext.Provider value={titles}>
			<Page title="Contacts">
				<PageTitle level={2}>Inner</PageTitle>
			</Page>
		</ScreenTitleContext.Provider>,
	)

	expect(report.mock.calls).toEqual([[{ title: 'Contacts', depth: 1, isRecordLoading: false }]])
})

test('reports its title as waiting while its whole content is one LoadingScreen and it has no aside', () => {
	const { titles } = renderInFrame(
		<Page title="Contact">
			<LoadingScreen label="Loading contact" />
		</Page>,
	)

	expect(titles.deepest()).toEqual({ title: 'Contact', depth: 1, isRecordLoading: true })
})

test.each([
	{
		layout: 'beside other content',
		page: (
			<Page title="Contact">
				<p>Notes</p>
				<LoadingScreen label="Loading contact" />
			</Page>
		),
	},
	{
		layout: 'beside an aside',
		page: (
			<Page title="Contact" aside={<p>Details</p>}>
				<LoadingScreen label="Loading contact" />
			</Page>
		),
	},
	{
		layout: 'inside a wrapper',
		page: (
			<Page title="Contact">
				<div>
					<LoadingScreen label="Loading contact" />
				</div>
			</Page>
		),
	},
])('reports its title as not waiting for a LoadingScreen $layout', ({ page }) => {
	const { titles } = renderInFrame(page)

	expect(titles.deepest()).toEqual({ title: 'Contact', depth: 1, isRecordLoading: false })
})

test('reports the title no longer waiting once its LoadingScreen leaves', () => {
	const { titles, rerender } = renderInFrame(
		<Page title="Contact">
			<LoadingScreen label="Loading contact" />
		</Page>,
	)

	rerender(
		<Page title="Maria Perez">
			<p>184467235</p>
		</Page>,
	)

	expect(titles.deepest()).toEqual({ title: 'Maria Perez', depth: 1, isRecordLoading: false })
})

/**
 * Returns a frame whose canvas holds a tree, with a bar over it unless the test leaves it out.
 * @param tree - What the canvas holds.
 * @param hasBar - Whether the frame draws its bar.
 * @returns The frame tree.
 */
function frameTree(tree: ReactNode, hasBar = true) {
	return (
		<Frame.Root>
			{hasBar ? <Frame.Bar /> : null}
			<Frame.Canvas>{tree}</Frame.Canvas>
		</Frame.Root>
	)
}

/**
 * Returns the box the bar draws in its middle, null while none is drawn.
 * @returns The box element, or null.
 */
function titleBox(): HTMLElement | null {
	return document.querySelector('.godmin-bar__middle > .godmin-bar__box')
}

/**
 * Returns the page header a screen draws in the canvas, null while none is drawn there.
 * @returns The header element, or null.
 */
function pageHeader(): HTMLElement | null {
	return document.querySelector('.godmin-layout__canvas .godmin-page__header')
}

/** How many times each counted action mounted and unmounted, by its name. */
const mountCounts = new Map<string, { mounts: number; unmounts: number }>()

afterEach(() => {
	mountCounts.clear()
})

/**
 * Returns how many times a counted action mounted and unmounted.
 * @param name - The name of the action.
 * @returns The two counts, both 0 for an action never drawn.
 */
function mountCountsOf(name: string) {
	return mountCounts.get(name) ?? { mounts: 0, unmounts: 0 }
}

/**
 * Renders a button that counts each time it mounts and unmounts, as an action whose state a remount would lose.
 * @param props - The name of the button.
 * @returns The button element.
 */
function MountCountingButton({ name }: { name: string }) {
	useLayoutEffect(() => {
		mountCounts.set(name, { ...mountCountsOf(name), mounts: mountCountsOf(name).mounts + 1 })
		return () => {
			mountCounts.set(name, { ...mountCountsOf(name), unmounts: mountCountsOf(name).unmounts + 1 })
		}
	}, [name])
	return <button type="button">{name}</button>
}

/**
 * Renders a record screen whose title follows its name field, with a counted Save among its actions.
 * @returns The page element.
 */
function RecordScreen() {
	const [name, setName] = useState('Maria')
	return (
		<Page title={name} actions={<MountCountingButton name="Save" />}>
			<input aria-label="Name" value={name} onChange={(event) => setName(event.target.value)} />
		</Page>
	)
}

test('draws the title in the box at the body size of the links, 13px at weight 400, as the new admin does', () => {
	const bodyClasses = sampledClasses(<Text id="sample" variant="body-md" />)

	renderAdmin(frameTree(<Page title="Contacts">body</Page>))

	const title = within(titleBox() as HTMLElement).getByRole('heading', { level: 1, name: 'Contacts' })
	expect([...title.classList]).toEqual(expect.arrayContaining([...bodyClasses, 'godmin-page__title']))
})

test('draws the trail, the title and the actions of the Page in a box in the middle of the bar, with no header', () => {
	renderAdmin(frameTree(<Page title="Contacts" actions={<MountCountingButton name="Add" />}>body</Page>))

	const box = titleBox() as HTMLElement
	const trail = within(screen.getByRole('banner')).getByRole('navigation', { name: 'Breadcrumbs' })
	expect([...box.children].map((part) => part.classList[0])).toEqual([
		'godmin-bar__box-start',
		'godmin-page__breadcrumbs',
		'godmin-bar__box-end',
	])
	expect(box.firstElementChild?.childNodes).toHaveLength(0)
	expect(box.children[1]).toBe(trail)
	expect(within(trail).getByRole('heading', { level: 1, name: 'Contacts' })).not.toBeNull()
	expect(box.lastElementChild?.textContent).toBe('Add')
	expect(screen.getAllByRole('navigation', { name: 'Breadcrumbs' })).toHaveLength(1)
	expect(pageHeader()).toBeNull()
	expect(screen.getByText('body').closest('.godmin-layout__canvas')).not.toBeNull()
})

test('draws neither the page header nor the box on the first render of a Page, from 782px', () => {
	const headerOrTitleBoxAtMount: Array<Element | null> = []
	/**
	 * Notes what the page drew around it once it first mounts.
	 * @returns Nothing.
	 */
	function HeaderOrTitleBoxProbe() {
		useLayoutEffect(() => {
			headerOrTitleBoxAtMount.push(document.querySelector('.godmin-page__header, .godmin-bar__box'))
		}, [])
		return null
	}
	renderAdmin(
		frameTree(
			<Page title="Contacts">
				<HeaderOrTitleBoxProbe />
			</Page>,
		),
	)

	expect(headerOrTitleBoxAtMount).toEqual([null])
	expect(titleBox()).not.toBeNull()
})

test('mounts the actions once as a screen opens, and keeps them while its title follows each keystroke', async () => {
	renderAdmin(frameTree(<RecordScreen />))
	const saveButton = screen.getByRole('button', { name: 'Save' })

	await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), ' Perez')

	expect(mountCountsOf('Save')).toEqual({ mounts: 1, unmounts: 0 })
	expect(screen.getByRole('button', { name: 'Save' })).toBe(saveButton)
	expect(titleBox()?.contains(saveButton)).toBe(true)
	expect(within(screen.getByRole('banner')).getByRole('heading', { level: 1 }).textContent).toBe('Maria Perez')
})

test('mounts the actions of the next screen once as the frame moves to it, never in a page header', () => {
	const { rerender } = renderAdmin(
		frameTree(
			<Page key="contacts" title="Contacts" actions={<MountCountingButton name="Add contact" />}>
				body
			</Page>,
		),
	)

	rerender(
		frameTree(
			<Page key="tasks" title="Tasks" actions={<MountCountingButton name="Add task" />}>
				body
			</Page>,
		),
	)

	expect(mountCountsOf('Add contact')).toEqual({ mounts: 1, unmounts: 1 })
	expect(mountCountsOf('Add task')).toEqual({ mounts: 1, unmounts: 0 })
	expect(titleBox()?.contains(screen.getByRole('button', { name: 'Add task' }))).toBe(true)
	expect(pageHeader()).toBeNull()
})

test('draws the sections of the next screen at h2 from its first commit as a frame with a bar moves to it', () => {
	const sectionTagsAtMount: string[] = []
	/**
	 * Notes the element the section of its screen is drawn as once it first mounts, and moves the focus to it.
	 * @returns Nothing.
	 */
	function SectionProbe() {
		useLayoutEffect(() => {
			const section = document.getElementById('next-section') as HTMLElement
			sectionTagsAtMount.push(section.tagName)
			section.focus()
		}, [])
		return null
	}
	const { rerender } = renderAdmin(
		frameTree(
			<Page key="contacts" title="Contacts">
				body
			</Page>,
		),
	)

	rerender(
		frameTree(
			<Page key="tasks" title="Tasks" headingLevel={2}>
				<SectionTitle id="next-section" tabIndex={-1}>
					Today
				</SectionTitle>
				<SectionProbe />
			</Page>,
		),
	)

	expect(sectionTagsAtMount).toEqual(['H2'])
	expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Today' }))
})

/**
 * Returns every heading of the page in document order, as its element name and its text.
 * @returns The element name and the text of each heading.
 */
function headingOutline(): string[][] {
	return [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((heading) => [
		heading.tagName,
		heading.textContent ?? '',
	])
}

/** An outer Page with a section of its own, around an inner Page that names the screen. */
const NESTED_PAGES = (
	<Page title="Settings">
		<SectionTitle>Account</SectionTitle>
		<Page title="General" headingLevel={2}>
			<SectionTitle>Fields</SectionTitle>
		</Page>
	</Page>
)

test('keeps the header of an outer Page in the page while the inner Page names the screen in the box', () => {
	renderAdmin(frameTree(NESTED_PAGES))

	expect(within(titleBox() as HTMLElement).getByRole('heading', { level: 1 }).textContent).toBe('General')
	expect(within(pageHeader() as HTMLElement).getByRole('heading', { level: 2 }).textContent).toBe('Settings')
	expect(document.querySelectorAll('.godmin-page__header')).toHaveLength(1)
	expect(headingOutline()).toEqual([
		['H1', 'General'],
		['H2', 'Settings'],
		['H3', 'Account'],
		['H2', 'Fields'],
	])
})

test('titles an outer Page with an h2 below 782px in a frame with a bar, the inner Page keeping the one h1', () => {
	setViewport({ width: 781 })
	renderAdmin(frameTree(NESTED_PAGES))

	const [outerHeader, innerHeader] = document.querySelectorAll('.godmin-page__header')
	expect(within(outerHeader as HTMLElement).getAllByRole('heading')[0].tagName).toBe('H2')
	expect(within(innerHeader as HTMLElement).getByRole('heading', { level: 1 }).textContent).toBe('General')
	expect(headingOutline()).toEqual([
		['H2', 'Settings'],
		['H3', 'Account'],
		['H1', 'General'],
		['H2', 'Fields'],
	])
})

test('sets the subtitle as the first line of a Page that names the screen in the box, before its tabs', () => {
	renderAdmin(
		frameTree(
			<Page title="Contacts" subtitle="Everyone you work with." tabs={<p>Tabs</p>}>
				body
			</Page>,
		),
	)

	const subtitle = screen.getByText('Everyone you work with.')
	expect(subtitle.tagName).toBe('P')
	expect(document.querySelector('.godmin-page')?.firstElementChild).toBe(subtitle)
	expect(subtitle.nextElementSibling?.classList.contains('godmin-page__tabs')).toBe(true)
	expect(titleBox()?.textContent).not.toContain('Everyone')
})

test('moves the actions into the page header below 782px and back into the box from 782px, one copy at a time', () => {
	setViewport({ width: 1280 })
	renderAdmin(frameTree(<Page title="Contacts" actions={<MountCountingButton name="Add" />}>body</Page>))

	act(() => setViewport({ width: 781 }))
	const addButtonsAt781 = screen.getAllByRole('button', { name: 'Add' })
	const titleBoxAt781 = titleBox()

	act(() => setViewport({ width: 782 }))
	const addButtonsAt782 = screen.getAllByRole('button', { name: 'Add' })

	expect(addButtonsAt781).toHaveLength(1)
	expect(titleBoxAt781).toBeNull()
	expect(addButtonsAt781[0].closest('.godmin-page__header')).not.toBeNull()
	expect(addButtonsAt782).toHaveLength(1)
	expect(titleBox()?.contains(addButtonsAt782[0])).toBe(true)
	expect(pageHeader()).toBeNull()
	expect(mountCountsOf('Add')).toEqual({ mounts: 3, unmounts: 2 })
})

test.each([
	{ place: 'in a frame with a bar below 782px', width: 781, tree: frameTree(<Page title="Contacts">body</Page>) },
	{ place: 'in a frame with no bar', width: 1280, tree: frameTree(<Page title="Contacts">body</Page>, false) },
	{ place: 'outside any frame', width: 1280, tree: <Page title="Contacts">body</Page> },
])('keeps the page header and draws no box $place', ({ width, tree }) => {
	setViewport({ width })
	renderAdmin(tree)

	const header = document.querySelector('.godmin-page__header') as HTMLElement
	expect(within(header).getByRole('heading', { level: 1 }).textContent).toBe('Contacts')
	expect(document.querySelector('.godmin-bar__box')).toBeNull()
})

/** A Page that asks for a level 2 title, with sections in its body and its aside. */
const LEVEL_TWO_REPORTS = (
	<Page title="Reports" headingLevel={2} aside={<SectionTitle>Details</SectionTitle>}>
		<SectionTitle>Overview</SectionTitle>
		<SectionTitle level={3}>Sub fields</SectionTitle>
	</Page>
)

test.each([
	{ width: 1280, place: 'in the box', titleContainer: titleBox },
	{ width: 781, place: 'in the page header', titleContainer: pageHeader },
])('makes the title of the screen the h1 $place in a frame with a bar, whatever headingLevel says', (row) => {
	setViewport({ width: row.width })
	renderAdmin(frameTree(LEVEL_TWO_REPORTS))

	expect(within(row.titleContainer() as HTMLElement).getByRole('heading', { level: 1, name: 'Reports' })).not.toBeNull()
	expect(headingOutline()).toEqual([
		['H1', 'Reports'],
		['H2', 'Overview'],
		['H3', 'Sub fields'],
		['H2', 'Details'],
	])
	expect([...screen.getByText('Overview').classList]).toEqual(expect.arrayContaining(textClasses('heading-lg')))
	expect([...screen.getByText('Sub fields').classList]).toEqual(expect.arrayContaining(textClasses('heading-md')))
})

test.each([
	{ place: 'in a frame with no bar at 1280px', width: 1280, tree: frameTree(LEVEL_TWO_REPORTS, false) },
	{ place: 'in a frame with no bar at 781px', width: 781, tree: frameTree(LEVEL_TWO_REPORTS, false) },
	{ place: 'outside any frame', width: 1280, tree: LEVEL_TWO_REPORTS },
])('keeps the levels headingLevel asks for $place', ({ width, tree }) => {
	setViewport({ width })
	renderAdmin(tree)

	expect(headingOutline()).toEqual([
		['H2', 'Reports'],
		['H3', 'Overview'],
		['H4', 'Sub fields'],
		['H3', 'Details'],
	])
})

test.each([1280, 781])('keeps the level a PageTitle asks for in a frame with no bar at %ipx, in place', (width) => {
	setViewport({ width })
	renderAdmin(
		frameTree(
			<>
				<PageTitle level={2}>Maria Perez</PageTitle>
				<Page title="Contacts">
					<PageTitle>Inner</PageTitle>
				</Page>
			</>,
			false,
		),
	)

	expect(headingOutline()).toEqual([
		['H2', 'Maria Perez'],
		['H1', 'Contacts'],
		['H1', 'Inner'],
	])
})

test('makes a PageTitle outside any Page the h1 in the box from 782px, whatever its level says', () => {
	renderAdmin(
		frameTree(
			<div className="acme-thread__header">
				<PageTitle level={2}>Maria Perez</PageTitle>
			</div>,
		),
	)

	expect(headingOutline()).toEqual([['H1', 'Maria Perez']])
	expect(within(titleBox() as HTMLElement).getByRole('heading', { level: 1, name: 'Maria Perez' })).not.toBeNull()
	expect(document.querySelector('.acme-thread__header')?.childNodes).toHaveLength(0)
})

test('makes a PageTitle outside any Page the h1 in place below 782px, at its own size, whatever its level says', () => {
	setViewport({ width: 781 })
	renderAdmin(
		frameTree(
			<div className="acme-thread__header">
				<PageTitle level={2} variant="heading-md">
					Maria Perez
				</PageTitle>
			</div>,
		),
	)

	const title = within(document.querySelector('.acme-thread__header') as HTMLElement).getByRole('heading', {
		level: 1,
		name: 'Maria Perez',
	})
	expect([...title.classList]).toEqual(expect.arrayContaining(textClasses('heading-md')))
	expect(titleBox()).toBeNull()
	expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
})

test('makes a PageTitle whose child is not text the h1 in place in a frame with a bar, naming no box', () => {
	renderAdmin(
		frameTree(
			<PageTitle level={2}>
				<span>Contacts</span>
			</PageTitle>,
		),
	)

	expect(headingOutline()).toEqual([['H1', 'Contacts']])
	expect(titleBox()).toBeNull()
})

test('draws a PageTitle inside a Page as an h2 in a frame with a bar, the Page title the one h1', () => {
	renderAdmin(
		frameTree(
			<Page title="Contacts">
				<PageTitle>Inner</PageTitle>
			</Page>,
		),
	)

	expect(within(titleBox() as HTMLElement).getByRole('heading', { level: 1, name: 'Contacts' })).not.toBeNull()
	expect(screen.getByRole('heading', { level: 2, name: 'Inner' }).closest('.godmin-layout__canvas')).not.toBeNull()
	expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
})

test.each([
	{
		width: 1280,
		place: 'in the box at 1280px, beside the h1 of the sub menu',
		titleContainer: titleBox,
		titles: ['General', 'Settings'],
	},
	{
		width: 781,
		place: 'alone in the page header at 781px, the drawer shut',
		titleContainer: pageHeader,
		titles: ['General'],
	},
])('makes the title of a screen beside a sub menu the h1 $place', ({ width, titleContainer, titles }) => {
	setViewport({ width })
	renderAdmin(
		<Frame.Root>
			<Frame.Bar />
			<Frame.Sidebar>
				<NavigationScreen title="Settings">
					<p>Rows</p>
				</NavigationScreen>
			</Frame.Sidebar>
			<Frame.Canvas>
				<Page title="General" headingLevel={2}>
					Fields
				</Page>
			</Frame.Canvas>
		</Frame.Root>,
	)

	expect(within(titleContainer() as HTMLElement).getByRole('heading', { level: 1, name: 'General' })).not.toBeNull()
	expect(screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent)).toEqual(titles)
})

test('leaves the middle of the bar empty on a screen that draws no Page and no PageTitle', () => {
	renderAdmin(frameTree(<p>Plain</p>))

	expect(document.querySelector('.godmin-bar__middle')?.childNodes).toHaveLength(0)
})

test('draws a PageTitle outside any Page in the box from 782px, the one item of its trail, nothing in place', () => {
	renderAdmin(
		frameTree(
			<div className="acme-thread__header">
				<PageTitle>Maria Perez</PageTitle>
			</div>,
		),
	)

	const box = titleBox() as HTMLElement
	const trail = within(box).getByRole('navigation', { name: 'Breadcrumbs' })
	const items = within(trail).getAllByRole('listitem')
	expect(items).toHaveLength(1)
	expect(items[0].firstElementChild).toBe(within(box).getByRole('heading', { level: 1, name: 'Maria Perez' }))
	expect(box.lastElementChild?.childNodes).toHaveLength(0)
	expect(document.querySelector('.acme-thread__header')?.childNodes).toHaveLength(0)
})

test('draws a PageTitle outside any Page in place below 782px in a frame with a bar', () => {
	setViewport({ width: 781 })
	renderAdmin(
		frameTree(
			<div className="acme-thread__header">
				<PageTitle>Maria Perez</PageTitle>
			</div>,
		),
	)

	const header = document.querySelector('.acme-thread__header') as HTMLElement
	expect(within(header).getByRole('heading', { level: 1, name: 'Maria Perez' })).not.toBeNull()
	expect(titleBox()).toBeNull()
})

test('leaves a PageTitle whose child is not text in place, naming no box', () => {
	renderAdmin(
		frameTree(
			<PageTitle>
				<span>Contacts</span>
			</PageTitle>,
		),
	)

	expect(screen.getByRole('heading', { level: 1, name: 'Contacts' }).closest('.godmin-layout__canvas')).not.toBeNull()
	expect(titleBox()).toBeNull()
})

test('leaves the box to a Page beside a PageTitle drawn outside it, drawing that PageTitle in place', () => {
	renderAdmin(
		frameTree(
			<>
				<PageTitle>Conversation</PageTitle>
				<Page title="Contacts">body</Page>
			</>,
		),
	)

	expect(within(titleBox() as HTMLElement).getByRole('heading').textContent).toBe('Contacts')
	expect(screen.getByRole('heading', { name: 'Conversation' }).closest('.godmin-layout__canvas')).not.toBeNull()
})

/**
 * Renders the body of a page, which waits on a promise once it is given one.
 * @param props - The promise to wait on, nothing to wait on when absent.
 * @returns The body element.
 */
function SuspendingBody({ promise }: { promise?: Promise<void> }) {
	if (promise !== undefined) {
		use(promise)
	}
	return <p>Ready</p>
}

/**
 * Renders a page whose Load action makes its body wait on a promise that never settles, outside any transition.
 * @param props - The title of the page.
 * @returns The page element.
 */
function SuspendingPage({ title }: { title: string }) {
	const [promise, setPromise] = useState<Promise<void>>()
	return (
		<Page
			title={title}
			actions={
				<button type="button" onClick={() => setPromise(new Promise<void>(() => {}))}>
					Load
				</button>
			}
		>
			<SuspendingBody promise={promise} />
		</Page>
	)
}

/**
 * Returns the boxes of the bar a reader can see.
 * @returns The box elements that are not hidden.
 */
function visibleTitleBoxes(): HTMLElement[] {
	return [...document.querySelectorAll<HTMLElement>('.godmin-bar__box')].filter((box) => !box.hidden)
}

test('hides the box of a Page that a Suspense boundary hides, so no stale box or action stays in the bar', () => {
	renderAdmin(
		frameTree(
			<Suspense fallback={<p>Loading</p>}>
				<SuspendingPage title="General" />
			</Suspense>,
		),
	)

	fireEvent.click(screen.getByRole('button', { name: 'Load' }))

	expect(screen.getByText('Loading')).not.toBeNull()
	expect(visibleTitleBoxes()).toEqual([])
	expect(screen.queryByRole('button', { name: 'Load' })).toBeNull()
})

test('leaves one box, the outer Page, once a Suspense boundary hides the inner Page that named the screen', () => {
	renderAdmin(
		frameTree(
			<Page title="Settings">
				<Suspense fallback={<p>Loading</p>}>
					<SuspendingPage title="General" />
				</Suspense>
			</Page>,
		),
	)

	fireEvent.click(screen.getByRole('button', { name: 'Load' }))

	expect(visibleTitleBoxes()).toHaveLength(1)
	expect(within(visibleTitleBoxes()[0]).getByRole('heading').textContent).toBe('Settings')
})

test('reports a PageTitle given waiting as waiting, while its box shows its text at once', () => {
	const { titles } = renderInFrame(<PageTitle isRecordLoading>Conversation</PageTitle>)
	renderAdmin(frameTree(<PageTitle isRecordLoading>Conversation</PageTitle>))

	expect(titles.deepest()).toEqual({ title: 'Conversation', depth: 0, isRecordLoading: true })
	expect(within(titleBox() as HTMLElement).getByRole('heading').textContent).toBe('Conversation')
})
