// SPDX-License-Identifier: Apache-2.0

import { RouterProvider } from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import { Menu } from '@wordpress/ui'
import { afterEach, expect, test } from 'vitest'
import { commands, page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { Frame } from '../../src/frame.js'
import { sidebarAppRouter } from '../sidebar-app.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** The name the sidebar app gives Menu. */
const APP_MENU_LABEL = 'Open navigation'

afterEach(() => {
	document.documentElement.removeAttribute('dir')
})

/** Draws a frame with a bar showing an account, a sidebar of two rows and a canvas holding one button, at a width. */
async function renderFrameAt(width: number) {
	await page.viewport(width, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Frame.Root>
				<Frame.Bar
					account={{
						name: 'Maria Perez',
						menu: (
							<Menu.Item>
								<Menu.ItemLabel>Log out</Menu.ItemLabel>
							</Menu.Item>
						),
					}}
				/>
				<Frame.Sidebar>
					<a href="#first">First row</a>
					<a href="#second">Second row</a>
				</Frame.Sidebar>
				<Frame.Canvas>
					<button type="button">Canvas action</button>
				</Frame.Canvas>
			</Frame.Root>
		</AdminRoot>,
	)
	await expect.poll(() => document.querySelector('.godmin-bar__start .godmin-layout__menu')).not.toBeNull()
}

/** Draws the sidebar app with a bar at an address and a width, and waits for its canvas. */
async function renderAppWithBarAt(path: string, width: number) {
	await page.viewport(width, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<RouterProvider router={sidebarAppRouter(path, { hasBar: true })} />
		</AdminRoot>,
	)
	await expect.poll(() => document.querySelector('.godmin-layout__canvas')).not.toBeNull()
}

/** Returns Menu by its name, also while the open drawer hides it from assistive technology. */
function menuButton(name = 'Menu'): HTMLElement {
	return screen.getByRole('button', { name, hidden: true })
}

/** Returns the sidebar nav of a wide window. */
function sidebarNav(): HTMLElement {
	return document.querySelector('nav.godmin-layout__sidebar') as HTMLElement
}

/** Returns the canvas of the frame. */
function canvas(): HTMLElement {
	return document.querySelector('.godmin-layout__canvas') as HTMLElement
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
	const colour = getComputedStyle(probe)[property]
	probe.remove()
	return colour
}

/** Returns the element at the middle of another element's box. */
function elementAtMiddleOf(element: Element): Element | null {
	const box = element.getBoundingClientRect()
	return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
}

/** Waits for the frame to fold its sidebar into the drawer, or to unfold it. */
async function waitForSmallLayout(isSmall: boolean) {
	const frame = document.querySelector('.godmin-layout') as Element
	await expect.poll(() => frame.classList.contains('godmin-layout--small')).toBe(isSmall)
}

/** Hides the sidebar with a press on Menu, with no motion, and waits for the canvas to cover its column. */
async function hideSidebar() {
	await commands.reduceMotion(true)
	await userEvent.click(menuButton())
	await expect.poll(() => canvas().getBoundingClientRect().x).toBe(8)
}

/** Presses Menu from inside the page and lets React draw what the press changes, before any time passes. */
async function clickMenuInPage() {
	const ariaExpandedBefore = menuButton().getAttribute('aria-expanded')
	menuButton().click()
	await new Promise<void>((resolve) => queueMicrotask(resolve))
	expect(menuButton().getAttribute('aria-expanded'), 'React drew the press in the same task').not.toBe(
		ariaExpandedBefore,
	)
}

/** Holds every move of the page at a time into it, called in the task of the press that starts the moves. */
function pauseAnimationsAt(time: number) {
	for (const animation of document.getAnimations()) {
		animation.pause()
		animation.currentTime = time
	}
}

/** Returns the curve a token names, as the browser writes a curve it computes. */
function easingOf(token: string): string {
	const probe = document.createElement('span')
	probe.style.transitionTimingFunction = `var(${token})`
	document.body.append(probe)
	const easing = getComputedStyle(probe).transitionTimingFunction
	probe.remove()
	return easing
}

/** Opens the drawer of the bar app from the keyboard, with no motion, and waits for it to rest at the start edge. */
async function openDrawerFromKeyboard() {
	await commands.reduceMotion(true)
	await userEvent.tab()
	expect(document.activeElement).toBe(menuButton(APP_MENU_LABEL))
	await userEvent.keyboard('{Enter}')
	const drawer = await screen.findByRole('dialog')
	await expect.poll(() => drawer.getBoundingClientRect().x).toBe(0)
	return drawer
}

test.each([1280, 782])(
	'centres Menu at %ipx in the 64px start square of the bar, a 40px square with its glyph at 20 and 20',
	async (width) => {
		await renderFrameAt(width)

		expect(boxOf(menuButton())).toEqual([12, 12, 40, 40])
		expect(boxOf(menuButton().querySelector('svg') as SVGElement)).toEqual([20, 20, 24, 24])
		expect(getComputedStyle(menuButton()).borderTopLeftRadius).toBe('2px')
	},
)

test('rings Menu 2px outside its square once the keyboard reaches it, as WPDS rings a button', async () => {
	await renderFrameAt(1280)

	await userEvent.tab()

	expect(document.activeElement).toBe(menuButton())
	const style = getComputedStyle(menuButton())
	expect([style.outlineStyle, style.outlineWidth, style.outlineOffset]).toEqual(['solid', '2px', '2px'])
})

/**
 * Tells whether the tooltip of Menu shows now.
 * @returns Whether it shows or not, in words.
 */
function menuTooltipStatus(): string {
	return document.querySelector('.godmin-bar__tip') === null ? 'does not show' : 'shows'
}

test('keeps the keyboard focus on the one Menu as the window narrows past 782px and widens back', async ({
	annotate,
}) => {
	await renderFrameAt(1280)
	await userEvent.tab()
	const button = menuButton()

	await page.viewport(781, 800)
	await waitForSmallLayout(true)
	const tooltipStatusWhenNarrow = menuTooltipStatus()

	expect(menuButton()).toBe(button)
	expect(document.activeElement).toBe(button)
	expect(button.matches(':focus-visible')).toBe(true)

	await page.viewport(782, 800)
	await waitForSmallLayout(false)

	expect(menuButton()).toBe(button)
	expect(document.activeElement).toBe(button)
	expect(button.matches(':focus-visible')).toBe(true)
	await annotate(
		`the tooltip of Menu ${tooltipStatusWhenNarrow} once the window narrows past 782px, ` +
			`and ${menuTooltipStatus()} once it widens`,
	)
})

test('reshapes Menu at once as the window crosses 782px, the slot below and the square from 782px', async () => {
	await renderFrameAt(1280)
	const bar = document.querySelector('.godmin-bar') as HTMLElement

	await page.viewport(781, 800)
	await waitForSmallLayout(true)

	expect(bar.getAnimations({ subtree: true })).toEqual([])
	expect(boxOf(menuButton())).toEqual([0, 0, 52, 46])

	await page.viewport(782, 800)
	await waitForSmallLayout(false)

	expect(bar.getAnimations({ subtree: true })).toEqual([])
	expect(boxOf(menuButton())).toEqual([12, 12, 40, 40])
})

test('shows the tooltip of Menu under the 46px bar at 390px in the chrome colours, over the canvas', async () => {
	await renderFrameAt(390)

	await userEvent.tab()

	expect(document.activeElement).toBe(menuButton())
	const tooltip = await screen.findByText('Menu', { selector: '.godmin-bar__tip' })
	await expect
		.poll(() => [tooltip.getBoundingClientRect().y, Math.round(tooltip.getBoundingClientRect().height)])
		.toEqual([50, 25])
	const box = tooltip.getBoundingClientRect()
	expect(tooltip.contains(document.elementFromPoint(box.x + box.width / 2, box.bottom - 1))).toBe(true)
	const style = getComputedStyle(tooltip)
	expect(style.backgroundColor).toBe(
		tokenColourInFrame('backgroundColor', '--wpds-color-background-surface-neutral-strong'),
	)
	expect(style.color).toBe(tokenColourInFrame('color', '--wpds-color-foreground-content-neutral'))
})

test('tells a screen reader the sidebar shows at 1280 and the drawer is shut at 760, with no press', async () => {
	await renderFrameAt(1280)

	expect(menuButton().getAttribute('aria-expanded')).toBe('true')
	expect(menuButton().getAttribute('aria-controls')).toBe(sidebarNav().id)

	await page.viewport(760, 800)
	await waitForSmallLayout(true)

	expect(menuButton().getAttribute('aria-expanded')).toBe('false')
	expect(menuButton().hasAttribute('aria-controls')).toBe(false)
	expect(menuButton().hasAttribute('aria-haspopup')).toBe(false)
})

test('covers the Menu of the bar with the open drawer at 390px, out of reach of assistive technology', async () => {
	await renderAppWithBarAt('/posts', 390)

	const drawer = await openDrawerFromKeyboard()

	expect(drawer.contains(elementAtMiddleOf(menuButton(APP_MENU_LABEL)))).toBe(true)
	expect(screen.queryByRole('button', { name: APP_MENU_LABEL })).toBeNull()
})

/** Taps the dimmed page beside the open drawer. */
async function clickBackdrop() {
	await userEvent.click(screen.getByTestId('drawer-backdrop'), { position: { x: 370, y: 400 } })
}

/** Presses the close button of the open drawer, which only assistive technology meets. */
function clickCloseButton() {
	within(screen.getByRole('dialog')).getByRole('button', { name: 'Close navigation panel', hidden: true }).click()
}

/** The three ways a reader closes the drawer, each with its name. */
const DRAWER_CLOSE_ACTIONS = [
	['Escape', async () => userEvent.keyboard('{Escape}')],
	['a tap on the dimmed page', clickBackdrop],
	['a press of the close button', clickCloseButton],
] as const

test.for(DRAWER_CLOSE_ACTIONS)(
	'gives the focus back to the Menu of the bar once %s closes the drawer at 390px',
	async (row, t) => {
		const [actionName, closeDrawer] = row
		const { annotate } = t
		await renderAppWithBarAt('/posts', 390)
		await openDrawerFromKeyboard()

		await closeDrawer()

		await expect.poll(() => screen.queryByRole('dialog')).toBeNull()
		await expect.poll(() => document.activeElement).toBe(menuButton(APP_MENU_LABEL))
		await annotate(`the tooltip of Menu ${menuTooltipStatus()} once ${actionName} gives the focus back`)
	},
)

test('shuts the drawer and opens nothing on a tap where Account shows under the dimmed page at 390px', async () => {
	await renderAppWithBarAt('/posts', 390)
	await openDrawerFromKeyboard()
	const [x, y, width, height] = boxOf(screen.getByRole('button', { name: 'Account', hidden: true }))

	await userEvent.click(screen.getByTestId('drawer-backdrop'), {
		position: { x: x + width / 2, y: y + height / 2 },
	})

	await expect.poll(() => screen.queryByRole('dialog')).toBeNull()
	expect(screen.queryByRole('menu')).toBeNull()
	expect(screen.getByRole('button', { name: 'Account' }).getAttribute('aria-expanded')).toBe('false')
})

test('gives the focus back to nothing once a page picked in the drawer of a bar frame closes it', async () => {
	await renderAppWithBarAt('/posts', 390)
	await openDrawerFromKeyboard()

	await userEvent.click(screen.getByRole('link', { name: 'Pages' }))

	expect(await screen.findByText('Pages page')).not.toBeNull()
	await expect.poll(() => screen.queryByRole('dialog')).toBeNull()
	expect(document.activeElement).toBe(document.body)
})

test('shuts the drawer on a widen past 781px with the focus on Menu, no scroll lock and no inert part', async () => {
	await renderAppWithBarAt('/posts', 781)
	const drawer = await openDrawerFromKeyboard()
	expect(drawer.contains(document.activeElement)).toBe(true)

	await page.viewport(1280, 800)

	await expect.poll(() => screen.queryByRole('dialog')).toBeNull()
	await expect
		.poll(() => [
			document.querySelector('[inert], [data-base-ui-inert]'),
			getComputedStyle(document.documentElement).overflow,
			getComputedStyle(document.body).overflow,
		])
		.toEqual([null, 'visible', 'visible'])
	expect(document.activeElement).toBe(menuButton(APP_MENU_LABEL))
	const row = screen.getByRole('link', { name: 'Pages' })
	expect(row.contains(elementAtMiddleOf(row))).toBe(true)
	await page.viewport(781, 800)
	await waitForSmallLayout(true)
	expect(screen.queryByRole('dialog')).toBeNull()
})

test.each([1280, 900, 782])('slides the canvas over the hidden sidebar to 8px from the edge at %ipx', async (width) => {
	await renderFrameAt(width)
	expect(boxOf(canvas())).toEqual([240, 64, width - 248, 728])

	await hideSidebar()

	expect(boxOf(canvas())).toEqual([8, 64, width - 16, 728])
	expect(getComputedStyle(sidebarNav()).visibility).toBe('hidden')
	expect(menuButton().getAttribute('aria-expanded')).toBe('false')
})

test('slides the canvas in 200ms on the balanced curve as the press lands', async () => {
	await renderFrameAt(1280)

	await userEvent.click(menuButton())

	const style = getComputedStyle(canvas())
	expect(style.transitionProperty).toBe('margin-inline-start')
	expect(style.transitionDuration).toBe('0.2s')
	expect(style.transitionTimingFunction).toBe(easingOf('--wpds-motion-easing-balanced'))
})

test('hides the sidebar at once under reduced motion, with nothing left moving', async () => {
	await renderFrameAt(1280)
	await commands.reduceMotion(true)

	await userEvent.click(menuButton())

	expect(document.getAnimations()).toEqual([])
	expect(canvas().getBoundingClientRect().x).toBe(8)
})

/** Tabs from Menu across the places at the end of the bar to Account, the last of them. */
async function tabToAccount() {
	await userEvent.tab()
	await userEvent.tab()
	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Account' }))
}

test('moves the focus from Account into the canvas on Tab while the sidebar is hidden', async () => {
	await renderFrameAt(1280)
	await userEvent.tab()
	await commands.reduceMotion(true)
	await userEvent.keyboard('{Enter}')
	await expect.poll(() => menuButton().getAttribute('aria-expanded')).toBe('false')
	await tabToAccount()

	await userEvent.tab()

	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Canvas action' }))
})

test('keeps the fading sidebar out of the Tab order while it still shows, 60ms into a hide', async () => {
	await renderFrameAt(1280)
	await userEvent.tab()

	await clickMenuInPage()
	pauseAnimationsAt(60)

	expect(getComputedStyle(sidebarNav()).visibility).toBe('visible')
	await tabToAccount()
	await userEvent.tab()
	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Canvas action' }))
})

test('moves the focus to the first row on a keyboard show of the sidebar, and keeps it on Menu on a hide', async () => {
	await renderFrameAt(1280)
	await userEvent.tab()

	await userEvent.keyboard('{Enter}')

	expect(document.activeElement).toBe(menuButton())

	await userEvent.keyboard('{Enter}')

	await expect.poll(() => document.activeElement).toBe(screen.getByRole('link', { name: 'First row' }))
})

test('moves the focus to Back on a keyboard show of the sidebar of a sub menu', async () => {
	await renderAppWithBarAt('/chats', 1280)
	await userEvent.tab()
	expect(document.activeElement).toBe(menuButton(APP_MENU_LABEL))

	await userEvent.keyboard('{Enter}')
	await userEvent.keyboard('{Enter}')

	await expect.poll(() => document.activeElement).toBe(screen.getByRole('link', { name: 'Back' }))
})

test('keeps the focus on Menu after a pointer press that shows the sidebar', async () => {
	await renderFrameAt(1280)
	await userEvent.tab()
	await userEvent.keyboard('{Enter}')

	await userEvent.click(menuButton())

	await expect.poll(() => menuButton().getAttribute('aria-expanded')).toBe('true')
	expect(document.activeElement).toBe(menuButton())
})

test('stacks the canvas over the sidebar while the sidebar moves back, 60ms into a show', async () => {
	await renderFrameAt(1280)
	await hideSidebar()
	await commands.reduceMotion(false)

	await clickMenuInPage()
	pauseAnimationsAt(60)

	const canvasX = canvas().getBoundingClientRect().x
	expect(canvasX).toBeGreaterThan(8)
	expect(canvasX).toBeLessThan(240)
	expect(sidebarNav().getBoundingClientRect().right).toBeGreaterThan(canvasX + 4)
	expect(canvas().contains(document.elementFromPoint(canvasX + 4, 400))).toBe(true)
})

test.each([
	['left to right', 'ltr', -24],
	['right to left', 'rtl', 24],
])('moves the hidden sidebar 24px toward the start edge of a %s page', async (_name, dir, sidebarShiftX) => {
	document.documentElement.dir = dir
	await renderFrameAt(1280)

	await hideSidebar()

	expect(new DOMMatrix(getComputedStyle(sidebarNav()).transform).m41).toBe(sidebarShiftX)
	expect(boxOf(canvas())).toEqual([8, 64, 1264, 728])
})

test.each([
	['hidden', true, 8],
	['shown', false, 240],
])('moves nothing as the window widens past 781px with the sidebar %s', async (_state, shouldHide, canvasX) => {
	await renderFrameAt(1280)
	if (shouldHide) {
		await hideSidebar()
	}
	await commands.reduceMotion(false)
	await page.viewport(781, 800)
	await waitForSmallLayout(true)

	await page.viewport(1280, 800)
	await waitForSmallLayout(false)

	expect(canvas().getAnimations()).toEqual([])
	expect(canvas().getBoundingClientRect().x).toBe(canvasX)
})

test('keeps the sidebar hidden through a trip below 782px and back', async () => {
	await renderFrameAt(1280)
	await hideSidebar()

	await page.viewport(781, 800)
	await waitForSmallLayout(true)
	await page.viewport(1280, 800)
	await waitForSmallLayout(false)

	await expect.poll(() => canvas().getBoundingClientRect().x).toBe(8)
	expect(sidebarNav().hasAttribute('inert')).toBe(true)
	expect(menuButton().getAttribute('aria-expanded')).toBe('false')
})
