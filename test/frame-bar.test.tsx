// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, render, screen } from '@testing-library/react'
import { resetLocaleData, setLocaleData } from '@wordpress/i18n'
import { menu } from '@wordpress/icons'
import { Button, Icon } from '@wordpress/ui'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'

import { Frame } from '../src/frame.js'
import spanish from '../src/list-chrome/es-ES.js'
import { installTestEnvironment, renderAdmin, setViewport } from '../src/testing.js'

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

test('names Menu "Menu", the word of the new admin and of the WordPress phone admin bar', () => {
	renderPhoneFrame()

	expect(screen.getByRole('button', { name: 'Menu' })).not.toBeNull()
})

test('names Menu in the reader language from the words godmin ships', () => {
	setLocaleData(spanish)
	renderPhoneFrame()

	expect(screen.getByRole('button', { name: 'Menú' })).not.toBeNull()
})

test('builds Menu from a minimal neutral WPDS button, as the new admin builds its toggle', () => {
	const drawn = render(<Button variant="minimal" tone="neutral" />)
	const wpds = classesOf(drawn.container.firstElementChild as Element)
	drawn.unmount()
	renderPhoneFrame()

	expect(classesOf(menuButton())).toEqual([...wpds, 'godmin-layout__menu'])
})

test('draws the WordPress menu glyph in Menu at 24px, hidden from assistive technology', () => {
	const drawn = render(<Icon icon={menu} />)
	const wordpress = drawn.container.innerHTML
	drawn.unmount()
	renderPhoneFrame()

	const glyph = menuButton().querySelector('svg') as SVGElement
	expect(menuButton().innerHTML).toBe(wordpress)
	expect(glyph.getAttribute('width')).toBe('24')
	expect(glyph.getAttribute('aria-hidden')).toBe('true')
	expect(glyph.getAttribute('focusable')).toBe('false')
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

test('shows the name of Menu in a tooltip drawn inside the frame, painted in the frame colours', async () => {
	renderPhoneFrame()

	act(() => menuButton().focus())

	const tip = await screen.findByText('Menu')
	expect(classesOf(tip)).toContain('godmin-bar__tip')
	expect(tip.closest('.godmin-layout')).not.toBeNull()
})

test('shows the name the app gives Menu in its tooltip', async () => {
	renderPhoneFrame('Open the menu')

	act(() => menuButton('Open the menu').focus())

	expect(classesOf(await screen.findByText('Open the menu'))).toContain('godmin-bar__tip')
})

/**
 * Renders a frame with a bar over a canvas, a sidebar between them unless the test leaves it out.
 * @param bar - Whether the frame draws its bar.
 * @param sidebar - Whether the frame draws its sidebar.
 * @returns The frame tree.
 */
function barFrame(bar = true, sidebar = true) {
	return (
		<Frame.Root>
			{bar ? <Frame.Bar /> : null}
			{sidebar ? (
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

test('lays the bar out as its start, its middle and its end, in that order', () => {
	renderAdmin(barFrame())

	expect([...screen.getByRole('banner').children].map(classesOf)).toEqual([
		['godmin-bar__start'],
		['godmin-bar__middle'],
		['godmin-bar__end'],
	])
})

test('marks the frame as laid out around a bar while one is drawn, and drops the mark once it goes', () => {
	const drawn = renderAdmin(barFrame())

	expect(classesOf(frameElement())).toContain('godmin-layout--bar')

	drawn.rerender(barFrame(false))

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

test('tells an app it drew the bar outside a Frame.Root rather than failing silently', () => {
	const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
	onTestFinished(() => {
		quiet.mockRestore()
	})

	expect(() => renderAdmin(<Frame.Bar />)).toThrow('Frame.Bar must sit inside a Frame.Root, which lays it out.')
})
