// SPDX-License-Identifier: Apache-2.0

import '@wordpress/components/build-style/style.css'
import '@wordpress/dataviews/build-style/style.css'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Card, Stack } from '@wordpress/ui'
import { useId, useState } from 'react'
import { expect, waitFor, within } from 'storybook/test'

import { Page } from '../src/page.js'
import { SettingsForm, formValues, settingChanges } from '../src/settings-form.js'
import type { Setting, SettingRejection, SettingsFormLabels } from '../src/settings-form.js'
import { Admin, onlyAt } from './frames.js'

/** The words the form shows that the settings do not give, as an app hands them in. */
const LABELS: SettingsFormLabels = {
	environmentLockHelp: (env) =>
		`Your server sets this with ${env}, so it cannot be changed here. Ask whoever looks after your site to change it.`,
	secretInEnvironmentHelp: (env) => `Your server sets this secret with ${env}. Its value never shows here.`,
	emptySecretHelp: (env) => `Ask whoever looks after your site to set ${env} on the server.`,
	emptySecretPlaceholder: 'Not set',
	durationHint: 'Write a number and a unit, such as 30s, 15m or 2h.',
}

/** Leaves the unnamed check input of a DataViews 22.0 token field out of the label check alone. */
const TOKEN_FIELD_A11Y = {
	config: {
		rules: [{ id: 'label', selector: 'input:not(.dataviews-validated-control__error-delegate), textarea' }],
	},
}

