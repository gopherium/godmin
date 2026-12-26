// SPDX-License-Identifier: Apache-2.0

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, test, vi } from 'vitest'

import { SettingsForm, canShowRejection, formValues } from '../src/settings-form.js'
import type { Setting, SettingChanges, SettingRejection, SettingsFormLabels } from '../src/settings-form.js'
import { installTestEnvironment } from '../src/testing.js'

installTestEnvironment()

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

/** The text setting of the name a contact form signs its mail with. */
const SENDER_NAME: Setting = {
	key: 'sender_name',
	type: 'text',
	label: 'Sender name',
	value: 'Maria Perez',
	source: 'saved',
	env: 'CONTACT_FORM_SENDER_NAME',
}

/** The text setting of the phone number a contact form shows. */
const PHONE_NUMBER: Setting = {
	key: 'phone_number',
	type: 'text',
	label: 'Phone shown on the form',
	value: '184467235',
	source: 'saved',
	env: 'CONTACT_FORM_PHONE_NUMBER',
}

/** The count setting of the messages a page lists, from 1 to 50. */
const MESSAGES_PER_PAGE: Setting = {
	key: 'messages_per_page',
	type: 'count',
	label: 'Messages per page',
	min: 1,
	max: 50,
	value: '20',
	source: 'default',
	env: 'CONTACT_FORM_MESSAGES_PER_PAGE',
}

/** The flag setting that sends the sender a copy. */
const SENDER_GETS_COPY: Setting = {
	key: 'sender_gets_copy',
	type: 'flag',
	label: 'Send a copy to the sender',
	value: 'true',
	source: 'saved',
	env: 'CONTACT_FORM_SENDER_GETS_COPY',
}

/** The duration setting of the wait before a reminder. */
const REMINDER_WAIT: Setting = {
	key: 'reminder_wait',
	type: 'duration',
	label: 'Wait before a reminder',
	value: '15m',
	source: 'default',
	env: 'CONTACT_FORM_REMINDER_WAIT',
}

/** The choice setting of the order messages show in. */
const ORDER: Setting = {
	key: 'order',
	type: 'choice',
	label: 'Order',
	options: ['newest', 'oldest'],
	value: 'newest',
	source: 'default',
	env: 'CONTACT_FORM_ORDER',
}

/** The list setting of the addresses a new message notifies. */
const NOTIFICATION_ADDRESSES: Setting = {
	key: 'notification_addresses',
	type: 'lines',
	label: 'Notify these addresses',
	value: 'maria.perez@example.com, desk@example.com',
	source: 'saved',
	env: 'CONTACT_FORM_NOTIFICATION_ADDRESSES',
}

/** The text setting of the reply-to address, which the server's environment sets. */
const REPLY_TO: Setting = {
	key: 'reply_to',
	type: 'text',
	label: 'Reply-to address',
	value: 'reply@example.com',
	source: 'environment',
	env: 'CONTACT_FORM_REPLY_TO',
}

/** The secret setting of the key the form sends its mail with, set in the server's environment. */
const API_KEY: Setting = {
	key: 'api_key',
	type: 'secret',
	label: 'API key',
	source: 'environment',
	env: 'CONTACT_FORM_API_KEY',
}

/** Every setting of the sample contact form, in the order the server sends them. */
const SETTINGS = [
	SENDER_NAME,
	PHONE_NUMBER,
	MESSAGES_PER_PAGE,
	SENDER_GETS_COPY,
	REMINDER_WAIT,
	ORDER,
	NOTIFICATION_ADDRESSES,
	REPLY_TO,
	API_KEY,
]

/** The server's rejection of the phone number. */
const PHONE_NUMBER_REJECTION: SettingRejection = {
	key: 'phone_number',
	message: 'Enter a phone number of nine digits.',
}

/** The props of the sample settings page around the form. */
interface SettingsPageProps {
	/** Whether a save runs. */
	isSaving?: boolean
	/** The server's rejection of one setting. */
	rejection?: SettingRejection
	/** Takes the changes a submit hands over. */
	onSave?: (changes: SettingChanges) => void
}

