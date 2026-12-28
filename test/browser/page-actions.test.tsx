// SPDX-License-Identifier: Apache-2.0

import '@wordpress/components/build-style/style.css'

import { render, screen } from '@testing-library/react'
import { moreHorizontal } from '@wordpress/icons'
import { Button, IconButton, InputControl, Menu } from '@wordpress/ui'
import { Suspense, use, useState } from 'react'
import type { ReactNode } from 'react'
import { expect, test } from 'vitest'
import { commands, page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { FileButton } from '../../src/file-button.js'
import { FormDialog } from '../../src/form-dialog.js'
import { Frame } from '../../src/frame.js'
import { Page } from '../../src/page.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** The most pixels More options leaves between its button and its menu, and between their ends. */
const LARGEST_MENU_GAP = 12

/** The window widths a test crosses 782px at, from a wide window and back to it. */
const CROSSING_WIDTHS = [781, 782, 390, 1280]

/** Draws a screen in a frame with a bar and a sidebar, at a window width. */
async function drawAt(width: number, screenTree: ReactNode): Promise<void> {
	await page.viewport(width, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<Frame.Root>
				<Frame.Bar />
				<Frame.Sidebar>
					<a href="#first">First row</a>
				</Frame.Sidebar>
				<Frame.Canvas>{screenTree}</Frame.Canvas>
			</Frame.Root>
		</AdminRoot>,
	)
}

/** Sets the window width, and waits for the actions of the page to sit in the box from 782px and in the page below. */
async function resizeTo(width: number, action: HTMLElement): Promise<void> {
	await page.viewport(width, 800)
	const actionsPlace = width < 782 ? '.godmin-page__header' : '.godmin-bar__box'
	await expect
		.poll(() => ({ windowWidth: window.innerWidth, isInPlace: action.closest(actionsPlace) !== null }))
		.toEqual({ windowWidth: width, isInPlace: true })
}

/** Presses a button with the keyboard, so it holds the focus in every browser. */
async function pressWithKeyboard(button: HTMLElement): Promise<void> {
	button.focus()
	await userEvent.keyboard('{Enter}')
}

/** Renders a button that counts its presses. */
function PressCounter() {
	const [pressCount, setPressCount] = useState(0)
	return (
		<Button size="compact" onClick={() => setPressCount(pressCount + 1)}>
			{`Pressed ${pressCount}`}
		</Button>
	)
}

test('keeps the state and the focus of an action as the window crosses 782px both ways', async () => {
	await drawAt(1280, <Page title="Contacts" actions={<PressCounter />}>Rows</Page>)
	const counter = await screen.findByRole('button', { name: 'Pressed 0' })
	await pressWithKeyboard(counter)

	for (const [index, width] of CROSSING_WIDTHS.entries()) {
		await resizeTo(width, counter)
		expect(counter.textContent, `the count at ${width}`).toBe(`Pressed ${index + 1}`)
		expect(document.activeElement, `the focus at ${width}`).toBe(counter)

		await userEvent.keyboard('{Enter}')
		await expect.poll(() => counter.textContent, { message: `a press at ${width}` }).toBe(`Pressed ${index + 2}`)
	}
})

test('leaves a page scrolled down where it is as its focused action moves below 782px', async () => {
	await drawAt(
		1280,
		<Page title="Contacts" actions={<PressCounter />}>
			<div style={{ blockSize: 5000 }}>Rows</div>
		</Page>,
	)
	const counter = await screen.findByRole('button', { name: 'Pressed 0' })
	const canvas = document.querySelector('.godmin-layout__canvas') as HTMLElement
	counter.focus()
	canvas.scrollTop = 2000

	await resizeTo(781, counter)

	expect(document.activeElement).toBe(counter)
	expect(canvas.scrollTop).toBeGreaterThanOrEqual(2000)
})

/** Renders a button that opens a rename dialog it holds itself. */
function RenameAction() {
	const [isDialogOpen, setIsDialogOpen] = useState(false)
	return (
		<>
			<Button size="compact" onClick={() => setIsDialogOpen(true)}>
				Rename
			</Button>
			{isDialogOpen ? (
				<FormDialog
					title="Rename Contact"
					submitLabel="Save"
					cancelLabel="Cancel"
					onSubmit={() => undefined}
					onClose={() => setIsDialogOpen(false)}
				>
					<InputControl label="Name" />
				</FormDialog>
			) : null}
		</>
	)
}

test('keeps the dialog an action holds open across 782px, and gives the focus back to the action', async () => {
	await commands.reduceMotion(true)
	await drawAt(1280, <Page title="Maria Perez" actions={<RenameAction />}>Notes</Page>)
	const renameButton = await screen.findByRole('button', { name: 'Rename' })
	await pressWithKeyboard(renameButton)
	await userEvent.type(await screen.findByRole('textbox', { name: 'Name' }), 'Maria')

	await resizeTo(781, renameButton)

	const nameField = screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement
	expect(nameField.value).toBe('Maria')
	expect(document.activeElement).toBe(nameField)

	await userEvent.keyboard('{Escape}')

	await expect.poll(() => screen.queryByRole('dialog')).toBeNull()
	await expect.poll(() => document.activeElement).toBe(renameButton)
})

/** Renders the More options menu of a record, holding Export. */
function MoreOptions() {
	return (
		<Menu.Root>
			<Menu.Trigger
				render={<IconButton variant="minimal" tone="neutral" size="compact" icon={moreHorizontal} label="More options" />}
			/>
			<Menu.Popup positioner={<Menu.Positioner align="end" />}>
				<Menu.Item>
					<Menu.ItemLabel>Export</Menu.ItemLabel>
				</Menu.Item>
			</Menu.Popup>
		</Menu.Root>
	)
}

test('keeps More options open and under its button as the window crosses 782px both ways', async () => {
	await commands.reduceMotion(true)
	await drawAt(1280, <Page title="Maria Perez" actions={<MoreOptions />}>Notes</Page>)
	const moreOptions = await screen.findByRole('button', { name: 'More options' })
	await userEvent.click(moreOptions)
	const menu = await screen.findByRole('menu')

	for (const width of CROSSING_WIDTHS) {
		await resizeTo(width, moreOptions)
		await expect
			.poll(() => {
				const [menuBox, buttonBox] = [menu.getBoundingClientRect(), moreOptions.getBoundingClientRect()]
				return Math.max(Math.abs(menuBox.top - buttonBox.bottom), Math.abs(menuBox.right - buttonBox.right))
			}, { message: `the gap between the menu and its button at ${width}` })
			.toBeLessThanOrEqual(LARGEST_MENU_GAP)
	}

	await userEvent.keyboard('{Escape}')

	await expect.poll(() => document.activeElement).toBe(moreOptions)
})

test('hands over a file picked once the window crossed 782px', async () => {
	const pickedNames: string[] = []
	const upload = (
		<FileButton inputLabel="Notes file" onChoose={(files) => pickedNames.push(...files.map((file) => file.name))}>
			Upload
		</FileButton>
	)
	await drawAt(1280, <Page title="Maria Perez" actions={upload}>Notes</Page>)
	const uploadButton = await screen.findByRole('button', { name: 'Upload' })
	const fileInput = screen.getByLabelText('Notes file') as HTMLInputElement

	await resizeTo(781, uploadButton)
	await userEvent.upload(fileInput, new File(['Call on Monday'], 'notes.txt', { type: 'text/plain' }))

	await expect.poll(() => pickedNames).toEqual(['notes.txt'])
})

/** Renders the notes of a contact, waiting for them when they are still on their way. */
function Notes({ notes }: { notes: string | Promise<string> }) {
	return <p>{typeof notes === 'string' ? notes : use(notes)}</p>
}

/** Renders a contact whose Reload shows the notes it is given in place of the first ones. */
function ReloadingContact({ reloadedNotes }: { reloadedNotes: Promise<string> }) {
	const [notes, setNotes] = useState<string | Promise<string>>('First notes')
	return (
		<Page
			title="Maria Perez"
			actions={
				<Button size="compact" onClick={() => setNotes(reloadedNotes)}>
					Reload
				</Button>
			}
		>
			<Notes notes={notes} />
		</Page>
	)
}

/** A contact whose Reload was pressed: its button, and what ends the wait for its notes. */
interface PressedReload {
	/** The button pressed. */
	reloadButton: HTMLElement
	/** Shows the reloaded notes, and waits for them. */
	finishReload: () => Promise<unknown>
}

/** Draws a contact at a width, presses its Reload with the keyboard, and waits until a fallback replaces its page. */
async function pressReloadAt(width: number, fallback: ReactNode = <p>Loading the contact</p>): Promise<PressedReload> {
	let showNotes: (notes: string) => void = () => {}
	const reloadedNotes = new Promise<string>((resolve) => {
		showNotes = resolve
	})
	await drawAt(
		width,
		<Suspense fallback={fallback}>
			<ReloadingContact reloadedNotes={reloadedNotes} />
		</Suspense>,
	)
	const reloadButton = await screen.findByRole('button', { name: 'Reload' })
	await pressWithKeyboard(reloadButton)
	await expect.poll(() => reloadButton.checkVisibility()).toBe(false)
	const finishReload = () => {
		showNotes('Second notes')
		return screen.findByText('Second notes')
	}
	return { reloadButton, finishReload }
}

test.each([1280, 390])('gives the focus back to the action that made its page wait at %ipx', async (width) => {
	const { reloadButton, finishReload } = await pressReloadAt(width)

	await finishReload()

	await expect.poll(() => document.activeElement).toBe(reloadButton)
})

test('gives the focus back to the action once the fallback that took it is gone', async () => {
	const { reloadButton, finishReload } = await pressReloadAt(1280, <button type="button">Cancel</button>)
	screen.getByRole('button', { name: 'Cancel' }).focus()

	await finishReload()

	await expect.poll(() => document.activeElement).toBe(reloadButton)
})

test('leaves the focus where the reader moved it while the page waited', async () => {
	const { reloadButton, finishReload } = await pressReloadAt(1280)
	const menuLink = screen.getByRole('link', { name: 'First row' })
	menuLink.focus()

	await finishReload()

	await expect.poll(() => reloadButton.checkVisibility()).toBe(true)
	expect(document.activeElement).toBe(menuLink)
})

test('leaves the focus on the page once the reader left the link they moved it to while the page waited', async () => {
	const { reloadButton, finishReload } = await pressReloadAt(1280)
	const menuLink = screen.getByRole('link', { name: 'First row' })
	menuLink.focus()
	menuLink.blur()

	await finishReload()

	await expect.poll(() => reloadButton.checkVisibility()).toBe(true)
	expect(document.activeElement).toBe(document.body)
})
