// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { resetLocaleData, setLocaleData } from '@wordpress/i18n'
import { menu, wordpress } from '@wordpress/icons'
import { IconButton } from '@wordpress/ui'
import type { ComponentProps, ReactElement, ReactNode } from 'react'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'

import { Frame } from '../src/frame.js'
import spanish from '../src/list-chrome/es-ES.js'
import { Page, PageTitle } from '../src/page.js'
import { RouteNotFound } from '../src/route-not-found.js'
import { installTestEnvironment, renderAdmin, setViewport } from '../src/testing.js'
import { renderSidebarApp } from './sidebar-app.js'

installTestEnvironment()

afterEach(() => {
	resetLocaleData()
})

/**
 * Renders a narrow frame whose sidebar names its Menu as given.
 * @param menuLabel - The name the app gives Menu, godmin's own when absent.
 * @returns The testing library render result.
 */
function renderPhoneFrame(menuLabel?: string) {
	setViewport({ matches: true })
	return renderAdmin(
		<Frame.Root>
			<Frame.Sidebar menuLabel={menuLabel}>
				<nav aria-label="Sections" />
			</Frame.Sidebar>
			<Frame.Canvas>
				<p>Canvas content</p>
			</Frame.Canvas>
		</Frame.Root>,
	)
}

/**
 * Returns Menu, also while the open drawer hides it from assistive technology.
 * @param name - The name Menu carries.
 * @returns The button element.
 */
function menuButton(name = 'Menu'): HTMLElement {
	return screen.getByRole('button', { name, hidden: true })
}

/**
 * Returns the classes of an element.
 * @param element - The element to read.
 * @returns Its class names.
 */
function classesOf(element: Element): string[] {
	return [...element.classList]
}

/** A 24px glyph the bar hands Menu. */
type IconElement = ReactElement<ComponentProps<'svg'>>

/** What the minimal neutral WPDS icon button draws for a glyph. */
interface IconButtonParts {
	/** The classes of the button. */
	classes: string[]
	/** The markup inside the button. */
	markup: string
}

/**
 * Returns what the minimal neutral WPDS icon button draws for a glyph.
 * @param icon - The glyph.
 * @returns The classes of the button and the markup inside it.
 */
function iconButtonPartsOf(icon: IconElement): IconButtonParts {
	const renderResult = render(<IconButton variant="minimal" tone="neutral" label="Glyph" icon={icon} />)
	const button = screen.getByRole('button', { name: 'Glyph' })
	const parts = { classes: classesOf(button), markup: button.innerHTML }
	renderResult.unmount()
	return parts
}

test('names Menu "Menu", the word of the new admin and of the WordPress phone admin bar', () => {
	renderPhoneFrame()

	expect(screen.getByRole('button', { name: 'Menu' })).not.toBeNull()
})

test('names Menu in the reader language from the words godmin ships', () => {
	setLocaleData(spanish)
	renderPhoneFrame()

	expect(screen.getByRole('button', { name: 'Menú' })).not.toBeNull()
})

test('builds Menu from a minimal neutral WPDS icon button', () => {
	const iconButtonParts = iconButtonPartsOf(menu)
	renderPhoneFrame()

	expect(classesOf(menuButton())).toEqual([...iconButtonParts.classes, 'godmin-layout__menu'])
})

test('draws the WordPress menu glyph in Menu at 24px, hidden from assistive technology', () => {
	const iconButtonParts = iconButtonPartsOf(menu)
	renderPhoneFrame()

	const svg = menuButton().querySelector('svg') as SVGElement
	expect(menuButton().innerHTML).toBe(iconButtonParts.markup)
	expect(svg.getAttribute('width')).toBe('24')
	expect(svg.getAttribute('aria-hidden')).toBe('true')
	expect(svg.getAttribute('focusable')).toBe('false')
})

test('tells a screen reader the drawer is shut and names nothing it controls, with no popup word', () => {
	renderPhoneFrame()

	expect(menuButton().getAttribute('aria-expanded')).toBe('false')
	expect(menuButton().hasAttribute('aria-controls')).toBe(false)
	expect(menuButton().hasAttribute('aria-haspopup')).toBe(false)
})

