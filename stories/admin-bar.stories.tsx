// SPDX-License-Identifier: Apache-2.0

import type { Meta, StoryObj } from '@storybook/react-vite'
import { moreHorizontal } from '@wordpress/icons'
import { Button, Icon, IconButton, Menu } from '@wordpress/ui'
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { expect, waitFor, within } from 'storybook/test'

import { Page } from '../src/page.js'
import { PageBreadcrumb, PageBreadcrumbs } from '../src/page-breadcrumbs.js'
import { Admin, onlyAt } from './frames.js'
import { boxOf, find } from './measure.js'

/** How long a story waits for what it shows. */
const WAIT = 3_000

/** The desktop viewport a story runs at, the size of its shot. */
const DESKTOP = { viewport: { value: 'desktop', isRotated: false } }

/** The phone viewport a story runs at and its only shot. */
const PHONE = onlyAt('phone')

/** A title longer than the box at any width. */
const LONG_TITLE = 'Quarterly statement of the northern region accounts for the account held by Maria Perez'

/** The trail of a record under the contacts. */
const CONTACTS_TRAIL = (
	<PageBreadcrumbs label="Breadcrumbs">
		<PageBreadcrumb href="#contacts">Contacts</PageBreadcrumb>
	</PageBreadcrumbs>
)

/** The add action of the contacts list: the short word, named in full. */
const ADD_CONTACT = (
	<Button variant="outline" tone="neutral" size="compact" aria-label="Add contact">
		Add
	</Button>
)

/**
 * Renders the contacts list in the sample admin, its title and Add in the box of the bar.
 * @returns The admin frame.
 */
function ContactsList() {
	return (
		<Admin>
			<Page title="Contacts" actions={ADD_CONTACT}>
				<p>Everyone you work with.</p>
			</Page>
		</Admin>
	)
}

/**
 * Renders a contact in the sample admin, its trail and its Save, off as nothing changed, in the box of the bar.
 * @param props - The title of the record.
 * @returns The admin frame.
 */
function ContactRecord({ title = 'Maria Perez' }: { title?: string }) {
	return (
		<Admin>
			<Page
				title={title}
				breadcrumbs={CONTACTS_TRAIL}
				actions={
					<Button size="compact" disabled>
						Save
					</Button>
				}
			>
				<p>184467235</p>
			</Page>
		</Admin>
	)
}

/**
 * Renders the contacts list with Add, then More options holding two more actions in a menu at the end of the box.
 * @returns The admin frame.
 */
function ContactsWithMoreOptions() {
	return (
		<Admin>
			<Page
				title="Contacts"
				actions={
					<>
						{ADD_CONTACT}
						<Menu.Root>
							<Menu.Trigger
								render={
									<IconButton
										variant="minimal"
										tone="neutral"
										size="compact"
										icon={moreHorizontal}
										label="More options"
									/>
								}
							/>
							<Menu.Popup positioner={<Menu.Positioner align="end" />}>
								<Menu.Item>
									<Menu.ItemLabel>Export contacts</Menu.ItemLabel>
								</Menu.Item>
								<Menu.Item>
									<Menu.ItemLabel>Import contacts</Menu.ItemLabel>
								</Menu.Item>
							</Menu.Popup>
						</Menu.Root>
					</>
				}
			>
				<p>Everyone you work with.</p>
			</Page>
		</Admin>
	)
}

/**
 * Renders one of the sample screens of the bar stories.
 * @param props - Which screen.
 * @returns The screen in the sample admin.
 */
function BarScreen({ screen }: { screen: 'list' | 'record' | 'long' | 'more' }): ReactNode {
	if (screen === 'record') {
		return <ContactRecord />
	}
	if (screen === 'long') {
		return <ContactRecord title={LONG_TITLE} />
	}
	return screen === 'more' ? <ContactsWithMoreOptions /> : <ContactsList />
}

