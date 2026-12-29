// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Text } from '@wordpress/ui'
import { StrictMode, Suspense, startTransition, use, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Frame } from '../src/frame.js'
import { LoadingScreen } from '../src/loading.js'
import { NavigationScreen } from '../src/navigation-screen.js'
import { PageBreadcrumb, PageBreadcrumbs } from '../src/page-breadcrumbs.js'
import { Page, PageTitle, SectionTitle } from '../src/page.js'
import { ScreenTitleContext, createScreenTitles } from '../src/screen-title.js'
import type { ScreenTitles } from '../src/screen-title.js'
import { installTestEnvironment, renderAdmin, setViewport, textClasses } from '../src/testing.js'

installTestEnvironment()

afterEach(() => {
	vi.restoreAllMocks()
})

/**
 * Returns the class tokens the design system gives a sampled element.
 * @param element - The element to sample, carrying id="sample".
 * @returns The class tokens.
 */
function sampledClasses(element: React.ReactElement): string[] {
	const { container } = renderAdmin(element)
	return [...(container.querySelector('#sample') as Element).classList]
}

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

beforeEach(() => {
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
		'godmin-bar__box-trail',
		'godmin-bar__box-end',
	])
	expect(box.firstElementChild?.childNodes).toHaveLength(0)
	expect([...box.children[1].childNodes]).toEqual([trail])
	expect(within(trail).getByRole('heading', { level: 1, name: 'Contacts' })).not.toBeNull()
	expect(box.lastElementChild?.textContent).toBe('Add')
	expect(screen.getAllByRole('navigation', { name: 'Breadcrumbs' })).toHaveLength(1)
	expect(pageHeader()).toBeNull()
	expect(screen.getByText('body').closest('.godmin-layout__canvas')).not.toBeNull()
})

test.each([1280, 781])('draws neither the page header nor the box on the first render of a Page at %ipx', (width) => {
	setViewport({ width })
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
	expect(titleBox() ?? pageHeader()).not.toBeNull()
})

test.each([1280, 781])('mounts the actions once as a frame with a bar opens at %ipx', (width) => {
	setViewport({ width })
	renderAdmin(frameTree(<Page title="Contacts" actions={<MountCountingButton name="Add" />}>body</Page>))

	expect(mountCountsOf('Add')).toEqual({ mounts: 1, unmounts: 0 })
})

