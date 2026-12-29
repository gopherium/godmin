// SPDX-License-Identifier: Apache-2.0

import { RouterProvider } from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import { Menu } from '@wordpress/ui'
import { afterEach, expect, test } from 'vitest'
import { commands, page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { Frame } from '../../src/frame.js'
import { contrastRatio } from '../colors.js'
import { sidebarAppRouter } from '../sidebar-app.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** A one pixel picture the browser loads at once. */
const AVATAR_URL =
	'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

afterEach(() => {
	document.documentElement.removeAttribute('dir')
})

/** Draws a frame whose bar holds Menu, New, Notifications and Account over a canvas holding one button, at a width. */
async function renderFrameAt(width: number, avatarUrl?: string) {
	await page.viewport(width, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Frame.Root>
				<Frame.Bar
					newMenu={
						<Menu.Item>
							<Menu.ItemLabel>Task</Menu.ItemLabel>
						</Menu.Item>
					}
					account={{
						name: 'Maria Perez',
						avatarUrl,
						menu: (
							<Menu.Item>
								<Menu.ItemLabel>Log out</Menu.ItemLabel>
							</Menu.Item>
						),
					}}
				/>
				<Frame.Sidebar>
					<a href="#first">First row</a>
				</Frame.Sidebar>
				<Frame.Canvas>
					<button type="button">Canvas action</button>
				</Frame.Canvas>
			</Frame.Root>
		</AdminRoot>,
	)
	await expect.poll(() => document.querySelectorAll('.godmin-bar__global .godmin-bar__button').length).toBe(3)
}

/** Returns a place of the bar by its name, also while a popup hides the page from assistive technology. */
function barButton(name: string): HTMLElement {
	return screen.getByRole('button', { name, hidden: true })
}

/** Returns the box of an element as x, y, width and height. */
function boxOf(element: Element): number[] {
	const box = element.getBoundingClientRect()
	return [box.x, box.y, box.width, box.height]
}

/** Returns the colour a token resolves to inside the frame, where the tooltips are drawn. */
function tokenColourInFrame(property: 'color' | 'backgroundColor', token: string): string {
	const probe = document.createElement('span')
	probe.style[property] = `var(${token})`
	document.querySelector('.godmin-layout')?.append(probe)
	const value = getComputedStyle(probe)[property]
	probe.remove()
	return value
}

/** Returns a colour as the browser computes it, such as rgb(30, 30, 30), written as #rrggbb. */
function hexOf(colour: string): string {
	const channels = (colour.match(/\d+(?:\.\d+)?/g) ?? []).slice(0, 3)
	return `#${channels.map((channel) => Math.round(Number(channel)).toString(16).padStart(2, '0')).join('')}`
}

/** Expects the Account menu to be the same element and still open, with no close begun. */
function expectAccountMenuStillOpen(accountMenu: HTMLElement) {
	expect(screen.getByRole('menu')).toBe(accountMenu)
	expect(barButton('Account').getAttribute('aria-expanded')).toBe('true')
	expect(accountMenu.hasAttribute('data-open')).toBe(true)
}

/** Waits for the frame to fold its sidebar into the drawer, or to unfold it. */
async function waitForSmallLayout(isSmall: boolean) {
	const frame = document.querySelector('.godmin-layout') as Element
	await expect.poll(() => frame.classList.contains('godmin-layout--small')).toBe(isSmall)
}

test.each([1920, 1280, 1024, 900, 782])(
	'sets New, Notifications and Account 40px square at y 12, 4px apart and 12px from the end at %ipx',
	async (width) => {
		await renderFrameAt(width)

		expect(boxOf(barButton('New'))).toEqual([width - 140, 12, 40, 40])
		expect(boxOf(barButton('Notifications'))).toEqual([width - 96, 12, 40, 40])
		expect(boxOf(barButton('Account'))).toEqual([width - 52, 12, 40, 40])
	},
)

/** Returns the box of the glyph or the avatar a place shows. */
function firstChildBoxOf(button: HTMLElement): number[] {
	return boxOf(button.firstElementChild as Element)
}

test.each([781, 600, 390, 320])(
	'sets New, Notifications and Account in flush 52 by 46 slots at the end edge of the 46px bar at %ipx',
	async (width) => {
		await renderFrameAt(width)

		await expect.poll(() => boxOf(barButton('Account'))).toEqual([width - 52, 0, 52, 46])
		expect(boxOf(barButton('New'))).toEqual([width - 156, 0, 52, 46])
		expect(boxOf(barButton('Notifications'))).toEqual([width - 104, 0, 52, 46])
		expect(boxOf(barButton('Menu'))).toEqual([0, 0, 52, 46])
		for (const name of ['New', 'Notifications']) {
			expect(firstChildBoxOf(barButton(name)), name).toEqual([boxOf(barButton(name))[0] + 14, 11, 24, 24])
		}
		expect(firstChildBoxOf(barButton('Account')), 'Account').toEqual([width - 39.5, 9.5, 27, 27])
		expect(boxOf(barButton('New'))[0] - 52, 'the empty room between Menu and New').toBe(width - 208)
	},
)

test('mirrors the 46px bar on a right to left page at 390px, Menu at the right edge and Account at x 0', async () => {
	document.documentElement.dir = 'rtl'
	await renderFrameAt(390)

	await expect.poll(() => boxOf(barButton('Menu'))).toEqual([338, 0, 52, 46])
	expect(['Account', 'Notifications', 'New'].map((name) => boxOf(barButton(name)).slice(0, 2))).toEqual([
		[0, 0],
		[52, 0],
		[104, 0],
	])
})

test('fits the 46px bar in a 320px window with no sideways scroll, each slot ending at the next', async () => {
	await renderFrameAt(320)

	await expect.poll(() => boxOf(barButton('Account'))[0]).toBe(268)
	expect([document.documentElement.scrollWidth, document.documentElement.clientWidth]).toEqual([320, 320])
	const slots = ['New', 'Notifications', 'Account'].map((name) => barButton(name).getBoundingClientRect())
	expect(slots.map((slot) => slot.right)).toEqual([216, 268, 320])
	expect(slots.slice(1).map((slot) => slot.x)).toEqual([216, 268])
})

test('rings Menu and each place inside its slot at 390px in Tab order, then Tab moves on to the canvas', async () => {
	await renderFrameAt(390)
	await expect.poll(() => boxOf(barButton('Menu'))).toEqual([0, 0, 52, 46])

	for (const name of ['Menu', 'New', 'Notifications', 'Account']) {
		await userEvent.tab()

		expect(document.activeElement, name).toBe(barButton(name))
		const style = getComputedStyle(barButton(name))
		expect([style.outlineStyle, style.outlineWidth, style.outlineOffset], name).toEqual(['solid', '2px', '-2px'])
	}
	await userEvent.tab()
	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Canvas action' }))
})

test('fills the whole square slot of a place at 390px on focus, clear at rest, with square corners', async () => {
	await renderFrameAt(390)
	await userEvent.hover(screen.getByRole('button', { name: 'Canvas action' }))
	await commands.reduceMotion(true)
	await userEvent.tab()

	const activeBackground = tokenColourInFrame(
		'backgroundColor',
		'--wpds-color-background-interactive-neutral-weak-active',
	)
	for (const name of ['New', 'Notifications', 'Account']) {
		const style = getComputedStyle(barButton(name))
		const corners = [style.borderTopLeftRadius, style.borderTopRightRadius]
		corners.push(style.borderBottomLeftRadius, style.borderBottomRightRadius)
		expect(corners, name).toEqual(['0px', '0px', '0px', '0px'])
		expect(style.backgroundColor, name).toBe('rgba(0, 0, 0, 0)')

		await userEvent.tab()

		expect(document.activeElement, name).toBe(barButton(name))
		await expect.poll(() => getComputedStyle(barButton(name)).backgroundColor, { message: name }).toBe(activeBackground)
	}
})

/** The places whose popups open on a phone, each with the role of its popup, a window width and a direction. */
const PHONE_POPUPS = [
	['New', 'menu', 320, 'ltr'],
	['New', 'menu', 390, 'rtl'],
	['Notifications', 'dialog', 320, 'ltr'],
	['Notifications', 'dialog', 320, 'rtl'],
	['Notifications', 'dialog', 390, 'ltr'],
	['Account', 'menu', 320, 'rtl'],
	['Account', 'menu', 390, 'ltr'],
	['Account', 'menu', 390, 'rtl'],
] as const

test.each(PHONE_POPUPS)(
	'opens the popup of %s, a %s, 8px under its slot at y 54 and inside a %ipx window, %s',
	async (name, role, width, dir) => {
		document.documentElement.dir = dir
		await renderFrameAt(width)
		await commands.reduceMotion(true)

		await userEvent.click(barButton(name))

		const popup = await screen.findByRole(role)
		await expect.poll(() => boxOf(popup)[1]).toBe(54)
		const [x, , popupWidth] = boxOf(popup)
		expect(x).toBeGreaterThanOrEqual(0)
		expect(x + popupWidth).toBeLessThanOrEqual(document.documentElement.clientWidth)
	},
)

test('spans the group of places 152px from x 1128 and the end of the bar 172px from x 1108 at 1280px', async () => {
	await renderFrameAt(1280)

	const [groupX, , groupWidth] = boxOf(document.querySelector('.godmin-bar__global') as Element)
	const [endX, , endWidth] = boxOf(document.querySelector('.godmin-bar__end') as Element)
	expect([groupX, groupWidth, endX, endWidth]).toEqual([1128, 152, 1108, 172])
})

test('mirrors the places on a right to left page, Account 12px from the window start', async () => {
	document.documentElement.dir = 'rtl'
	await renderFrameAt(1280)

	expect(
		[barButton('New'), barButton('Notifications'), barButton('Account')].map((button) => boxOf(button)[0]),
	).toEqual([100, 56, 12])
})

test('opens the menu of New 8px under it at its end edge, flipped away from the window edge', async () => {
	await renderFrameAt(1280)
	await commands.reduceMotion(true)

	await userEvent.click(barButton('New'))

	const menu = await screen.findByRole('menu')
	await expect.poll(() => boxOf(menu).slice(0, 3)).toEqual([1020, 60, 160])
})

test('opens the panel of the bell 8px under it, 280px wide and aligned to its end edge', async () => {
	await renderFrameAt(1280)
	await commands.reduceMotion(true)

	await userEvent.click(barButton('Notifications'))

	const panel = await screen.findByRole('dialog', { name: 'Notifications' })
	await expect.poll(() => boxOf(panel).slice(0, 3)).toEqual([944, 60, 280])
})

test('shows the picture of the reader in Account once it loads, its text left out', async () => {
	await renderFrameAt(1280, AVATAR_URL)

	const avatarImage = await within(barButton('Account')).findByRole('presentation', { hidden: true })
	expect(avatarImage.tagName).toBe('IMG')
	expect(avatarImage.getAttribute('alt')).toBe('')
	await expect.poll(() => getComputedStyle(avatarImage).visibility).toBe('visible')
	expect(within(barButton('Account')).queryByText('MP')).toBeNull()
})

test('shows the two initials of the reader in Account when there is no picture', async () => {
	await renderFrameAt(1280)

	expect(within(barButton('Account')).getByText('MP')).not.toBeNull()
	expect(barButton('Account').querySelector('img')).toBeNull()
})

test.each([1280, 390])(
	'draws the avatar 27px wide in the middle of Account at %ipx, its circle 23px wide',
	async (width) => {
		await renderFrameAt(width)

		const [x, y, buttonWidth, buttonHeight] = boxOf(barButton('Account'))
		const avatar = within(barButton('Account')).getByRole('img', { hidden: true })
		const circle = within(avatar).getByText('MP')
		expect(boxOf(avatar)).toEqual([x + (buttonWidth - 27) / 2, y + (buttonHeight - 27) / 2, 27, 27])
		expect(boxOf(circle)).toEqual([x + (buttonWidth - 23) / 2, y + (buttonHeight - 23) / 2, 23, 23])
	},
)

test('keeps an open Account menu open as the window crosses 782px both ways, 8px under its place', async () => {
	await renderFrameAt(782)
	await commands.reduceMotion(true)
	await userEvent.click(barButton('Account'))
	const accountMenu = await screen.findByRole('menu')
	await expect.poll(() => boxOf(accountMenu)[1]).toBe(60)

	await page.viewport(781, 800)
	await waitForSmallLayout(true)

	await expect.poll(() => boxOf(accountMenu)[1]).toBe(54)
	expectAccountMenuStillOpen(accountMenu)

	await page.viewport(782, 800)
	await waitForSmallLayout(false)

	await expect.poll(() => boxOf(accountMenu)[1]).toBe(60)
	expectAccountMenuStillOpen(accountMenu)
})

test('keeps an open Account menu open as the reader goes Back', async () => {
	await page.viewport(1280, 800)
	const router = sidebarAppRouter('/posts', { hasBar: true })
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<RouterProvider router={router} />
		</AdminRoot>,
	)
	await userEvent.click(await screen.findByRole('link', { name: 'Pages' }))
	await screen.findByText('Pages page')
	await userEvent.click(barButton('Account'))
	const accountMenu = await screen.findByRole('menu')

	router.history.back()

	expect(await screen.findByText('Posts page')).not.toBeNull()
	expectAccountMenuStillOpen(accountMenu)
})

