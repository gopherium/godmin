// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { Button, Dialog } from '@wordpress/ui'
import { expect, test } from 'vitest'

import { Frame } from '../src/frame.js'
import { installTestEnvironment, renderAdmin, setViewport } from '../src/testing.js'

installTestEnvironment()

/** Draws a phone frame with two menu rows, and a canvas with a button that opens a dialog and one that opens none. */
function renderPhoneFrame() {
	setViewport({ matches: true })
	renderAdmin(
		<Frame.Root>
			<Frame.Sidebar>
				<a href="/posts">Posts</a>
				<a href="/pages">Pages</a>
			</Frame.Sidebar>
			<Frame.Canvas>
				<Dialog.Root>
					<Dialog.Trigger render={<Button />}>Edit</Dialog.Trigger>
					<Dialog.Popup>
						<Dialog.Header>
							<Dialog.Title>Edit the page</Dialog.Title>
							<Dialog.CloseIconButton />
						</Dialog.Header>
					</Dialog.Popup>
				</Dialog.Root>
				<Button>Refresh</Button>
			</Frame.Canvas>
		</Frame.Root>,
	)
}

/** Returns Menu, the button that opens the drawer. */
function menuButton(): HTMLElement {
	return screen.getByRole('button', { name: 'Menu' })
}

/**
 * Presses Menu with a pointer.
 * @param pointerType - The kind of pointer.
 */
function pressMenu(pointerType: string) {
	fireEvent.pointerDown(menuButton(), { pointerType })
	fireEvent.click(menuButton(), { detail: 1 })
}

test('puts the focus on the drawer itself once a touch opens it, so no row looks picked', async () => {
	renderPhoneFrame()

	pressMenu('touch')

	const drawer = await screen.findByRole('dialog', { name: 'Admin' })
	await waitFor(() => expect(document.activeElement).toBe(drawer))
})

test('puts the focus on the first row once a mouse opens the drawer', async () => {
	renderPhoneFrame()

	pressMenu('mouse')

	const firstRow = await screen.findByRole('link', { name: 'Posts' })
	await waitFor(() => expect(document.activeElement).toBe(firstRow))
})

test('puts the focus on the first row once the keyboard opens the drawer, after a touch on the page too', async () => {
	const user = userEvent.setup()
	renderPhoneFrame()
	fireEvent.pointerDown(screen.getByRole('button', { name: 'Refresh' }), { pointerType: 'touch' })
	act(() => menuButton().focus())

	await user.keyboard('{Enter}')

	const firstRow = await screen.findByRole('link', { name: 'Posts' })
	await waitFor(() => expect(document.activeElement).toBe(firstRow))
})

test('gives the focus to nothing once a widen shuts the drawer, after the reader closed a dialog too', async () => {
	const user = userEvent.setup()
	renderPhoneFrame()
	await user.click(screen.getByRole('button', { name: 'Edit' }))
	await user.click(await screen.findByRole('button', { name: 'Close' }))
	await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
	await user.click(screen.getByRole('button', { name: 'Refresh' }))
	await user.click(menuButton())
	const firstRow = await screen.findByRole('link', { name: 'Posts' })
	await waitFor(() => expect(document.activeElement).toBe(firstRow))

	act(() => setViewport({ matches: false }))

	await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
	expect(document.activeElement).toBe(document.body)
})
