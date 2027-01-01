// SPDX-License-Identifier: Apache-2.0

import '@wordpress/components/build-style/style.css'
import '@wordpress/dataviews/build-style/style.css'

import {
	Outlet,
	RouterProvider,
	Link as RouterLink,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import { DataViews } from '@wordpress/dataviews'
import { moreHorizontal } from '@wordpress/icons'
import { Button, Icon, IconButton, InputControl, Menu } from '@wordpress/ui'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { commands, page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { FormDialog } from '../../src/form-dialog.js'
import { Frame } from '../../src/frame.js'
import { PageBreadcrumb, PageBreadcrumbs } from '../../src/page-breadcrumbs.js'
import { Page } from '../../src/page.js'
import { useShownPath } from '../../src/router.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** A title of 122 characters, longer than the box at any width. */
const LONG_TITLE = [
	'Annual and quarterly reconciliations of the northern region',
	'accounts receivable ledger for the account held by Maria Perez',
].join(' ')

afterEach(() => {
	document.documentElement.removeAttribute('dir')
})

/** The rows of New. */
const NEW_MENU_ITEMS = (
	<Menu.Item>
		<Menu.ItemLabel>Task</Menu.ItemLabel>
	</Menu.Item>
)

/** The reader Account shows. */
const ACCOUNT = {
	name: 'Maria Perez',
	menu: (
		<Menu.Item>
			<Menu.ItemLabel>Log out</Menu.ItemLabel>
		</Menu.Item>
	),
}

/** How the test admin frames a screen. */
interface FrameOptions {
	/** The notices drawn in a band above the screen, none when absent. */
	notices?: ReactNode
	/** The path the frame shows and has shown, so it speaks the title of a new one, none when absent. */
	path?: string
}

/**
 * Returns the frame of the test admin around a screen: a bar with New and Account, a sidebar, and the canvas.
 * @param screenTree - What the canvas holds.
 * @param options - The notices above the screen and the path the frame shows.
 * @returns The frame tree.
 */
function frameAround(screenTree: ReactNode, { notices, path }: FrameOptions = {}) {
	return (
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Frame.Root shownPath={path} location={path}>
				<Frame.Bar newMenu={NEW_MENU_ITEMS} account={ACCOUNT} />
				<Frame.Sidebar>
					<a href="#first">First row</a>
				</Frame.Sidebar>
				<Frame.Canvas notices={notices}>{screenTree}</Frame.Canvas>
			</Frame.Root>
		</AdminRoot>
	)
}

/**
 * Draws the test admin around a screen at a width, and waits for the screen to name itself.
 * @param width - The window width.
 * @param screenTree - What the canvas holds.
 * @param options - The notices above the screen and the path the frame shows.
 * @returns The testing library render result.
 */
async function drawAt(width: number, screenTree: ReactNode, options: FrameOptions = {}) {
	await page.viewport(width, 800)
	const renderResult = render(frameAround(screenTree, options))
	await expect.poll(() => document.querySelector('.godmin-bar__box, .godmin-page__header')).not.toBeNull()
	return renderResult
}

/**
 * Starts recording each line spoken assertively, and returns the reader of what was spoken so far.
 * @returns The function that reads the lines spoken.
 */
function recordAssertiveMessages(): () => string[] {
	const region = find('#a11y-speak-assertive')
	const messages: string[] = []
	const collectMessages = (records: MutationRecord[]) => {
		for (const record of records) {
			record.addedNodes.forEach((node) => messages.push((node.textContent ?? '').trim()))
		}
	}
	const watcher = new MutationObserver(collectMessages)
	watcher.observe(region, { childList: true })
	return () => {
		collectMessages(watcher.takeRecords())
		return messages.filter((line) => line !== '')
	}
}

/**
 * Waits for a few rendering updates of the page, more than a title owed now needs to be spoken.
 * @returns Nothing once they have passed.
 */
async function waitForAnimationFrames(): Promise<void> {
	for (let frame = 0; frame < 4; frame += 1) {
		await new Promise((resolve) => requestAnimationFrame(resolve))
	}
}

/**
 * Returns the trail of a record under the contacts, its links named as given.
 * @param links - The words of each link, Contacts when absent.
 * @returns The trail element.
 */
function trailOf(links = ['Contacts']) {
	return (
		<PageBreadcrumbs label="Breadcrumbs">
			{links.map((link) => (
				<PageBreadcrumb key={link} href={`#${link}`}>
					{link}
				</PageBreadcrumb>
			))}
		</PageBreadcrumbs>
	)
}

/**
 * Renders a record of the contacts with Save at its end.
 * @param props - The title and the words of its links.
 * @returns The page element.
 */
function Contact({ title = 'Maria Perez', links }: { title?: string; links?: string[] }) {
	return (
		<Page title={title} breadcrumbs={trailOf(links)} actions={<Button size="compact">Save</Button>}>
			<p>Details</p>
		</Page>
	)
}

/**
 * Returns the box of the first element a selector finds, each value rounded to a tenth of a pixel.
 * @param selector - The selector.
 * @returns The x, y, width and height of the element.
 */
function boxOf(selector: string): number[] {
	return roundedRect((document.querySelector(selector) as Element).getBoundingClientRect())
}

/**
 * Returns the x, y, width and height of a box, each rounded to a tenth of a pixel.
 * @param rect - The box.
 * @returns The four values.
 */
function roundedRect(rect: DOMRect): number[] {
	return [rect.x, rect.y, rect.width, rect.height].map((value) => Math.round(value * 10) / 10)
}

/**
 * Returns the bottom edge of the text an element draws, the same distance below the baseline in one font.
 * @param selector - The selector of the element.
 * @returns The bottom edge in pixels from the top of the window.
 */
function textBottomOf(selector: string): number {
	const range = document.createRange()
	range.selectNodeContents(find(selector))
	return range.getBoundingClientRect().bottom
}

/**
 * Returns an element the test found, failing when there is none.
 * @param selector - The selector.
 * @returns The element.
 */
function find(selector: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(selector)
	expect(element, `no ${selector}`).not.toBeNull()
	return element as HTMLElement
}

/**
 * Returns the colour a token resolves to inside the frame, where the bar is drawn.
 * @param property - The colour property the probe sets.
 * @param token - The token.
 * @returns The computed colour.
 */
function tokenColourInFrame(property: 'color' | 'backgroundColor' | 'borderTopColor', token: string): string {
	const probe = document.createElement('span')
	probe.style[property] = `var(${token})`
	probe.style.borderTopStyle = 'solid'
	find('.godmin-layout').append(probe)
	const value = getComputedStyle(probe)[property]
	probe.remove()
	return value
}

/**
 * Tells how many of the page header and the box are drawn.
 * @returns The count of both together.
 */
function titleCount(): number {
	return document.querySelectorAll('.godmin-page__header, .godmin-bar__box').length
}

test.each([
	{ width: 1920, box: [720, 12, 480, 40] },
	{ width: 1280, box: [400, 12, 480, 40] },
	{ width: 1024, box: [272, 12, 480, 40] },
	{ width: 782, box: [151, 12, 480, 40] },
])('centres a $box.2 wide box on the bar at $width, 40px tall at y 12, padded 8px then 4px', async ({ width, box }) => {
	await drawAt(width, <Contact />)

	const titleBoxRect = find('.godmin-bar__box').getBoundingClientRect()
	expect(roundedRect(titleBoxRect)).toEqual(box)
	expect(Math.abs(find('.godmin-bar__box-start').getBoundingClientRect().left - (titleBoxRect.left + 9))).toBeLessThan(
		0.1,
	)
	expect(Math.abs(find('.godmin-bar__box-end').getBoundingClientRect().right - (titleBoxRect.right - 5))).toBeLessThan(
		0.1,
	)
})

test('sets the trail in the box at 13px and weight 400 on a 20px line, the slash 8px from each side', async ({
	annotate,
}) => {
	await drawAt(1280, <Contact />)

	for (const selector of ['.godmin-bar__box a', '.godmin-bar__box .godmin-page__separator', '.godmin-bar__box h1']) {
		const style = getComputedStyle(find(selector))
		expect([style.fontSize, style.fontWeight, style.lineHeight], selector).toEqual(['13px', '400', '20px'])
	}
	const separatorStyle = getComputedStyle(find('.godmin-bar__box .godmin-page__separator'))
	expect([separatorStyle.marginLeft, separatorStyle.marginRight]).toEqual(['8px', '8px'])
	expect(boxOf('.godmin-bar__box h1')[3]).toBe(20)
	expect(getComputedStyle(find('.godmin-bar__box a')).display).toBe('inline')
	expect(boxOf('.godmin-bar__box a')[3]).toBeLessThan(20)
	await annotate(`the link is ${boxOf('.godmin-bar__box a')[3]}px tall`)
})

test('sets the link, the slash and the title of the trail in the box on one baseline', async () => {
	await drawAt(1280, <Contact />)

	const titleBottom = textBottomOf('.godmin-bar__box h1')
	for (const selector of ['.godmin-bar__box a', '.godmin-bar__box .godmin-page__separator']) {
		expect(Math.abs(textBottomOf(selector) - titleBottom), selector).toBeLessThan(0.5)
	}
})

test('keeps the title in the box at the same height whether or not links come before it', async () => {
	const { unmount } = await drawAt(1280, <Contact links={[]} />)
	const titleBottomAlone = textBottomOf('.godmin-bar__box h1')
	unmount()

	await drawAt(1280, <Contact />)

	expect(Math.abs(textBottomOf('.godmin-bar__box h1') - titleBottomAlone)).toBeLessThan(0.5)
})

test('paints the box and its slash from the roles of the bar', async () => {
	await drawAt(1280, <Contact />)

	const titleBoxStyle = getComputedStyle(find('.godmin-bar__box'))
	expect(titleBoxStyle.backgroundColor).toBe(
		tokenColourInFrame('backgroundColor', '--wpds-color-background-surface-neutral-weak'),
	)
	expect(titleBoxStyle.borderTopColor).toBe(tokenColourInFrame('borderTopColor', '--wpds-color-stroke-surface-neutral'))
	expect([titleBoxStyle.borderTopWidth, titleBoxStyle.borderTopLeftRadius]).toEqual(['1px', '8px'])
	expect(getComputedStyle(find('.godmin-bar__box .godmin-page__separator')).color).toBe(
		tokenColourInFrame('color', '--wpds-color-foreground-content-neutral-weak'),
	)
})

test.each([1920, 1280, 1024, 782])('keeps the box clear of Menu and New at %ipx', async (width) => {
	await drawAt(width, <Contact />)

	const box = find('.godmin-bar__box').getBoundingClientRect()
	expect(find('.godmin-layout__menu').getBoundingClientRect().right).toBeLessThanOrEqual(box.left)
	expect(box.right).toBeLessThanOrEqual(screen.getByRole('button', { name: 'New' }).getBoundingClientRect().left)
})

test('shows exactly one of the page header and the box from 778px to 786px and back, speaking nothing', async () => {
	const renderResult = await drawAt(778, <Contact />, { path: '/contacts/42' })
	await waitForAnimationFrames()
	const assertiveMessages = recordAssertiveMessages()
	const titleCounts: number[] = []
	const watcher = new MutationObserver(() => titleCounts.push(titleCount()))
	watcher.observe(document.body, { childList: true, subtree: true })

	for (const width of [779, 780, 781, 782, 783, 784, 785, 786, 785, 784, 783, 782, 781, 780, 779, 778]) {
		await page.viewport(width, 800)
		const titleSelector =
			width < 782 ? '.godmin-layout__canvas .godmin-page__header' : '.godmin-bar__middle > .godmin-bar__box'
		await expect.poll(() => document.querySelector(titleSelector), { message: `at ${width}` }).not.toBeNull()
		expect(titleCount(), `at ${width}`).toBe(1)
	}
	titleCounts.push(...watcher.takeRecords().map(() => titleCount()))
	watcher.disconnect()
	await waitForAnimationFrames()
	const messagesWhileResizing = assertiveMessages()
	renderResult.rerender(frameAround(<Page title="Settings">Fields</Page>, { path: '/settings' }))

	expect(titleCounts.length).toBeGreaterThan(0)
	expect(new Set(titleCounts)).toEqual(new Set([1]))
	expect(messagesWhileResizing).toEqual([])
	await expect.poll(assertiveMessages).toEqual(['Settings'])
})

/**
 * Renders a list whose Add opens a dialog the screen holds.
 * @returns The page element.
 */
function ContactsWithDialog() {
	const [isDialogOpen, setIsDialogOpen] = useState(false)
	return (
		<Page
			title="Contacts"
			actions={
				<Button
					variant="outline"
					tone="neutral"
					size="compact"
					aria-label="Add contact"
					onClick={() => setIsDialogOpen(true)}
				>
					Add
				</Button>
			}
		>
			<p>Rows</p>
			{isDialogOpen ? (
				<FormDialog
					title="Add Contact"
					submitLabel="Add"
					cancelLabel="Cancel"
					onSubmit={() => undefined}
					onClose={() => setIsDialogOpen(false)}
				>
					<InputControl label="Name" />
				</FormDialog>
			) : null}
		</Page>
	)
}

test.each([
	{ resize: 'narrows past 782px', widths: [781] },
	{ resize: 'narrows past 782px and widens back', widths: [781, 782] },
])('keeps a dialog and what was typed as the window $resize, then the focus on Add again', async ({ widths }) => {
	await commands.reduceMotion(true)
	await drawAt(1280, <ContactsWithDialog />)
	screen.getByRole('button', { name: 'Add contact' }).focus()
	await userEvent.keyboard('{Enter}')
	const nameInput = await screen.findByRole('textbox', { name: 'Name' })
	await userEvent.type(nameInput, 'Maria Perez')

	for (const width of widths) {
		await page.viewport(width, 800)
		await expect
			.poll(() => ({
				windowWidth: window.innerWidth,
				isSmallViewport: matchMedia('(max-width: 781px)').matches,
				titleCount: titleCount(),
				hasTitleBox: document.querySelector('.godmin-bar__box') !== null,
			}))
			.toEqual({ windowWidth: width, isSmallViewport: width < 782, titleCount: 1, hasTitleBox: width >= 782 })
		expect(screen.getByRole('dialog', { name: 'Add Contact' })).not.toBeNull()
		expect((screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement).value).toBe('Maria Perez')
	}

	await userEvent.keyboard('{Escape}')

	await expect.poll(() => screen.queryByRole('dialog')).toBeNull()
	await expect.poll(() => document.activeElement).toBe(screen.getByRole('button', { name: 'Add contact' }))
})

/**
 * Returns a router whose contacts list and contact record draw their Pages in a frame with a bar and no sidebar.
 * @returns The router, opened on the record.
 */
function contactsRouter() {
	const rootRoute = createRootRoute({
		component: function Layout() {
			return (
				<Frame.Root shownPath={useShownPath()}>
					<Frame.Bar />
					<Frame.Canvas>
						<Outlet />
					</Frame.Canvas>
				</Frame.Root>
			)
		},
	})
	const listRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/contacts',
		component: () => (
			<Page title="Contacts" actions={<Button size="compact">Add</Button>}>
				<RouterLink to="/contacts/$contactId" params={{ contactId: '42' }}>
					Maria Perez
				</RouterLink>
			</Page>
		),
	})
	const recordRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/contacts/$contactId',
		component: () => (
			<Page
				title="Maria Perez"
				breadcrumbs={
					<PageBreadcrumbs label="Breadcrumbs">
						<PageBreadcrumb render={<RouterLink to="/contacts" activeOptions={{ exact: true }} />}>
							Contacts
						</PageBreadcrumb>
					</PageBreadcrumbs>
				}
			>
				<p>Details</p>
			</Page>
		),
	})
	return createRouter({
		routeTree: rootRoute.addChildren([listRoute, recordRoute]),
		history: createMemoryHistory({ initialEntries: ['/contacts/42'] }),
	})
}

