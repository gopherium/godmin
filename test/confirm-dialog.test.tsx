// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { useState } from 'react'
import type { ComponentProps } from 'react'
import { expect, onTestFinished, test, vi } from 'vitest'

import { POPUP_CLASS } from '../src/dialog-open.js'
import { ConfirmDialog } from '../src/index'
import type { DialogAnswer } from '../src/index'
import { getAnnouncement, installTestEnvironment, renderAdmin, stubLayout } from '../src/testing.js'

installTestEnvironment()

/** The question the dialog of these tests asks. */
const TITLE = 'Move "Hello" to the trash?'

/** What the dialog of these tests says will happen. */
const DESCRIPTION = 'It stays there for 30 days.'

/** The words a write that failed answers. */
const FAILURE = 'Could not move "Hello" to the trash.'

/** A write time limit in milliseconds short enough for a test to run past it. */
const SHORT_LIMIT = 20

/** A wait in milliseconds well past the short write time limit. */
const PAST_LIMIT = SHORT_LIMIT * 5

/** The words a write past its time limit shows, those of WordPress. */
const NO_RESPONSE = 'Could not get a valid response from the server.'

/** The words a write past its time limit shows while the browser is offline, those of WordPress. */
const OFFLINE = 'Unable to connect. Please check your Internet connection.'

/** What a test changes on the dialog. */
type Opening = Partial<Pick<ComponentProps<typeof ConfirmDialog>, 'description' | 'intent' | 'onConfirm'>>

/**
 * Renders a button that asks the dialog, beside a list group an action may focus.
 * @param props - What the test changes on the dialog, the action and the spy told when the dialog is gone.
 * @returns The opener, the list group and the dialog while it is asked for.
 */
function TrashButton({
	onConfirm,
	onClose,
	...opening
}: Required<Pick<Opening, 'onConfirm'>> & Omit<Opening, 'onConfirm'> & { onClose: () => void }) {
	const [asking, setAsking] = useState(false)
	return (
		<>
			<button type="button" onClick={() => setAsking(true)}>
				Ask
			</button>
			<div role="group" aria-label="Posts" tabIndex={-1} />
			{asking ? (
				<ConfirmDialog
					title={TITLE}
					confirmLabel="Trash"
					cancelLabel="Keep"
					onConfirm={onConfirm}
					onClose={() => {
						onClose()
						setAsking(false)
					}}
					{...opening}
				/>
			) : null}
		</>
	)
}

/**
 * Renders the opener and asks the dialog from it.
 * @param opening - What the test changes on the dialog.
 * @param writeTimeout - The write time limit of the admin root in milliseconds, none when left out.
 * @returns The action spy, the close spy, the opener, the list group and what takes the page away.
 */
async function openDialog(opening: Opening = {}, writeTimeout?: number) {
	const onConfirm = vi.fn(opening.onConfirm ?? (() => undefined))
	const onClose = vi.fn()
	const { unmount } = renderAdmin(<TrashButton {...opening} onConfirm={onConfirm} onClose={onClose} />, {
		writeTimeout,
	})
	const opener = screen.getByRole('button', { name: 'Ask' })
	await userEvent.setup().click(opener)
	await screen.findByRole('alertdialog')
	const listGroup = screen.getByRole('group', { name: 'Posts', hidden: true })
	return { onConfirm, onClose, opener, listGroup, leave: unmount }
}

/**
 * Returns a write the test ends by hand.
 * @returns The write and what ends it with an answer or a rejection.
 */
function pendingWrite() {
	let resolveWrite: (value?: unknown) => void = () => {}
	let rejectWrite: (error: Error) => void = () => {}
	const write = async () =>
		new Promise<unknown>((resolve, reject) => {
			resolveWrite = resolve
			rejectWrite = reject
		})
	return { write, end: (value?: unknown) => resolveWrite(value), fail: (error: Error) => rejectWrite(error) }
}

/**
 * Listens for rejections no code handled, until the test finishes.
 * @returns The reasons heard so far.
 */
function heardRejections(): unknown[] {
	const reasons: unknown[] = []
	const listener = (reason: unknown) => {
		reasons.push(reason)
	}
	process.on('unhandledRejection', listener)
	onTestFinished(() => {
		process.off('unhandledRejection', listener)
	})
	return reasons
}