/** Renders the form of every sample setting with a Save outside it, holding the values as a settings page does. */
function SettingsPage({ isSaving = false, rejection, onSave = () => undefined }: SettingsPageProps) {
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
				isSaving={isSaving}
				onSave={onSave}
				rejection={rejection}
				labels={LABELS}
			/>
		</>
	)
}

/** Returns the words that describe a control, read from the elements its aria-describedby names. */
function descriptionOf(control: HTMLElement): string {
	const ids = (control.getAttribute('aria-describedby') ?? '').split(' ')
	return ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' ')
}

/** Returns the box of the phone number setting. */
function phoneNumberBox(): HTMLInputElement {
	return screen.getByRole('textbox', { name: /^Phone shown on the form/ })
}

/** Returns the Save outside the form. */
function saveButton(): HTMLElement {
	return screen.getByRole('button', { name: 'Save changes' })
}

test('draws the settings in the order they come', () => {
	const unsortedSettings = [ORDER, PHONE_NUMBER, SENDER_GETS_COPY, SENDER_NAME]
	render(
		<SettingsForm
			id={FORM_ID}
			settings={unsortedSettings}
			values={formValues(unsortedSettings)}
			onChange={() => undefined}
			isSaving={false}
			onSave={() => undefined}
			labels={LABELS}
		/>,
	)
	const pageText = document.body.textContent ?? ''
	const labelPlaces = unsortedSettings.map((setting) => pageText.indexOf(setting.label ?? setting.key))

	expect(labelPlaces).not.toContain(-1)
	expect(labelPlaces).toEqual([...labelPlaces].sort((first, second) => first - second))
})

test('hands `onSave` only the changed settings as text on a submit', async () => {
	const user = userEvent.setup()
	const onSave = vi.fn()
	render(<SettingsPage onSave={onSave} />)

	await user.type(phoneNumberBox(), '0')
	await user.click(screen.getByRole('checkbox', { name: /^Send a copy to the sender/ }))
	await user.selectOptions(screen.getByRole('combobox', { name: /^Order/ }), 'oldest')
	await user.click(saveButton())

	expect(onSave.mock.calls).toEqual([[{ phone_number:'1844672350', sender_gets_copy: 'false', order: 'oldest' }]])
})

test('hands onChange only the edits DataForm sends', async () => {
	const user = userEvent.setup()
	const onChange = vi.fn()
	render(
		<SettingsForm
			id={FORM_ID}
			settings={SETTINGS}
			values={formValues(SETTINGS)}
			onChange={onChange}
			isSaving={false}
			onSave={() => undefined}
			labels={LABELS}
		/>,
	)

	await user.type(phoneNumberBox(), '0')

	expect(onChange.mock.calls).toEqual([[{ phone_number:'1844672350' }]])
})

test('hands `onSave` nothing on a submit with no change, or while a save runs', async () => {
	const user = userEvent.setup()
	const onSave = vi.fn()
	const { rerender } = render(<SettingsPage onSave={onSave} />)

	await user.click(saveButton())
	rerender(<SettingsPage onSave={onSave} isSaving />)
	await user.type(phoneNumberBox(), '0')
	await user.click(saveButton())

	expect(onSave).not.toHaveBeenCalled()
})

test('holds an emptied duration back, shows the browser\'s message under it and moves the focus there', async () => {
	const user = userEvent.setup()
	const onSave = vi.fn()
	render(<SettingsPage onSave={onSave} />)
	const durationBox: HTMLInputElement = screen.getByRole('textbox', { name: /^Wait before a reminder/ })

	await user.clear(durationBox)
	await user.click(saveButton())

	expect(onSave).not.toHaveBeenCalled()
	expect(document.activeElement).toBe(durationBox)
	expect(durationBox.validationMessage).not.toBe('')
	expect(descriptionOf(durationBox)).toContain(durationBox.validationMessage)
})

test('shows a rejection under its setting and moves the focus there', () => {
	const { rerender } = render(<SettingsPage />)

	rerender(<SettingsPage rejection={PHONE_NUMBER_REJECTION} />)

	expect(document.activeElement).toBe(phoneNumberBox())
	expect(phoneNumberBox().validationMessage).toBe(PHONE_NUMBER_REJECTION.message)
	expect(descriptionOf(phoneNumberBox())).toContain(PHONE_NUMBER_REJECTION.message)
})