test('puts the focus on the canvas, past the new box, once Enter on a box link moves the screen', async () => {
	await page.viewport(1280, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<RouterProvider router={contactsRouter()} />
		</AdminRoot>,
	)
	const link = await screen.findByRole('link', { name: 'Contacts' })
	link.focus()

	await userEvent.keyboard('{Enter}')
	await expect.poll(() => document.activeElement).toBe(find('.godmin-layout__canvas'))
	expect(find('.godmin-bar__box h1').textContent).toBe('Contacts')
	await userEvent.tab()
	expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Maria Perez' }))
	await userEvent.tab({ shift: true })

	expect(document.activeElement).toBe(within(find('.godmin-bar__box')).getByRole('button', { name: 'Add' }))
})

test.for([1920, 1280, 1024, 782])(
	'cuts a long title with an ellipsis at %ipx while the link keeps its width',
	async (width, { annotate }) => {
		await drawAt(width, <Contact title={LONG_TITLE} />)

		const title = find('.godmin-bar__box h1')
		const link = find('.godmin-bar__box li:not(.godmin-page__current)')
		expect(LONG_TITLE).toHaveLength(122)
		expect(getComputedStyle(title).textOverflow).toBe('ellipsis')
		expect(title.scrollWidth).toBeGreaterThan(title.clientWidth)
		expect(title.clientWidth).toBeGreaterThan(0)
		expect(link.scrollWidth).toBeLessThanOrEqual(link.clientWidth)
		await annotate(`the title shows ${title.clientWidth} of its ${title.scrollWidth}px at ${width}`)
	},
)

