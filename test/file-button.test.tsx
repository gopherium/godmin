// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, render, screen } from '@testing-library/react'
import { people, upload } from '@wordpress/icons'
import { Icon } from '@wordpress/ui'
import type { ComponentProps } from 'react'
import { expect, expectTypeOf, test, vi } from 'vitest'

import { FileButton } from '../src/index'
import type { FileButtonProps } from '../src/index'
import { buttonClasses, getAnnouncement, installTestEnvironment, renderAdmin } from '../src/testing.js'

installTestEnvironment()

/**
 * Renders an upload button with the given props and a spy taking the chosen files.
 * @param props - The props beside the handler and the label.
 * @returns The button, its hidden input and the spy.
 */
function renderButton(props: Partial<FileButtonProps> = {}) {
	const onChoose = vi.fn()
	const { container } = renderAdmin(
		<FileButton onChoose={onChoose} inputLabel="Media files" {...props}>
			Upload media
		</FileButton>,
	)
	const input = container.querySelector('input[type="file"]') as HTMLInputElement
	return { button: screen.getByRole('button', { name: 'Upload media' }), input, onChoose }
}

/**
 * Renders a button that shows an icon alone, the upload icon unless given another, with a spy taking the chosen files.
 * @param props - The icon, the look and the loading flag.
 * @returns The button, its hidden input and the spy.
 */
function renderIconButton(
	props: Pick<FileButtonProps, 'variant' | 'tone' | 'size' | 'loading'> & { icon?: typeof upload } = {},
) {
	const onChoose = vi.fn()
	renderAdmin(<FileButton onChoose={onChoose} icon={upload} label="Insert image" inputLabel="Image file" {...props} />)
	const input = screen.getByLabelText<HTMLInputElement>('Image file')
	return { button: screen.getByRole('button', { name: 'Insert image' }), input, onChoose }
}

/**
 * Returns a file the reader could pick.
 * @param name - The file name.
 * @returns The file.
 */
function fileNamed(name: string): File {
	return new File(['probe'], name, { type: 'image/png' })
}

/**
 * Returns the outlines drawn inside an element.
 * @param element - The element holding the drawing.
 * @returns The path data of every path in it, in source order.
 */
function outlines(element: Element): string[] {
	return [...element.querySelectorAll('path')].map((path) => path.getAttribute('d') ?? '')
}

/**
 * Returns the outlines a design system icon draws.
 * @param icon - The icon to draw.
 * @returns The path data of every path it draws.
 */
function iconOutlines(icon: ComponentProps<typeof Icon>['icon']): string[] {
	const { container, unmount } = render(<Icon icon={icon} />)
	const drawn = outlines(container)
	unmount()
	return drawn
}

test("draws an outline, neutral, compact button, as a list's main action in the title box", () => {
	const { button } = renderButton()

	expect([...button.classList]).toEqual(buttonClasses('outline', 'compact', 'neutral'))
})

test('takes the neutral tone beside a variant it is given with no tone', () => {
	expect([...renderButton({ variant: 'solid' }).button.classList]).toEqual(buttonClasses('solid', 'compact', 'neutral'))
})

test('stays solid in the brand tone when it is given both, as an app keeps its old look', () => {
	expect([...renderButton({ variant: 'solid', tone: 'brand' }).button.classList]).toEqual(
		buttonClasses('solid', 'compact', 'brand'),
	)
})

test('names itself with the full name it is given while it shows its short word', () => {
	renderAdmin(
		<FileButton onChoose={vi.fn()} inputLabel="Contacts file" label="Upload file and import">
			Upload
		</FileButton>,
	)

	const button = screen.getByRole('button', { name: 'Upload file and import' })
	expect(button.textContent).toBe('Upload')
	expect(screen.getAllByLabelText('Contacts file')).toEqual([document.querySelector('input[type="file"]')])
})

