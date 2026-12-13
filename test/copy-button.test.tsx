// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { speak } from '@wordpress/a11y'
import { resetLocaleData, setLocaleData } from '@wordpress/i18n'
import { check, copy, error } from '@wordpress/icons'
import { Icon } from '@wordpress/ui'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from 'vitest'

import { CopyButton } from '../src/index.js'
import spanish from '../src/list-chrome/es-ES.js'
import { buttonClasses, getAnnouncement, installTestEnvironment, renderAdmin } from '../src/testing.js'

vi.mock('@wordpress/a11y', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@wordpress/a11y')>()
	return { ...actual, speak: vi.fn(actual.speak) }
})

installTestEnvironment()
beforeEach(() => {
	vi.mocked(speak).mockClear()
})
afterEach(() => {
	vi.useRealTimers()
	vi.restoreAllMocks()
	resetLocaleData()
})

/** The address the button copies, as a mail card shows its sender. */
const SENDER_ADDRESS = 'sender@example.com'

/** The message a screen reader hears once the text is on the clipboard. */
const COPY_SUCCESS_MESSAGE = 'Copied to clipboard'

/** The message a screen reader hears once the copy failed. */
const COPY_FAILURE_MESSAGE = "Couldn't copy to clipboard."

/**
 * Draws a copy button inside the design system host.
 * @param text - The text the button copies, the sender's address when left out.
 * @returns The testing library render result.
 */
function renderCopyButton(text = SENDER_ADDRESS) {
	return renderAdmin(<CopyButton text={text} />)
}

/**
 * Returns the copy button on the page.
 * @returns The button named Copy.
 */
function copyButton(): HTMLElement {
	return screen.getByRole('button', { name: 'Copy' })
}

/**
 * Returns the path data of every path inside an element.
 * @param element - The element holding the drawing.
 * @returns The path data, joined in source order.
 */
function pathDataOf(element: Element): string {
	return [...element.querySelectorAll('path')].map((path) => path.getAttribute('d') ?? '').join(' ')
}

/**
 * Returns the path data a design system icon draws.
 * @param icon - The icon to draw.
 * @returns The path data of every path it draws.
 */
function iconPath(icon: ComponentProps<typeof Icon>['icon']): string {
	const { container, unmount } = render(<Icon icon={icon} />)
	const pathData = pathDataOf(container)
	unmount()
	return pathData
}

/**
 * Returns the path data the copy button draws now.
 * @returns The path data of its icon.
 */
function buttonIconPath(): string {
	return pathDataOf(copyButton())
}

/**
 * Sets up user events, whose clipboard takes every text, or rejects it when asked.
 * @param isRejected - Whether the clipboard rejects the text.
 * @returns The user events and the spy on the clipboard write.
 */
function stubClipboardWrite(isRejected = false) {
	const user = userEvent.setup()
	const writeText = vi.spyOn(navigator.clipboard, 'writeText')
	if (isRejected) {
		writeText.mockRejectedValue(new Error('The clipboard rejected the text'))
	}
	return { user, writeText }
}

/**
 * Holds the next clipboard write until the test finishes it.
 * @param writeText - The spy on the clipboard write.
 * @returns What finishes that write as one that worked.
 */
function holdClipboardWrite(writeText: ReturnType<typeof stubClipboardWrite>['writeText']): () => void {
	let finishWrite: () => void = () => {}
	writeText.mockReturnValueOnce(
		new Promise<void>((resolve) => {
			finishWrite = resolve
		}),
	)
	return finishWrite
}

/**
 * Takes the Clipboard API away from the page until the test ends, as on plain http from another host.
 */
function removeClipboardApi(): void {
	const clipboardProperty = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
	Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
	onTestFinished(() => {
		Object.defineProperty(navigator, 'clipboard', { ...clipboardProperty, configurable: true })
	})
}

/**
 * Gives the page a copy command that answers as told until the test ends, as a page without the Clipboard API copies.
 * @param answer - What the command answers, true for a copy that worked.
 * @returns The spy on the command.
 */