test.each([1024, 782])('leaves a long title as much room at %ipx as at 1280px', async (width) => {
	await drawAt(1280, <Contact title={LONG_TITLE} />)
	const titleWidthAt1280 = find('.godmin-bar__box h1').clientWidth

	await page.viewport(width, 800)

	await expect.poll(() => window.innerWidth).toBe(width)
	expect(find('.godmin-bar__box h1').clientWidth).toBe(titleWidthAt1280)
})

/** Three links longer together than the room the box leaves them. */
const LONG_LINKS = ['Customer accounts receivable', 'Northern region invoices', 'Quarterly statements filed']

test.each([1920, 1280, 1024, 782])('leaves the title no room behind three long links at %ipx', async (width) => {
	await drawAt(width, <Contact links={LONG_LINKS} />)

	expect(find('.godmin-bar__box h1').clientWidth).toBe(0)
})

/**
 * Returns the side edges of an element.
 * @param element - The element.
 * @returns Its left and right edge in pixels from the left of the window.
 */
function sideEdges(element: Element): { left: number; right: number } {
	const { left, right } = element.getBoundingClientRect()
	return { left, right }
}

test.each([1920, 1280, 1024, 782])('ends a trail too long for the box before Save at %ipx', async (width) => {
	await drawAt(width, <Contact links={LONG_LINKS} />)

	const trailColumn = find('.godmin-bar__box-trail')
	const [firstLink] = within(trailColumn).getAllByRole('link')
	expect(getComputedStyle(trailColumn).overflow).toBe('auto hidden')
	expect(sideEdges(trailColumn).right).toBeLessThan(sideEdges(screen.getByRole('button', { name: 'Save' })).left)
	expect(sideEdges(firstLink).left).toBeGreaterThan(sideEdges(find('.godmin-bar__box')).left)
	for (const link of trailColumn.querySelectorAll('li:not(.godmin-page__current)')) {
		expect(link.scrollWidth, link.textContent ?? '').toBeLessThanOrEqual(link.clientWidth)
	}
})

