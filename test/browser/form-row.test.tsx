// SPDX-License-Identifier: Apache-2.0

import { render, screen } from '@testing-library/react'
import { Button, SelectControl, ValidatedInputControl } from '@wordpress/ui'
import { useState } from 'react'
import { expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'

import { useRejectedField } from '../../src/index.js'
import { middleDown } from '../../stories/measure.js'

/** The server's message about the label of every new field it is sent. */
const SERVER_MESSAGE = 'Another field already uses this label.'

/** The label the test types. */
const LABEL_VALUE = 'Phone'

/** The kinds a new field can take. */
const KIND_CHOICES = [
	{ label: 'Text', value: 'text' },
	{ label: 'Email', value: 'email' },
	{ label: 'Phone', value: 'phone' },
]

/** How far apart two edges or middles may sit, in pixels. */
const SLACK = 1

/** The room across between two fields of a form row, in pixels. */
const FORM_ROW_GAP = 16

/** Renders an inline add field form: a row of a Label field and a Kind select, its submit under the row. */
function AddFieldForm() {
	const [label, setLabel] = useState('')
	const labelRejection = useRejectedField(label)
	const send = async (sentLabel: string) => {
		await Promise.resolve()
		labelRejection.reject(SERVER_MESSAGE, sentLabel)
	}
	return (
		<form
			className="godmin-form godmin-form--inline"
			onSubmit={(event) => {
				event.preventDefault()
				void send(label)
			}}
		>
			<div className="godmin-form__row">
				<div className="godmin-form__grow">
					<ValidatedInputControl
						ref={labelRejection.ref}
						label="Label"
						value={label}
						onChange={(event) => setLabel(event.target.value)}
						customValidity={labelRejection.validity}
					/>
				</div>
				<SelectControl label="Kind" items={KIND_CHOICES} defaultValue={KIND_CHOICES[0]} />
			</div>
			<Button type="submit">Add field</Button>
		</form>
	)
}

/** Returns the Label textbox and the Kind trigger of the form. */
function formControls() {
	return {
		labelTextbox: screen.getByRole('textbox', { name: 'Label' }),
		kindTrigger: screen.getByRole('combobox', { name: 'Kind' }),
	}
}

/** Returns the field of the form row that holds a control. */
function rowFieldOf(control: HTMLElement): HTMLElement {
	return control.closest('.godmin-form__row > *') as HTMLElement
}

/** Returns the words that describe a control, read from every element its description names. */
function descriptionOf(control: HTMLElement): string {
	return (control.getAttribute('aria-describedby') ?? '')
		.split(' ')
		.filter((id) => id !== '')
		.map((id) => document.getElementById(id)?.textContent ?? '')
		.join(' ')
}

/** Renders the form, types the label, presses Add field and waits for the server's message under the label. */
async function showServerMessage() {
	render(<AddFieldForm />)
	await document.fonts.ready
	await userEvent.click(formControls().labelTextbox)
	await userEvent.keyboard(LABEL_VALUE)
	await userEvent.click(screen.getByRole('button', { name: 'Add field' }))
	await expect.poll(() => descriptionOf(formControls().labelTextbox)).toContain(SERVER_MESSAGE)
}

/** Checks two positions meet within the slack. */
function expectNear(actual: number, expected: number, message: string) {
	expect(Math.abs(actual - expected), `${message}: ${actual} and not ${expected}`).toBeLessThanOrEqual(SLACK)
}

test('keeps the boxes of a form row level when a server message shows under one field', async () => {
	await showServerMessage()
	const { labelTextbox, kindTrigger } = formControls()
	const labelMiddle = middleDown(labelTextbox.getBoundingClientRect())

	expectNear(middleDown(kindTrigger.getBoundingClientRect()), labelMiddle, 'the Kind box beside the Label box')
})

test('grows only the field a message shows under', async () => {
	await showServerMessage()
	const { labelTextbox, kindTrigger } = formControls()
	const labelFieldBox = rowFieldOf(labelTextbox).getBoundingClientRect()
	const kindFieldBox = rowFieldOf(kindTrigger).getBoundingClientRect()

	expect(labelFieldBox.bottom, 'the Label field holds the message').toBeGreaterThan(kindFieldBox.bottom + SLACK)
})

test('sets the fields of a form row 16px apart, as the DataForm row does', () => {
	render(<AddFieldForm />)
	const { labelTextbox, kindTrigger } = formControls()
	const labelFieldBox = rowFieldOf(labelTextbox).getBoundingClientRect()
	const kindFieldBox = rowFieldOf(kindTrigger).getBoundingClientRect()

	expectNear(kindFieldBox.left - labelFieldBox.right, FORM_ROW_GAP, 'the room between the Label and Kind fields')
})