/**
 * Returns the dialog on screen, none once it left.
 * @returns The dialog element.
 */
function dialog(): HTMLElement | null {
	return screen.queryByRole('alertdialog')
}

/**
 * Returns a button of the dialog.
 * @param name - The name of the button.
 * @returns The button.
 */
function button(name: string): HTMLElement {
	return screen.getByRole('button', { name })
}

/**
 * Presses a button of the dialog and lets the promises it started settle.
 * @param name - The name of the button.
 */
async function press(name: string): Promise<void> {
	await act(async () => {
		fireEvent.click(button(name))
	})
}

/**
 * Presses Escape where the focus sits and lets what it started settle.
 */
async function pressEscape(): Promise<void> {
	await act(async () => {
		fireEvent.keyDown(document.activeElement as Element, { key: 'Escape', code: 'Escape' })
	})
}

/**
 * Reports whether the confirm button shows its spinner.
 * @returns Whether it is busy.
 */
function spinning(): boolean {
	return /is-loading/.test(button('Trash').className)
}

/**
 * Starts a write that never ends, as one the network dropped does.
 * @returns The write, still running.
 */
async function neverEnds(): Promise<unknown> {
	return new Promise(() => {})
}

/**
 * Starts a write that rejects with the reason of its signal once the signal fires, as a fetch does.
 * @param signal - The signal the dialog handed it.
 * @returns The write, still running.
 */
async function stopsOnSignal(signal: AbortSignal): Promise<unknown> {
	return new Promise((_, fail) => {
		signal.addEventListener('abort', () => fail(signal.reason))
	})
}

/**
 * Lets the real clock run well past the short write time limit.
 */
async function waitPastLimit(): Promise<void> {
	await act(async () => new Promise((done) => setTimeout(done, PAST_LIMIT)))
}

test('names an alert dialog by its title and describes it by its description', async () => {
	await openDialog({ description: DESCRIPTION })

	expect(screen.getByRole('alertdialog', { name: TITLE, description: DESCRIPTION })).toBe(dialog())
})

test('draws no description when it has none', async () => {
	await openDialog()

	expect(dialog()?.getAttribute('aria-describedby')).toBeNull()
})

test('puts the focus on Cancel', async () => {
	stubLayout()

	await openDialog()

	await waitFor(() => expect(document.activeElement).toBe(button('Keep')))
})

test('draws a confirm button of the brand colour for a default confirm', async () => {
	await openDialog()

	expect(button('Trash').className).not.toMatch(/irreversible/)
})

test('draws a red confirm button for an irreversible action', async () => {
	await openDialog({ intent: 'irreversible' })

	expect(button('Trash').className).toMatch(/irreversible/)
})

test('draws both labels as given', async () => {
	await openDialog()

	expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['Keep', 'Trash'])
})

test('carries the class that breaks a long word', async () => {
	await openDialog()

	expect(dialog()?.classList.contains(POPUP_CLASS)).toBe(true)
})

test('runs no action and closes on Cancel', async () => {
	const { onConfirm, onClose } = await openDialog()

	await press('Keep')

	expect(onConfirm).not.toHaveBeenCalled()
	expect(onClose).toHaveBeenCalledOnce()
	expect(dialog()).toBeNull()
})

test('closes on Escape while idle', async () => {
	stubLayout()
	const { onClose } = await openDialog()
	await waitFor(() => expect(document.activeElement).toBe(button('Keep')))

	await pressEscape()

	expect(onClose).toHaveBeenCalledOnce()
	expect(dialog()).toBeNull()
})

test('stays open on a click on the dimmed page', async () => {
	const { onClose } = await openDialog()
	const backdrop = document.querySelector('[class*="backdrop"]') as Element

	await act(async () => {
		fireEvent.pointerDown(backdrop, { button: 0 })
		fireEvent.pointerUp(backdrop, { button: 0 })
		fireEvent.click(backdrop)
	})

	expect(onClose).not.toHaveBeenCalled()
	expect(dialog()).not.toBeNull()
})

test('runs a plain handler and closes at once with no spinner', async () => {
	const { onConfirm, onClose } = await openDialog()

	fireEvent.click(button('Trash'))
	expect(onConfirm).toHaveBeenCalledOnce()
	expect(spinning()).toBe(false)

	await waitFor(() => expect(dialog()).toBeNull())
	expect(onClose).toHaveBeenCalledOnce()
})