/** Three links whose last one is cut by the end of the box. */
const SETTINGS_LINKS = ['Workspace settings', 'Email channels', 'Northern region, its branches and their warehouses']

test.each([1280, 782])(
	'shows each link of a long trail whole, 4px around it for its ring, as Tab and Shift+Tab reach it at %ipx',
	async (width) => {
		await drawAt(width, <Contact links={SETTINGS_LINKS} />)
		const trailColumn = find('.godmin-bar__box-trail')
		const focusedLinks: (string | null)[] = []
		within(trailColumn).getByRole('link', { name: SETTINGS_LINKS[0] }).focus()

		for (const shift of [false, false, true, true]) {
			await userEvent.tab({ shift })
			const link = document.activeElement as HTMLElement
			const smallestGap = () =>
				Math.min(
					sideEdges(link).left - sideEdges(trailColumn).left,
					sideEdges(trailColumn).right - sideEdges(link).right,
				)
			await expect.poll(smallestGap, { message: `beside ${link.textContent}` }).toBeGreaterThan(3.9)
			focusedLinks.push(link.textContent)
		}

		expect(focusedLinks).toEqual([SETTINGS_LINKS[1], SETTINGS_LINKS[2], SETTINGS_LINKS[1], SETTINGS_LINKS[0]])
	},
)

