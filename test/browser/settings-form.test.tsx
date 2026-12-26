// SPDX-License-Identifier: Apache-2.0

import '@wordpress/components/build-style/style.css'
import '@wordpress/dataviews/build-style/style.css'

import { render, screen } from '@testing-library/react'
import { useState } from 'react'
import { expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'

import { SettingsForm, formValues } from '../../src/settings-form.js'
import type { Setting, SettingChanges, SettingRejection, SettingsFormLabels } from '../../src/settings-form.js'

/** The id of the form element, which the Save outside it names. */
const FORM_ID = 'contact-form-settings'

/** The words the form shows that the settings do not give, as an app hands them in. */
const LABELS: SettingsFormLabels = {
	environmentLockHelp: (env) => `Your server sets this with ${env}, so it cannot be changed here.`,
	secretInEnvironmentHelp: (env) => `Your server sets this secret with ${env}. Its value never shows here.`,
	emptySecretHelp: (env) => `Ask whoever looks after your site to set ${env} on the server.`,
	emptySecretPlaceholder: 'Not set',
	durationHint: 'Write a number and a unit, such as 30s, 15m or 2h.',
}

/** Every setting of the sample contact form, one of each type, a locked one and a secret, as the server sends them. */
const SETTINGS: Setting[] = [
	{
		key: 'phone_number',
		type: 'text',
		label: 'Phone shown on the form',
		value: '184467235',
		source: 'saved',
		env: 'CONTACT_FORM_PHONE_NUMBER',
	},
	{
		key: 'messages_per_page',
		type: 'count',
		label: 'Messages per page',
		min: 1,
		max: 50,
		value: '20',
		source: 'default',
		env: 'CONTACT_FORM_MESSAGES_PER_PAGE',
	},
	{
		key: 'sender_gets_copy',
		type: 'flag',
		label: 'Send a copy to the sender',
		value: 'true',
		source: 'saved',
		env: 'CONTACT_FORM_SENDER_GETS_COPY',
	},
	{
		key: 'reminder_wait',
		type: 'duration',
		label: 'Wait before a reminder',
		value: '15m',
		source: 'default',
		env: 'CONTACT_FORM_REMINDER_WAIT',
	},
	{
		key: 'order',
		type: 'choice',
		label: 'Order',
		options: ['newest', 'oldest'],
		value: 'newest',
		source: 'default',
		env: 'CONTACT_FORM_ORDER',
	},
	{
		key: 'notification_addresses',
		type: 'lines',
		label: 'Notify these addresses',
		value: 'maria.perez@example.com, desk@example.com',
		source: 'saved',
		env: 'CONTACT_FORM_NOTIFICATION_ADDRESSES',
	},
	{
		key: 'reply_to',
		type: 'text',
		label: 'Reply-to address',
		value: 'reply@example.com',
		source: 'environment',
		env: 'CONTACT_FORM_REPLY_TO',
	},
	{ key: 'api_key', type: 'secret', label: 'API key', source: 'environment', env: 'CONTACT_FORM_API_KEY' },
]

/** The server's message about any setting a test rejects. */
const REJECTION_MESSAGE = 'The server rejects this value.'

/** The props of the sample settings page around the form. */
interface SettingsPageProps {
	/** The server's rejection of one setting. */
	rejection?: SettingRejection
	/** Takes the changes a submit hands over. */
	onSave?: (changes: SettingChanges) => void
}

/** Renders the form of every sample setting with a Save outside it, holding the values as a settings page does. */
function SettingsPage({ rejection, onSave = () => undefined }: SettingsPageProps) {
	const [values, setValues] = useState(() => formValues(SETTINGS))
	return (
		<>
			<button type="submit" form={FORM_ID}>
				Save changes
			</button>
			<SettingsForm
				id={FORM_ID}
				settings={SETTINGS}
				values={values}
				onChange={(edits) => setValues((current) => ({ ...current, ...edits }))}
				isSaving={false}
				onSave={onSave}
				rejection={rejection}
				labels={LABELS}
			/>
		</>
	)
}

/** Returns the words that describe a control, read from every element its aria-describedby names. */
function descriptionOf(control: Element): string {
	return (control.getAttribute('aria-describedby') ?? '')
		.split(' ')
		.filter((id) => id !== '')
		.map((id) => document.getElementById(id)?.textContent ?? '')
		.join(' ')
}

/** Returns the Save outside the form. */
function saveButton(): HTMLElement {
	return screen.getByRole('button', { name: 'Save changes' })
}

/** Returns the box of the duration setting. */
function durationBox(): HTMLInputElement {
	return screen.getByRole('textbox', { name: /^Wait before a reminder/ })
}

/** Returns the number box of the count setting. */
function countBox(): HTMLInputElement {
	return screen.getByRole('spinbutton', { name: /^Messages per page/ })
}

/** The visible control of each setting type a rejection of its key moves the focus to. */
const REJECTED_SETTING_CONTROLS: [type: string, key: string, control: () => HTMLElement][] = [
	['text', 'phone_number', () => screen.getByRole('textbox', { name: /^Phone shown on the form/ })],
	['count', 'messages_per_page', countBox],
	['flag', 'sender_gets_copy', () => screen.getByRole('checkbox', { name: /^Send a copy to the sender/ })],
	['choice', 'order', () => screen.getByRole('combobox', { name: /^Order/ })],
	['lines', 'notification_addresses', () => screen.getByRole('combobox', { name: /^Notify these addresses/ })],
]

test.each(REJECTED_SETTING_CONTROLS)(
	'moves the focus to the control of a rejected %s setting and describes it by the message',
	async (_type, key, control) => {
		const { rerender } = render(<SettingsPage />)

		rerender(<SettingsPage rejection={{ key, message: REJECTION_MESSAGE }} />)

		await expect.poll(() => document.activeElement).toBe(control())
		await expect.poll(() => descriptionOf(control())).toContain(REJECTION_MESSAGE)
		expect(control().checkVisibility()).toBe(true)
	},
)

test('shows nothing under an emptied duration the reader leaves, and its message once Save is pressed', async () => {
	render(<SettingsPage />)

	await userEvent.clear(durationBox())
	await userEvent.tab()
	await new Promise((done) => requestAnimationFrame(done))
	await new Promise((done) => requestAnimationFrame(done))

	expect(document.activeElement).not.toBe(durationBox())
	expect(durationBox().validationMessage).not.toBe('')
	expect(descriptionOf(durationBox())).not.toContain(durationBox().validationMessage)

	await userEvent.click(saveButton())

	await expect.poll(() => descriptionOf(durationBox())).toContain(durationBox().validationMessage)
})

test('shows the message under a duration the reader leaves filled, comes back to and empties', async () => {
	render(<SettingsPage />)

	await userEvent.click(durationBox())
	await userEvent.tab()
	await userEvent.clear(durationBox())
	await userEvent.tab()

	expect(document.activeElement).not.toBe(durationBox())
	expect(durationBox().validationMessage).not.toBe('')
	await expect.poll(() => descriptionOf(durationBox())).toContain(durationBox().validationMessage)
})

test('moves the focus to an emptied duration when Save is pressed, shows why and sends nothing', async () => {
	const onSave = vi.fn()
	render(<SettingsPage onSave={onSave} />)

	await userEvent.clear(durationBox())
	await userEvent.click(saveButton())

	await expect.poll(() => document.activeElement).toBe(durationBox())
	expect(durationBox().validationMessage).not.toBe('')
	await expect.poll(() => descriptionOf(durationBox())).toContain(durationBox().validationMessage)
	expect(onSave).not.toHaveBeenCalled()
})

test('reads a count typed below its least as its least once Save is pressed, and sends the least', async () => {
	const onSave = vi.fn()
	render(<SettingsPage onSave={onSave} />)

	await userEvent.fill(countBox(), '0')
	await userEvent.click(saveButton())

	await expect.poll(() => onSave.mock.calls).toEqual([[{ messages_per_page: '1' }]])
	expect(countBox().value).toBe('1')
})