test('tells a screen reader the drawer is open and names the drawer it controls, with no popup word', async () => {
	renderPhoneFrame()

	fireEvent.click(menuButton())

	const drawer = await screen.findByRole('dialog')
	expect(drawer.id).not.toBe('')
	expect(menuButton().getAttribute('aria-expanded')).toBe('true')
	expect(menuButton().getAttribute('aria-controls')).toBe(drawer.id)
	expect(menuButton().hasAttribute('aria-haspopup')).toBe(false)
})

/**
 * Expects a tooltip outside the frame, with no class of godmin.
 * @param tooltip - The tooltip element.
 */
function expectWpdsTooltip(tooltip: HTMLElement) {
	expect(tooltip.closest('.godmin-layout')).toBeNull()
	expect(classesOf(tooltip).filter((className) => className.startsWith('godmin'))).toEqual([])
}

test('shows the name of Menu in the WPDS tooltip, outside the frame', async () => {
	renderPhoneFrame()

	act(() => menuButton().focus())

	expectWpdsTooltip(await screen.findByText('Menu'))
})

test('shows the name the app gives Menu in its tooltip', async () => {
	renderPhoneFrame('Open the menu')

	act(() => menuButton('Open the menu').focus())

	expect(await screen.findByText('Open the menu')).not.toBeNull()
})

/**
 * Renders a frame with a bar over a canvas, a sidebar between them unless the test leaves it out.
 * @param hasBar - Whether the frame draws its bar.
 * @param hasSidebar - Whether the frame draws its sidebar.
 * @returns The frame tree.
 */
function barFrame(hasBar = true, hasSidebar = true) {
	return (
		<Frame.Root>
			{hasBar ? <Frame.Bar /> : null}
			{hasSidebar ? (
				<Frame.Sidebar>
					<nav aria-label="Sections" />
				</Frame.Sidebar>
			) : null}
			<Frame.Canvas>
				<p>Canvas content</p>
			</Frame.Canvas>
		</Frame.Root>
	)
}

/**
 * Returns the frame element the test drew.
 * @returns The element Frame.Root lays out.
 */
function frameElement(): Element {
	return document.querySelector('.godmin-layout') as Element
}

test('draws the bar as the one banner of the page, a header straight inside the frame with no name', () => {
	renderAdmin(barFrame())

	const banners = screen.getAllByRole('banner')
	expect(banners).toHaveLength(1)
	expect(banners[0].tagName).toBe('HEADER')
	expect(classesOf(banners[0])).toEqual(['godmin-bar'])
	expect(banners[0].parentElement).toBe(frameElement())
	expect(banners[0].hasAttribute('aria-label')).toBe(false)
	expect(banners[0].hasAttribute('aria-labelledby')).toBe(false)
})

test('draws no banner in a frame with no bar', () => {
	renderAdmin(barFrame(false))

	expect(screen.queryAllByRole('banner')).toEqual([])
})

/** The screens the one banner test draws, each with the words that name it in the test title. */
const BANNER_SCREENS: Array<[string, ReactNode]> = [
	[
		'a list',
		<Page key="list" title="Contacts" isList listLabel="Contacts">
			Rows
		</Page>,
	],
	[
		'a record',
		<Page key="record" title="Maria Perez" aside="Details" asideLabel="Contact details">
			Notes
		</Page>,
	],
	['a PageTitle outside any Page', <PageTitle key="title">Conversation</PageTitle>],
	['a screen with no title', 'Plain text'],
	['the not found screen', <RouteNotFound key="not-found" />],
]

test.each(BANNER_SCREENS)('draws one banner, the bar, at 1280 and at 390 on %s', (screenName, screenContent) => {
	for (const width of [1280, 390]) {
		setViewport({ width })
		const renderResult = renderAdmin(
			<Frame.Root>
				<Frame.Bar />
				<Frame.Canvas>{screenContent}</Frame.Canvas>
			</Frame.Root>,
		)

		expect(screen.getAllByRole('banner').map(classesOf), `${screenName} at ${width}`).toEqual([['godmin-bar']])
		renderResult.unmount()
	}
})

test('lays the bar out as its start, its middle and its end, in that order', () => {
	renderAdmin(barFrame())

	expect([...screen.getByRole('banner').children].map(classesOf)).toEqual([
		['godmin-bar__start'],
		['godmin-bar__middle'],
		['godmin-bar__end'],
	])
})