test('goes on to Save with Tab after a click on the title, which takes no focus itself', async () => {
	await drawAt(1280, <Contact />)

	await userEvent.click(find('.godmin-bar__box h1'))
	const activeElementAfterClick = document.activeElement
	await userEvent.tab()

	expect(activeElementAfterClick).toBe(document.body)
	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Save' }))
})

test('follows a link cut by the end of the box once its visible part is pressed, the trail staying still', async () => {
	await drawAt(782, <Contact links={SETTINGS_LINKS} />)
	const trailColumn = find('.godmin-bar__box-trail')
	const lastLink = within(trailColumn).getByRole('link', { name: SETTINGS_LINKS[2] })
	const columnEdges = sideEdges(trailColumn)
	const linkEdges = sideEdges(lastLink)
	const onClick = vi.fn((event: Event) => event.preventDefault())
	lastLink.addEventListener('click', onClick)
	expect(linkEdges.right).toBeGreaterThan(columnEdges.right)

	await userEvent.click(trailColumn, { position: { x: linkEdges.left + 3 - columnEdges.left, y: 14 } })

	expect(onClick).toHaveBeenCalledOnce()
	expect(trailColumn.scrollLeft).toBe(0)
})

test('scrolls a trail too long for the box under a wheel that turns sideways', async () => {
	await drawAt(782, <Contact links={LONG_LINKS} />)
	const trailColumn = find('.godmin-bar__box-trail')
	const scrollLeftAfterWheel = async () => {
		await userEvent.wheel(trailColumn, { delta: { x: 100 } })
		return trailColumn.scrollLeft
	}

	await expect.poll(scrollLeftAfterWheel, { timeout: 5_000 }).toBeGreaterThan(0)
})

/**
 * Renders a record of the contacts whose way back is a link an app draws itself, with Save at its end.
 * @param props - The title.
 * @returns The page element.
 */
function ContactWithAppLink({ title }: { title: string }) {
	return (
		<Page
			title={title}
			breadcrumbs={<a href="#contacts">All contacts</a>}
			actions={<Button size="compact">Save</Button>}
		>
			<p>Details</p>
		</Page>
	)
}