test.each([1280, 781])('hands each event of an action to the parts around its Page once at %ipx', (width) => {
	const events: string[] = []
	setViewport({ width })
	renderAdmin(
		frameTree(
			<form onClick={() => events.push('click')} onKeyDown={({ key }) => events.push(key)}>
				<Page title="Contacts" actions={<button type="button">Add</button>}>
					body
				</Page>
			</form>,
		),
	)
	const addButton = screen.getByRole('button', { name: 'Add' })

	fireEvent.click(addButton)
	fireEvent.keyDown(addButton, { key: '?' })

	expect(events).toEqual(['click', '?'])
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

test('moves the one copy of the actions into the page header below 782px and back into the box from 782px', () => {
	setViewport({ width: 1280 })
	renderAdmin(frameTree(<Page title="Contacts" actions={<MountCountingButton name="Add" />}>body</Page>))
	const addButton = screen.getByRole('button', { name: 'Add' })

	act(() => setViewport({ width: 781 }))

	expect(screen.getByRole('button', { name: 'Add' })).toBe(addButton)
	expect(pageHeader()?.contains(addButton)).toBe(true)
	expect(titleBox()).toBeNull()

	act(() => setViewport({ width: 782 }))

	expect(screen.getByRole('button', { name: 'Add' })).toBe(addButton)
	expect(titleBox()?.contains(addButton)).toBe(true)
	expect(pageHeader()).toBeNull()
	expect(mountCountsOf('Add')).toEqual({ mounts: 1, unmounts: 0 })
})

test.each([false, true])('keeps the focus on an action as the window crosses 782px, StrictMode %s', (isStrictMode) => {
	const app = frameTree(<Page title="Contacts" actions={<MountCountingButton name="Add" />}>body</Page>)
	setViewport({ width: 1280 })
	renderAdmin(isStrictMode ? <StrictMode>{app}</StrictMode> : app)
	const addButton = screen.getByRole('button', { name: 'Add' })
	addButton.focus()

	for (const width of [781, 782]) {
		act(() => setViewport({ width }))

		expect(document.activeElement, `the focus at ${width}`).toBe(addButton)
	}
})

test.each([false, true])('gives an action the reader left no focus back later, StrictMode %s', (isStrictMode) => {
	const contactsTitled = (title: string) => {
		const app = frameTree(
			<Page title={title} actions={<MountCountingButton name="Add" />}>
				body
			</Page>,
		)
		return isStrictMode ? <StrictMode>{app}</StrictMode> : app
	}
	setViewport({ width: 1280 })
	const { rerender } = renderAdmin(contactsTitled('Contacts'))
	const addButton = screen.getByRole('button', { name: 'Add' })
	addButton.focus()
	act(() => setViewport({ width: 781 }))
	addButton.blur()

	rerender(contactsTitled('Contacts (42)'))
	const focusAfterDrawing = document.activeElement
	act(() => setViewport({ width: 782 }))

	expect(focusAfterDrawing).toBe(document.body)
	expect(document.activeElement).toBe(document.body)
})

test('draws the actions in the box of a bar that comes, and in the page header once the bar goes', () => {
	const page = (
		<Page title="Contacts" actions={<button type="button">Add</button>}>
			body
		</Page>
	)
	const { rerender } = renderAdmin(frameTree(page, false))
	expect(within(pageHeader() as HTMLElement).getByRole('button', { name: 'Add' })).not.toBeNull()

	rerender(frameTree(page))
	expect(within(titleBox() as HTMLElement).getByRole('button', { name: 'Add' })).not.toBeNull()
	expect(pageHeader()).toBeNull()

	rerender(frameTree(page, false))
	expect(within(pageHeader() as HTMLElement).getByRole('button', { name: 'Add' })).not.toBeNull()
	expect(screen.getAllByRole('button', { name: 'Add' })).toHaveLength(1)
})

/**
 * Renders a search field that takes the focus as it mounts, and hands over whether it is in the document by then.
 * @param props - What takes the answer.
 * @returns The field.
 */
function FocusedSearchField({ onMount }: { onMount: (isInDocument: boolean) => void }) {
	const field = useRef<HTMLInputElement>(null)
	useLayoutEffect(() => {
		const input = field.current as HTMLInputElement
		onMount(input.isConnected)
		input.focus()
	}, [onMount])
	return <input ref={field} type="search" aria-label="Search" />
}

test.each([
	{ place: 'the box', width: 1280, isStrictMode: false },
	{ place: 'the box in strict mode', width: 1280, isStrictMode: true },
	{ place: 'the page header', width: 781, isStrictMode: false },
	{ place: 'the page header in strict mode', width: 781, isStrictMode: true },
])('mounts an action in $place, so it can take the focus as its page opens', ({ width, isStrictMode }) => {
	const inDocumentAtMount: boolean[] = []
	const onMount = (isInDocument: boolean) => void inDocumentAtMount.push(isInDocument)
	const app = frameTree(<Page title="Contacts" actions={<FocusedSearchField onMount={onMount} />}>body</Page>)
	setViewport({ width })

	renderAdmin(isStrictMode ? <StrictMode>{app}</StrictMode> : app)

	expect(new Set(inDocumentAtMount)).toEqual(new Set([true]))
	expect(document.activeElement).toBe(screen.getByRole('searchbox', { name: 'Search' }))
})

test.each([
	{ place: 'the box', width: 1280, actionsPlace: titleBox },
	{ place: 'the page header', width: 781, actionsPlace: pageHeader },
])('draws in $place the actions a page gets once its record loads, and takes them away again', (row) => {
	setViewport({ width: row.width })
	const { rerender } = renderAdmin(frameTree(<Page title="Contact">body</Page>))

	rerender(frameTree(<Page title="Contact" actions={<button type="button">Save</button>}>body</Page>))
	const saveButton = screen.getByRole('button', { name: 'Save' })

	expect(row.actionsPlace()?.contains(saveButton)).toBe(true)

	rerender(frameTree(<Page title="Contact">body</Page>))

	expect(saveButton.isConnected).toBe(false)
})

/**
 * Renders breadcrumbs that draw nothing, as while the record they lead back from loads.
 * @returns Nothing.
 */
function EmptyBreadcrumbs() {
	return null
}

test.each([
	{ place: 'the box', width: 1280, titleContainer: titleBox },
	{ place: 'the page header', width: 781, titleContainer: pageHeader },
])('keeps the title in $place while the breadcrumbs of its page draw nothing', ({ width, titleContainer }) => {
	setViewport({ width })
	renderAdmin(
		frameTree(
			<Page title="Contact" breadcrumbs={<EmptyBreadcrumbs />}>
				body
			</Page>,
		),
	)

	expect(within(titleContainer() as HTMLElement).getByRole('heading', { level: 1, name: 'Contact' })).not.toBeNull()
	expect(headingOutline()).toEqual([['H1', 'Contact']])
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

test.each([1280, 781])('draws a PageTitle beside a Page as an h2 in a frame with a bar at %ipx', (width) => {
	setViewport({ width })
	renderAdmin(
		frameTree(
			<>
				<PageTitle>Conversation</PageTitle>
				<Page title="Contacts">body</Page>
			</>,
		),
	)

	expect(headingOutline().toSorted()).toEqual([
		['H1', 'Contacts'],
		['H2', 'Conversation'],
	])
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
 * Renders a page whose Load action makes its body wait on a promise, outside any transition.
 * @param props - The title of the page, and the promise, one that never settles when absent.
 * @returns The page element.
 */
function SuspendingPage({ title, promise }: { title: string; promise?: Promise<void> }) {
	const [bodyPromise, setBodyPromise] = useState<Promise<void>>()
	return (
		<Page
			title={title}
			actions={
				<button type="button" onClick={() => setBodyPromise(promise ?? new Promise<void>(() => {}))}>
					Load
				</button>
			}
		>
			<SuspendingBody promise={bodyPromise} />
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

test.each([1280, 781])('keeps an action and its focus as a boundary around the frame hides it, %ipx', async (width) => {
	let finishLoading = () => {}
	const promise = new Promise<void>((resolve) => {
		finishLoading = resolve
	})
	setViewport({ width })
	renderAdmin(
		<Suspense fallback={<p>Loading</p>}>{frameTree(<SuspendingPage title="General" promise={promise} />)}</Suspense>,
	)
	const loadButton = screen.getByRole('button', { name: 'Load' })
	loadButton.focus()
	fireEvent.click(loadButton)
	expect(screen.queryByRole('button', { name: 'Load' })).toBeNull()
	loadButton.blur()

	await act(async () => finishLoading())

	expect(screen.getByRole('button', { name: 'Load' })).toBe(loadButton)
	expect(document.activeElement).toBe(loadButton)
	expect((titleBox() ?? pageHeader())?.contains(loadButton)).toBe(true)
})

test('leaves the focus on the page once the reader left a field that stops its focus events', async () => {
	let finishLoading = () => {}
	const promise = new Promise<void>((resolve) => {
		finishLoading = resolve
	})
	renderAdmin(
		<>
			<input aria-label="Search" onFocus={(event) => event.stopPropagation()} />
			<Suspense fallback={<p>Loading</p>}>{frameTree(<SuspendingPage title="General" promise={promise} />)}</Suspense>
		</>,
	)
	const loadButton = screen.getByRole('button', { name: 'Load' })
	loadButton.focus()
	fireEvent.click(loadButton)
	const searchField = screen.getByRole('textbox', { name: 'Search' })
	searchField.focus()
	searchField.blur()

	await act(async () => finishLoading())

	expect(screen.getByRole('button', { name: 'Load' })).toBe(loadButton)
	expect(document.activeElement).toBe(document.body)
})

/**
 * Renders a Save button once a promise settles.
 * @param props - The promise to wait on.
 * @returns The button element.
 */
function SuspendingSave({ promise }: { promise: Promise<void> }) {
	use(promise)
	return <button type="button">Save</button>
}

test('keeps a screen below 782px until the actions of the next one are ready, as a transition opens it', async () => {
	let finishLoading = () => {}
	const promise = new Promise<void>((resolve) => {
		finishLoading = resolve
	})
	const screenTree = (page: ReactNode) => frameTree(<Suspense fallback={<p>Loading</p>}>{page}</Suspense>)
	setViewport({ width: 781 })
	const { rerender } = renderAdmin(
		screenTree(
			<Page key="contacts" title="Contacts">
				Rows
			</Page>,
		),
	)

	await act(async () =>
		startTransition(() =>
			rerender(
				screenTree(
					<Page key="contact" title="Maria Perez" actions={<SuspendingSave promise={promise} />}>
						Details
					</Page>,
				),
			),
		),
	)
	expect(headingOutline()).toEqual([['H1', 'Contacts']])
	expect(screen.queryByText('Loading')).toBeNull()

	await act(async () => finishLoading())

	expect(headingOutline()).toEqual([['H1', 'Maria Perez']])
	expect(pageHeader()?.contains(screen.getByRole('button', { name: 'Save' }))).toBe(true)
})

/** The options of a scroll that moves no further than it takes to show an element. */
const NEAREST_EDGE = { block: 'nearest', inline: 'nearest' }

/** A record of the contacts, its trail holding one link. */
const CONTACT_PAGE = (
	<Page
		title="Maria Perez"
		breadcrumbs={
			<PageBreadcrumbs label="Breadcrumbs">
				<PageBreadcrumb href="#contacts">Contacts</PageBreadcrumb>
			</PageBreadcrumbs>
		}
	>
		Details
	</Page>
)

test.each([
	{ focus: 'that shows its ring, as the keyboard gives it', showsRing: true, calls: [[NEAREST_EDGE]] },
	{ focus: 'that shows no ring, as a press gives it', showsRing: false, calls: [] },
])('scrolls the trail in the box to a link only for a focus $focus', ({ showsRing, calls }) => {
	renderAdmin(frameTree(CONTACT_PAGE))
	const link = within(titleBox() as HTMLElement).getByRole('link', { name: 'Contacts' })
	const scrollIntoView = vi.fn()
	link.scrollIntoView = scrollIntoView
	const matches = vi.spyOn(link, 'matches').mockReturnValue(showsRing)

	link.focus()

	expect(matches).toHaveBeenCalledWith(':focus-visible')
	expect(scrollIntoView.mock.calls).toEqual(calls)
})

test('leaves a popup opened from the breadcrumbs of an app where it is as a row of it takes the focus', () => {
	const popupRow = createPortal(<button type="button">Archived contacts</button>, document.body)
	renderAdmin(
		frameTree(
			<Page title="Maria Perez" breadcrumbs={<span>All contacts{popupRow}</span>}>
				Details
			</Page>,
		),
	)
	const row = screen.getByRole('button', { name: 'Archived contacts' })
	const scrollIntoView = vi.fn()
	row.scrollIntoView = scrollIntoView

	row.focus()

	expect(document.activeElement).toBe(row)
	expect(scrollIntoView).not.toHaveBeenCalled()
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
