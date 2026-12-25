// SPDX-License-Identifier: Apache-2.0

import type { Meta, StoryObj } from '@storybook/react-vite'
import { useFocusOnMount } from '@wordpress/compose'
import { Card, CollapsibleCard, Stack, Text } from '@wordpress/ui'
import { useState } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import { MoreItemsSeparator } from '../src/more-items-separator.js'
import { Page } from '../src/page.js'
import { Admin, NO_SHOT, onlyAt } from './frames.js'
import { find, meets, middleAcross } from './measure.js'

/** One message of the sample thread. */
interface Message {
	id: string
	sender: string
	date: string
	text: string
}

/** The four messages of the sample thread, oldest first. */
const MESSAGES: Message[] = [
	{ id: 'question', sender: 'Maria Perez', date: 'Nov 19', text: 'Could you send me a quote for the new lamp?' },
	{ id: 'quote', sender: 'Sales desk', date: 'Nov 19', text: 'Here is the quote for the new lamp.' },
	{ id: 'call', sender: 'Maria Perez', date: 'Nov 20', text: 'Please call me at 184467235 about the delivery.' },
	{
		id: 'answer',
		sender: 'Sales desk',
		date: 'Nov 21',
		text: 'We wrote to maria@example.com. The lamp leaves on Friday.',
	},
]

/** The window a story opens at, for its play and its shot. */
const DESKTOP = { viewport: { value: 'desktop', isRotated: false } }

/** Renders one message as a card, open when asked. */
function MessageCard({ message, isOpen = false }: { message: Message; isOpen?: boolean }) {
	return (
		<CollapsibleCard.Root defaultOpen={isOpen}>
			<CollapsibleCard.Header role="heading" aria-level={3}>
				<Card.Title>{`${message.sender}, ${message.date}`}</Card.Title>
			</CollapsibleCard.Header>
			<CollapsibleCard.Content>
				<Text render={<p />}>{message.text}</Text>
			</CollapsibleCard.Content>
		</CollapsibleCard.Root>
	)
}

/** Renders the sample thread, its middle messages left out until a click on the separator shows them. */
function Thread() {
	const [isEveryMessageShown, setIsEveryMessageShown] = useState(false)
	const focusFirstControl = useFocusOnMount('firstElement')
	const middleMessages = MESSAGES.slice(1, -1)
	return (
		<Admin>
			<Page title="Quote for the new lamp" headingLevel={2}>
				<Stack direction="column" gap="lg">
					<MessageCard message={MESSAGES[0]} />
					{isEveryMessageShown ? (
						<Stack ref={focusFirstControl} direction="column" gap="lg">
							{middleMessages.map((message) => (
								<MessageCard key={message.id} message={message} />
							))}
						</Stack>
					) : (
						<MoreItemsSeparator onClick={() => setIsEveryMessageShown(true)}>
							{`${middleMessages.length} older messages`}
						</MoreItemsSeparator>
					)}
					<MessageCard message={MESSAGES[MESSAGES.length - 1]} isOpen />
				</Stack>
			</Page>
		</Admin>
	)
}

/** Checks the separator sits between the first and newest message, its button centred, and both have a heading. */
async function expectSeparatorAndCardHeadings() {
	const row = find('.godmin-more-items-separator')
	const button = within(row).getByRole('button', { name: '2 older messages' })
	await expect(document.querySelectorAll('.godmin-more-items-separator')).toHaveLength(1)
	await expect(row.previousElementSibling).toHaveTextContent('Maria Perez, Nov 19')
	await expect(row.nextElementSibling).toHaveTextContent('Sales desk, Nov 21')
	await meets(middleAcross(button.getBoundingClientRect()), middleAcross(row.getBoundingClientRect()), 'across')
	await expect(document.querySelectorAll('[role="heading"][aria-level="3"] [role="button"]')).toHaveLength(2)
}

const meta = {
	title: 'Components/More items separator',
	id: 'components-more-items-separator',
	component: Thread,
	parameters: { layout: 'fullscreen', argos: { fitToContent: false } },
} satisfies Meta<typeof Thread>

export default meta

type Story = StoryObj<typeof meta>

export const HiddenMessages: Story = {
	name: 'Hidden messages',
	globals: DESKTOP,
	play: expectSeparatorAndCardHeadings,
}

export const HiddenMessagesPhone: Story = {
	name: 'Hidden messages, phone',
	...onlyAt('phone'),
	play: expectSeparatorAndCardHeadings,
}

export const MessagesAfterClick: Story = {
	name: 'Messages after a click',
	globals: DESKTOP,
	parameters: { argos: { modes: NO_SHOT } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement)
		await userEvent.click(canvas.getByRole('button', { name: '2 older messages' }))
		await expect(document.querySelector('.godmin-more-items-separator')).toBeNull()
		await waitFor(() => expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Sales desk, Nov 19' })))
	},
}