test.each([1280, 782])('cuts a long title between a link an app draws and Save at %ipx', async (width) => {
	await drawAt(width, <ContactWithAppLink title={LONG_TITLE} />)

	const box = find('.godmin-bar__box')
	const title = within(box).getByRole('heading', { level: 1 })
	const saveEdges = sideEdges(within(box).getByRole('button', { name: 'Save' }))
	expect(title.scrollWidth).toBeGreaterThan(title.clientWidth)
	expect(title.clientWidth).toBeGreaterThan(0)
	expect(sideEdges(within(box).getByRole('link')).right).toBeLessThan(sideEdges(title).left)
	expect(sideEdges(title).right).toBeLessThan(saveEdges.left)
	expect(saveEdges.right).toBeLessThan(sideEdges(box).right)
})

test('keeps the links of an app, the title and Save in one row of the box', async () => {
	await drawAt(782, <ContactWithAppLink title="Maria Perez" />)

	const box = find('.godmin-bar__box')
	const [link, title, save] = [
		within(box).getByRole('link', { name: 'All contacts' }),
		within(box).getByRole('heading', { level: 1, name: 'Maria Perez' }),
		within(box).getByRole('button', { name: 'Save' }),
	].map((element) => element.getBoundingClientRect())
	expect(link.right).toBeLessThan(title.left)
	expect(title.right).toBeLessThan(save.left)
	for (const rect of [link, title, save]) {
		expect(Math.abs(rect.top + rect.height / 2 - 32)).toBeLessThan(2)
	}
})

/**
 * Renders a record whose Save the test turns off, on and to loading.
 * @param props - The state of Save.
 * @returns The page element.
 */
function ContactWithSaveState({ saveState }: { saveState: 'off' | 'on' | 'loading' }) {
	return (
		<Page
			title="Maria Perez"
			breadcrumbs={trailOf()}
			actions={
				<Button size="compact" disabled={saveState === 'off'} loading={saveState === 'loading'}>
					Save
				</Button>
			}
		>
			<p>Details</p>
		</Page>
	)
}

test('keeps Save at its width in the box when off, on and loading, so no column moves', async () => {
	const renderResult = await drawAt(1280, <ContactWithSaveState saveState="on" />)
	const saveWidthAndTitleX: number[][] = []

	for (const saveState of ['off', 'on', 'loading'] as const) {
		renderResult.rerender(frameAround(<ContactWithSaveState saveState={saveState} />))
		saveWidthAndTitleX.push([boxOf('.godmin-bar__box-end button')[2], boxOf('.godmin-bar__box h1')[0]])
	}

	expect(saveWidthAndTitleX[0]).toEqual(saveWidthAndTitleX[1])
	expect(saveWidthAndTitleX[2]).toEqual(saveWidthAndTitleX[1])
})

test('sets a second action 4px after the first, a 32px square ending 5px inside the box', async () => {
	await drawAt(
		1280,
		<Page
			title="Posts"
			actions={
				<>
					<Button variant="outline" tone="neutral" size="compact" aria-label="Add post">
						Add
					</Button>
					<IconButton variant="minimal" tone="neutral" size="compact" icon={moreHorizontal} label="More options" />
				</>
			}
		>
			<p>Rows</p>
		</Page>,
	)

	const addButtonRect = screen.getByRole('button', { name: 'Add post' }).getBoundingClientRect()
	const moreOptionsButtonRect = screen.getByRole('button', { name: 'More options' }).getBoundingClientRect()
	expect(moreOptionsButtonRect.left - addButtonRect.right).toBeCloseTo(4, 1)
	expect(roundedRect(moreOptionsButtonRect).slice(2)).toEqual([32, 32])
	expect(moreOptionsButtonRect.right).toBeCloseTo(find('.godmin-bar__box').getBoundingClientRect().right - 5, 1)
})

/**
 * Returns the outline a WordPress glyph draws.
 * @param icon - The glyph.
 * @returns The path data of every path it draws.
 */
function iconPathsOf(icon: typeof moreHorizontal): string[] {
	const { container, unmount } = render(<Icon icon={icon} />)
	const paths = [...container.querySelectorAll('path')].map((path) => path.getAttribute('d') ?? '')
	unmount()
	return paths
}