test('keeps its full name while an upload runs', () => {
	renderAdmin(
		<FileButton onChoose={vi.fn()} label="Upload file and import" loading>
			Upload
		</FileButton>,
	)

	expect(screen.getByRole('button', { name: 'Upload file and import' }).getAttribute('aria-disabled')).toBe('true')
})

test('carries no name of its own with no full name given, its label naming it', () => {
	const { button } = renderButton()

	expect(button.hasAttribute('aria-label')).toBe(false)
})

test('asks for a word to show, or an icon with a full name', () => {
	type HandlerProps = Pick<FileButtonProps, 'onChoose'>
	type IconAndHandlerProps = HandlerProps & { icon: typeof upload }
	expectTypeOf<HandlerProps & { children: string }>().toExtend<FileButtonProps>()
	expectTypeOf<IconAndHandlerProps & { label: string }>().toExtend<FileButtonProps>()
	expectTypeOf<IconAndHandlerProps & { label: string; children: string }>().toExtend<FileButtonProps>()
	expectTypeOf<IconAndHandlerProps>().not.toExtend<FileButtonProps>()
	expectTypeOf<IconAndHandlerProps & { children: undefined }>().not.toExtend<FileButtonProps>()
	expectTypeOf<IconAndHandlerProps & { children: null }>().not.toExtend<FileButtonProps>()
	expectTypeOf<IconAndHandlerProps & { children: false }>().not.toExtend<FileButtonProps>()
	expectTypeOf<HandlerProps & { label: string }>().not.toExtend<FileButtonProps>()
})

test('draws the variant, tone and size it is given, as a dialog header button', () => {
	const { button } = renderButton({ variant: 'minimal', tone: 'neutral', size: 'default' })

	expect([...button.classList]).toEqual(buttonClasses('minimal', 'default', 'neutral'))
})

test('opens the file dialog of its input when pressed', () => {
	const { button, input } = renderButton()
	const inputClick = vi.spyOn(input, 'click')

	fireEvent.click(button)

	expect(inputClick).toHaveBeenCalledOnce()
})

test('hands every chosen file to the handler', () => {
	const { input, onChoose } = renderButton({ multiple: true })
	const files = [fileNamed('first.png'), fileNamed('second.png')]

	fireEvent.change(input, { target: { files } })

	expect(onChoose).toHaveBeenCalledWith(files)
})

test('hands nothing over when the dialog closed with no file chosen', () => {
	const { input, onChoose } = renderButton()

	fireEvent.change(input, { target: { files: [] } })

	expect(onChoose).not.toHaveBeenCalled()
})

test('hands nothing over when the input reports no file list', () => {
	const { input, onChoose } = renderButton()

	fireEvent.change(input, { target: { files: null } })

	expect(onChoose).not.toHaveBeenCalled()
})

test('empties its input after a choice, so the same file can be chosen again', () => {
	const { input } = renderButton()
	const writtenValues: string[] = []
	Object.defineProperty(input, 'value', { configurable: true, get: () => '', set: (value) => writtenValues.push(value) })

	fireEvent.change(input, { target: { files: [fileNamed('first.png')] } })

	expect(writtenValues).toEqual([''])
})

test('empties its input before it hands the files over, so a failing handler lets the reader choose again', () => {
	const writtenValues: string[] = []
	const valuesAtHandOver: string[][] = []
	const { input } = renderButton({ onChoose: () => valuesAtHandOver.push([...writtenValues]) })
	Object.defineProperty(input, 'value', { configurable: true, get: () => '', set: (value) => writtenValues.push(value) })

	fireEvent.change(input, { target: { files: [fileNamed('first.png')] } })

	expect(valuesAtHandOver).toEqual([['']])
})

test('takes the file types it is given and one file by default', () => {
	const { input } = renderButton({ accept: 'image/*' })

	expect(input.getAttribute('accept')).toBe('image/*')
	expect(input.multiple).toBe(false)
})

