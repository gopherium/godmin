---
title: Settings form
description: How SettingsForm draws the settings a server describes with DataForm, what Save sends, how a server's rejection shows under its setting, and the settings page around the form.
---

`@gopherium/godmin/settings-form` draws the settings a server
describes, such as the settings a plugin declares, with DataForm from
`@wordpress/dataviews` as it ships. Each setting gets the DataForm field
whose own control draws it, so the form looks and behaves as
WordPress's newer settings screens do. The page around the form
follows WordPress's Settings Page pattern, as
[saving](./design-system/record-pages.md#saving) gives for every record
page.

## The entry

The form has an entry of its own, so the main entry still loads no
DataViews:

```tsx
import { SettingsForm, canShowRejection, formValues, settingChanges } from '@gopherium/godmin/settings-form'
import type { Setting, SettingChanges, SettingRejection, SettingsFormLabels } from '@gopherium/godmin/settings-form'
```

`@wordpress/dataviews` is an optional peer, and this entry is the only
one that imports it. Install it next to godmin when you use the entry.
Load its stylesheet and the one of `@wordpress/components`, as a
DataViews list already does:

```ts
import '@wordpress/components/build-style/style.css'
import '@wordpress/dataviews/build-style/style.css'
```

| Name | What it gives |
| --- | --- |
| `SettingsForm` | The form. It draws the settings in the order they come, inside a form element that a Save outside it names. |
| `formValues` | The values a form starts from, read from the text the server sends. |
| `settingChanges` | The text a save sends for each setting the reader changed, by key. |
| `canShowRejection` | Whether the form can show a server's rejection of a key under its setting. |

## One setting

The server describes each setting as a `Setting`: its `key`, `type`,
`label`, `help`, `min`, `max`, `options`, `value`, `source` and `env`.
The value is text, and a secret sends none. A setting with no label
shows its key.

| Setting type | DataForm field | What the reader sees |
| --- | --- | --- |
| `text` | `text` | A text box |
| `count` | `integer` | A number box with the least and the greatest value and a step of 1 |
| `flag` | `boolean` | A checkbox, checked when the server sends `true` |
| `duration` | `text` | A text box, its help followed by your hint on how to write one |
| `choice` | `text` with `elements` | A select under 10 options, a combobox from 10 |
| `lines` | `array` | A token field, which splits what the reader types on commas |
| `secret` | `password` | A box that is off, eight bullets when it holds a value, and its eye button |

- A setting whose `source` is `environment` is set by the server's
  environment. Its control is off, and your lock note takes the place
  of its help.
- A secret is never editable and never shows its value. Its note says
  whether the server's environment sets it.
- A count and a duration are required while the reader may change
  them. DataForm marks the required fields, or the optional ones when
  they are fewer.
- A duration the reader empties before first leaving it shows no
  message yet. The message shows under it once Save is pressed, as
  DataForm does. A duration the reader once left filled shows its
  message as soon as it is emptied.
- A count typed below its least or above its greatest turns into that
  bound when the reader leaves the box. An emptied one turns into 0,
  or into the bound nearest to 0 when 0 is outside them. Save sends
  that number, as DataForm's number box does.
- No godmin control takes part. Every field is DataForm's own.

## The words you hand in

`SettingsFormLabels` holds every word the form shows that the settings
do not give:

| Name | What it is | Example |
| --- | --- | --- |
| `environmentLockHelp(env)` | The note under a setting the server's environment sets, given the variable's name | Your server sets this with %s, so it cannot be changed here. Ask whoever looks after your site to change it. |
| `secretInEnvironmentHelp(env)` | The note under a secret that holds a value | Your server sets this secret with %s. Its value never shows here. |
| `emptySecretHelp(env)` | The note under a secret that holds none | Ask whoever looks after your site to set %s on the server. |
| `emptySecretPlaceholder` | The words in the empty box of a secret that holds none | Not set |
| `durationHint` | The sentence after a duration's help on how to write one | Write a number and a unit, such as 30s, 15m or 2h. |

Keep the labels in a module constant, or memoise them, so the form
makes its fields once:

```tsx
const SETTINGS_LABELS: SettingsFormLabels = {
	environmentLockHelp: (env) => `Your server sets this with ${env}, so it cannot be changed here.`,
	secretInEnvironmentHelp: (env) => `Your server sets this secret with ${env}. Its value never shows here.`,
	emptySecretHelp: (env) => `Ask whoever looks after your site to set ${env} on the server.`,
	emptySecretPlaceholder: 'Not set',
	durationHint: 'Write a number and a unit, such as 30s, 15m or 2h.',
}
```

## The settings page

The page holds the values, DataForm's data, and compares them with
what is saved. Here the server's first answer, a `SettingsAnswer`,
gives the page's `name` and its `settings`. `saveSettings` sends the
changes and answers the saved settings, or a `message` with the `key`
of the setting it is about when it is about one:

```tsx
import { Page, useToaster } from '@gopherium/godmin'
import { UnsavedChangesDialog } from '@gopherium/godmin/router'
import { SettingsForm, canShowRejection, formValues, settingChanges } from '@gopherium/godmin/settings-form'
import type { SettingChanges, SettingRejection } from '@gopherium/godmin/settings-form'
import { Button, Card, Notice, Stack } from '@wordpress/ui'
import { useId, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import '@wordpress/components/build-style/style.css'
import '@wordpress/dataviews/build-style/style.css'

function PluginSettingsPage({ firstAnswer }: { firstAnswer: SettingsAnswer }) {
	const formId = useId()
	const saveButtonRef = useRef<HTMLButtonElement>(null)
	const [answer, setAnswer] = useState(firstAnswer)
	const [values, setValues] = useState(() => formValues(firstAnswer.settings))
	const [isSaving, setIsSaving] = useState(false)
	const [rejection, setRejection] = useState<SettingRejection>()
	const [failureMessage, setFailureMessage] = useState<string>()
	const toaster = useToaster()
	const hasChanges = Object.keys(settingChanges(answer.settings, values)).length > 0
	if (failureMessage !== undefined && !hasChanges) {
		setFailureMessage(undefined)
	}

	const save = async (changes: SettingChanges) => {
		const submittedValues = values
		setIsSaving(true)
		setFailureMessage(undefined)
		setRejection(undefined)
		try {
			const reply = await saveSettings(changes)
			if (reply.settings !== undefined) {
				setAnswer(reply)
				setValues((current) => (current === submittedValues ? formValues(reply.settings) : current))
				toaster.show('Settings saved.')
			} else if (reply.key !== undefined && canShowRejection(answer.settings, reply.key)) {
				setRejection({ key: reply.key, message: reply.message })
			} else {
				setFailureMessage(reply.message)
			}
		} finally {
			setIsSaving(false)
		}
	}

	const retry = (event: MouseEvent<HTMLButtonElement>) => {
		const retryButton = event.currentTarget
		saveButtonRef.current?.form?.requestSubmit()
		const { activeElement, body } = retryButton.ownerDocument
		if (activeElement === retryButton || activeElement === body) {
			saveButtonRef.current?.focus()
		}
	}

	return (
		<Page
			title={answer.name}
			actions={
				<Button
					ref={saveButtonRef}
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
			<Stack direction="column" gap="xl" className="settings-column">
				<Notice.List className="settings-notices">
					{failureMessage !== undefined && (
						<Notice.Root intent="error">
							<Notice.Title>Your changes couldn’t be saved.</Notice.Title>
							<Notice.Description>{failureMessage}</Notice.Description>
							<Notice.Actions>
								<Notice.ActionButton onClick={retry}>Try again</Notice.ActionButton>
							</Notice.Actions>
						</Notice.Root>
					)}
				</Notice.List>
				<Card.Root>
					<Card.Header>
						<Card.Title render={<h2 />}>Settings</Card.Title>
					</Card.Header>
					<Card.Content>
						<SettingsForm
							id={formId}
							settings={answer.settings}
							values={values}
							onChange={(edits) => setValues((current) => ({ ...current, ...edits }))}
							isSaving={isSaving}
							onSave={save}
							rejection={rejection}
							labels={SETTINGS_LABELS}
						/>
					</Card.Content>
				</Card.Root>
			</Stack>
			<UnsavedChangesDialog
				isDirty={hasChanges}
				isSaving={isSaving}
				title="Discard unsaved changes?"
				description="If you leave, your changes will be lost."
				discardLabel="Discard changes"
				keepLabel="Keep editing"
			/>
		</Page>
	)
}
```

- **Save** sits in the page actions and names the form with `form`, so
  Enter in a field saves too. It stays off while nothing changed and
  while the save runs, and a keyboard can still reach it.
- **The fields** stay editable while the save runs. `onChange` hands
  over only the values DataForm changed in one edit, so merge them into
  the previous state, as the pattern does.
- **After a save** the values follow the server's answer only when the
  reader typed nothing meanwhile, the identity check above. Otherwise
  the new edits stay as unsaved changes, as the pattern's record editor
  keeps them. So a text the server trimmed shows trimmed.
- **A save that worked** shows the toast "Settings saved.", the
  pattern's words.
- **`settings-column`** is your own class, with `inline-size: 100%`,
  `max-inline-size: var(--wpds-dimension-surface-width-xl)` and
  `margin-inline: auto`, so the card stops at 720px in the middle of the
  page, as the pattern's content column does. **`settings-notices`** is
  `display: contents`, so the empty notice list adds no gap to the
  column:

  ```css
  .settings-column {
  	inline-size: 100%;
  	max-inline-size: var(--wpds-dimension-surface-width-xl);
  	margin-inline: auto;
  }

  .settings-notices {
  	display: contents;
  }
  ```

- **Try again** submits the form through Save's `form`, so the checks
  run first. Then it moves the focus to Save when the submit left it on
  the notice or nowhere, as the pattern's `retry` does. The notice
  carries the pattern's title and goes once nothing differs from what
  is saved.
- **Leaving.** The dialog's words are the pattern's. With `isSaving` a
  move during a save waits for it, then asks only if something is still
  unsaved, as the pattern's guard does.

## A rejection under its setting

- Pass the server's message about one setting as `rejection`, with
  the setting's `key` and the `message`. The form shows the message
  under that setting through DataForm's own validity, and moves the
  focus there, as a failed check does.
- Hold `rejection` in state and set a new object only when the server
  answers. A new object shows the message again and moves the focus to
  it.
- The message goes once the reader changes that setting's value, as a
  DataForm check does. Typed back to the rejected value, it shows again
  until the next save starts, when the example clears `rejection`.
- A locked setting, a secret or a key no setting holds cannot show a
  message. `canShowRejection(settings, key)` tells you, so send those
  to the failed save notice instead.
- Nothing is announced. The message describes its control, and a
  screen reader reads it when the focus lands, as DataForm does.

## Spanish and French

The Spanish and French catalogues that `defaultDomainCatalogFor` returns
hold WordPress's words for every DataForm control the form draws, such
as "Show password" and the check messages under a field. The label of
a required field ends with "(obligatorio)" in Spanish, as in
WordPress, and with "(Obligatoire)" in French. No WordPress catalogue
holds that whole label in French, so it takes WordPress's word for
Required. Load the catalogue as
[the list chrome in Spanish](./lists.md#the-list-chrome-in-spanish)
shows, and the form speaks the reader's language with no word of your
own.
