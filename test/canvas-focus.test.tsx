// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect, useRef } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { expect, test } from 'vitest'

import { Frame } from '../src/frame.js'
import { LoadingScreen } from '../src/loading.js'
import { Page } from '../src/page.js'
import { RouteNotFound } from '../src/route-not-found.js'
import { installTestEnvironment, renderAdmin, setViewport } from '../src/testing.js'
import { canvasElement, clickLink, renderSidebarApp } from './sidebar-app.js'

installTestEnvironment()

/** What a router tells the frame of its moves. */
interface RouterPaths {
	/** The path and search the router moves to. */
	location?: string
	/** The path the router has finished showing. */
	shownPath?: string
}

/** Draws a page that focuses its second field as it opens. */
function SettingsPage() {
	const nameField = useRef<HTMLInputElement>(null)
	useEffect(() => nameField.current?.focus(), [])
	return (
		<Page title="Settings">
			<input aria-label="Phone" />
			<input aria-label="Name" ref={nameField} />
		</Page>
	)
}

/** The page the test admin draws for each path, nothing for any other path. */
const PAGES: Record<string, ReactNode> = {
	'/contacts': (
		<Page key="contacts" title="Contacts">
			<button type="button">Open Maria Perez</button>
		</Page>
	),
	'/contacts/one': (
		<Page key="contact" title="Maria Perez">
			<button type="button">Rename</button>
		</Page>
	),
	'/settings': <SettingsPage key="settings" />,
	'/missing': <RouteNotFound key="missing" />,
}

/** The page of a record while the record loads. */
const LOADING_RECORD = (
	<Page title="Contact" actions={<button type="button">Rename</button>}>
		<LoadingScreen label="Loading contact" />
	</Page>
)

/** Returns a frame with no bar and one control in its sidebar, around a page, by default the one of the shown path. */
function adminAt(
	{ location, shownPath }: RouterPaths,
	page: ReactNode = shownPath === undefined ? null : PAGES[shownPath],
): ReactElement {
	return (
		<Frame.Root location={location} shownPath={shownPath}>
			<Frame.Sidebar>
				<button type="button">Sidebar row</button>
			</Frame.Sidebar>
			<Frame.Canvas>{page}</Frame.Canvas>
		</Frame.Root>
	)
}

/** Gives the focus to a button, as the Tab key does. */
function focusButton(name: string): void {
	act(() => screen.getByRole('button', { name }).focus())
}

/** Takes the focus off the control that holds it, as a control that leaves the page does. */
function blurFocusedControl(): void {
	act(() => (document.activeElement as HTMLElement).blur())
}

/** Draws the test admin on a phone with its drawer open and the focus on the row in it, at the contacts by default. */
async function renderAdminWithOpenDrawer(
	routerPaths: RouterPaths = { location: '/contacts', shownPath: '/contacts' },
) {
	setViewport({ matches: true })
	const renderResult = renderAdmin(adminAt(routerPaths))
	fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
	await screen.findByRole('dialog')
	focusButton('Sidebar row')
	return renderResult
}

/** Draws the sidebar app on a phone, opens its drawer and presses the row that opens the chats sub menu in it. */
async function renderSubMenuInDrawer(): Promise<void> {
	setViewport({ matches: true })
	await renderSidebarApp('/posts')
	fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
	await screen.findByRole('dialog')
	await clickLink('Chats')
}

/** Returns a list that gains, each time the canvas takes the focus, whether the drawer is still on the page. */
function recordDrawerPresences(): boolean[] {
	const drawerPresences: boolean[] = []
	canvasElement().addEventListener('focus', () => {
		drawerPresences.push(document.querySelector('.godmin-layout__drawer') !== null)
	})
	return drawerPresences
}

test('moves the focus to the canvas once the focused control left with the old screen', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts', shownPath: '/contacts' }))
	focusButton('Open Maria Perez')

	rerender(adminAt({ location: '/contacts/one', shownPath: '/contacts/one' }))

	expect(document.activeElement).toBe(canvasElement())
	expect(screen.getByRole('region', { name: 'Maria Perez' })).toBe(canvasElement())
})

test('gives the canvas a tabindex only until the focus leaves it for another control', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts', shownPath: '/contacts' }))
	focusButton('Open Maria Perez')

	rerender(adminAt({ location: '/contacts/one', shownPath: '/contacts/one' }))
	expect(canvasElement().getAttribute('tabindex')).toBe('-1')
	focusButton('Rename')

	expect(canvasElement().hasAttribute('tabindex')).toBe(false)
})