test('takes many files when asked', () => {
	expect(renderButton({ multiple: true }).input.multiple).toBe(true)
})

test('keeps its input out of view, named for a test to reach it', () => {
	const { input } = renderButton()

	expect(input.hidden).toBe(true)
	expect(screen.getByLabelText('Media files')).toBe(input)
})

test.each([
	['upload', upload],
	['people', people],
])('draws the %s icon it is given before the label, as the WordPress Upload media button', (_name, icon) => {
	const { button } = renderButton({ icon })
	const svg = button.firstElementChild as Element

	expect(svg.tagName.toLowerCase()).toBe('svg')
	expect(outlines(svg)).toEqual(iconOutlines(icon))
	expect(button.textContent).toBe('Upload media')
})

test('draws no icon when none is given', () => {
	expect(renderButton().button.querySelector('svg')).toBeNull()
})

test('keeps the button from a second press while an upload runs', () => {
	const { button, input } = renderButton({ loading: true })
	const inputClick = vi.spyOn(input, 'click')

	fireEvent.click(button)

	expect(getAnnouncement().trim()).toBe('Loading')
	expect(button.getAttribute('aria-disabled')).toBe('true')
	expect(inputClick).not.toHaveBeenCalled()
})

test.each([
	['upload', upload],
	['people', people],
])('shows the %s icon alone, named by its full name, when it has no word to show', (_name, icon) => {
	const { button } = renderIconButton({ icon })

	expect(button.textContent).toBe('')
	expect(outlines(button)).toEqual(iconOutlines(icon))
})

test('shows its full name in a tooltip when it shows its icon alone', async () => {
	const { button } = renderIconButton()
	expect(screen.queryByText('Insert image')).toBeNull()

	act(() => button.focus())

	expect(button.contains(await screen.findByText('Insert image'))).toBe(false)
})

test('keeps its word and its icon in view when it has a full name', () => {
	renderAdmin(
		<FileButton onChoose={vi.fn()} icon={upload} label="Upload file and import">
			Upload
		</FileButton>,
	)

	const button = screen.getByRole('button', { name: 'Upload file and import' })
	expect(button.textContent).toBe('Upload')
	expect(outlines(button)).toEqual(iconOutlines(upload))
})

test('draws an icon shown alone outline, neutral and compact unless told otherwise', () => {
	expect([...renderIconButton().button.classList]).toEqual(
		expect.arrayContaining(buttonClasses('outline', 'compact', 'neutral')),
	)
})

test('draws an icon shown alone in the variant, tone and size it is given', () => {
	const { button } = renderIconButton({ variant: 'minimal', tone: 'brand', size: 'small' })

	expect([...button.classList]).toEqual(expect.arrayContaining(buttonClasses('minimal', 'small', 'brand')))
})

test('opens the file dialog of its input when its icon alone is pressed', () => {
	const { button, input } = renderIconButton()
	const inputClick = vi.spyOn(input, 'click')

	fireEvent.click(button)

	expect(inputClick).toHaveBeenCalledOnce()
})

test('hands the chosen file over and empties its input when it shows its icon alone', () => {
	const { input, onChoose } = renderIconButton()
	const writtenValues: string[] = []
	Object.defineProperty(input, 'value', { configurable: true, get: () => '', set: (value) => writtenValues.push(value) })
	const photo = fileNamed('photo.png')

	fireEvent.change(input, { target: { files: [photo] } })

	expect(onChoose).toHaveBeenCalledWith([photo])
	expect(writtenValues).toEqual([''])
})

test('keeps an icon shown alone from a second press while an upload runs', () => {
	const { button, input } = renderIconButton({ loading: true })
	const inputClick = vi.spyOn(input, 'click')

	fireEvent.click(button)

	expect(getAnnouncement().trim()).toBe('Loading')
	expect(button.getAttribute('aria-disabled')).toBe('true')
	expect(inputClick).not.toHaveBeenCalled()
})
