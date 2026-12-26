// SPDX-License-Identifier: Apache-2.0

import { expect, test } from 'vitest'

import { formValue, formValues, isLocked, settingChanges } from '../src/setting-values.js'
import type { Setting } from '../src/setting-values.js'

/** The text setting of the name a contact form signs its mail with. */
const SENDER_NAME: Setting = {
	key: 'sender_name',
	type: 'text',
	label: 'Sender name',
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
	MESSAGES_PER_PAGE,
	SENDER_GETS_COPY,
	REMINDER_WAIT,
	ORDER,
	NOTIFICATION_ADDRESSES,
	REPLY_TO,
	API_KEY,
]

test('reads a count as a whole number, and an empty count as no value', () => {
	expect(formValue(MESSAGES_PER_PAGE)).toBe(20)
	expect(formValue({ ...MESSAGES_PER_PAGE, value: '' })).toBeUndefined()
})

test('reads a flag as checked only when the server sends true', () => {
	expect(formValue(SENDER_GETS_COPY)).toBe(true)
	expect(formValue({ ...SENDER_GETS_COPY, value: 'false' })).toBe(false)
	expect(formValue({ ...SENDER_GETS_COPY, value: 'TRUE' })).toBe(false)
	expect(formValue({ ...SENDER_GETS_COPY, value: undefined })).toBe(false)
})

test('reads a list as its items, each trimmed, the empty ones left out', () => {
	expect(formValue({ ...NOTIFICATION_ADDRESSES, value: ' maria.perez@example.com,, desk@example.com ,' })).toEqual([
		'maria.perez@example.com',
		'desk@example.com',
	])
	expect(formValue({ ...NOTIFICATION_ADDRESSES, value: '' })).toEqual([])
})

test('reads a text, a duration and a choice as the server writes them', () => {
	expect([SENDER_NAME, REMINDER_WAIT, ORDER].map(formValue)).toEqual(['Maria Perez', '15m', 'newest'])
})

test('reads a secret that holds a value as eight bullets, and one whose source is default as empty', () => {
	expect(formValue(API_KEY)).toBe('•'.repeat(8))
	expect(formValue({ ...API_KEY, source: 'saved' })).toBe('•'.repeat(8))
	expect(formValue({ ...API_KEY, source: 'default' })).toBe('')
})

test('sends a number, a checkbox state and a list as the text the server reads', () => {
	const values = {
		...formValues(SETTINGS),
		messages_per_page: 25,
		sender_gets_copy: false,
		notification_addresses: ['desk@example.com', 'maria.perez@example.com'],
	}

	expect(settingChanges(SETTINGS, values)).toEqual({
		messages_per_page: '25',
		sender_gets_copy: 'false',
		notification_addresses: 'desk@example.com, maria.perez@example.com',
	})
	expect(settingChanges(SETTINGS, { ...formValues(SETTINGS), messages_per_page: undefined })).toEqual({
		messages_per_page: '',
	})
})

test('sends nothing for a setting typed back to its saved value, a list included', () => {
	const notificationAddressesWithNoSpaces = {
		...NOTIFICATION_ADDRESSES,
		value: 'maria.perez@example.com,desk@example.com',
	}
	const values = {
		...formValues(SETTINGS),
		sender_name: 'Maria Perez',
		messages_per_page: 20,
		notification_addresses: ['maria.perez@example.com', 'desk@example.com'],
	}

	expect(settingChanges(SETTINGS, formValues(SETTINGS))).toEqual({})
	expect(settingChanges(SETTINGS, values)).toEqual({})
	expect(
		settingChanges([notificationAddressesWithNoSpaces], { notification_addresses: values.notification_addresses }),
	).toEqual({})
})

test('never sends a locked setting or a secret, even after an edit', () => {
	const values = { ...formValues(SETTINGS), reply_to: 'desk@example.com', api_key: '184467235' }
	const savedSecret = { ...API_KEY, source: 'saved' as const }

	expect(settingChanges(SETTINGS, values)).toEqual({})
	expect(settingChanges([savedSecret], { api_key: '184467235' })).toEqual({})
})

test('locks a setting only when its source is the environment', () => {
	const sources = ['environment', 'saved', 'default'] as const

	expect(sources.map((source) => isLocked({ ...SENDER_NAME, source }))).toEqual([true, false, false])
})