test('marks the frame as laid out around a bar while one is drawn, and drops the mark once it goes', () => {
	const renderResult = renderAdmin(barFrame())

	expect(classesOf(frameElement())).toContain('godmin-layout--bar')

	renderResult.rerender(barFrame(false))

	expect(classesOf(frameElement())).not.toContain('godmin-layout--bar')
})

test('marks a frame with a bar and no sidebar as laid out around the bar', () => {
	renderAdmin(barFrame(true, false))

	expect(classesOf(frameElement())).toContain('godmin-layout--bar')
})

test('keeps the same bar on both sides of 782px, so the window crossing the fold redraws nothing in it', () => {
	setViewport({ width: 1280 })
	renderAdmin(barFrame())
	const bar = screen.getByRole('banner')

	act(() => setViewport({ width: 781 }))

	expect(screen.getByRole('banner')).toBe(bar)
	expect(classesOf(frameElement())).toContain('godmin-layout--bar')

	act(() => setViewport({ width: 782 }))

	expect(screen.getByRole('banner')).toBe(bar)
})

/**
 * Renders a frame whose canvas holds a Page titled Contacts, with a bar over it unless the test leaves it out.
 * @param hasBar - Whether the frame draws its bar.
 * @returns The frame tree.
 */
function pageFrame(hasBar = true) {
	return (
		<Frame.Root>
			{hasBar ? <Frame.Bar /> : null}
			<Frame.Canvas>
				<Page title="Contacts">
					<p>Rows</p>
				</Page>
			</Frame.Canvas>
		</Frame.Root>
	)
}

test('draws no banner in a frame with no bar, the header of a Page included', () => {
	renderAdmin(pageFrame(false))

	expect(screen.queryAllByRole('banner')).toEqual([])
})

test('hands the middle of the bar to the frame, where the Page that names the screen draws its box', () => {
	renderAdmin(pageFrame())

	const middle = screen.getByRole('banner').children[1]
	expect(classesOf(middle)).toEqual(['godmin-bar__middle'])
	expect([...middle.children].map(classesOf)).toEqual([['godmin-bar__box']])
	expect(document.querySelector('.godmin-layout__canvas .godmin-page__header')).toBeNull()
})

test('gives the box back to the page header once the bar goes, and takes it again once the bar comes back', () => {
	const renderResult = renderAdmin(pageFrame())

	renderResult.rerender(pageFrame(false))

	expect(document.querySelector('.godmin-bar__box')).toBeNull()
	expect(document.querySelector('.godmin-layout__canvas .godmin-page__header')).not.toBeNull()

	renderResult.rerender(pageFrame())

	expect(document.querySelector('.godmin-bar__middle > .godmin-bar__box')).not.toBeNull()
	expect(document.querySelector('.godmin-layout__canvas .godmin-page__header')).toBeNull()
})

/**
 * Renders a frame with a bar and a sidebar whose content starts with a link, named and logoed as given.
 * @param options - The name of Menu, the bar's logo, the location the frame shows and whether it draws the sidebar.
 * @returns The frame tree.
 */
function menuFrame(options: { menuLabel?: string; logo?: IconElement; location?: string; hasSidebar?: boolean } = {}) {
	return (
		<Frame.Root location={options.location}>
			<Frame.Bar logo={options.logo} />
			{options.hasSidebar === false ? null : (
				<Frame.Sidebar menuLabel={options.menuLabel}>
					<a href="/first">First row</a>
				</Frame.Sidebar>
			)}
			<Frame.Canvas>
				<p>Canvas content</p>
			</Frame.Canvas>
		</Frame.Root>
	)
}

/**
 * Returns the nav that holds the sidebar from 782px.
 * @returns The nav element.
 */
function sidebarNav(): HTMLElement {
	return screen.getByRole('navigation', { name: 'Admin' })
}

test('draws Menu at the start of the bar in a frame with a sidebar, named by the sidebar', () => {
	renderAdmin(menuFrame({ menuLabel: 'Open the menu' }))

	const start = document.querySelector('.godmin-bar__start') as Element
	expect([...start.children]).toEqual([menuButton('Open the menu')])
	expect(classesOf(menuButton('Open the menu'))).toContain('godmin-layout__menu')
})

