import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { bell, plus } from '@wordpress/icons'
import { Icon, Menu } from '@wordpress/ui'
import type { ReactElement, ReactNode } from 'react'
import { expect, test, vi } from 'vitest'

import { Frame } from '../src/frame.js'
import type { FrameBarAccount } from '../src/frame-bar.js'
import { buttonClasses, installTestEnvironment, renderAdmin } from '../src/testing.js'

installTestEnvironment()

/** The reader the tests' bar shows, with the two rows of the new admin's Account menu. */
const ACCOUNT: FrameBarAccount = {
	name: 'Maria Perez',
	menu: (
		<>
			<Menu.Item disabled>
				<Menu.ItemLabel>Edit profile</Menu.ItemLabel>
			</Menu.Item>
			<Menu.Item>
				<Menu.ItemLabel>Log out</Menu.ItemLabel>
			</Menu.Item>
		</>
	),
}

/** The places a test hands the bar, and the location the frame shows. */
interface BarTreeOptions {
	newMenu?: ReactNode
	account?: FrameBarAccount
	location?: string
}

/**
 * Returns a frame with a bar holding the places the test gives it, a sidebar and a canvas.
 * @param options - The rows of New, the reader of Account and the location the frame shows.
 * @returns The frame tree.
 */
function barTree(options: BarTreeOptions) {
	return (
		<Frame.Root location={options.location}>
			<Frame.Bar newMenu={options.newMenu} account={options.account} />
			<Frame.Sidebar>
				<a href="/first">First row</a>
			</Frame.Sidebar>
			<Frame.Canvas>
				<p>Canvas content</p>
			</Frame.Canvas>
		</Frame.Root>
	)
}

/**
 * Renders a frame with a bar holding the places the test gives it, a sidebar and a canvas.
 * @param options - The rows of New, the reader of Account and the location the frame shows.
 * @returns The testing library render result.
 */
function renderBar(options: BarTreeOptions = {}) {
	return renderAdmin(barTree(options))
}

/**
 * Returns the rows of a create menu, the first one running the press handler the test gives.
 * @param onTask - What a press on the Task row does.
 * @returns The rows.
 */
function newMenuItems(onTask = () => {}) {
	return (
		<>
			<Menu.Item onClick={onTask}>
				<Menu.ItemLabel>Task</Menu.ItemLabel>
			</Menu.Item>
			<Menu.Item>
				<Menu.ItemLabel>Contact</Menu.ItemLabel>
			</Menu.Item>
		</>
	)
}

/**
 * Returns the names of the places at the end of the bar, in their order.
 * @returns The names of the buttons in the end group.
 */
function endButtonNames(): string[] {
	const group = document.querySelector('.godmin-bar__end > .godmin-bar__global') as Element
	return [...group.querySelectorAll('button')].map((button) => button.getAttribute('aria-label') ?? '')
}

/**
 * Returns a place by its name.
 * @param name - The name the place carries.
 * @returns The button element.
 */
function barButton(name: string): HTMLElement {
	return screen.getByRole('button', { name })
}

test('draws New, Notifications and Account at the end of the bar in that order, and no Search', () => {
	renderBar({ newMenu: newMenuItems(), account: ACCOUNT })

	expect(endButtonNames()).toEqual(['New', 'Notifications', 'Account'])
	expect(screen.queryByRole('button', { name: 'Search' })).toBeNull()
})

test('draws the bell in every bar, New only with rows to create and Account only with a reader', () => {
	renderBar()

	expect(endButtonNames()).toEqual(['Notifications'])
})

test.each([
	{ label: 'false', newMenu: false },
	{ label: 'null', newMenu: null },
	{ label: 'an empty string', newMenu: '' },
	{ label: 'an empty list', newMenu: [] },
	{ label: 'an empty set', newMenu: new Set<ReactNode>() },
	{ label: 'a set holding false', newMenu: new Set([false]) },
	{ label: 'a fragment holding nothing', newMenu: <>{false}</> },
])('draws no New in a bar given $label for its rows', ({ newMenu }) => {
	renderBar({ newMenu })

	expect(endButtonNames()).toEqual(['Notifications'])
})