test('drops the rejection once its setting\'s value changes', async () => {
	const user = userEvent.setup()
	const { rerender } = render(<SettingsPage />)
	rerender(<SettingsPage rejection={PHONE_NUMBER_REJECTION} />)

	await user.type(phoneNumberBox(), '0')

	expect(phoneNumberBox().validity.valid).toBe(true)
	expect(screen.queryByText(PHONE_NUMBER_REJECTION.message)).toBeNull()
})

test('shows a new rejection of the same setting again', async () => {
	const user = userEvent.setup()
	const { rerender } = render(<SettingsPage />)
	rerender(<SettingsPage rejection={PHONE_NUMBER_REJECTION} />)
	await user.type(phoneNumberBox(), '0')
	await user.click(screen.getByRole('textbox', { name: /^Sender name/ }))

	rerender(<SettingsPage rejection={{ ...PHONE_NUMBER_REJECTION }} />)

	expect(document.activeElement).toBe(phoneNumberBox())
	expect(phoneNumberBox().validationMessage).toBe(PHONE_NUMBER_REJECTION.message)
	expect(descriptionOf(phoneNumberBox())).toContain(PHONE_NUMBER_REJECTION.message)
})

test('shows a rejection of the text a submit sent while its setting holds that text', async () => {
	const user = userEvent.setup()
	const { rerender } = render(<SettingsPage />)
	await user.type(phoneNumberBox(), '0')
	await user.click(saveButton())

	rerender(<SettingsPage rejection={PHONE_NUMBER_REJECTION} />)

	expect(phoneNumberBox().validationMessage).toBe(PHONE_NUMBER_REJECTION.message)
	expect(descriptionOf(phoneNumberBox())).toContain(PHONE_NUMBER_REJECTION.message)
})

test('shows no rejection of a setting edited while its save ran and lets the next submit through', async () => {
	const user = userEvent.setup()
	const onSave = vi.fn()
	const { rerender } = render(<SettingsPage onSave={onSave} />)
	await user.type(phoneNumberBox(), '0')
	await user.click(saveButton())
	rerender(<SettingsPage onSave={onSave} isSaving />)
	await user.type(phoneNumberBox(), '{Backspace}')

	rerender(<SettingsPage onSave={onSave} rejection={PHONE_NUMBER_REJECTION} />)

	expect(phoneNumberBox().value).toBe('184467235')
	expect(phoneNumberBox().validationMessage).toBe('')
	expect(screen.queryByText(PHONE_NUMBER_REJECTION.message)).toBeNull()
	await user.click(screen.getByRole('checkbox', { name: /^Send a copy to the sender/ }))
	await user.click(saveButton())
	expect(onSave.mock.calls).toEqual([[{ phone_number:'1844672350' }], [{ sender_gets_copy: 'false' }]])
})

test('keeps every field editable while a save runs', async () => {
	const user = userEvent.setup()
	render(<SettingsPage isSaving />)
	const controls = [
		screen.getByRole('textbox', { name: /^Sender name/ }),
		phoneNumberBox(),
		screen.getByRole('spinbutton', { name: /^Messages per page/ }),
		screen.getByRole('checkbox', { name: /^Send a copy to the sender/ }),
		screen.getByRole('textbox', { name: /^Wait before a reminder/ }),
		screen.getByRole('combobox', { name: /^Order/ }),
		screen.getByRole('combobox', { name: /^Notify these addresses/ }),
	] as HTMLInputElement[]

	expect(controls.filter((control) => control.disabled || control.readOnly)).toEqual([])
	await user.type(phoneNumberBox(), '0')
	expect(phoneNumberBox().value).toBe('1844672350')
})

test('can show a rejection only for a setting the reader may change', () => {
	const keys = ['phone_number', 'reply_to', 'api_key', 'website']

	expect(keys.map((key) => canShowRejection(SETTINGS, key))).toEqual([true, false, false, false])
})