function stubCopyCommand(answer: boolean) {
	const execCommand = vi.fn((_command: string) => answer)
	Object.defineProperty(document, 'execCommand', { value: execCommand, configurable: true, writable: true })
	onTestFinished(() => {
		Reflect.deleteProperty(document, 'execCommand')
	})
	return execCommand
}

/**
 * Clicks a button with an event that moves no focus, then lets its copy finish on the faked clock.
 * @param button - The button to click.
 */
async function clickAndFinishCopy(button: HTMLElement): Promise<void> {
	fireEvent.click(button)
	await act(() => vi.advanceTimersByTimeAsync(0))
}

/**
 * Moves the faked clock on and lets the page catch up.
 * @param milliseconds - How far to move it.
 */
async function advanceClock(milliseconds: number): Promise<void> {
	await act(() => vi.advanceTimersByTimeAsync(milliseconds))
}

test('draws a compact minimal neutral icon button, as WordPress draws its copy button', () => {
	renderCopyButton()

	expect([...copyButton().classList]).toEqual(expect.arrayContaining(buttonClasses('minimal', 'compact', 'neutral')))
})

test('names the button Copy', () => {
	renderCopyButton()

	expect(copyButton().getAttribute('aria-label')).toBe('Copy')
})

test('draws the copy icon before any copy', () => {
	renderCopyButton()

	expect(buttonIconPath()).toBe(iconPath(copy))
})

test('puts its text on the clipboard when pressed', async () => {
	const { user, writeText } = stubClipboardWrite()
	renderCopyButton()

	await user.click(copyButton())

	expect(writeText).toHaveBeenCalledWith(SENDER_ADDRESS)
})

test('swaps its icon for the check once the text is on the clipboard and keeps the name Copy', async () => {
	const checkPath = iconPath(check)
	const { user } = stubClipboardWrite()
	renderCopyButton()

	await user.click(copyButton())

	await waitFor(() => expect(buttonIconPath()).toBe(checkPath))
	expect(copyButton().getAttribute('aria-label')).toBe('Copy')
})

test('tells a screen reader politely that the text is on the clipboard', async () => {
	const { user } = stubClipboardWrite()
	renderCopyButton()

	await user.click(copyButton())

	await waitFor(() => expect(speak).toHaveBeenCalledWith(COPY_SUCCESS_MESSAGE))
	expect(speak).toHaveBeenCalledOnce()
	expect(getAnnouncement('polite').trim()).toBe(COPY_SUCCESS_MESSAGE)
})

test('draws the error icon and tells a screen reader when the clipboard rejects the text', async () => {
	const errorPath = iconPath(error)
	const { user } = stubClipboardWrite(true)
	renderCopyButton()

	await user.click(copyButton())

	await waitFor(() => expect(buttonIconPath()).toBe(errorPath))
	expect(speak).toHaveBeenCalledWith(COPY_FAILURE_MESSAGE)
	expect(getAnnouncement('polite').trim()).toBe(COPY_FAILURE_MESSAGE)
})

test(
	'copies through a hidden text area on a page without the Clipboard API, such as plain http on another host',
	async () => {
		const checkPath = iconPath(check)
		const user = userEvent.setup()
		removeClipboardApi()
		const execCommand = stubCopyCommand(true)
		renderCopyButton()

		await user.click(copyButton())

		await waitFor(() => expect(buttonIconPath()).toBe(checkPath))
		expect(execCommand).toHaveBeenCalledWith('copy')
		expect(document.querySelector('textarea')).toBeNull()
	},
)

test('draws the error icon and tells a screen reader when the text area copy copies nothing', async () => {
	const errorPath = iconPath(error)
	const user = userEvent.setup()
	removeClipboardApi()
	stubCopyCommand(false)
	renderCopyButton()

	await user.click(copyButton())

	await waitFor(() => expect(buttonIconPath()).toBe(errorPath))
	expect(getAnnouncement('polite').trim()).toBe(COPY_FAILURE_MESSAGE)
})

test('moves the focus to the button once the text is on the clipboard', async () => {
	stubClipboardWrite()
	renderCopyButton()

	fireEvent.click(copyButton())

	expect(document.activeElement).toBe(document.body)
	await waitFor(() => expect(document.activeElement).toBe(copyButton()))
})