test('leaves the start of the bar empty in a frame with a bar and no sidebar, as there is no menu to hide', () => {
	renderAdmin(barFrame(true, false))

	expect(document.querySelector('.godmin-bar__start')?.children).toHaveLength(0)
	expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull()
})

test('keeps the one Menu of the bar on both sides of 782px, so a focused Menu keeps the focus', () => {
	setViewport({ width: 1280 })
	renderAdmin(menuFrame())
	const button = menuButton()

	act(() => setViewport({ width: 781 }))

	expect(menuButton()).toBe(button)
	expect(screen.getAllByRole('button', { name: 'Menu', hidden: true })).toHaveLength(1)

	act(() => setViewport({ width: 782 }))

	expect(menuButton()).toBe(button)
})

test('draws no top bar under a bar below 782px, so the bar holds the one Menu', () => {
	setViewport({ matches: true })
	renderAdmin(menuFrame())

	expect(document.querySelector('.godmin-layout__topbar')).toBeNull()
	expect(menuButton().closest('.godmin-bar__start')).not.toBeNull()
})

test('draws Menu in the top bar of a frame with no bar below 782px, and no Menu from 782px', () => {
	setViewport({ width: 781 })
	renderAdmin(barFrame(false))

	expect(menuButton().closest('.godmin-layout__topbar')).not.toBeNull()

	act(() => setViewport({ width: 782 }))

	expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull()
})

test('draws the logo the app gives the bar in Menu, at 24px and hidden from assistive technology', () => {
	const iconButtonParts = iconButtonPartsOf(wordpress)
	renderAdmin(menuFrame({ logo: wordpress }))

	const svg = menuButton().querySelector('svg') as SVGElement
	expect(menuButton().innerHTML).toBe(iconButtonParts.markup)
	expect(svg.getAttribute('width')).toBe('24')
	expect(svg.getAttribute('aria-hidden')).toBe('true')
})

test('draws the WordPress menu glyph in the Menu of a bar with no logo', () => {
	const iconButtonParts = iconButtonPartsOf(menu)
	renderAdmin(menuFrame())

	expect(menuButton().innerHTML).toBe(iconButtonParts.markup)
})

test('tells a screen reader from 782px that the sidebar shows, naming the nav it controls, with no popup word', () => {
	renderAdmin(menuFrame())

	expect(sidebarNav().id).not.toBe('')
	expect(menuButton().getAttribute('aria-expanded')).toBe('true')
	expect(menuButton().getAttribute('aria-controls')).toBe(sidebarNav().id)
	expect(menuButton().hasAttribute('aria-haspopup')).toBe(false)
})

test('tells a screen reader below 782px that the drawer is shut, then open, naming it while open', async () => {
	setViewport({ matches: true })
	renderAdmin(menuFrame())

	expect(menuButton().getAttribute('aria-expanded')).toBe('false')
	expect(menuButton().hasAttribute('aria-controls')).toBe(false)

	fireEvent.click(menuButton())

	const drawer = await screen.findByRole('dialog')
	expect(menuButton().getAttribute('aria-expanded')).toBe('true')
	expect(menuButton().getAttribute('aria-controls')).toBe(drawer.id)
	expect(menuButton().hasAttribute('aria-haspopup')).toBe(false)
})

test('reports the drawer once the window narrows past 782px with the sidebar shown, with no press', () => {
	setViewport({ width: 1280 })
	renderAdmin(menuFrame())

	act(() => setViewport({ width: 760 }))

	expect(menuButton().getAttribute('aria-expanded')).toBe('false')
	expect(menuButton().hasAttribute('aria-controls')).toBe(false)
})

test('hides the sidebar on a Menu press from 782px, out of reach, and shows it on the next press', () => {
	renderAdmin(menuFrame())

	fireEvent.click(menuButton(), { detail: 1 })

	const nav = screen.getByRole('navigation', { name: 'Admin', hidden: true })
	expect(classesOf(nav)).toContain('godmin-layout__sidebar--hidden')
	expect(nav.hasAttribute('inert')).toBe(true)
	expect(classesOf(frameElement())).toContain('godmin-layout--menu-hidden')
	expect(menuButton().getAttribute('aria-expanded')).toBe('false')
	expect(menuButton().getAttribute('aria-controls')).toBe(nav.id)

	fireEvent.click(menuButton(), { detail: 1 })

	expect(classesOf(sidebarNav())).not.toContain('godmin-layout__sidebar--hidden')
	expect(sidebarNav().hasAttribute('inert')).toBe(false)
	expect(classesOf(frameElement())).not.toContain('godmin-layout--menu-hidden')
	expect(menuButton().getAttribute('aria-expanded')).toBe('true')
})