const meta = {
	title: 'Components/Admin bar',
	id: 'components-admin-bar',
	component: BarScreen,
	args: { screen: 'list' },
	parameters: { layout: 'fullscreen', argos: { fitToContent: false } },
} satisfies Meta<typeof BarScreen>

export default meta

type Story = StoryObj<typeof meta>

/**
 * Waits until nothing on the page moves any more.
 * @returns Nothing once the page rests.
 */
async function waitForNoAnimations() {
	await waitFor(() => expect(document.getAnimations()).toEqual([]), { timeout: WAIT })
}

/**
 * Returns a button of the bar by its name.
 * @param name - The name of the button.
 * @returns The button element.
 */
function barButton(name: string): HTMLElement {
	return within(find('header.godmin-bar')).getByRole('button', { name })
}

/**
 * Opens a popup of the bar with a press no pointer makes, so no tooltip shows over it, and waits for it to rest.
 * @param name - The name of the button that opens it.
 * @param role - The role of the popup.
 * @returns The popup element.
 */
async function openBarPopup(name: string, role: 'menu' | 'dialog'): Promise<HTMLElement> {
	barButton(name).click()
	const popup = await within(document.body).findByRole(role, {}, { timeout: WAIT })
	await waitFor(() => expect(getComputedStyle(popup).opacity, 'the popup has faded in').toBe('1'), { timeout: WAIT })
	await waitForNoAnimations()
	await expect(document.querySelector('.godmin-bar__tip'), 'no tooltip over the popup').toBeNull()
	return popup
}

/**
 * Returns the outline a WordPress glyph draws.
 * @param icon - The glyph.
 * @returns The path data of every path it draws.
 */
function iconPathsOf(icon: typeof moreHorizontal): string[] {
	const container = document.createElement('div')
	const root = createRoot(container)
	flushSync(() => root.render(<Icon icon={icon} />))
	const paths = [...container.querySelectorAll('path')].map((path) => path.getAttribute('d') ?? '')
	root.unmount()
	return paths
}

export const TheBar: Story = {
	name: 'The bar',
	globals: DESKTOP,
	play: async () => {
		const titleBox = within(find('.godmin-bar__box'))
		await expect(titleBox.getByRole('heading', { level: 1, name: 'Contacts' })).toBeInTheDocument()
		await expect(titleBox.getByRole('button', { name: 'Add contact' })).toHaveTextContent(/^Add$/)
		for (const name of ['Menu', 'New', 'Notifications', 'Account']) {
			await expect(barButton(name)).toBeInTheDocument()
		}
		await expect(barButton('Account')).toHaveTextContent('MP')
	},
}