test('opens More options at the end of the box, its menu aligned to its end edge, drawing moreHorizontal', async () => {
	await commands.reduceMotion(true)
	const moreHorizontalPaths = iconPathsOf(moreHorizontal)
	await drawAt(
		1280,
		<Page
			title="Posts"
			actions={
				<Menu.Root>
					<Menu.Trigger
						render={
							<IconButton variant="minimal" tone="neutral" size="compact" icon={moreHorizontal} label="More options" />
						}
					/>
					<Menu.Popup positioner={<Menu.Positioner align="end" />}>
						<Menu.Item>
							<Menu.ItemLabel>Empty Trash</Menu.ItemLabel>
						</Menu.Item>
					</Menu.Popup>
				</Menu.Root>
			}
		>
			<p>Rows</p>
		</Page>,
	)
	const moreOptionsButton = within(find('.godmin-bar__box')).getByRole('button', { name: 'More options' })

	moreOptionsButton.click()
	const popup = await screen.findByRole('menu')

	expect([...moreOptionsButton.querySelectorAll('path')].map((path) => path.getAttribute('d'))).toEqual(
		moreHorizontalPaths,
	)
	await expect
		.poll(() => Math.abs(popup.getBoundingClientRect().right - moreOptionsButton.getBoundingClientRect().right))
		.toBeLessThan(1)
	expect(within(popup).getByRole('menuitem').textContent).toBe('Empty Trash')
})

test('mirrors the box right to left, 8px at the right and the actions at the left, setting no direction', async () => {
	document.documentElement.dir = 'rtl'
	await drawAt(1280, <Contact />)

	const box = find('.godmin-bar__box')
	const style = getComputedStyle(box)
	expect(boxOf('.godmin-bar__box')).toEqual([400, 12, 480, 40])
	expect([style.paddingRight, style.paddingLeft]).toEqual(['8px', '4px'])
	expect(boxOf('.godmin-bar__box-end button')[0]).toBeCloseTo(405, 1)
	expect(box.querySelector('[dir]')).toBeNull()
})

test('cuts a long English title at its start right to left, showing its end after the ellipsis', async () => {
	document.documentElement.dir = 'rtl'
	await drawAt(1280, <Contact title={LONG_TITLE} />)

	const title = find('.godmin-bar__box h1')
	const text = title.firstChild as Text
	const titleRect = title.getBoundingClientRect()
	const range = document.createRange()
	range.setStart(text, text.length - 1)
	range.setEnd(text, text.length)
	const lastCharRect = range.getBoundingClientRect()

	expect(title.scrollWidth).toBeGreaterThan(title.clientWidth)
	expect(lastCharRect.left).toBeGreaterThanOrEqual(titleRect.left)
	expect(Math.abs(titleRect.right - lastCharRect.right)).toBeLessThan(1.5)
})

test('runs the Tab order from Menu through the box, then New, Account and the sidebar', async () => {
	await drawAt(1280, <Contact />)
	const order: string[] = []

	for (let step = 0; step < 6; step += 1) {
		await userEvent.tab()
		const activeElement = document.activeElement as HTMLElement
		order.push(activeElement.getAttribute('aria-label') ?? activeElement.textContent ?? '')
	}

	expect(order).toEqual(['Menu', 'Contacts', 'Save', 'New', 'Account', 'First row'])
})

/** The rows of the list the content start tests draw. */
const ROWS = [{ id: 1, name: 'Maria Perez' }]

/**
 * Renders a list of contacts drawn by DataViews, with a subtitle when given one.
 * @param props - The subtitle.
 * @returns The page element.
 */
function ContactList({ subtitle }: { subtitle?: string }) {
	return (
		<Page title="Contacts" subtitle={subtitle} isList>
			<DataViews
				data={ROWS}
				getItemId={(row) => String(row.id)}
				fields={[{ id: 'name', label: 'Name', enableGlobalSearch: true }]}
				view={{ type: 'table', search: '', fields: ['name'] }}
				onChangeView={() => undefined}
				paginationInfo={{ totalItems: 1, totalPages: 1 }}
				defaultLayouts={{ table: {} }}
			/>
		</Page>
	)
}

test('starts a list at the canvas top edge under the bar, its search 16px down, with no subtitle', async () => {
	await drawAt(1280, <ContactList />)

	expect(boxOf('.godmin-page__list')[1]).toBe(64)
	expect(boxOf('.dataviews-search')[1]).toBeCloseTo(80, 0)
})

test('starts a list under a one line subtitle, its search at about y 136', async () => {
	await drawAt(1280, <ContactList subtitle="Everyone you work with." />)

	expect(boxOf('.godmin-page__subtitle')[1]).toBe(80)
	expect(boxOf('.dataviews-search')[1]).toBeCloseTo(136, 0)
})

test('starts the columns of a record at the canvas top edge with no line, its work 16px down', async () => {
	await drawAt(
		1280,
		<Page title="Maria Perez" breadcrumbs={trailOf()} aside={<div>Details</div>}>
			<div>Work</div>
		</Page>,
	)

	expect(boxOf('.godmin-page__split')[1]).toBe(64)
	expect(getComputedStyle(find('.godmin-page__split')).borderTopWidth).toBe('0px')
	expect(screen.getByText('Work').getBoundingClientRect().top).toBeCloseTo(80, 0)
})