test(
	'still tells a screen reader how the copy went when the button left the page before the copy ended',
	async () => {
		const { user, writeText } = stubClipboardWrite()
		const finishWrite = holdClipboardWrite(writeText)
		const { unmount } = renderCopyButton()

		await user.click(copyButton())
		unmount()
		await act(async () => {
			finishWrite()
		})

		await waitFor(() => expect(getAnnouncement('polite').trim()).toBe(COPY_SUCCESS_MESSAGE))
	},
)

test('goes back to the copy icon two seconds after a copy', async () => {
	const [copyPath, checkPath] = [iconPath(copy), iconPath(check)]
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
	stubClipboardWrite()
	renderCopyButton()

	await clickAndFinishCopy(copyButton())
	expect(buttonIconPath()).toBe(checkPath)
	await advanceClock(1999)
	expect(buttonIconPath()).toBe(checkPath)
	await advanceClock(1)

	expect(buttonIconPath()).toBe(copyPath)
})

test('keeps the result icon two seconds after the latest copy when pressed again', async () => {
	const [copyPath, checkPath] = [iconPath(copy), iconPath(check)]
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
	stubClipboardWrite()
	renderCopyButton()

	await clickAndFinishCopy(copyButton())
	await advanceClock(1000)
	await clickAndFinishCopy(copyButton())
	await advanceClock(1000)
	expect(buttonIconPath()).toBe(checkPath)
	await advanceClock(1000)

	expect(buttonIconPath()).toBe(copyPath)
})

test('clears its timer when it leaves the page', async () => {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
	stubClipboardWrite()
	const { unmount } = renderCopyButton()
	await clickAndFinishCopy(copyButton())
	const timerCount = vi.getTimerCount()

	unmount()

	expect(vi.getTimerCount()).toBe(timerCount - 1)
})

test('goes back to the copy icon at once when its text changes', async () => {
	const [copyPath, checkPath] = [iconPath(copy), iconPath(check)]
	const { user } = stubClipboardWrite()
	const { rerender } = renderCopyButton()
	await user.click(copyButton())
	await waitFor(() => expect(buttonIconPath()).toBe(checkPath))

	rerender(<CopyButton text="billing@example.com" />)

	expect(buttonIconPath()).toBe(copyPath)
})

test('keeps the copy icon when its text changes before the copy ends, and still speaks how the copy went', async () => {
	const copyPath = iconPath(copy)
	const { user, writeText } = stubClipboardWrite()
	const finishWrite = holdClipboardWrite(writeText)
	const { rerender } = renderCopyButton()
	await user.click(copyButton())

	rerender(<CopyButton text="billing@example.com" />)
	await act(async () => {
		finishWrite()
	})

	await waitFor(() => expect(speak).toHaveBeenCalledWith(COPY_SUCCESS_MESSAGE))
	expect(buttonIconPath()).toBe(copyPath)
})

test('shows a result only once the copy of the text it shows ends, when two copies are on their way', async () => {
	const [copyPath, checkPath] = [iconPath(copy), iconPath(check)]
	const { user, writeText } = stubClipboardWrite()
	const finishFirstWrite = holdClipboardWrite(writeText)
	const finishSecondWrite = holdClipboardWrite(writeText)
	const { rerender } = renderCopyButton()
	await user.click(copyButton())
	rerender(<CopyButton text="billing@example.com" />)
	await user.click(copyButton())

	await act(async () => {
		finishFirstWrite()
	})
	await waitFor(() => expect(speak).toHaveBeenCalledOnce())
	expect(buttonIconPath()).toBe(copyPath)
	await act(async () => {
		finishSecondWrite()
	})

	await waitFor(() => expect(buttonIconPath()).toBe(checkPath))
})

test('names the button and speaks in Spanish once the Spanish catalogue is loaded', async () => {
	setLocaleData(spanish)
	const { user } = stubClipboardWrite()
	renderCopyButton()

	await user.click(screen.getByRole('button', { name: 'Copiar' }))

	await waitFor(() => expect(getAnnouncement('polite').trim()).toBe('Copiado al portapapeles'))
})