test('keeps the sidebar hidden as the frame moves to another location', () => {
	const renderResult = renderAdmin(menuFrame({ location: '/posts' }))

	fireEvent.click(menuButton(), { detail: 1 })
	renderResult.rerender(menuFrame({ location: '/pages' }))

	expect(screen.getByRole('navigation', { name: 'Admin', hidden: true }).hasAttribute('inert')).toBe(true)
	expect(menuButton().getAttribute('aria-expanded')).toBe('false')
})

test('keeps a hidden sidebar hidden below 782px and back, opening the drawer as usual on a narrow window', async () => {
	setViewport({ width: 1280 })
	renderAdmin(menuFrame())
	fireEvent.click(menuButton(), { detail: 1 })

	act(() => setViewport({ width: 781 }))

	expect(classesOf(frameElement())).not.toContain('godmin-layout--menu-hidden')
	fireEvent.click(menuButton())
	const drawer = await screen.findByRole('dialog')
	expect(menuButton().getAttribute('aria-controls')).toBe(drawer.id)

	act(() => setViewport({ width: 1280 }))

	expect(screen.getByRole('navigation', { name: 'Admin', hidden: true }).hasAttribute('inert')).toBe(true)
	expect(menuButton().getAttribute('aria-expanded')).toBe('false')
})

test('moves the focus to the first link of the sidebar on a keyboard press that shows it', () => {
	renderAdmin(menuFrame())
	act(() => menuButton().focus())

	fireEvent.click(menuButton(), { detail: 0 })

	expect(document.activeElement).toBe(menuButton())

	fireEvent.click(menuButton(), { detail: 0 })

	expect(document.activeElement).toBe(screen.getByRole('link', { name: 'First row' }))
})

test('skips a disabled button as a keyboard press moves the focus into the sidebar', () => {
	renderAdmin(
		<Frame.Root>
			<Frame.Bar />
			<Frame.Sidebar>
				<button type="button" disabled>
					Switch site
				</button>
				<button type="button">Collapse</button>
			</Frame.Sidebar>
			<Frame.Canvas>
				<p>Canvas content</p>
			</Frame.Canvas>
		</Frame.Root>,
	)
	fireEvent.click(menuButton(), { detail: 0 })

	fireEvent.click(menuButton(), { detail: 0 })

	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Collapse' }))
})

test('moves the focus from the sidebar to Menu on a press that hides it', () => {
	renderAdmin(menuFrame())
	act(() => screen.getByRole('link', { name: 'First row' }).focus())

	fireEvent.click(menuButton(), { detail: 1 })

	expect(document.activeElement).toBe(menuButton())
})

test('leaves the focus on Menu after a pointer press that shows the sidebar', () => {
	renderAdmin(menuFrame())
	act(() => menuButton().focus())
	fireEvent.click(menuButton(), { detail: 1 })

	fireEvent.click(menuButton(), { detail: 1 })

	expect(document.activeElement).toBe(menuButton())
})

test('puts the focus on the Menu of the bar once a widen past 781px shuts the drawer it sat in', async () => {
	setViewport({ width: 781 })
	renderAdmin(menuFrame())
	fireEvent.click(menuButton())
	const drawer = await screen.findByRole('dialog')
	act(() => (drawer.querySelector('a') as HTMLElement).focus())

	act(() => setViewport({ width: 1280 }))

	expect(screen.queryByRole('dialog')).toBeNull()
	expect(document.activeElement).toBe(menuButton())
})

