// SPDX-License-Identifier: Apache-2.0

import { render, screen } from '@testing-library/react'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { CopyButton } from '../../src/index.js'
import { clearAnnouncements, getAnnouncement } from '../../src/testing.js'

afterEach(clearAnnouncements)

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** The address the button copies, as a mail card shows its sender. */
const SENDER_ADDRESS = 'sender@example.com'

/** The message a screen reader hears once the text is on the clipboard. */
const COPY_SUCCESS_MESSAGE = 'Copied to clipboard'

/**
 * Draws a copy button for the sender's address inside the design system host.
 * @returns The button named Copy.
 */
function renderCopyButton(): HTMLElement {
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<CopyButton text={SENDER_ADDRESS} />
		</AdminRoot>,
	)
	return screen.getByRole('button', { name: 'Copy' })
}

/**
 * Takes the Clipboard API away from the page until the test ends, as on plain http from another host.
 */
function removeClipboardApi(): void {
	Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
	onTestFinished(() => {
		Reflect.deleteProperty(navigator, 'clipboard')
	})
}

test('draws a 32px square button around a 24px icon', () => {
	const button = renderCopyButton()

	const buttonBox = button.getBoundingClientRect()
	const iconBox = (button.querySelector('svg') as SVGElement).getBoundingClientRect()
	expect([buttonBox.width, buttonBox.height]).toEqual([32, 32])
	expect([iconBox.width, iconBox.height, iconBox.x - buttonBox.x, iconBox.y - buttonBox.y]).toEqual([24, 24, 4, 4])
})

test('shows Copy in a tooltip when the pointer rests on the button', async () => {
	const button = renderCopyButton()

	await userEvent.hover(button)

	const tooltip = await screen.findByText('Copy', {}, { timeout: 2_000 })
	expect(button.contains(tooltip)).toBe(false)
	expect(tooltip.checkVisibility()).toBe(true)
})

test('keeps the focus on the button and its name Copy after a copy', async () => {
	const button = renderCopyButton()
	const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
	onTestFinished(() => writeText.mockRestore())

	await userEvent.click(button)

	await expect.poll(() => getAnnouncement('polite').trim()).toBe(COPY_SUCCESS_MESSAGE)
	expect(writeText).toHaveBeenCalledWith(SENDER_ADDRESS)
	expect(document.activeElement).toBe(button)
	expect(screen.getByRole('button', { name: 'Copy' })).toBe(button)
})

test('puts the focus back on the button after a copy through the hidden text area', async () => {
	const button = renderCopyButton()
	removeClipboardApi()

	await userEvent.click(button)

	await expect.poll(() => getAnnouncement('polite').trim()).toBe(COPY_SUCCESS_MESSAGE)
	expect(document.querySelector('textarea')).toBeNull()
	expect(document.activeElement).toBe(button)
})
