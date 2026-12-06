// SPDX-License-Identifier: Apache-2.0

import type { Meta, StoryObj } from '@storybook/react-vite'
import { Link, Stack } from '@wordpress/ui'
import { expect, spyOn, waitFor, within } from 'storybook/test'

import { CopyButton } from '../src/copy-button.js'
import { Page } from '../src/page.js'
import { Admin } from './frames.js'
import { meets, middleDown } from './measure.js'

/** The address the button copies, as a mail card shows its sender. */
const SENDER_ADDRESS = 'sender@example.com'

/** Renders a message page whose sender's address shows as a mail link with a copy button beside it. */
function SenderAddressPage() {
	return (
		<Admin>
			<Page title="Message">
				<Stack direction="row" gap="sm" align="center">
					<Link href={`mailto:${SENDER_ADDRESS}`}>{SENDER_ADDRESS}</Link>
					<CopyButton text={SENDER_ADDRESS} />
				</Stack>
			</Page>
		</Admin>
	)
}

/** Returns the copy button of the story. */
function copyButtonIn(canvasElement: HTMLElement): HTMLElement {
	return within(canvasElement).getByRole('button', { name: 'Copy' })
}

/** Returns the path data of every path inside an element, joined in source order. */
function pathDataOf(element: Element): string {
	return [...element.querySelectorAll('path')].map((path) => path.getAttribute('d') ?? '').join(' ')
}

/** Returns what the polite live region says now, without the mark a repeated line carries. */
function politeAnnouncement(): string {
	return document.getElementById('a11y-speak-polite')?.textContent?.trim() ?? ''
}

/** Makes the clipboard take every text until the story ends. */
function acceptClipboardWrites() {
	const writeText = spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
	return () => writeText.mockRestore()
}

/** Makes the clipboard reject every text until the story ends. */
function rejectClipboardWrites() {
	const writeText = spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('The clipboard rejected it'))
	return () => writeText.mockRestore()
}

/** Presses the copy button, then waits until its icon changes and a screen reader hears the given message. */
async function pressCopyButton(canvasElement: HTMLElement, spokenMessage: string): Promise<HTMLElement> {
	const button = copyButtonIn(canvasElement)
	const pathBeforePress = pathDataOf(button)
	button.click()
	await waitFor(() => expect(politeAnnouncement()).toBe(spokenMessage))
	await waitFor(() => expect(pathDataOf(button)).not.toBe(pathBeforePress))
	return button
}

const meta = {
	title: 'Components/Copy button',
	id: 'components-copy-button',
	component: SenderAddressPage,
	parameters: { layout: 'fullscreen', argos: { fitToContent: false } },
} satisfies Meta<typeof SenderAddressPage>

export default meta

type Story = StoryObj<typeof meta>

export const BesideAnAddress: Story = {
	name: 'Beside an address',
	play: async ({ canvasElement }) => {
		const linkBox = within(canvasElement).getByRole('link', { name: SENDER_ADDRESS }).getBoundingClientRect()
		const buttonBox = copyButtonIn(canvasElement).getBoundingClientRect()
		await meets(middleDown(buttonBox), middleDown(linkBox), 'down the line of the address')
		await expect(buttonBox.left).toBeGreaterThan(linkBox.right)
	},
}

export const AfterACopy: Story = {
	name: 'After a copy',
	beforeEach: acceptClipboardWrites,
	play: async ({ canvasElement }) => {
		const button = await pressCopyButton(canvasElement, 'Copied to clipboard')
		await expect(button).toHaveFocus()
		await expect(button).toHaveAccessibleName('Copy')
	},
}

export const AfterAFailedCopy: Story = {
	name: 'After a failed copy',
	beforeEach: rejectClipboardWrites,
	play: async ({ canvasElement }) => {
		const button = await pressCopyButton(canvasElement, "Couldn't copy to clipboard.")
		await expect(button).toHaveAccessibleName('Copy')
	},
}