export const ARecordInTheBar: Story = {
	name: 'A record in the bar',
	globals: DESKTOP,
	args: { screen: 'record' },
	play: async () => {
		const titleBox = within(find('.godmin-bar__box'))
		await expect(titleBox.getByRole('link', { name: 'Contacts' })).toBeInTheDocument()
		await expect(titleBox.getByRole('heading', { level: 1, name: 'Maria Perez' })).toBeInTheDocument()
		await expect(titleBox.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-disabled', 'true')
	},
}

export const MenuHidden: Story = {
	name: 'Menu hidden',
	globals: DESKTOP,
	play: async ({ userEvent }) => {
		barButton('Menu').focus()
		await userEvent.keyboard('{Enter}')
		await waitFor(() => expect(boxOf('.godmin-layout__canvas').left).toBe(8), { timeout: WAIT })
		barButton('Menu').blur()
		await waitForNoAnimations()
		await expect(barButton('Menu')).toHaveAttribute('aria-expanded', 'false')
		await expect(document.querySelector('.godmin-bar__tip'), 'no tooltip in the shot').toBeNull()
	},
}

export const NewOpen: Story = {
	name: 'New open',
	globals: DESKTOP,
	play: async () => {
		const items = within(await openBarPopup('New', 'menu')).getAllByRole('menuitem')
		await expect(items.map((item) => item.textContent)).toEqual(['Post', 'Media', 'User'])
		await expect(items[1]).toHaveAttribute('aria-disabled', 'true')
	},
}

export const NotificationsOpen: Story = {
	name: 'Notifications open',
	globals: DESKTOP,
	play: async () => {
		const panel = await openBarPopup('Notifications', 'dialog')
		await expect(panel).toHaveAccessibleName('Notifications')
		await expect(panel).toHaveTextContent('You’re all caught up.')
	},
}

export const AccountOpen: Story = {
	name: 'Account open',
	globals: DESKTOP,
	play: async () => {
		const items = within(await openBarPopup('Account', 'menu')).getAllByRole('menuitem')
		await expect(items.map((item) => item.textContent)).toEqual(['Edit profile', 'Log out'])
		await expect(items[0]).toHaveAttribute('aria-disabled', 'true')
	},
}

export const ALongTitle: Story = {
	name: 'A long title',
	globals: DESKTOP,
	args: { screen: 'long' },
	play: async () => {
		const title = find('.godmin-bar__box .godmin-page__title')
		const trailItem = find('.godmin-bar__box li:not(.godmin-page__current)')
		await expect(title.scrollWidth, 'the title is cut').toBeGreaterThan(title.clientWidth)
		await expect(title.clientWidth, 'the title keeps some room').toBeGreaterThan(0)
		await expect(trailItem.scrollWidth, 'the link stays whole').toBeLessThanOrEqual(trailItem.clientWidth)
	},
}

export const TheBarRightToLeft: Story = {
	name: 'The bar, right to left',
	globals: { ...DESKTOP, direction: 'rtl' },
	play: async () => {
		await expect(boxOf('.godmin-layout__menu').right, 'Menu at the right edge').toBe(1268)
		await expect(getComputedStyle(find('.godmin-bar__box')).paddingRight, 'the box mirrored').toBe('8px')
	},
}

export const TheBarMedium: Story = {
	...onlyAt('medium'),
	play: async () => {
		await expect(boxOf('.godmin-layout__sidebar').width, 'the menu beside the canvas').toBe(240)
		await expect(boxOf('header.godmin-bar').height, 'the wide bar').toBe(64)
		await expect(find('.godmin-bar__middle > .godmin-bar__box')).toBeInTheDocument()
	},
}

export const PhoneBar: Story = {
	name: 'Phone bar',
	...PHONE,
	play: async () => {
		await expect(boxOf('header.godmin-bar').height, 'the phone bar').toBe(46)
		const pageHeader = within(find('.godmin-page__header'))
		const trail = pageHeader.getByRole('navigation', { name: 'Breadcrumbs' })
		await expect(within(trail).getByRole('heading', { level: 1, name: 'Contacts' })).toBeInTheDocument()
		await expect(document.querySelector('.godmin-bar__box')).toBeNull()
	},
}

export const PhoneRightToLeft: Story = {
	name: 'Phone, right to left',
	...PHONE,
	globals: { ...PHONE.globals, direction: 'rtl' },
	play: async () => {
		await expect(boxOf('.godmin-layout__menu').left, 'Menu at the right edge').toBe(338)
		await expect(boxOf('.godmin-bar__global').left, 'the places from the left edge').toBe(0)
	},
}

export const MoreOptionsOpen: Story = {
	name: 'More options',
	globals: DESKTOP,
	args: { screen: 'more' },
	play: async () => {
		const moreOptionsButton = within(find('.godmin-bar__box')).getByRole('button', { name: 'More options' })
		await expect([...moreOptionsButton.querySelectorAll('path')].map((path) => path.getAttribute('d'))).toEqual(
			iconPathsOf(moreHorizontal),
		)
		moreOptionsButton.click()
		const popup = await within(document.body).findByRole('menu', {}, { timeout: WAIT })
		await waitForNoAnimations()
		await expect(within(popup).getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
			'Export contacts',
			'Import contacts',
		])
		await expect(
			Math.abs(popup.getBoundingClientRect().right - moreOptionsButton.getBoundingClientRect().right),
		).toBeLessThan(1)
	},
}