test('marks the frame as moving its sidebar from a Menu press until the window crosses 782px', () => {
	setViewport({ width: 1280 })
	renderAdmin(menuFrame())

	expect(classesOf(frameElement())).not.toContain('godmin-layout--menu-moving')

	fireEvent.click(menuButton(), { detail: 1 })

	expect(classesOf(frameElement())).toContain('godmin-layout--menu-moving')

	act(() => setViewport({ width: 781 }))

	expect(classesOf(frameElement())).not.toContain('godmin-layout--menu-moving')

	act(() => setViewport({ width: 1280 }))

	expect(classesOf(frameElement())).not.toContain('godmin-layout--menu-moving')
	expect(classesOf(frameElement())).toContain('godmin-layout--menu-hidden')
})

test('drops the moving mark once the sidebar is drawn anew, so the canvas takes its place at once', () => {
	const renderResult = renderAdmin(menuFrame())
	fireEvent.click(menuButton(), { detail: 1 })

	renderResult.rerender(menuFrame({ hasSidebar: false }))
	renderResult.rerender(menuFrame())

	expect(classesOf(frameElement())).not.toContain('godmin-layout--menu-moving')
	expect(classesOf(frameElement())).toContain('godmin-layout--menu-hidden')
})

test('shuts the drawer once its sidebar goes, so a widen finds nothing to focus and nothing opens again', async () => {
	setViewport({ width: 781 })
	const renderResult = renderAdmin(menuFrame())
	fireEvent.click(menuButton())
	await screen.findByRole('dialog')

	renderResult.rerender(menuFrame({ hasSidebar: false }))
	act(() => setViewport({ width: 1280 }))
	act(() => setViewport({ width: 781 }))
	renderResult.rerender(menuFrame())

	expect(screen.queryByRole('dialog')).toBeNull()
	expect(menuButton().getAttribute('aria-expanded')).toBe('false')
})

test('renames the Menu of the bar and its tooltip once the sidebar names it anew', async () => {
	const renderResult = renderAdmin(menuFrame({ menuLabel: 'Open the menu' }))

	renderResult.rerender(menuFrame({ menuLabel: 'Show the menu' }))
	act(() => menuButton('Show the menu').focus())

	expect(await screen.findByText('Show the menu')).not.toBeNull()
	expect(screen.queryByRole('button', { name: 'Open the menu', hidden: true })).toBeNull()
})

test('shows the name of the Menu of the bar in the WPDS tooltip, outside the frame', async () => {
	renderAdmin(menuFrame())

	act(() => menuButton().focus())

	expectWpdsTooltip(await screen.findByText('Menu'))
})

test('draws the logo nowhere in a frame with a bar and no sidebar', () => {
	renderAdmin(
		<Frame.Root>
			<Frame.Bar logo={wordpress} />
			<Frame.Canvas>
				<p>Canvas content</p>
			</Frame.Canvas>
		</Frame.Root>,
	)

	expect(screen.getByRole('banner').querySelector('.godmin-bar__start svg')).toBeNull()
})

test('keeps the logo in the Menu of the bar below 782px, since the one button shows one glyph', () => {
	const iconButtonParts = iconButtonPartsOf(wordpress)
	setViewport({ width: 781 })

	renderAdmin(menuFrame({ logo: wordpress }))

	expect(menuButton().innerHTML).toBe(iconButtonParts.markup)
})

test('moves the focus to Back on a keyboard press that shows the sidebar of a sub menu', async () => {
	await renderSidebarApp('/chats', { hasBar: true })
	const button = menuButton('Open navigation')
	act(() => button.focus())

	fireEvent.click(button, { detail: 0 })
	fireEvent.click(button, { detail: 0 })

	expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Back' }))
})

test('gives the focus back to the Menu of the bar once Escape closes the drawer below 782px', async () => {
	setViewport({ matches: true })
	await renderSidebarApp('/posts', { hasBar: true })
	fireEvent.click(menuButton('Open navigation'))
	await screen.findByRole('dialog')

	await userEvent.setup().keyboard('{Escape}')

	await waitFor(() => expect(document.activeElement).toBe(menuButton('Open navigation')))
	expect(menuButton('Open navigation').closest('.godmin-bar__start')).not.toBeNull()
})

test('tells an app it drew the bar outside a Frame.Root rather than failing silently', () => {
	const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
	onTestFinished(() => {
		consoleErrorSpy.mockRestore()
	})

	expect(() => renderAdmin(<Frame.Bar />)).toThrow('Frame.Bar must sit inside a Frame.Root, which lays it out.')
})
