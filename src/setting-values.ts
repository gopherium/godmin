// SPDX-License-Identifier: Apache-2.0

/** The seven kinds of setting a server describes. */
export type SettingType = 'text' | 'count' | 'flag' | 'duration' | 'choice' | 'lines' | 'secret'

/** Where the value in effect came from. */
export type SettingSource = 'environment' | 'saved' | 'default'

/** One setting as the server describes it, in the JSON names of a settings answer. */
export interface Setting {
	/** The name the server knows the setting by. */
	key: string
	/** The kind of setting, which picks its DataForm field type. */
	type: SettingType
	/** The label over the control, the key when left out. */
	label?: string
	/** The help under the control. */
	help?: string
	/** The least whole number a count takes. */
	min?: number
	/** The greatest whole number a count takes. */
	max?: number
	/** The values a choice offers, each shown as written. */
	options?: readonly string[]
	/** The value in effect as text, none for a secret. */
	value?: string
	/** Where the value in effect came from, the environment locking the setting. */
	source: SettingSource
	/** The name of the environment variable that sets it. */
	env: string
}

/** The value DataForm holds for one setting: a text, a whole number, a checkbox state or a list. */
export type SettingValue = string | number | boolean | readonly string[] | undefined

/** The value DataForm holds for each setting, by key. */
export type SettingValues = Readonly<Record<string, SettingValue>>

/** The text a save sends for each changed setting, by key. */
export type SettingChanges = Readonly<Record<string, string>>

/** The text a secret that holds a value shows, the eight bullets DataForm shows for a password. */
export const SECRET_BULLETS = '••••••••'

/**
 * Tells whether the server's environment sets the setting.
 * @param setting - The setting.
 * @returns True when its value comes from the environment.
 */
export function isLocked(setting: Setting): boolean {
	return setting.source === 'environment'
}

/**
 * Tells whether a secret holds a value.
 * @param setting - The secret setting.
 * @returns True when its source is not the default.
 */
export function hasSecretValue(setting: Setting): boolean {
	return setting.source !== 'default'
}

/**
 * Tells whether the reader may change the setting here.
 * @param setting - The setting.
 * @returns True for a setting that is neither a secret nor locked.
 */
export function isEditable(setting: Setting): boolean {
	return setting.type !== 'secret' && !isLocked(setting)
}

/**
 * Returns the items of a comma list, each trimmed, the empty ones left out.
 * @param text - The comma list.
 * @returns The items, in the order they come.
 */
function listItemsOf(text: string): string[] {
	return text
		.split(',')
		.map((item) => item.trim())
		.filter((item) => item !== '')
}

/**
 * Returns the value DataForm holds for a setting, read from the text the server sends.
 * @param setting - The setting.
 * @returns A count's number, a flag's checkbox state, a list's items, a secret's bullets or empty text, else the text.
 */
export function formValue(setting: Setting): SettingValue {
	const text = setting.value ?? ''
	switch (setting.type) {
		case 'count':
			return text === '' ? undefined : Number(text)
		case 'flag':
			return text === 'true'
		case 'lines':
			return listItemsOf(text)
		case 'secret':
			return hasSecretValue(setting) ? SECRET_BULLETS : ''
		default:
			return text
	}
}

/**
 * Returns the value DataForm holds for each setting, by key, the values a settings form starts from.
 * @param settings - The settings the server sends.
 * @returns The value of each setting, by key.
 */
export function formValues(settings: readonly Setting[]): SettingValues {
	return Object.fromEntries(settings.map((setting) => [setting.key, formValue(setting)]))
}

/**
 * Returns the text a save sends for a value DataForm holds.
 * @param value - The value DataForm holds.
 * @returns The items of a list joined with a comma and a space, no value as empty, else the value as text.
 */
export function textToSend(value: SettingValue): string {
	if (Array.isArray(value)) {
		return value.join(', ')
	}
	return value === undefined ? '' : String(value)
}

/**
 * Returns the text a save sends for each setting the reader may change and did change, by key.
 * @param settings - The settings the server sends.
 * @param values - The value DataForm holds for each setting, by key.
 * @returns The text to send for each changed setting, by key.
 */
export function settingChanges(settings: readonly Setting[], values: SettingValues): SettingChanges {
	const settingsToSend = settings
		.filter(isEditable)
		.filter((setting) => textToSend(values[setting.key]) !== textToSend(formValue(setting)))
	return Object.fromEntries(settingsToSend.map((setting) => [setting.key, textToSend(values[setting.key])]))
}
