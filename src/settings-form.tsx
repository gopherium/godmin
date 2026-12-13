// SPDX-License-Identifier: Apache-2.0

import { DataForm, useFormValidity } from '@wordpress/dataviews'
import type { Form, FormValidity } from '@wordpress/dataviews'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'

import { settingFields } from './setting-fields.js'
import type { SettingsFormLabels } from './setting-fields.js'
import { isEditable, settingChanges, textToSend } from './setting-values.js'
import type { Setting, SettingChanges, SettingValues } from './setting-values.js'

export { formValues, settingChanges } from './setting-values.js'
export type {
	Setting,
	SettingChanges,
	SettingSource,
	SettingType,
	SettingValue,
	SettingValues,
} from './setting-values.js'
export type { SettingsFormLabels } from './setting-fields.js'

/** A server's rejection of one setting: its key and the message to show under it. */
export interface SettingRejection {
	/** The key of the setting the server rejected. */
	key: string
	/** The message to show under that setting. */
	message: string
}

/** The props of a form that draws the settings a server describes. */
export interface SettingsFormProps {
	/** The id of the form element, which a Save button outside it names with `form`. */
	id: string
	/** The settings in the order the server sends them. */
	settings: readonly Setting[]
	/** The value of each setting as DataForm holds it, by key. */
	values: SettingValues
	/** Takes the values DataForm changed in one edit. */
	onChange: (edits: Partial<SettingValues>) => void
	/** Whether a save runs. */
	isSaving: boolean
	/** Saves the changes of a submit that passes every check and changes something. */
	onSave: (changes: SettingChanges) => void
	/** The server's rejection of one setting, shown under it while it holds the rejected value. */
	rejection?: SettingRejection
	/** Every word the form shows that the settings do not give. */
	labels: SettingsFormLabels
}

/**
 * Tells whether the form can show a server's rejection of a key under its setting.
 * @param settings - The settings the server sends.
 * @param key - The key the server rejected.
 * @returns True when a setting the reader may change holds the key.
 */
export function canShowRejection(settings: readonly Setting[], key: string): boolean {
	return settings.some((setting) => setting.key === key && isEditable(setting))
}

/**
 * Returns the rejection to show, while its setting still holds the text the server rejected.
 * @param rejection - The server's rejection of one setting, if any.
 * @param values - The value DataForm holds for each setting, by key.
 * @param lastSubmitChanges - The text the last submit handed to `onSave` for each setting, by key.
 * @returns The rejection while its setting holds the text the rejection is for, else nothing.
 */
function useRejectionToShow(
	rejection: SettingRejection | undefined,
	values: SettingValues,
	lastSubmitChanges: SettingChanges,
): SettingRejection | undefined {
	const settingText = rejection === undefined ? undefined : textToSend(values[rejection.key])
	const isKeyInLastSubmit = rejection !== undefined && Object.hasOwn(lastSubmitChanges, rejection.key)
	const rejectedText = isKeyInLastSubmit ? lastSubmitChanges[rejection.key] : settingText
	const [rejectionWithText, setRejectionWithText] = useState({ rejection, rejectedText })
	if (rejectionWithText.rejection !== rejection) {
		setRejectionWithText({ rejection, rejectedText })
	}
	return rejection !== undefined && settingText === rejectionWithText.rejectedText ? rejection : undefined
}

/**
 * Returns DataForm's validity with a server's rejection as its setting's custom message.
 * @param validity - DataForm's validity of the form.
 * @param rejection - The rejection to show, if any.
 * @returns The validity, the rejected setting's custom entry holding the server's message.
 */
function validityWithRejection(validity: FormValidity, rejection: SettingRejection | undefined): FormValidity {
	if (rejection === undefined) {
		return validity
	}
	const customValidity = { type: 'invalid' as const, message: rejection.message }
	return { ...validity, [rejection.key]: { ...validity?.[rejection.key], custom: customValidity } }
}

/**
 * Renders the settings through DataForm inside a form element that a Save outside it submits.
 * @param props - The settings, their values, the save state, the rejection to show and the form's words.
 * @returns The form element holding DataForm.
 */
export function SettingsForm({
	id,
	settings,
	values,
	onChange,
	isSaving,
	onSave,
	rejection,
	labels,
}: SettingsFormProps) {
	const fields = useMemo(() => settingFields(settings, labels), [settings, labels])
	const form = useMemo<Form>(
		() => ({ layout: { type: 'regular' }, fields: settings.map((setting) => setting.key) }),
		[settings],
	)
	const { validity } = useFormValidity(values, fields, form)
	const [lastSubmitChanges, setLastSubmitChanges] = useState<SettingChanges>({})
	const rejectionToShow = useRejectionToShow(rejection, values, lastSubmitChanges)
	const formRef = useRef<HTMLFormElement>(null)
	useEffect(() => {
		if (rejection !== undefined) {
			formRef.current?.reportValidity()
		}
	}, [rejection])
	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault()
		const changes = settingChanges(settings, values)
		if (!isSaving && Object.keys(changes).length > 0) {
			setLastSubmitChanges(changes)
			onSave(changes)
		}
	}
	return (
		<form id={id} ref={formRef} onSubmit={submit}>
			<DataForm<SettingValues>
				data={values}
				fields={fields}
				form={form}
				validity={validityWithRejection(validity, rejectionToShow)}
				onChange={onChange}
			/>
		</form>
	)
}