/**
 * Yields one row of New.
 * @yields The row.
 */
function* contactRows(): Generator<ReactElement> {
	yield (
		<Menu.Item key="contact">
			<Menu.ItemLabel>Contact</Menu.ItemLabel>
		</Menu.Item>
	)
}

test('draws New in a bar given a generator of its rows', () => {
	renderBar({ newMenu: contactRows() })

	expect(endButtonNames()).toEqual(['New', 'Notifications'])
})

test('draws the bar and the canvas while the rows of New are a promise that has not settled', async () => {
	const newMenu = new Promise<ReactElement>(() => {})

	await act(async () => {
		renderBar({ newMenu })
	})

	expect(endButtonNames()).toEqual(['New', 'Notifications'])
	expect(screen.getByText('Canvas content')).not.toBeNull()
})

test('draws every place as a minimal neutral WPDS button squared by the place class', () => {
	const wpdsClasses = buttonClasses('minimal', undefined, 'neutral')
	renderBar({ newMenu: newMenuItems(), account: ACCOUNT })

	for (const name of endButtonNames()) {
		expect([...barButton(name).classList], name).toEqual([...wpdsClasses, 'godmin-bar__button'])
	}
})

test('draws the WordPress plus glyph in New and the bell in Notifications, at 24px', () => {
	const plusAndBellMarkup = [plus, bell].map((icon) => {
		const renderResult = render(<Icon icon={icon} />)
		const markup = renderResult.container.innerHTML
		renderResult.unmount()
		return markup
	})
	renderBar({ newMenu: newMenuItems() })

	expect([barButton('New').innerHTML, barButton('Notifications').innerHTML]).toEqual(plusAndBellMarkup)
})

test('opens the rows of New in a menu, the trigger saying it opens one', async () => {
	renderBar({ newMenu: newMenuItems() })

	expect(barButton('New').getAttribute('aria-haspopup')).toBe('menu')
	fireEvent.click(barButton('New'))

	const menu = await screen.findByRole('menu')
	expect(within(menu).getAllByRole('menuitem').map((row) => row.textContent)).toEqual(['Task', 'Contact'])
	expect(barButton('New').getAttribute('aria-expanded')).toBe('true')
})

test('closes the menu of New once a row is pressed, after the row runs its press', async () => {
	const onTask = vi.fn()
	renderBar({ newMenu: newMenuItems(onTask) })
	fireEvent.click(barButton('New'))

	await userEvent.setup().click(await screen.findByRole('menuitem', { name: 'Task' }))

	expect(onTask).toHaveBeenCalledOnce()
	await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
})

test('opens a dialog from the bell titled Notifications that says the reader is all caught up', async () => {
	renderBar()

	expect(barButton('Notifications').getAttribute('aria-haspopup')).toBe('dialog')
	fireEvent.click(barButton('Notifications'))

	const panel = await screen.findByRole('dialog', { name: 'Notifications' })
	expect(within(panel).getByText('You’re all caught up.')).not.toBeNull()
	expect(panel.classList.contains('godmin-bar__notifications')).toBe(true)
	expect(within(panel).getByText('Notifications').classList.contains('godmin-bar__notifications-title')).toBe(true)
})

test('puts the focus back on the bell once Escape closes its dialog', async () => {
	renderBar()
	act(() => barButton('Notifications').focus())
	await userEvent.setup().keyboard('{Enter}')
	await screen.findByRole('dialog', { name: 'Notifications' })

	await userEvent.setup().keyboard('{Escape}')

	await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
	expect(document.activeElement).toBe(barButton('Notifications'))
})

test('names Account and gives it no tooltip, as the new admin draws it', async () => {
	renderBar({ account: ACCOUNT })

	act(() => barButton('Account').focus())

	expect(barButton('Account').getAttribute('aria-haspopup')).toBe('menu')
	await act(async () => new Promise((resolve) => setTimeout(resolve, 50)))
	expect(document.querySelector('.godmin-bar__tip')).toBeNull()
})

test('shows the initials of the reader in Account while no picture shows, from the first and last name', async () => {
	renderBar({ account: { ...ACCOUNT, avatarUrl: 'https://example.com/avatar.png' } })

	expect(await within(barButton('Account')).findByText('MP')).not.toBeNull()
})