test('stays and shows the words of a plain handler that answers an error', async () => {
	const { onClose } = await openDialog({ onConfirm: (): DialogAnswer => ({ error: FAILURE }) })

	await press('Trash')

	expect(screen.getByText(FAILURE)).not.toBeNull()
	expect(onClose).not.toHaveBeenCalled()
	expect(dialog()).not.toBeNull()
})

test('stays with no words on a plain handler that answers a plain stay', async () => {
	const { onClose } = await openDialog({ onConfirm: (): DialogAnswer => ({ close: false }) })

	await press('Trash')

	expect(onClose).not.toHaveBeenCalled()
	expect(button('Trash').getAttribute('aria-disabled')).toBe('false')
})

test('greys both buttons, spins and refuses Escape while a promise runs, then closes', async () => {
	const writeControls = pendingWrite()
	stubLayout()
	const { onClose } = await openDialog({ onConfirm: writeControls.write })
	await waitFor(() => expect(document.activeElement).toBe(button('Keep')))

	await press('Trash')
	await pressEscape()

	expect(spinning()).toBe(true)
	expect(button('Trash').getAttribute('aria-disabled')).toBe('true')
	expect(button('Keep').getAttribute('aria-disabled')).toBe('true')
	expect(onClose).not.toHaveBeenCalled()
	expect(dialog()).not.toBeNull()

	await act(async () => writeControls.end())

	expect(onClose).toHaveBeenCalledOnce()
	expect(dialog()).toBeNull()
})

test('sends once on a second press while a promise runs', async () => {
	const writeControls = pendingWrite()
	const { onConfirm } = await openDialog({ onConfirm: writeControls.write })

	await press('Trash')
	await press('Trash')

	expect(onConfirm).toHaveBeenCalledOnce()
	await act(async () => writeControls.end())
})

test('spins for a thenable that is not a promise', async () => {
	let end = () => {}
	const thenable = {
		then: (done: (value?: unknown) => void) => {
			end = () => done()
		},
	} as unknown as PromiseLike<unknown>
	await openDialog({ onConfirm: () => thenable })

	await press('Trash')

	expect(spinning()).toBe(true)
	await act(async () => end())
	expect(dialog()).toBeNull()
})

test('stays and shows the words of a promise that ends with an error, and a retry clears them', async () => {
	const writeControls = pendingWrite()
	const { onClose } = await openDialog({ onConfirm: writeControls.write })

	await press('Trash')
	await act(async () => writeControls.end({ error: FAILURE }))

	expect(screen.getByText(FAILURE)).not.toBeNull()
	expect(spinning()).toBe(false)
	expect(onClose).not.toHaveBeenCalled()

	await press('Trash')

	expect(screen.queryByText(FAILURE)).toBeNull()
	await act(async () => writeControls.end())
	expect(onClose).toHaveBeenCalledOnce()
})

test('stays on a promise that ends with a plain stay', async () => {
	const writeControls = pendingWrite()
	const { onClose } = await openDialog({ onConfirm: writeControls.write })

	await press('Trash')
	await act(async () => writeControls.end({ close: false }))

	expect(spinning()).toBe(false)
	expect(onClose).not.toHaveBeenCalled()
	expect(dialog()).not.toBeNull()
})

test('closes with no crash on a write that ends with an object in its error', async () => {
	const writeControls = pendingWrite()
	const { onClose } = await openDialog({ onConfirm: writeControls.write })

	await press('Trash')
	await act(async () => writeControls.end({ data: null, error: { message: FAILURE } }))

	expect(onClose).toHaveBeenCalledOnce()
	expect(dialog()).toBeNull()
})

test('stays on a rejection with the spinner ended, and hands it on to the app once', async () => {
	const thrown = new Error('offline')
	const reasons = heardRejections()
	const logged = vi.spyOn(console, 'error')
	onTestFinished(() => logged.mockRestore())
	const writeControls = pendingWrite()
	const { onClose } = await openDialog({ onConfirm: writeControls.write })

	await press('Trash')
	await act(async () => writeControls.fail(thrown))

	await waitFor(() => expect(reasons).toEqual([thrown]))
	expect(logged).not.toHaveBeenCalled()
	expect(spinning()).toBe(false)
	expect(onClose).not.toHaveBeenCalled()
	expect(dialog()).not.toBeNull()
})