test('keeps the tabindex of a focused canvas while the reader is in another window', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts', shownPath: '/contacts' }))
	focusButton('Open Maria Perez')
	rerender(adminAt({ location: '/contacts/one', shownPath: '/contacts/one' }))

	fireEvent.blur(canvasElement())
	expect(document.activeElement).toBe(canvasElement())
	expect(canvasElement().getAttribute('tabindex')).toBe('-1')
	focusButton('Rename')

	expect(canvasElement().hasAttribute('tabindex')).toBe(false)
})

test('gives a tabindex to a canvas that Tab reached by itself as the screen changes, so it keeps the focus', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts', shownPath: '/contacts' }))
	act(() => {
		canvasElement().tabIndex = -1
		canvasElement().focus()
		canvasElement().removeAttribute('tabindex')
	})

	rerender(adminAt({ location: '/contacts/one', shownPath: '/contacts/one' }))

	expect(document.activeElement).toBe(canvasElement())
	expect(canvasElement().getAttribute('tabindex')).toBe('-1')
})

test('moves the focus to the canvas as the screen changes to the not found screen', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts', shownPath: '/contacts' }))
	focusButton('Open Maria Perez')

	rerender(adminAt({ location: '/missing', shownPath: '/missing' }))

	expect(document.activeElement).toBe(canvasElement())
	expect(screen.getByRole('region', { name: 'Route not found' })).toBe(canvasElement())
})

test('moves the focus once the not found screen takes the place of the record that held it, on the same path', () => {
	const recordPath = { location: '/contacts/one', shownPath: '/contacts/one' }
	const { rerender } = renderAdmin(adminAt(recordPath))
	focusButton('Rename')

	rerender(adminAt(recordPath, <RouteNotFound />))

	expect(document.activeElement).toBe(canvasElement())
	expect(screen.getByRole('region', { name: 'Route not found' })).toBe(canvasElement())
})

test('moves the focus once a record opened from the not found screen turns out missing too', () => {
	const recordPath = { location: '/contacts/one', shownPath: '/contacts/one' }
	const { rerender } = renderAdmin(adminAt({ location: '/missing', shownPath: '/missing' }))
	focusButton('Sidebar row')
	rerender(adminAt(recordPath, LOADING_RECORD))
	focusButton('Rename')

	rerender(adminAt(recordPath, <RouteNotFound />))

	expect(document.activeElement).toBe(canvasElement())
})

test('moves the focus once a record the frame opened on turns out missing after the reader used it', () => {
	const recordPath = { location: '/contacts/one', shownPath: '/contacts/one' }
	const { rerender } = renderAdmin(adminAt(recordPath, LOADING_RECORD))
	focusButton('Rename')

	rerender(adminAt(recordPath, <RouteNotFound />))

	expect(document.activeElement).toBe(canvasElement())
})

test.each([
	{ placeholder: 'a Page holding one LoadingScreen', loadingRecord: LOADING_RECORD },
	{ placeholder: 'a bare LoadingScreen', loadingRecord: <LoadingScreen label="Loading contact" /> },
])('moves the focus again for a record still missing after $placeholder', ({ loadingRecord }) => {
	const recordPath = { location: '/contacts/one', shownPath: '/contacts/one' }
	const missingRecord = (
		<RouteNotFound>
			<button type="button">Try again</button>
		</RouteNotFound>
	)
	const { rerender } = renderAdmin(adminAt(recordPath, missingRecord))
	focusButton('Try again')

	rerender(adminAt(recordPath, loadingRecord))
	expect(document.activeElement).toBe(document.body)
	rerender(adminAt(recordPath, missingRecord))

	expect(document.activeElement).toBe(canvasElement())
})

test('moves the focus after a press that gave the control no focus, as a tap on an iPhone gives none', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts', shownPath: '/contacts' }))
	fireEvent.click(screen.getByRole('button', { name: 'Open Maria Perez' }))
	expect(document.activeElement).toBe(document.body)

	rerender(adminAt({ location: '/contacts/one', shownPath: '/contacts/one' }))

	expect(document.activeElement).toBe(canvasElement())
})

test('leaves the focus on a control that stays as the screen changes', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts', shownPath: '/contacts' }))
	focusButton('Sidebar row')

	rerender(adminAt({ location: '/contacts/one', shownPath: '/contacts/one' }))

	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sidebar row' }))
})

test('moves the focus off a control that stays on the page but no longer shows', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts', shownPath: '/contacts' }))
	focusButton('Sidebar row')
	Object.assign(screen.getByRole('button', { name: 'Sidebar row' }), { checkVisibility: () => false })

	rerender(adminAt({ location: '/contacts/one', shownPath: '/contacts/one' }))

	expect(document.activeElement).toBe(canvasElement())
})

test('leaves the focus on the field the new screen focuses itself', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts', shownPath: '/contacts' }))
	focusButton('Open Maria Perez')

	rerender(adminAt({ location: '/settings', shownPath: '/settings' }))

	expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }))
})

