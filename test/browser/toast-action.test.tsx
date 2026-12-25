// SPDX-License-Identifier: Apache-2.0

import { composeStories } from '@storybook/react-vite'
import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { commands } from 'vitest/browser'

import { Toaster, useToaster } from '../../src/index.js'
import * as stories from '../../stories/toaster.stories.js'

const { Plain } = composeStories(stories)

/** The least height and width WCAG 2.2 asks of an area that takes a press, in pixels. */
const MINIMUM_TARGET_SIZE = 24

/** How far past its words the action takes a press, in pixels, less half a pixel to stay inside it. */
const PRESS_DISTANCE = 11.5

/** How long a double click waits between its clicks, in milliseconds. */
const DOUBLE_CLICK_GAP = 60

/** Ends the arrival of the toast that holds the given action. */
function finishArrival(action: HTMLElement): void {
	const item = action.closest('.godmin-toasts__item') as HTMLElement
	item.getAnimations({ subtree: true }).forEach((animation) => animation.finish())
}

/** Shows a toast with an action, ends its arrival and returns its action button. */
async function shownAction(): Promise<HTMLElement> {
	render(<Plain />)
	screen.getByRole('button', { name: 'Action' }).click()
	const action = await screen.findByRole('button', { name: 'Undo' })
	finishArrival(action)
	return action
}

test('takes a press up to 12px past the words of the action on every side, as the snackbar does', async () => {
	const action = await shownAction()
	const box = action.getBoundingClientRect()
	const [x, y] = [box.left + box.width / 2, box.top + box.height / 2]

	expect(box.height, 'the words alone are less than 24px high').toBeLessThan(MINIMUM_TARGET_SIZE)
	expect(document.elementFromPoint(x, box.top - PRESS_DISTANCE), 'above the words').toBe(action)
	expect(document.elementFromPoint(x, box.bottom + PRESS_DISTANCE), 'below the words').toBe(action)
	expect(document.elementFromPoint(box.left - PRESS_DISTANCE, y), 'before the words').toBe(action)
	expect(document.elementFromPoint(box.right + PRESS_DISTANCE, y), 'after the words').toBe(action)
})

/** Renders a button that shows a toast with Undo, and a control of the page the test moves under that toast. */
function UnderTheToast({ onAct, onBeneath }: { onAct: () => void; onBeneath: () => void }) {
	const toaster = useToaster()
	return (
		<>
			<button type="button" onClick={() => toaster.show('3 posts moved to the trash.', { label: 'Undo', onAct })}>
				Trash
			</button>
			<button type="button" onClick={onBeneath}>
				Beneath
			</button>
		</>
	)
}

test('keeps the second click of a double click on the action from what lies under the toast', async () => {
	const onAct = vi.fn()
	const onBeneath = vi.fn()
	render(
		<Toaster>
			<UnderTheToast onAct={onAct} onBeneath={onBeneath} />
		</Toaster>,
	)
	screen.getByRole('button', { name: 'Trash' }).click()
	const action = await screen.findByRole('button', { name: 'Undo' })
	const item = action.closest('.godmin-toasts__item') as HTMLElement
	await Promise.all(item.getAnimations({ subtree: true }).map(async (motion) => motion.finished))
	const box = action.getBoundingClientRect()
	const [x, y] = [box.left + box.width / 2, box.top + box.height / 2]
	Object.assign(screen.getByRole('button', { name: 'Beneath' }).style, {
		position: 'fixed',
		left: `${x - 40}px`,
		top: `${y - 20}px`,
		width: '80px',
		height: '40px',
	})
	expect(document.elementFromPoint(x, y), 'the action lies over the control').toBe(action)

	await commands.doubleClickAt(x, y, DOUBLE_CLICK_GAP)
	await new Promise((done) => requestAnimationFrame(done))

	expect(onAct).toHaveBeenCalledOnce()
	expect(onBeneath).not.toHaveBeenCalled()
})

test('leaves a press on the message to the toast, which it clears', async () => {
	const action = await shownAction()
	const message = action.parentElement?.querySelector('.godmin-toast__message') as HTMLElement
	const box = message.getBoundingClientRect()

	expect(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)).toBe(message)
})