test('stays on a handler that throws, and hands the error on to the app once', async () => {
	const thrown = new Error('offline')
	const reasons = heardRejections()
	const logged = vi.spyOn(console, 'error')
	onTestFinished(() => logged.mockRestore())
	const { onClose } = await openDialog({
		onConfirm: () => {
			throw thrown
		},
	})

	await press('Trash')

	await waitFor(() => expect(reasons).toEqual([thrown]))
	expect(logged).not.toHaveBeenCalled()
	expect(onClose).not.toHaveBeenCalled()
	expect(dialog()).not.toBeNull()
})

test.each([
	{ click: 'a double click', detail: 2, sent: 0 },
	{ click: 'a third click', detail: 3, sent: 0 },
	{ click: 'a single click', detail: 1, sent: 1 },
	{ click: 'Enter or Space', detail: 0, sent: 1 },
])('sends $sent times on the confirm button on $click', async ({ detail, sent }) => {
	const { onConfirm } = await openDialog({ onConfirm: (): DialogAnswer => ({ close: false }) })
	let passedOn = false

	await act(async () => {
		passedOn = fireEvent.click(button('Trash'), { detail })
	})

	expect(onConfirm).toHaveBeenCalledTimes(sent)
	expect(passedOn).toBe(sent === 1)
})

test.each([
	{ held: 'a repeated Enter', key: 'Enter', repeat: true, refused: true },
	{ held: 'a first Enter', key: 'Enter', repeat: false, refused: false },
	{ held: 'a repeated Tab', key: 'Tab', repeat: true, refused: false },
])('refuses $refused on $held', async ({ key, repeat, refused }) => {
	await openDialog()

	expect(fireEvent.keyDown(button('Trash'), { key, repeat })).toBe(!refused)
})

test('gives the focus back to the control that asked it once it closed', async () => {
	stubLayout()
	const { opener } = await openDialog()
	await waitFor(() => expect(document.activeElement).toBe(button('Keep')))

	await press('Keep')

	await waitFor(() => expect(document.activeElement).toBe(opener))
})

test('leaves the focus where the action moved it', async () => {
	stubLayout()
	let listGroup: HTMLElement | undefined
	const dialogParts = await openDialog({
		onConfirm: async () => {
			listGroup?.focus()
		},
	})
	listGroup = dialogParts.listGroup
	await waitFor(() => expect(document.activeElement).toBe(button('Keep')))

	await press('Trash')

	expect(dialog()).toBeNull()
	expect(document.activeElement).toBe(dialogParts.listGroup)
})

test('hands the action a signal that has not fired', async () => {
	const signals: AbortSignal[] = []
	await openDialog({
		onConfirm: (signal: AbortSignal) => {
			signals.push(signal)
		},
	})

	await press('Trash')

	expect(signals).toHaveLength(1)
	expect(signals[0]).toBeInstanceOf(AbortSignal)
	expect(signals[0].aborted).toBe(false)
})

test('fires the signal it handed the action once the write runs past the time limit', async () => {
	const signals: AbortSignal[] = []
	await openDialog(
		{
			onConfirm: async (signal: AbortSignal) => {
				signals.push(signal)
				return neverEnds()
			},
		},
		SHORT_LIMIT,
	)

	await press('Trash')

	await waitFor(() => expect(signals[0].aborted).toBe(true))
})

test('shows and speaks the time-out words under the buttons once the write runs past the time limit', async () => {
	const { onClose } = await openDialog({ onConfirm: neverEnds }, SHORT_LIMIT)

	await press('Trash')

	const words = await screen.findByText(NO_RESPONSE)
	expect(words.previousElementSibling?.contains(button('Trash'))).toBe(true)
	expect(getAnnouncement('assertive')).toContain(NO_RESPONSE)
	expect(onClose).not.toHaveBeenCalled()
	expect(dialog()).not.toBeNull()
})

test('ends the spinner and frees both buttons once the write runs past the time limit', async () => {
	await openDialog({ onConfirm: neverEnds }, SHORT_LIMIT)

	await press('Trash')
	await screen.findByText(NO_RESPONSE)

	expect(spinning()).toBe(false)
	expect(button('Trash').getAttribute('aria-disabled')).not.toBe('true')
	expect(button('Keep').getAttribute('aria-disabled')).not.toBe('true')
})

