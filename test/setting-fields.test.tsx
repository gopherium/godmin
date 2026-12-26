// SPDX-License-Identifier: Apache-2.0

import { render, screen, within } from '@testing-library/react'
import { DataForm } from '@wordpress/dataviews'
import type { Form } from '@wordpress/dataviews'
import { expect, test } from 'vitest'

import { settingFields } from '../src/setting-fields.js'
import type { SettingsFormLabels } from '../src/setting-fields.js'
import { formValues } from '../src/setting-values.js'
import type { Setting } from '../src/setting-values.js'
import { installTestEnvironment } from '../src/testing.js'

installTestEnvironment()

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
	help: 'The name your mail is signed with.',
	value: 'Maria Perez',
	source: 'saved',
	env: 'CONTACT_FORM_SENDER_NAME',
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
	help: 'How long a message waits before a reminder goes.',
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
	help: 'The address a reply goes to.',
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

/** The choice setting of the country a form starts on, ten country codes. */
const COUNTRY: Setting = {
	key: 'country',
	type: 'choice',
	label: 'Country',
	options: ['AR', 'BR', 'CA', 'DE', 'ES', 'FR', 'IT', 'MX', 'PT', 'US'],
	value: 'ES',
	source: 'default',
	env: 'CONTACT_FORM_COUNTRY',
}

/** Every setting of the sample contact form, in the order the server sends them. */
const SETTINGS = [
	SENDER_NAME,
	MESSAGES_PER_PAGE,
	SENDER_GETS_COPY,
	REMINDER_WAIT,
	ORDER,
	NOTIFICATION_ADDRESSES,
	REPLY_TO,
	API_KEY,
]

/**
 * Renders the settings through DataForm as it ships, with the fields settingFields gives.
 * @param settings - The settings to draw.
 */
function renderSettings(settings: readonly Setting[]) {
	const form: Form = { layout: { type: 'regular' }, fields: settings.map((setting) => setting.key) }
	render(
		<DataForm
			data={formValues(settings)}
			fields={settingFields(settings, LABELS)}
			form={form}
			onChange={() => undefined}
		/>,
	)
}

test('gives each setting type the DataForm field type whose own control draws it, and no field an `Edit`', () => {
	const fields = settingFields(SETTINGS, LABELS)

	expect(fields.map((field) => [field.id, field.type])).toEqual([
		['sender_name', 'text'],
		['messages_per_page', 'integer'],
		['sender_gets_copy', 'boolean'],
		['reminder_wait', 'text'],
		['order', 'text'],
		['notification_addresses', 'array'],
		['reply_to', 'text'],
		['api_key', 'password'],
	])
	expect(fields.filter((field) => field.Edit !== undefined || field.render !== undefined)).toEqual([])
	expect(fields.filter((field) => field.readOnly !== undefined)).toEqual([])
	expect(fields[4].elements).toEqual([
		{ value: 'newest', label: 'newest' },
		{ value: 'oldest', label: 'oldest' },
	])
	expect(settingFields([{ ...ORDER, options: undefined }], LABELS)[0].elements).toEqual([])
})

test('requires an editable count and duration, and a locked one not', () => {
	const lockedCount = { ...MESSAGES_PER_PAGE, source: 'environment' as const }
	const lockedDuration = { ...REMINDER_WAIT, source: 'environment' as const }
	const fields = settingFields([MESSAGES_PER_PAGE, REMINDER_WAIT, lockedCount, lockedDuration, SENDER_NAME], LABELS)

	expect(fields.map((field) => field.isValid?.required)).toEqual([true, true, false, false, undefined])
	expect(fields[0].isValid).toEqual({ required: true, min: 1, max: 50 })
})