test('shows the tooltip of New under the bar in the chrome surface and text, over the canvas', async () => {
	await renderFrameAt(1280)

	await userEvent.tab()
	await userEvent.tab()

	expect(document.activeElement).toBe(barButton('New'))
	const tooltip = await screen.findByText('New', { selector: '.godmin-bar__tip' })
	await expect
		.poll(() => [tooltip.getBoundingClientRect().y, Math.round(tooltip.getBoundingClientRect().height)])
		.toEqual([56, 27])
	const box = tooltip.getBoundingClientRect()
	expect(tooltip.contains(document.elementFromPoint(box.x + box.width / 2, box.bottom - 1))).toBe(true)
	const style = getComputedStyle(tooltip)
	expect(style.backgroundColor).toBe(
		tokenColourInFrame('backgroundColor', '--wpds-color-background-surface-neutral-strong'),
	)
	expect(style.color).toBe(tokenColourInFrame('color', '--wpds-color-foreground-content-neutral'))
})

test('words the tooltip of New far above the AA contrast on a surface set apart from the bar', async () => {
	await renderFrameAt(1280)
	await userEvent.tab()
	await userEvent.tab()

	const tooltipStyle = getComputedStyle(await screen.findByText('New', { selector: '.godmin-bar__tip' }))
	const frameBackground = getComputedStyle(document.querySelector('.godmin-layout') as Element).backgroundColor

	expect(contrastRatio(hexOf(tooltipStyle.color), hexOf(tooltipStyle.backgroundColor))).toBeGreaterThan(11)
	expect(contrastRatio(hexOf(tooltipStyle.backgroundColor), hexOf(frameBackground))).toBeGreaterThan(1.1)
})

test('rings each place 2px outside its square once the keyboard reaches it, as WPDS rings a button', async () => {
	await renderFrameAt(1280)
	await userEvent.tab()

	for (const name of ['New', 'Notifications', 'Account']) {
		await userEvent.tab()

		expect(document.activeElement, name).toBe(barButton(name))
		const style = getComputedStyle(barButton(name))
		expect([style.outlineStyle, style.outlineWidth, style.outlineOffset], name).toEqual(['solid', '2px', '2px'])
	}
})