test('keeps the 16px of the canvas above a plain page', async () => {
	await drawAt(
		1280,
		<Page title="Settings">
			<div>Fields</div>
		</Page>,
	)

	expect(screen.getByText('Fields').getBoundingClientRect().top).toBeCloseTo(80, 0)
})

/** A band of notices above the screen, as a notice that an update is available. */
const NOTICE = <div>An update is available.</div>

test('starts a list right under a band of notices, its search 16px under the band', async () => {
	await drawAt(1280, <ContactList />, { notices: NOTICE })

	const noticesBottom = find('.godmin-layout__notices').getBoundingClientRect().bottom
	expect(find('.godmin-page__list').getBoundingClientRect().top).toBeCloseTo(noticesBottom, 0)
	expect(find('.dataviews-search').getBoundingClientRect().top - noticesBottom).toBeCloseTo(16, 0)
})

test('starts the columns of a record right under a band of notices, its work 16px under the band', async () => {
	await drawAt(
		1280,
		<Page title="Maria Perez" breadcrumbs={trailOf()} aside={<div>Details</div>}>
			<div>Work</div>
		</Page>,
		{ notices: NOTICE },
	)

	const noticesBottom = find('.godmin-layout__notices').getBoundingClientRect().bottom
	expect(find('.godmin-page__split').getBoundingClientRect().top).toBeCloseTo(noticesBottom, 0)
	expect(screen.getByText('Work').getBoundingClientRect().top - noticesBottom).toBeCloseTo(16, 0)
})

test.each([
	{
		shape: 'list',
		innerPage: (
			<Page title="General" isList>
				<div className="dataviews-wrapper">Rows</div>
			</Page>
		),
		contentSelector: '.godmin-page__list',
	},
	{
		shape: 'record',
		innerPage: (
			<Page title="General" aside={<div>Details</div>}>
				<div>Fields</div>
			</Page>
		),
		contentSelector: '.godmin-page__split',
	},
])(
	'keeps the $shape of a Page inside another Page 16px under the outer header',
	async ({ innerPage, contentSelector }) => {
		await drawAt(1280, <Page title="Settings">{innerPage}</Page>)

		const header = find('.godmin-page__header').getBoundingClientRect()
		expect(find(contentSelector).getBoundingClientRect().top - header.bottom).toBeCloseTo(16, 0)
		expect(getComputedStyle(find(contentSelector)).marginTop).toBe('0px')
	},
)

/**
 * Renders a record that names its kind until its fetch settles, then its name with Save, as a fetched record does.
 * @param props - The fetch the record waits on.
 * @returns The page element.
 */
function FetchedContact({ fetchPromise }: { fetchPromise: Promise<void> }) {
	const [isLoaded, setIsLoaded] = useState(false)
	useEffect(() => {
		void fetchPromise.then(() => setIsLoaded(true))
	}, [fetchPromise])
	return isLoaded ? (
		<Page key="ready" title="Maria Perez" breadcrumbs={trailOf()} actions={<Button size="compact">Save</Button>}>
			<div>Details</div>
		</Page>
	) : (
		<Page key="waiting" title="Contact" breadcrumbs={trailOf()}>
			<div>Loading</div>
		</Page>
	)
}

test('keeps one of the page header and the box drawn as a fetched record arrives, before the paint', async () => {
	let resolveFetch = () => {}
	const fetchPromise = new Promise<void>((resolve) => {
		resolveFetch = resolve
	})
	await drawAt(1280, <FetchedContact fetchPromise={fetchPromise} />)
	await expect.poll(() => document.querySelector('.godmin-bar__box h1')?.textContent).toBe('Contact')
	const titleCounts: number[] = []
	const watcher = new MutationObserver(() => titleCounts.push(titleCount()))
	watcher.observe(document.body, { childList: true, subtree: true })

	resolveFetch()
	await expect.poll(() => document.querySelector('.godmin-bar__box h1')?.textContent).toBe('Maria Perez')
	titleCounts.push(...watcher.takeRecords().map(() => titleCount()))
	watcher.disconnect()

	expect(titleCounts.length).toBeGreaterThan(0)
	expect(new Set(titleCounts)).toEqual(new Set([1]))
})

test.each([1920, 1280, 1024, 782, 781, 390, 320])('scrolls no page sideways at %ipx', async (width) => {
	await drawAt(width, <Contact title={LONG_TITLE} />)

	expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
})
