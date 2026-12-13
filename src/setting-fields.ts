// SPDX-License-Identifier: Apache-2.0

import type { Field } from '@wordpress/dataviews'

import { hasSecretValue, isEditable, isLocked } from './setting-values.js'
import type { Setting, SettingValues } from './setting-values.js'

/** Every word the form shows that the settings do not give. */
export interface SettingsFormLabels {
	/** The help under a setting the server's environment sets, given the variable's name. */
	environmentLockHelp: (env: string) => string
	/** The help under a secret that holds a value, given the variable's name. */
	secretInEnvironmentHelp: (env: string) => string
	/** The help under a secret that holds none, given the variable's name. */
	emptySecretHelp: (env: string) => string
	/** The words in the empty box of a secret that holds none. */
	emptySecretPlaceholder: string
	/** The sentence after a duration's help that says how to write one. */
	durationHint: string
}

/**
 * Returns the words under a setting's control: a note for a secret or a locked setting, else its help.
 * @param setting - The setting.
 * @param labels - The words the form shows that the settings do not give.
 * @returns The words, none for a setting with no help.
 */
function descriptionOf(setting: Setting, labels: SettingsFormLabels): string | undefined {
	if (setting.type === 'secret') {
		return hasSecretValue(setting) ? labels.secretInEnvironmentHelp(setting.env) : labels.emptySecretHelp(setting.env)
	}
	if (isLocked(setting)) {
		return labels.environmentLockHelp(setting.env)
	}
	if (setting.type === 'duration') {
		return [setting.help, labels.durationHint].filter((sentence) => sentence !== undefined && sentence !== '').join(' ')
	}
	return setting.help
}

/**
 * Returns a choice's options as DataForm elements, each shown as written.
 * @param setting - The choice setting.
 * @returns One element per option, its value and label the option.
 */
function elementsOf(setting: Setting): Array<{ value: string; label: string }> {
	return (setting.options ?? []).map((option) => ({ value: option, label: option }))
}

/**
 * Returns the DataForm field of one setting, of the type whose own control draws it.
 * @param setting - The setting.
 * @param labels - The words the form shows that the settings do not give.
 * @returns The field, off for a setting the reader may not change.
 */
function fieldOf(setting: Setting, labels: SettingsFormLabels): Field<SettingValues> {
	const isRequired = isEditable(setting)
	const fieldOfAnyType = {
		id: setting.key,
		label: setting.label,
		description: descriptionOf(setting, labels),
		isDisabled: !isEditable(setting),
	}
	switch (setting.type) {
		case 'count':
			return { ...fieldOfAnyType, type: 'integer', isValid: { required: isRequired, min: setting.min, max: setting.max } }
		case 'flag':
			return { ...fieldOfAnyType, type: 'boolean' }
		case 'duration':
			return { ...fieldOfAnyType, type: 'text', isValid: { required: isRequired } }
		case 'choice':
			return { ...fieldOfAnyType, type: 'text', elements: elementsOf(setting) }
		case 'lines':
			return { ...fieldOfAnyType, type: 'array' }
		case 'secret':
			return { ...fieldOfAnyType, type: 'password', placeholder: labels.emptySecretPlaceholder }
		default:
			return { ...fieldOfAnyType, type: 'text' }
	}
}

/**
 * Returns the DataForm fields of the settings, in the order they come.
 * @param settings - The settings the server sends.
 * @param labels - The words the form shows that the settings do not give.
 * @returns One field per setting.
 */
export function settingFields(settings: readonly Setting[], labels: SettingsFormLabels): Array<Field<SettingValues>> {
	return settings.map((setting) => fieldOf(setting, labels))
}