test('hides the avatar of the reader from a screen reader, since the button is named Account', () => {
	renderBar({ account: ACCOUNT })

	expect(within(barButton('Account')).getByRole('img', { hidden: true })).not.toBeNull()
	expect(within(barButton('Account')).queryByRole('img')).toBeNull()
})

test('keeps Edit profile in the Account menu out of use, and lands a keyboard open on Log out', async () => {
	renderBar({ account: ACCOUNT })
	act(() => barButton('Account').focus())

	await userEvent.setup().keyboard('{Enter}')

	const menu = await screen.findByRole('menu')
	expect(within(menu).getByRole('menuitem', { name: 'Edit profile' }).getAttribute('aria-disabled')).toBe('true')
	await waitFor(() => expect(document.activeElement).toBe(within(menu).getByRole('menuitem', { name: 'Log out' })))
})

test('reaches Edit profile with the up arrow and does nothing on Enter there, the menu still open', async () => {
	const onEdit = vi.fn()
	const account: FrameBarAccount = {
		name: 'Maria Perez',
		menu: (
			<>
				<Menu.Item disabled onClick={onEdit}>
					<Menu.ItemLabel>Edit profile</Menu.ItemLabel>
				</Menu.Item>
				<Menu.Item>
					<Menu.ItemLabel>Log out</Menu.ItemLabel>
				</Menu.Item>
			</>
		),
	}
	renderBar({ account })
	act(() => barButton('Account').focus())
	const user = userEvent.setup()
	await user.keyboard('{Enter}')
	const menu = await screen.findByRole('menu')
	await waitFor(() => expect(document.activeElement).toBe(within(menu).getByRole('menuitem', { name: 'Log out' })))

	await user.keyboard('{ArrowUp}')
	const editProfileItem = within(menu).getByRole('menuitem', { name: 'Edit profile' })
	await waitFor(() => expect(document.activeElement).toBe(editProfileItem))
	await user.keyboard('{Enter}')

	expect(onEdit).not.toHaveBeenCalled()
	expect(screen.getByRole('menu')).toBe(menu)
	expect(document.activeElement).toBe(editProfileItem)
})

test('puts the focus back on New once Escape closes its menu', async () => {
	renderBar({ newMenu: newMenuItems() })
	act(() => barButton('New').focus())
	await userEvent.setup().keyboard('{Enter}')
	await screen.findByRole('menu')

	await userEvent.setup().keyboard('{Escape}')

	await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
	expect(document.activeElement).toBe(barButton('New'))
})

test('puts the focus back on Account once Escape closes its menu', async () => {
	renderBar({ account: ACCOUNT })
	act(() => barButton('Account').focus())
	await userEvent.setup().keyboard('{Enter}')
	await screen.findByRole('menu')

	await userEvent.setup().keyboard('{Escape}')

	await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
	expect(document.activeElement).toBe(barButton('Account'))
})

test.each(['New', 'Notifications'])('shows the name of %s in a tooltip drawn inside the frame', async (name) => {
	renderBar({ newMenu: newMenuItems() })

	act(() => barButton(name).focus())

	const tip = await screen.findByText(name, { selector: '.godmin-bar__tip' })
	expect(tip.closest('.godmin-layout')).not.toBeNull()
})

test('keeps an open popup of the bar open as the frame moves to another location', async () => {
	const renderResult = renderBar({ newMenu: newMenuItems(), location: '/posts' })
	fireEvent.click(barButton('New'))
	await screen.findByRole('menu')

	renderResult.rerender(barTree({ newMenu: newMenuItems(), location: '/pages' }))

	expect(screen.getByRole('menu')).not.toBeNull()
})

test('keeps the order of the places on a right to left page', () => {
	document.documentElement.dir = 'rtl'
	try {
		renderBar({ newMenu: newMenuItems(), account: ACCOUNT })

		expect(endButtonNames()).toEqual(['New', 'Notifications', 'Account'])
	} finally {
		document.documentElement.removeAttribute('dir')
	}
})
