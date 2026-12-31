// SPDX-License-Identifier: Apache-2.0

import { RouterProvider } from '@tanstack/react-router'
import { act, render, screen } from '@testing-library/react'
import { Suspense, use, useState } from 'react'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { Frame } from '../../src/frame.js'
import { LoadingScreen } from '../../src/loading.js'
import { Page } from '../../src/page.js'
import { canvasElement, sidebarAppRouter } from '../sidebar-app.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** Draws the sidebar app with a bar at a chat and a width, and waits for its canvas. */
async function renderChatAt(width: number) {
	await page.viewport(width, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<RouterProvider router={sidebarAppRouter('/chats/one', { hasBar: true })} />
		</AdminRoot>,
	)
	await expect.poll(canvasElement).not.toBeNull()
}

/** Returns the row of the chats sub menu that opens the users page, where no chats sub menu shows. */
function membersRow(): HTMLElement {
	return screen.getByRole('link', { name: 'Members' })
}

/** Returns the style, width and offset of the outline the canvas draws. */
function canvasOutline(): string[] {
	const style = getComputedStyle(canvasElement())
	return [style.outlineStyle, style.outlineWidth, style.outlineOffset]
}

test('rings the canvas around its edge once Enter on a row that leaves with its sub menu focuses it', async () => {
	await renderChatAt(1280)
	membersRow().focus()

	await userEvent.keyboard('{Enter}')

	await expect.poll(() => document.activeElement).toBe(canvasElement())
	expect(canvasElement().textContent).toBe('Users page')
	expect(canvasOutline()).toEqual(['solid', '2px', '0px'])
})

test('draws no ring on the canvas once a click on a row that leaves with its sub menu focuses it', async () => {
	await renderChatAt(1280)

	await userEvent.click(membersRow())

	await expect.poll(() => document.activeElement).toBe(canvasElement())
	expect(canvasElement().matches(':focus-visible')).toBe(false)
	expect(canvasOutline()[0]).toBe('none')
})

test('rings the canvas 2px inside its edge once the phone drawer has left with the sub menu of the row', async () => {
	await renderChatAt(390)
	await userEvent.tab()
	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open navigation' }))
	await userEvent.keyboard('{Enter}')
	const drawer = await screen.findByRole('dialog')
	await expect.poll(() => drawer.getBoundingClientRect().x).toBe(0)
	membersRow().focus()

	await userEvent.keyboard('{Enter}')

	await expect.poll(() => drawer.isConnected).toBe(false)
	await expect.poll(() => document.activeElement).toBe(canvasElement())
	expect(canvasOutline()).toEqual(['solid', '2px', '-2px'])
})

/** Draws a contact, which React cannot draw before its name has arrived. */
function ContactScreen({ nameFetch }: { nameFetch: Promise<string> }) {
	return (
		<Page title={use(nameFetch)}>
			<button type="button">Rename</button>
		</Page>
	)
}

/** Draws a frame around the contacts, whose button opens a contact behind the LoadingScreen of a Suspense. */
function SuspenseAdmin({ nameFetch }: { nameFetch: Promise<string> }) {
	const [path, setPath] = useState('/contacts')
	return (
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Frame.Root location={path} shownPath={path}>
				<Frame.Bar />
				<Frame.Sidebar>
					<button type="button">Sidebar row</button>
				</Frame.Sidebar>
				<Frame.Canvas>
					<Suspense fallback={<LoadingScreen label="Loading contact" />}>
						{path === '/contacts' ? (
							<Page title="Contacts">
								<button type="button" onClick={() => setPath('/contacts/one')}>
									Open Maria Perez
								</button>
							</Page>
						) : (
							<ContactScreen nameFetch={nameFetch} />
						)}
					</Suspense>
				</Frame.Canvas>
			</Frame.Root>
		</AdminRoot>
	)
}

test('focuses the canvas when React hides the pressed button until the new screen has loaded', async () => {
	await page.viewport(1280, 800)
	let resolveName: (name: string) => void = () => {}
	const nameFetch = new Promise<string>((resolve) => {
		resolveName = resolve
	})
	render(<SuspenseAdmin nameFetch={nameFetch} />)
	const button = screen.getByRole('button', { name: 'Open Maria Perez' })
	button.focus()

	await userEvent.keyboard('{Enter}')

	await screen.findByText('Loading contact')
	expect(button.isConnected).toBe(true)
	await expect.poll(() => document.activeElement).toBe(canvasElement())
	await act(async () => resolveName('Maria Perez'))
	await screen.findByRole('button', { name: 'Rename' })
	expect(document.activeElement).toBe(canvasElement())
	await userEvent.tab()
	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Rename' }))
})
