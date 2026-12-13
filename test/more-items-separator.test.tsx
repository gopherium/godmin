// SPDX-License-Identifier: Apache-2.0

import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'

import { MoreItemsSeparator } from '../src/index.js'
import { buttonClasses, installTestEnvironment, renderAdmin } from '../src/testing.js'

installTestEnvironment()

/** The label the button shows in every test. */
const BUTTON_LABEL = '2 older messages'

/**
 * Renders a separator with the test label and returns its button.
 * @param onClick - What a click on the button runs, a spy when left out.
 * @returns The button of the separator.
 */
function renderSeparator(onClick = vi.fn()): HTMLElement {
	renderAdmin(<MoreItemsSeparator onClick={onClick}>{BUTTON_LABEL}</MoreItemsSeparator>)
	return screen.getByRole('button', { name: BUTTON_LABEL })
}

test('renders a button with the label it is given', () => {
	expect(renderSeparator().textContent).toBe(BUTTON_LABEL)
})

test('calls the click handler once on a click, handing it the click event', async () => {
	const onClick = vi.fn()
	await userEvent.setup().click(renderSeparator(onClick))

	expect(onClick).toHaveBeenCalledTimes(1)
	expect(onClick.mock.calls[0][0].type).toBe('click')
})

test('reaches the button with Tab and presses it with Enter and with Space', async () => {
	const user = userEvent.setup()
	const onClick = vi.fn()
	const button = renderSeparator(onClick)

	await user.tab()
	expect(document.activeElement).toBe(button)
	await user.keyboard('{Enter}')
	await user.keyboard(' ')
	expect(onClick).toHaveBeenCalledTimes(2)
})

test('draws the button as a compact minimal button in the brand tone of the design system', () => {
	expect([...renderSeparator().classList]).toEqual(buttonClasses('minimal', 'compact', 'brand'))
})

test('sets the button in a row centred down and spread between its ends, as WordPress does', () => {
	const row = renderSeparator().parentElement as HTMLElement

	expect(row.classList).toContain('godmin-more-items-separator')
	expect(row.style.flexDirection).toBe('row')
	expect(row.style.alignItems).toBe('center')
	expect(row.style.justifyContent).toBe('space-between')
})

test('holds nothing but the button, so a screen reader meets only its label', () => {
	const row = renderSeparator().parentElement as HTMLElement

	expect(row.children).toHaveLength(1)
	expect(row.getAttribute('role')).toBeNull()
})