test.each([
	['Cancel', async () => press('Keep')],
	['Escape', pressEscape],
])('closes on %s once the write ran past the time limit', async (_way, close) => {
	stubLayout()
	const { onClose } = await openDialog({ onConfirm: neverEnds }, SHORT_LIMIT)
	await waitFor(() => expect(document.activeElement).toBe(button('Keep')))
	await press('Trash')
	await screen.findByText(NO_RESPONSE)

	await close()

	await waitFor(() => expect(dialog()).toBeNull())
	expect(onClose).toHaveBeenCalledOnce()
})

test('changes nothing on an answer the write gives once the time-out showed', async () => {
	const writeControls = pendingWrite()
	const { onClose } = await openDialog({ onConfirm: writeControls.write }, SHORT_LIMIT)
	await press('Trash')
	await screen.findByText(NO_RESPONSE)

	await act(async () => writeControls.end())

	expect(onClose).not.toHaveBeenCalled()
	expect(dialog()).not.toBeNull()
	expect(screen.getByText(NO_RESPONSE)).not.toBeNull()
	expect(spinning()).toBe(false)
})

test('shows and speaks the offline words when the browser is offline as the limit runs out', async () => {
	const offline = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
	onTestFinished(() => offline.mockRestore())
	await openDialog({ onConfirm: neverEnds }, SHORT_LIMIT)

	await press('Trash')

	expect(await screen.findByText(OFFLINE)).not.toBeNull()
	expect(getAnnouncement('assertive')).toContain(OFFLINE)
})

test('shows the time-out for a write that rejects with the abort it was handed, and hands nothing on', async () => {
	const reasons = heardRejections()
	const logged = vi.spyOn(console, 'error')
	onTestFinished(() => logged.mockRestore())
	await openDialog({ onConfirm: stopsOnSignal }, SHORT_LIMIT)

	await press('Trash')
	await screen.findByText(NO_RESPONSE)
	await waitPastLimit()

	expect(reasons).toEqual([])
	expect(logged).not.toHaveBeenCalled()
})

test('shows the words a write answers as it stops on the signal, in place of the time-out', async () => {
	const stops = async (signal: AbortSignal) =>
		new Promise((done) => {
			signal.addEventListener('abort', () => done({ error: FAILURE }))
		})
	await openDialog({ onConfirm: stops }, SHORT_LIMIT)

	await press('Trash')

	expect(await screen.findByText(FAILURE)).not.toBeNull()
	expect(screen.queryByText(NO_RESPONSE)).toBeNull()
})

test('sends again with a signal of its own once the time-out showed, and clears the words', async () => {
	const signals: AbortSignal[] = []
	const { onConfirm } = await openDialog(
		{
			onConfirm: (signal: AbortSignal) => {
				signals.push(signal)
				return signals.length === 1 ? neverEnds() : { close: false }
			},
		},
		SHORT_LIMIT,
	)
	await press('Trash')
	await screen.findByText(NO_RESPONSE)

	await press('Trash')

	expect(onConfirm).toHaveBeenCalledTimes(2)
	expect(signals[1]).not.toBe(signals[0])
	expect(signals[1].aborted).toBe(false)
	expect(screen.queryByText(NO_RESPONSE)).toBeNull()
})

test('still fires the signal at the limit and speaks nothing once the app took the busy dialog away', async () => {
	const signals: AbortSignal[] = []
	const { leave } = await openDialog(
		{
			onConfirm: async (signal: AbortSignal) => {
				signals.push(signal)
				return neverEnds()
			},
		},
		SHORT_LIMIT,
	)
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
	onTestFinished(() => {
		vi.useRealTimers()
	})

	await press('Trash')
	leave()
	await vi.advanceTimersByTimeAsync(PAST_LIMIT)

	expect(signals[0].aborted).toBe(true)
	expect(getAnnouncement('assertive')).toBe('')
})

test('sets no limit on a dialog outside any admin root', async () => {
	render(<TrashButton onConfirm={neverEnds} onClose={() => undefined} />)
	await userEvent.setup().click(screen.getByRole('button', { name: 'Ask' }))
	await screen.findByRole('alertdialog')

	await press('Trash')
	await waitPastLimit()

	expect(spinning()).toBe(true)
	expect(screen.queryByText(NO_RESPONSE)).toBeNull()
})