test.each([
	['the first screen', undefined],
	['the screen a landing sends the reader on to', '/'],
])('moves no focus to %s, before the reader has used the frame', (_screen, firstPath) => {
	const { rerender } = renderAdmin(adminAt({ location: firstPath, shownPath: firstPath }))

	rerender(adminAt({ location: '/contacts', shownPath: '/contacts' }))

	expect(screen.getByRole('region', { name: 'Contacts' })).toBe(canvasElement())
	expect(document.activeElement).toBe(document.body)
})

test('waits for the last of two quick moves before it moves the focus', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts', shownPath: '/contacts' }))
	focusButton('Open Maria Perez')

	rerender(adminAt({ location: '/missing', shownPath: '/contacts/one' }))
	expect(document.activeElement).toBe(document.body)
	rerender(adminAt({ location: '/missing', shownPath: '/missing' }))

	expect(document.activeElement).toBe(canvasElement())
})

test('moves the focus once a move that took the focused control ends on the path it started from', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts', shownPath: '/contacts' }))
	focusButton('Open Maria Perez')

	rerender(adminAt({ location: '/gate', shownPath: '/contacts' }))
	blurFocusedControl()
	expect(document.activeElement).toBe(document.body)
	rerender(adminAt({ location: '/contacts', shownPath: '/contacts' }))

	expect(document.activeElement).toBe(canvasElement())
})

test('moves no focus as only the search changes, so a list can place the focus itself', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts', shownPath: '/contacts' }))
	focusButton('Open Maria Perez')
	blurFocusedControl()

	rerender(adminAt({ location: '/contacts?status=trash', shownPath: '/contacts' }))

	expect(document.activeElement).toBe(document.body)
})

test('moves no focus in a frame given no shown path', () => {
	const { rerender } = renderAdmin(adminAt({ location: '/contacts' }))
	focusButton('Sidebar row')
	blurFocusedControl()

	rerender(adminAt({ location: '/contacts/one' }))

	expect(document.activeElement).toBe(document.body)
})

test('moves no focus in a frame that draws no canvas', () => {
	const rootAt = (path: string) => (
		<Frame.Root location={path} shownPath={path}>
			{path === '/contacts' ? <button type="button">Open Maria Perez</button> : null}
		</Frame.Root>
	)
	const { rerender } = renderAdmin(rootAt('/contacts'))
	focusButton('Open Maria Perez')

	rerender(rootAt('/contacts/one'))

	expect(document.activeElement).toBe(document.body)
})

test.each([
	['another page', { location: '/contacts/one', shownPath: '/contacts/one' }],
	['another search of the same page', { location: '/contacts?status=trash', shownPath: '/contacts' }],
])('moves the focus to the canvas as a drawer row opens %s, once the drawer has left', async (_target, routerPaths) => {
	const { rerender } = await renderAdminWithOpenDrawer()
	blurFocusedControl()
	const drawerPresences = recordDrawerPresences()

	rerender(adminAt(routerPaths))

	await waitFor(() => expect(document.activeElement).toBe(canvasElement()))
	expect(drawerPresences).toEqual([false])
})

test('moves the focus to the canvas once a slow page shows after the drawer has left', async () => {
	const { rerender } = await renderAdminWithOpenDrawer()

	rerender(adminAt({ location: '/contacts/one', shownPath: '/contacts' }))
	await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
	expect(document.activeElement).toBe(document.body)
	rerender(adminAt({ location: '/contacts/one', shownPath: '/contacts/one' }))

	expect(document.activeElement).toBe(canvasElement())
})

test('moves no focus once the drawer has left in a frame given no shown path', async () => {
	const { rerender } = await renderAdminWithOpenDrawer({ location: '/contacts' })

	rerender(adminAt({ location: '/contacts/one' }))

	await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
	expect(document.activeElement).toBe(document.body)
})

test('moves no focus as the window widens past the open drawer', async () => {
	await renderAdminWithOpenDrawer()

	act(() => setViewport({ matches: false }))

	expect(screen.queryByRole('dialog')).toBeNull()
	expect(document.activeElement).toBe(document.body)
})

test('leaves the focus in the drawer while a sub menu row keeps it open', async () => {
	await renderSubMenuInDrawer()

	expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Back' }))
})

test('leaves the focus to Menu as the reader closes a drawer that stayed open on a new screen', async () => {
	await renderSubMenuInDrawer()
	blurFocusedControl()
	const drawerPresences = recordDrawerPresences()

	await userEvent.setup().keyboard('{Escape}')

	await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open navigation' })))
	expect(drawerPresences).toEqual([])
})
