import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { bell, plus } from '@wordpress/icons'
import { Icon, Menu } from '@wordpress/ui'
import type { ReactNode } from 'react'
import { expect, test, vi } from 'vitest'

import { Frame } from '../src/frame.js'
import type { FrameBarAccount } from '../src/frame-bar.js'
import { buttonClasses, installTestEnvironment, renderAdmin } from '../src/testing.js'

installTestEnvironment()

/** The reader the tests' bar shows, with the two rows of the new admin's Account menu. */
const READER: FrameBarAccount = {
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
interface Places {
	create?: ReactNode
	account?: FrameBarAccount
	location?: string
}

/**
 * Returns a frame with a bar holding the places the test gives it, a sidebar and a canvas.
 * @param places - The rows of New, the reader of Account and the location the frame shows.
 * @returns The frame tree.
 */
function barTree(places: Places) {
	return (
		<Frame.Root location={places.location}>
			<Frame.Bar create={places.create} account={places.account} />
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
 * @param places - The rows of New, the reader of Account and the location the frame shows.
 * @returns The testing library render result.
 */
function renderBar(places: Places = {}) {
	return renderAdmin(barTree(places))
}

/**
 * Returns the rows of a create menu, the first one running the press handler the test gives.
 * @param onTask - What a press on the Task row does.
 * @returns The rows.
 */
function createRows(onTask = () => {}) {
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
function placeNames(): string[] {
	const group = document.querySelector('.godmin-bar__end > .godmin-bar__global') as Element
	return [...group.querySelectorAll('button')].map((button) => button.getAttribute('aria-label') ?? '')
}

/**
 * Returns a place by its name.
 * @param name - The name the place carries.
 * @returns The button element.
 */
function place(name: string): HTMLElement {
	return screen.getByRole('button', { name })
}

test('draws New, Notifications and Account at the end of the bar in that order, and no Search', () => {
	renderBar({ create: createRows(), account: READER })

	expect(placeNames()).toEqual(['New', 'Notifications', 'Account'])
	expect(screen.queryByRole('button', { name: 'Search' })).toBeNull()
})

test('draws the bell in every bar, New only with rows to create and Account only with a reader', () => {
	renderBar()

	expect(placeNames()).toEqual(['Notifications'])
})

test('draws every place as a minimal neutral WPDS button squared by the place class', () => {
	const wpds = buttonClasses('minimal', undefined, 'neutral')
	renderBar({ create: createRows(), account: READER })

	for (const name of placeNames()) {
		expect([...place(name).classList], name).toEqual([...wpds, 'godmin-bar__button'])
	}
})

test('draws the WordPress plus glyph in New and the bell in Notifications, at 24px', () => {
	const glyphs = [plus, bell].map((icon) => {
		const drawn = render(<Icon icon={icon} />)
		const markup = drawn.container.innerHTML
		drawn.unmount()
		return markup
	})
	renderBar({ create: createRows() })

	expect([place('New').innerHTML, place('Notifications').innerHTML]).toEqual(glyphs)
})

test('opens the rows of New in a menu, the trigger saying it opens one', async () => {
	renderBar({ create: createRows() })

	expect(place('New').getAttribute('aria-haspopup')).toBe('menu')
	fireEvent.click(place('New'))

	const menu = await screen.findByRole('menu')
	expect(within(menu).getAllByRole('menuitem').map((row) => row.textContent)).toEqual(['Task', 'Contact'])
	expect(place('New').getAttribute('aria-expanded')).toBe('true')
})

test('closes the menu of New once a row is pressed, after the row runs its press', async () => {
	const onTask = vi.fn()
	renderBar({ create: createRows(onTask) })
	fireEvent.click(place('New'))

	await userEvent.setup().click(await screen.findByRole('menuitem', { name: 'Task' }))

	expect(onTask).toHaveBeenCalledOnce()
	await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
})

test('opens a dialog from the bell titled Notifications that says the reader is all caught up', async () => {
	renderBar()

	expect(place('Notifications').getAttribute('aria-haspopup')).toBe('dialog')
	fireEvent.click(place('Notifications'))

	const panel = await screen.findByRole('dialog', { name: 'Notifications' })
	expect(within(panel).getByText('You’re all caught up.')).not.toBeNull()
	expect(panel.classList.contains('godmin-bar__notifications')).toBe(true)
	expect(within(panel).getByText('Notifications').classList.contains('godmin-bar__notifications-title')).toBe(true)
})

test('puts the focus back on the bell once Escape closes its dialog', async () => {
	renderBar()
	act(() => place('Notifications').focus())
	await userEvent.setup().keyboard('{Enter}')
	await screen.findByRole('dialog', { name: 'Notifications' })

	await userEvent.setup().keyboard('{Escape}')

	await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
	expect(document.activeElement).toBe(place('Notifications'))
})

test('names Account and gives it no tooltip, as the new admin draws it', async () => {
	renderBar({ account: READER })

	act(() => place('Account').focus())

	expect(place('Account').getAttribute('aria-haspopup')).toBe('menu')
	await act(async () => new Promise((done) => setTimeout(done, 50)))
	expect(document.querySelector('.godmin-bar__tip')).toBeNull()
})

test('shows the initials of the reader in Account while no picture shows, from the first and last name', () => {
	renderBar({ account: { ...READER, avatar: 'https://example.com/avatar.png' } })

	expect(within(place('Account')).getByText('MP')).not.toBeNull()
})

test('keeps Edit profile in the Account menu out of use, and lands a keyboard open on Log out', async () => {
	renderBar({ account: READER })
	act(() => place('Account').focus())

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
	act(() => place('Account').focus())
	const user = userEvent.setup()
	await user.keyboard('{Enter}')
	const menu = await screen.findByRole('menu')
	await waitFor(() => expect(document.activeElement).toBe(within(menu).getByRole('menuitem', { name: 'Log out' })))

	await user.keyboard('{ArrowUp}')
	const editProfile = within(menu).getByRole('menuitem', { name: 'Edit profile' })
	await waitFor(() => expect(document.activeElement).toBe(editProfile))
	await user.keyboard('{Enter}')

	expect(onEdit).not.toHaveBeenCalled()
	expect(screen.getByRole('menu')).toBe(menu)
	expect(document.activeElement).toBe(editProfile)
})

test('puts the focus back on New once Escape closes its menu', async () => {
	renderBar({ create: createRows() })
	act(() => place('New').focus())
	await userEvent.setup().keyboard('{Enter}')
	await screen.findByRole('menu')

	await userEvent.setup().keyboard('{Escape}')

	await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
	expect(document.activeElement).toBe(place('New'))
})

test('puts the focus back on Account once Escape closes its menu', async () => {
	renderBar({ account: READER })
	act(() => place('Account').focus())
	await userEvent.setup().keyboard('{Enter}')
	await screen.findByRole('menu')

	await userEvent.setup().keyboard('{Escape}')

	await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
	expect(document.activeElement).toBe(place('Account'))
})

test.each(['New', 'Notifications'])('shows the name of %s in a tooltip drawn inside the frame', async (name) => {
	renderBar({ create: createRows() })

	act(() => place(name).focus())

	const tip = await screen.findByText(name, { selector: '.godmin-bar__tip' })
	expect(tip.closest('.godmin-layout')).not.toBeNull()
})

test('keeps an open popup of the bar open as the frame moves to another location', async () => {
	const drawn = renderBar({ create: createRows(), location: '/posts' })
	fireEvent.click(place('New'))
	await screen.findByRole('menu')

	drawn.rerender(barTree({ create: createRows(), location: '/pages' }))

	expect(screen.getByRole('menu')).not.toBeNull()
})

test('keeps the order of the places on a right to left page', () => {
	document.documentElement.dir = 'rtl'
	try {
		renderBar({ create: createRows(), account: READER })

		expect(placeNames()).toEqual(['New', 'Notifications', 'Account'])
	} finally {
		document.documentElement.removeAttribute('dir')
	}
})