/** The column the card sits in, capped at the width of WordPress's settings page pattern. */
const SETTINGS_COLUMN_STYLE = {
	inlineSize: '100%',
	maxInlineSize: 'var(--wpds-dimension-surface-width-xl)',
	marginInline: 'auto',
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

/** The text setting of the phone a contact form shows. */
const PHONE: Setting = {
	key: 'phone',
	type: 'text',
	label: 'Phone shown on the form',
	value: '184467235',
	source: 'saved',
	env: 'CONTACT_FORM_PHONE',
}

/** The count setting of the messages a page lists, from 1 to 50. */
const MESSAGES_PER_PAGE: Setting = {
	key: 'messages_per_page',
	type: 'count',
	label: 'Messages per page',
	help: 'How many messages one page of the inbox lists.',
	min: 1,
	max: 50,
	value: '20',
	source: 'default',
	env: 'CONTACT_FORM_MESSAGES_PER_PAGE',
}

/** The flag setting that sends the sender a copy. */
const SEND_COPY: Setting = {
	key: 'send_copy',
	type: 'flag',
	label: 'Send a copy to the sender',
	help: 'The sender gets the message they wrote by mail.',
	value: 'true',
	source: 'saved',
	env: 'CONTACT_FORM_SEND_COPY',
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
	help: 'Which messages come first in the inbox.',
	options: ['newest', 'oldest'],
	value: 'newest',
	source: 'default',
	env: 'CONTACT_FORM_ORDER',
}

/** The choice setting of the country a form starts on, ten country codes. */
const COUNTRY: Setting = {
	key: 'country',
	type: 'choice',
	label: 'Country',
	help: 'The country the phone box of the form starts on.',
	options: ['AR', 'BR', 'CA', 'DE', 'ES', 'FR', 'IT', 'MX', 'PT', 'US'],
	value: 'ES',
	source: 'default',
	env: 'CONTACT_FORM_COUNTRY',
}

/** The list setting of the addresses a new message notifies. */
const NOTIFY: Setting = {
	key: 'notify',
	type: 'lines',
	label: 'Notify these addresses',
	value: 'maria.perez@example.com, desk@example.com',
	source: 'saved',
	env: 'CONTACT_FORM_NOTIFY',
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

/** The secret setting of the webhook, which the server's environment leaves unset. */
const WEBHOOK_SECRET: Setting = {
	key: 'webhook_secret',
	type: 'secret',
	label: 'Webhook secret',
	source: 'default',
	env: 'CONTACT_FORM_WEBHOOK_SECRET',
}

/** Every setting of the sample contact form, one of each type, a locked one and a secret, as the server sends them. */
const CONTACT_FORM_SETTINGS = [
	SENDER_NAME,
	PHONE,
	MESSAGES_PER_PAGE,
	SEND_COPY,
	REMINDER_WAIT,
	ORDER,
	NOTIFY,
	REPLY_TO,
	API_KEY,
]

/** The server's rejection of the phone. */
const PHONE_REJECTION: SettingRejection = { key: 'phone', message: 'Start the phone with its country code.' }

/** The props of the sample settings page. */
interface SettingsFormPageProps {
	/** The settings the server sends. */
	settings: Setting[]
	/** The server's rejection of one setting. */
	rejection?: SettingRejection
	/** Whether a save runs. */
	isSaving?: boolean
}

/** Renders a settings page beside the sidebar: Save in the page actions and the settings form in a card. */
function SettingsFormPage({ settings, rejection, isSaving = false }: SettingsFormPageProps) {
	const formId = useId()
	const [values, setValues] = useState(() => formValues(settings))
	const hasChanges = Object.keys(settingChanges(settings, values)).length > 0
	return (
		<Admin>
			<Page
				title="Contact form"
				actions={
					<Button
						type="submit"
						form={formId}
						size="compact"
						disabled={!hasChanges || isSaving}
						loading={isSaving}
						loadingAnnouncement="Saving changes"
					>
						Save changes
					</Button>
				}
			>
				<Stack direction="column" gap="xl" style={SETTINGS_COLUMN_STYLE}>
					<Card.Root>
						<Card.Header>
							<Card.Title render={<h2 />}>Settings</Card.Title>
						</Card.Header>
						<Card.Content>
							<SettingsForm
								id={formId}
								settings={settings}
								values={values}
								onChange={(edits) => setValues((current) => ({ ...current, ...edits }))}
								isSaving={isSaving}
								onSave={() => undefined}
								rejection={rejection}
								labels={LABELS}
							/>
						</Card.Content>
					</Card.Root>
				</Stack>
			</Page>
		</Admin>
	)
}

/** Returns the Save of the story's page. */
function saveButtonIn(canvasElement: HTMLElement): HTMLElement {
	return within(canvasElement).getByRole('button', { name: 'Save changes' })
}

/** Returns the words that describe a control, read from every element its aria-describedby names. */
function descriptionOf(control: Element): string {
	return (control.getAttribute('aria-describedby') ?? '')
		.split(' ')
		.filter((id) => id !== '')
		.map((id) => document.getElementById(id)?.textContent ?? '')
		.join(' ')
}

const meta = {
	title: 'Components/Settings form',
	id: 'components-settings-form',
	component: SettingsFormPage,
	args: { settings: CONTACT_FORM_SETTINGS },
	parameters: {
		layout: 'fullscreen',
		argos: { fitToContent: false },
		a11y: TOKEN_FIELD_A11Y,
	},
} satisfies Meta<typeof SettingsFormPage>

export default meta

type Story = StoryObj<typeof meta>

export const Text: Story = {
	args: { settings: [SENDER_NAME] },
	play: async ({ canvasElement, userEvent }) => {
		const senderNameBox = within(canvasElement).getByRole('textbox', { name: /^Sender name/ })
		await expect(saveButtonIn(canvasElement)).toHaveAttribute('aria-disabled', 'true')
		await userEvent.clear(senderNameBox)
		await userEvent.type(senderNameBox, 'Contact desk')
		await waitFor(() => expect(saveButtonIn(canvasElement)).not.toHaveAttribute('aria-disabled', 'true'))
	},
}

export const Count: Story = {
	args: { settings: [MESSAGES_PER_PAGE] },
}

export const Flag: Story = {
	args: { settings: [SEND_COPY] },
}

export const Duration: Story = {
	args: { settings: [REMINDER_WAIT] },
}

export const Choice: Story = {
	args: { settings: [ORDER] },
}

export const ChoiceOfTen: Story = {
	name: 'Choice of ten',
	args: { settings: [COUNTRY] },
}

export const Lines: Story = {
	args: { settings: [NOTIFY] },
}

export const Secret: Story = {
	args: { settings: [API_KEY] },
}

export const NoSecret: Story = {
	name: 'No secret',
	args: { settings: [WEBHOOK_SECRET] },
}

export const Locked: Story = {
	args: { settings: [REPLY_TO, SENDER_NAME] },
}

export const Rejected: Story = {
	args: { rejection: PHONE_REJECTION },
	play: async ({ canvasElement }) => {
		const phoneBox = within(canvasElement).getByRole('textbox', { name: /^Phone shown on the form/ })
		await waitFor(() => expect(phoneBox).toHaveFocus())
		await waitFor(() => expect(descriptionOf(phoneBox)).toContain(PHONE_REJECTION.message))
	},
}

export const FailedCheck: Story = {
	name: 'Failed check',
	play: async ({ canvasElement, userEvent }) => {
		const durationBox: HTMLInputElement = within(canvasElement).getByRole('textbox', {
			name: /^Wait before a reminder/,
		})
		await userEvent.clear(durationBox)
		await userEvent.click(saveButtonIn(canvasElement))
		await waitFor(() => expect(durationBox).toHaveFocus())
		await expect(durationBox.validationMessage).not.toBe('')
		await waitFor(() => expect(descriptionOf(durationBox)).toContain(durationBox.validationMessage))
	},
}

export const Saving: Story = {
	args: { isSaving: true },
	play: async ({ canvasElement, userEvent }) => {
		const phoneBox = within(canvasElement).getByRole('textbox', { name: /^Phone shown on the form/ })
		await expect(saveButtonIn(canvasElement)).toHaveAttribute('aria-disabled', 'true')
		await userEvent.type(phoneBox, '0')
		await expect(phoneBox).toHaveValue('1844672350')
	},
}

export const Phone: Story = {
	...onlyAt('phone'),
}