test(
	'draws each type with DataForm\'s own control: a text box, a number box with the bounds and step 1, a checkbox, ' +
		'a select of the options as written, a token field and a password box with a Show password button',
	() => {
		renderSettings([
			SENDER_NAME,
			MESSAGES_PER_PAGE,
			SENDER_GETS_COPY,
			ORDER,
			NOTIFICATION_ADDRESSES,
			{ ...API_KEY, source: 'saved' },
		])
		const countBox = screen.getByRole('spinbutton', { name: /^Messages per page/ })
		const orderSelect = screen.getByRole('combobox', { name: /^Order/ })
		const notificationAddressesInput = screen.getByRole('combobox', { name: /^Notify these addresses/ })
		const countBoxAttributes = ['min', 'max', 'step'].map((name) => countBox.getAttribute(name))

		expect(screen.getByRole('textbox', { name: /^Sender name/ })).toHaveProperty('value', 'Maria Perez')
		expect(countBoxAttributes).toEqual(['1', '50', '1'])
		expect(countBox).toHaveProperty('value', '20')
		expect(screen.getByRole('checkbox', { name: /^Send a copy to the sender/ })).toHaveProperty('checked', true)
		expect(orderSelect.tagName).toBe('SELECT')
		expect(within(orderSelect).getAllByRole('option').map((option) => option.textContent)).toEqual(['newest', 'oldest'])
		expect(notificationAddressesInput.getAttribute('aria-autocomplete')).toBe('list')
		expect(screen.getAllByText(/@example\.com$/).map((token) => token.textContent)).toEqual([
			'maria.perez@example.com',
			'desk@example.com',
		])
		expect(screen.getAllByRole('button', { name: 'Remove item' })).toHaveLength(2)
		expect(document.querySelector('input[type="password"]')).not.toBeNull()
		expect(screen.getByRole('button', { name: 'Show password' })).toBeDefined()
	},
)

test('draws a choice of ten options as DataForm\'s combobox', () => {
	renderSettings([COUNTRY])
	const countryInput = screen.getByRole('combobox', { name: /^Country/ })

	expect(countryInput.tagName).toBe('INPUT')
	expect(countryInput).toHaveProperty('value', 'ES')
})

test('writes a duration\'s help then the hint as its description', () => {
	const durationWithNoHelp = { ...REMINDER_WAIT, help: undefined }
	const durationWithEmptyHelp = { ...REMINDER_WAIT, help: '' }
	const fields = settingFields([REMINDER_WAIT, durationWithNoHelp, durationWithEmptyHelp], LABELS)

	expect(fields.map((field) => field.description)).toEqual([
		'How long a message waits before a reminder goes. Write a number and a unit, such as 30s, 15m or 2h.',
		'Write a number and a unit, such as 30s, 15m or 2h.',
		'Write a number and a unit, such as 30s, 15m or 2h.',
	])
	renderSettings([REMINDER_WAIT])
	const reminderWaitBox = screen.getByRole('textbox', { name: /^Wait before a reminder/ })

	expect(reminderWaitBox.getAttribute('aria-describedby')).not.toBeNull()
	expect(screen.getByText(/^How long a message waits before a reminder goes\. Write a number/)).toBeDefined()
})

test('turns a locked setting off and puts the lock note in place of its help', () => {
	renderSettings([REPLY_TO, SENDER_NAME])

	expect(screen.getByRole('textbox', { name: /^Reply-to address/ })).toHaveProperty('disabled', true)
	expect(screen.getByRole('textbox', { name: /^Sender name/ })).toHaveProperty('disabled', false)
	expect(screen.getByText(LABELS.environmentLockHelp('CONTACT_FORM_REPLY_TO'))).toBeDefined()
	expect(screen.queryByText('The address a reply goes to.')).toBeNull()
	expect(screen.getByText('The name your mail is signed with.')).toBeDefined()
})

test('turns a secret off and gives it the secret note and the bullets, or the empty note and the placeholder', () => {
	const emptySecret = {
		...API_KEY,
		key: 'webhook_secret',
		label: 'Webhook secret',
		env: 'CONTACT_FORM_WEBHOOK_SECRET',
		source: 'default' as const,
	}
	renderSettings([API_KEY, emptySecret])
	const passwordBoxes = [...document.querySelectorAll('input[type="password"]')] as HTMLInputElement[]
	const [secretWithValueBox, secretWithNoValueBox] = passwordBoxes

	expect([secretWithValueBox.disabled, secretWithValueBox.value]).toEqual([true, '•'.repeat(8)])
	expect([secretWithNoValueBox.disabled, secretWithNoValueBox.value]).toEqual([true, ''])
	expect(passwordBoxes.map((box) => box.placeholder)).toEqual(['Not set', 'Not set'])
	expect(screen.getByText(LABELS.secretInEnvironmentHelp('CONTACT_FORM_API_KEY'))).toBeDefined()
	expect(screen.getByText(LABELS.emptySecretHelp('CONTACT_FORM_WEBHOOK_SECRET'))).toBeDefined()
})

test('shows the key of a setting with no label', () => {
	renderSettings([{ ...SENDER_NAME, key: 'phone_number', label: undefined, help: undefined, value: '184467235' }])

	expect(screen.getByRole('textbox', { name: /^phone_number/ })).toHaveProperty('value', '184467235')
})
