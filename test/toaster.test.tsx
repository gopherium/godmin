// SPDX-License-Identifier: Apache-2.0

import { speak } from '@wordpress/a11y'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useEffect } from 'react'
import { afterEach, beforeEach, expect, expectTypeOf, onTestFinished, test, vi } from 'vitest'

import manifest from '../package.json'
import { FormDialog } from '../src/index.js'
import { getAnnouncement, installTestEnvironment, renderAdmin } from '../src/testing.js'
import { Toaster, useToaster } from '../src/toaster.js'
import type { ToastAction, ToasterHandle, ToasterProps } from '../src/toaster.js'

vi.mock('@wordpress/a11y', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@wordpress/a11y')>()
	return { ...actual, speak: vi.fn(actual.speak) }
})

installTestEnvironment()
beforeEach(() => {
	vi.mocked(speak).mockClear()
})
afterEach(() => {
	vi.useRealTimers()
	Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations')
})

/**
 * Returns the toast region, wherever the toaster draws it.
 * @returns The region element.
 */
function region(): HTMLElement {
	return document.querySelector('.godmin-toasts') as HTMLElement
}

/**
 * Renders a button that raises a toast when pressed.
 * @param props - The message and optional action the toast carries.
 * @returns The trigger element.
 */
function Raise({ message, action }: { message: string; action?: ToastAction }) {
	const toaster = useToaster()
	return (
		<button type="button" onClick={() => toaster.show(message, action)}>
			Raise
		</button>
	)
}

/**
 * Renders a button that raises several toasts at once when pressed, in one render.
 * @param props - The messages of the toasts, oldest first.
 * @returns The trigger element.
 */
function RaiseAll({ messages }: { messages: string[] }) {
	const toaster = useToaster()
	return (
		<button type="button" onClick={() => messages.forEach((message) => toaster.show(message))}>
			Raise all
		</button>
	)
}

/**
 * Renders a toaster around a button that raises one toast, and presses it.
 * @param message - The message the toast carries.
 * @param action - The action the toast offers, none for a plain toast.
 */
function raiseToast(message: string, action?: ToastAction): void {
	renderAdmin(
		<Toaster>
			<Raise message={message} action={action} />
		</Toaster>,
	)
	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))
}

/**
 * Raises the toast a trash offers to undo.
 * @param onAct - The undo the toast runs.
 */
function raiseUndo(onAct: () => void = vi.fn()): void {
	raiseToast('Post moved to trash', { label: 'Undo', onAct })
}

/**
 * Hands the toaster handle out once rendered, so a test can keep it past the region.
 * @param props - The handler taking the handle.
 * @returns Nothing visible.
 */
function Keep({ onHandle }: { onHandle: (handle: ToasterHandle) => void }) {
	const toaster = useToaster()
	useEffect(() => {
		onHandle(toaster)
	}, [toaster, onHandle])
	return null
}

/**
 * Settles a held animation, then waits for the region to catch up.
 * @param end - The call that settles the animation.
 * @returns The wait.
 */
function settle(end: () => void): Promise<void> {
	return act(async () => {
		end()
		await new Promise((wait) => setTimeout(wait, 0))
	})
}

/**
 * Makes every element report one running fade until a returned call settles it.
 * @returns The calls that finish the fade or cut it short, each waiting for the region to catch up.
 */
function holdFade(): { finish: () => Promise<void>, cutShort: () => Promise<void> } {
	let resolve = () => {}
	let reject = () => {}
	const finished = new Promise<void>((done, fail) => {
		resolve = done
		reject = () => fail(new Error('The fade was cut short.'))
	})
	finished.catch(() => undefined)
	Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
		configurable: true,
		value: () => [{ finished }],
	})
	return { finish: () => settle(resolve), cutShort: () => settle(reject) }
}

/**
 * Makes the item of a toast report the fade of its toast and its own closing when asked for every animation in it.
 * @returns The calls that end the fade and the closing, each waiting for the region to catch up.
 */
function holdMotion(): { endFade: () => Promise<void>, endClosing: () => Promise<void> } {
	const ends: (() => void)[] = []
	const [fade, closing] = [0, 1].map(() => new Promise<void>((done) => ends.push(done)))
	Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
		configurable: true,
		value(this: HTMLElement, options?: GetAnimationsOptions) {
			const asked = this.classList.contains('godmin-toasts__item') && options?.subtree === true
			return asked ? [{ finished: fade }, { finished: closing }] : []
		},
	})
	return { endFade: () => settle(ends[0]), endClosing: () => settle(ends[1]) }
}

/**
 * Returns the item that holds a toast in the toast region.
 * @param message - The message of the toast.
 * @returns The item element.
 */
function itemOf(message: string): HTMLElement {
	return screen.getByText(message).closest('.godmin-toasts__item') as HTMLElement
}

test('shows a message once a screen raises one', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Post moved to trash" />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	expect(screen.getByText('Post moved to trash')).not.toBeNull()
})

test('announces the message rather than the action beside it', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Post moved to trash" action={{ label: 'Undo', onAct: vi.fn() }} />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	expect(getAnnouncement()).toContain('Post moved to trash')
	expect(getAnnouncement()).not.toContain('Undo')
})

test('announces each message once, politely, when a screen raises it', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Post moved to trash" action={{ label: 'Undo', onAct: vi.fn() }} />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))
	fireEvent.click(screen.getByText('Post moved to trash'))

	expect(speak).toHaveBeenCalledOnce()
	expect(speak).toHaveBeenCalledWith('Post moved to trash', 'polite')
})

test('asks the application for the announcer, so the page keeps one live region', () => {
	const peers: Record<string, string> = manifest.peerDependencies

	expect(peers['@wordpress/a11y']).toBe('>=5.4.1 <6.0.0')
	expect(manifest.devDependencies['@wordpress/a11y']).toBe('5.4.1')
})

test('leaves the toast region silent, since the live region already spoke', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	expect(region().querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull()
	expect(region().hasAttribute('aria-live')).toBe(false)
})

test('draws a plain toast as one snackbar button inside the toast region', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	const toast = screen.getByRole('button', { name: 'Saved' })
	expect(toast.classList.contains('godmin-toast')).toBe(true)
	expect(toast.classList.contains('godmin-toast--plain')).toBe(true)
	expect(toast.closest('.godmin-toasts')).toBe(region())
})

test('clears a plain toast on a click anywhere on it', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)
	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	fireEvent.click(screen.getByRole('button', { name: 'Saved' }))

	expect(screen.queryByText('Saved')).toBeNull()
})

test('clears only the toast the reader clicked and keeps the others', () => {
	renderAdmin(
		<Toaster>
			<Raise message="First" />
			<Raise message="Second" />
		</Toaster>,
	)
	for (const raise of screen.getAllByRole('button', { name: 'Raise' })) {
		fireEvent.click(raise)
	}

	fireEvent.click(screen.getByRole('button', { name: 'First' }))

	expect(screen.queryByText('First')).toBeNull()
	expect(screen.getByRole('button', { name: 'Second' })).not.toBeNull()
})

test('offers no close button on a plain toast', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	expect(screen.queryByRole('button', { name: 'Dismiss this notice' })).toBeNull()
	expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
})

test('tells the reader a click clears a plain toast', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	expect(screen.getByRole('button', { name: 'Saved', description: 'Dismiss this notice' })).not.toBeNull()
})

test('tells the reader a click clears a plain toast in the words the application gives', () => {
	renderAdmin(
		<Toaster dismissLabel="Close">
			<Raise message="Saved" />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	expect(screen.getByRole('button', { name: 'Saved', description: 'Close' })).not.toBeNull()
})

test('draws a toast with an action as the message and the action, in that order', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Post moved to trash" action={{ label: 'Undo', onAct: vi.fn() }} />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	const toast = screen.getByText('Post moved to trash').parentElement
	expect(toast?.classList.contains('godmin-toast')).toBe(true)
	expect(toast?.closest('.godmin-toasts')).toBe(region())
	expect([...(toast?.children ?? [])].map((part) => part.className)).toEqual([
		'godmin-toast__message',
		'godmin-toast__action',
	])
})

test('leaves the action the only control of a toast with an action, with no tab stop on its body', () => {
	raiseUndo()
	const toast = screen.getByText('Post moved to trash').parentElement as HTMLElement
	const controls = [...toast.querySelectorAll('button, [tabindex], [role]')]

	expect(controls.map((control) => control.textContent)).toEqual(['Undo'])
	expect(toast.hasAttribute('role')).toBe(false)
	expect(toast.hasAttribute('tabindex')).toBe(false)
	expect(region().textContent).not.toContain('✕')
})

test('keeps a toast with an action from being a button itself, so no button sits inside another', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Post moved to trash" action={{ label: 'Undo', onAct: vi.fn() }} />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	expect(screen.queryByRole('button', { name: /Post moved to trash/ })).toBeNull()
	expect(region().querySelector('button button, [role="button"] button')).toBeNull()
})

test('shows no tooltip on a plain toast, as the snackbar shows none', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	expect(screen.getByRole('button', { name: 'Saved' }).hasAttribute('title')).toBe(false)
})

test('keeps the hint of a plain toast out of the toast region, so the region holds only toasts', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	expect([...region().children].map((toast) => toast.textContent)).toEqual(['Saved'])
	expect(screen.getByText('Dismiss this notice').hidden).toBe(true)
})

test('runs the action and clears the toast that offered it', () => {
	const onAct = vi.fn()
	raiseUndo(onAct)

	fireEvent.click(screen.getByRole('button', { name: 'Undo' }))

	expect(onAct).toHaveBeenCalledOnce()
	expect(screen.queryByText('Post moved to trash')).toBeNull()
})

test('clears a toast before its action runs, so a toast the action raises pushes out no other', () => {
	let kept: ToasterHandle | undefined
	renderAdmin(
		<Toaster>
			<Keep onHandle={(handle) => (kept = handle)} />
		</Toaster>,
	)
	const toaster = kept as ToasterHandle
	act(() => {
		toaster.show('First')
		toaster.show('Second')
		toaster.show('Post moved to trash', { label: 'Undo', onAct: () => toaster.show('Post restored') })
	})

	fireEvent.click(screen.getByRole('button', { name: 'Undo' }))

	expect([...region().children].map((toast) => toast.textContent)).toEqual(['First', 'Second', 'Post restored'])
})

test.each([
	['its message', (toast: HTMLElement) => toast.querySelector('.godmin-toast__message') as HTMLElement],
	['its padding', (toast: HTMLElement) => toast],
])('clears a toast with an action on a click on %s, without running the action', (_case, clicked) => {
	const onAct = vi.fn()
	raiseUndo(onAct)
	const toast = screen.getByText('Post moved to trash').parentElement as HTMLElement

	fireEvent.click(clicked(toast))

	expect(onAct).not.toHaveBeenCalled()
	expect(screen.queryByText('Post moved to trash')).toBeNull()
})

test('keeps a leaving toast on screen until its fade ends, and lets nobody press it meanwhile', async () => {
	const fade = holdFade()
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)
	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	fireEvent.click(screen.getByRole('button', { name: 'Saved' }))

	const leaving = screen.getByText('Saved')
	expect(leaving.classList.contains('godmin-toast--leaving')).toBe(true)
	expect(leaving.getAttribute('aria-hidden')).toBe('true')
	expect(leaving.tabIndex).toBe(-1)
	expect(fireEvent.mouseDown(leaving), 'the press moves the focus onto the leaving toast').toBe(false)

	await fade.finish()

	expect(screen.queryByText('Saved')).toBeNull()
})

test('clears a leaving toast whose fade was cut short', async () => {
	const fade = holdFade()
	renderAdmin(
		<Toaster>
			<Raise message="Saved" action={{ label: 'Undo', onAct: vi.fn() }} />
		</Toaster>,
	)
	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))
	fireEvent.click(screen.getByText('Saved'))
	expect(screen.getByText('Saved')).not.toBeNull()

	await fade.cutShort()

	expect(screen.queryByText('Saved')).toBeNull()
})

test('gives each toast an item of its own in the toast region, so the space it takes can grow and close', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
			<Raise message="Post moved to trash" action={{ label: 'Undo', onAct: vi.fn() }} />
		</Toaster>,
	)
	for (const raise of screen.getAllByRole('button', { name: 'Raise' })) {
		fireEvent.click(raise)
	}

	const items = [...region().children]
	expect(items.map((item) => item.className)).toEqual(['godmin-toasts__item', 'godmin-toasts__item'])
	expect(items.map((item) => [...item.children].map((inner) => inner.className))).toEqual([
		['godmin-toasts__item-inner'],
		['godmin-toasts__item-inner'],
	])
	expect(items.map((item) => item.firstElementChild?.firstElementChild?.className)).toEqual([
		'godmin-toast godmin-toast--plain',
		'godmin-toast',
	])
})

test('closes the item of a leaving toast and keeps the other items open', () => {
	holdFade()
	renderAdmin(
		<Toaster>
			<Raise message="First" />
			<Raise message="Second" />
		</Toaster>,
	)
	for (const raise of screen.getAllByRole('button', { name: 'Raise' })) {
		fireEvent.click(raise)
	}

	fireEvent.click(screen.getByRole('button', { name: 'First' }))

	expect(itemOf('First').className).toBe('godmin-toasts__item godmin-toasts__item--leaving')
	expect(itemOf('Second').className).toBe('godmin-toasts__item')
})

test('keeps a leaving toast on the page until its fade and the closing of its item both end', async () => {
	const motion = holdMotion()
	raiseToast('Saved')

	fireEvent.click(screen.getByRole('button', { name: 'Saved' }))
	await motion.endFade()

	expect(itemOf('Saved')).not.toBeNull()
	await motion.endClosing()
	expect(screen.queryByText('Saved')).toBeNull()
})

test('lets nobody press a toast with an action while it fades out', () => {
	holdFade()
	const onAct = vi.fn()
	renderAdmin(
		<Toaster>
			<Raise message="Saved" action={{ label: 'Undo', onAct }} />
		</Toaster>,
	)
	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	fireEvent.click(screen.getByText('Saved'))

	const leaving = screen.getByText('Saved').parentElement as HTMLElement
	const undo = screen.getByRole('button', { name: 'Undo', hidden: true })
	expect(leaving.classList.contains('godmin-toast--leaving')).toBe(true)
	expect(leaving.getAttribute('aria-hidden')).toBe('true')
	expect(undo.tabIndex).toBe(-1)
	expect(fireEvent.mouseDown(undo), 'the press moves the focus onto the leaving action').toBe(false)
	fireEvent.click(undo)
	expect(onAct).not.toHaveBeenCalled()
})

test('draws a toast that is not leaving without the leaving look', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	const toast = screen.getByRole('button', { name: 'Saved' })
	expect(toast.classList.contains('godmin-toast--leaving')).toBe(false)
	expect(toast.hasAttribute('aria-hidden')).toBe(false)
	expect(toast.hasAttribute('tabindex')).toBe(false)
	expect(fireEvent.mouseDown(toast), 'a press on a toast that stays').toBe(true)
})

test('clears a toast nobody touched once its time is up', () => {
	vi.useFakeTimers()
	renderAdmin(
		<Toaster dismissAfter={5000}>
			<Raise message="Saved" />
		</Toaster>,
	)
	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))
	expect(screen.getByText('Saved')).not.toBeNull()

	act(() => {
		vi.advanceTimersByTime(5000)
	})

	expect(screen.queryByText('Saved')).toBeNull()
})

test('clears a toast nobody touched after six seconds when the application sets no time', () => {
	vi.useFakeTimers()
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)
	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	act(() => {
		vi.advanceTimersByTime(5999)
	})
	expect(screen.getByText('Saved')).not.toBeNull()

	act(() => {
		vi.advanceTimersByTime(1)
	})
	expect(screen.queryByText('Saved')).toBeNull()
})

test('keeps a toast with an action ten seconds when the application sets no time', () => {
	vi.useFakeTimers()
	raiseUndo()

	act(() => {
		vi.advanceTimersByTime(9999)
	})
	expect(screen.getByText('Post moved to trash')).not.toBeNull()

	act(() => {
		vi.advanceTimersByTime(1)
	})
	expect(screen.queryByText('Post moved to trash')).toBeNull()
})

test('keeps a toast with an action as long as the application asks', () => {
	vi.useFakeTimers()
	renderAdmin(
		<Toaster actionDismissAfter={8000}>
			<Raise message="Post moved to trash" action={{ label: 'Undo', onAct: vi.fn() }} />
		</Toaster>,
	)
	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	act(() => {
		vi.advanceTimersByTime(7999)
	})
	expect(screen.getByText('Post moved to trash')).not.toBeNull()

	act(() => {
		vi.advanceTimersByTime(1)
	})
	expect(screen.queryByText('Post moved to trash')).toBeNull()
})

test('times a toast with no action and one with an action apart', () => {
	vi.useFakeTimers()
	renderAdmin(
		<Toaster dismissAfter={2000} actionDismissAfter={4000}>
			<Raise message="Saved" />
			<Raise message="Post moved to trash" action={{ label: 'Undo', onAct: vi.fn() }} />
		</Toaster>,
	)
	for (const raise of screen.getAllByRole('button', { name: 'Raise' })) {
		fireEvent.click(raise)
	}

	act(() => {
		vi.advanceTimersByTime(2000)
	})
	expect(screen.queryByText('Saved')).toBeNull()
	expect(screen.getByText('Post moved to trash')).not.toBeNull()

	act(() => {
		vi.advanceTimersByTime(2000)
	})
	expect(screen.queryByText('Post moved to trash')).toBeNull()
})

test('keeps three toasts at most when the application sets no limit, dropping the oldest', () => {
	renderAdmin(
		<Toaster>
			<Raise message="First" />
			<Raise message="Second" />
			<Raise message="Third" />
			<Raise message="Fourth" />
		</Toaster>,
	)

	for (const raise of screen.getAllByRole('button', { name: 'Raise' })) {
		fireEvent.click(raise)
	}

	expect(screen.queryByText('First')).toBeNull()
	expect([...region().children].map((item) => item.textContent)).toEqual(['Second', 'Third', 'Fourth'])
})

test('drops at once a toast already past the limit as it first shows, so it never flashes or holds its space', () => {
	holdFade()
	renderAdmin(
		<Toaster>
			<RaiseAll messages={['First', 'Second', 'Third', 'Fourth']} />
		</Toaster>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise all' }))

	expect(screen.queryByText('First')).toBeNull()
	expect([...region().children].map((item) => item.textContent)).toEqual(['Second', 'Third', 'Fourth'])
})

test('keeps as many toasts as the application asks', () => {
	renderAdmin(
		<Toaster limit={2}>
			<Raise message="First" />
			<Raise message="Second" />
			<Raise message="Third" />
		</Toaster>,
	)

	for (const raise of screen.getAllByRole('button', { name: 'Raise' })) {
		fireEvent.click(raise)
	}

	expect(screen.queryByText('First')).toBeNull()
	expect(screen.getByText('Second')).not.toBeNull()
	expect(screen.getByText('Third')).not.toBeNull()
})

test('fades out the toast dropped past the limit before it goes', async () => {
	const fade = holdFade()
	renderAdmin(
		<Toaster limit={1}>
			<Raise message="First" />
			<Raise message="Second" />
		</Toaster>,
	)
	const [first, second] = screen.getAllByRole('button', { name: 'Raise' })
	fireEvent.click(first)

	fireEvent.click(second)

	expect(screen.getByText('First').classList.contains('godmin-toast--leaving')).toBe(true)
	expect(screen.getByText('Second').classList.contains('godmin-toast--leaving')).toBe(false)
	await fade.finish()
	expect(screen.queryByText('First')).toBeNull()
})

test('counts only the toasts still showing against the limit, not those fading out', () => {
	holdFade()
	renderAdmin(
		<Toaster limit={2}>
			<Raise message="First" />
			<Raise message="Second" />
			<Raise message="Third" />
		</Toaster>,
	)
	const [first, second, third] = screen.getAllByRole('button', { name: 'Raise' })
	fireEvent.click(first)
	fireEvent.click(second)
	fireEvent.click(screen.getByRole('button', { name: 'Second' }))

	fireEvent.click(third)

	expect(screen.getByText('First').classList.contains('godmin-toast--leaving')).toBe(false)
	expect(screen.getByText('Second').classList.contains('godmin-toast--leaving')).toBe(true)
	expect(screen.getByText('Third').classList.contains('godmin-toast--leaving')).toBe(false)
})

test('forgets the timer of a toast dropped past the limit', () => {
	vi.useFakeTimers()
	renderAdmin(
		<Toaster limit={1}>
			<Raise message="First" />
			<Raise message="Second" />
		</Toaster>,
	)

	const [first, second] = screen.getAllByRole('button', { name: 'Raise' })
	fireEvent.click(first)
	const running = vi.getTimerCount()

	fireEvent.click(second)

	expect(screen.queryByText('First')).toBeNull()
	expect(vi.getTimerCount()).toBe(running)
})

test('forgets the timer of a toast the reader dismissed', () => {
	vi.useFakeTimers()
	raiseUndo()
	const running = vi.getTimerCount()

	fireEvent.click(screen.getByText('Post moved to trash'))

	expect(vi.getTimerCount()).toBe(running - 1)
})

test('forgets the timer of a dismissed toast as soon as it starts fading out', () => {
	holdFade()
	vi.useFakeTimers()
	raiseUndo()
	const running = vi.getTimerCount()

	fireEvent.click(screen.getByText('Post moved to trash'))

	expect(screen.getByText('Post moved to trash')).not.toBeNull()
	expect(vi.getTimerCount()).toBe(running - 1)
})

test('forgets the timer of a toast whose action ran', () => {
	vi.useFakeTimers()
	raiseUndo()
	const running = vi.getTimerCount()

	fireEvent.click(screen.getByRole('button', { name: 'Undo' }))

	expect(vi.getTimerCount()).toBe(running - 1)
})

test('forgets every timer when the region goes away', () => {
	vi.useFakeTimers()
	const { unmount } = renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)
	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))
	const running = vi.getTimerCount()

	unmount()

	expect(vi.getTimerCount()).toBe(running - 1)
})

test('shows a message a screen raises as it mounts', () => {
	renderAdmin(
		<Toaster>
			<Keep
				onHandle={(handle) => {
					handle.show('Welcome back')
				}}
			/>
		</Toaster>,
	)

	expect(screen.getByText('Welcome back')).not.toBeNull()
})

test('shows a message under strict mode, which mounts the region twice', () => {
	render(
		<StrictMode>
			<Toaster>
				<Raise message="Saved twice over" />
			</Toaster>
		</StrictMode>,
	)

	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))

	expect(screen.getByRole('button', { name: 'Saved twice over' })).not.toBeNull()
})

/**
 * Raises a toast as it mounts, as a screen announcing its arrival does.
 * @returns Nothing visible.
 */
function Greet() {
	const toaster = useToaster()
	useEffect(() => {
		toaster.show('Welcome back')
	}, [toaster])
	return null
}

test('clears a toast raised as a screen mounts under strict mode once its time is up', () => {
	vi.useFakeTimers()
	render(
		<StrictMode>
			<Toaster dismissAfter={5000}>
				<Greet />
			</Toaster>
		</StrictMode>,
	)
	expect(screen.getAllByText('Welcome back').length).toBeGreaterThan(0)

	act(() => {
		vi.advanceTimersByTime(5000)
	})

	expect(screen.queryByText('Welcome back')).toBeNull()
})

test('raises nothing once the region is gone', () => {
	vi.useFakeTimers()
	const handles: ToasterHandle[] = []
	const { unmount } = renderAdmin(
		<Toaster>
			<Keep
				onHandle={(handle) => {
					handles.push(handle)
				}}
			/>
		</Toaster>,
	)
	unmount()
	const running = vi.getTimerCount()

	handles[0].show('Saved')

	expect(vi.getTimerCount()).toBe(running)
	expect(speak).not.toHaveBeenCalled()
})

test('lets go of the timer of a toast whose time ran out, so the region has none left to clear', () => {
	vi.useFakeTimers()
	const { unmount } = renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)
	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))
	act(() => {
		vi.advanceTimersByTime(6000)
	})
	expect(screen.queryByText('Saved')).toBeNull()
	const cleared = vi.spyOn(globalThis, 'clearTimeout')

	unmount()

	expect(cleared).not.toHaveBeenCalled()
	cleared.mockRestore()
})

test('holds every message raised, the newest at the bottom', () => {
	renderAdmin(
		<Toaster>
			<Raise message="First" />
			<Raise message="Second" />
		</Toaster>,
	)

	const [first, second] = screen.getAllByRole('button', { name: 'Raise' })
	fireEvent.click(first)
	fireEvent.click(second)

	expect([...region().children].map((item) => item.textContent)).toEqual(['First', 'Second'])
})

test('lets the toast region take focus from script but not from the tab key', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)

	expect(region().getAttribute('tabindex')).toBe('-1')
})

test.each([
	['a focused toast leaves through its action', 'Undo'],
	['a toast holding focus is clicked away on its body', 'Post moved to trash'],
])('hands focus to the toast region when %s', (_case, clicked) => {
	raiseUndo()
	screen.getByRole('button', { name: 'Undo' }).focus()

	fireEvent.click(screen.getByText(clicked))

	expect(document.activeElement).toBe(region())
})

test('hands focus to the toast region when a focused plain toast is clicked away', () => {
	raiseToast('Saved')
	const toast = screen.getByRole('button', { name: 'Saved' })
	toast.focus()

	fireEvent.click(toast)

	expect(document.activeElement).toBe(region())
})

test('hands focus to the toast region when a focused toast runs out of time', () => {
	vi.useFakeTimers()
	raiseUndo()
	screen.getByRole('button', { name: 'Undo' }).focus()

	act(() => {
		vi.advanceTimersByTime(10000)
	})

	expect(screen.queryByText('Post moved to trash')).toBeNull()
	expect(document.activeElement).toBe(region())
})

test('moves focus out of a toast running out of time before the toast is hidden, as a browser renders', async () => {
	renderAdmin(
		<Toaster actionDismissAfter={1}>
			<Raise message="Post moved to trash" action={{ label: 'Undo', onAct: vi.fn() }} />
		</Toaster>,
	)
	fireEvent.click(screen.getByRole('button', { name: 'Raise' }))
	screen.getByRole('button', { name: 'Undo' }).focus()
	const toast = screen.getByText('Post moved to trash').parentElement as HTMLElement
	const holder = region()
	const observers: MutationObserver[] = []
	const focusOnceHidden = new Promise<Element | null>((resolve) => {
		const turnedHidden = new MutationObserver(() => resolve(document.activeElement))
		const removed = new MutationObserver(() => resolve(null))
		turnedHidden.observe(toast, { attributeFilter: ['aria-hidden'] })
		removed.observe(holder, { childList: true })
		observers.push(turnedHidden, removed)
	})
	const acting = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
	Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', false)
	onTestFinished(() => {
		Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', acting)
		for (const observer of observers) {
			observer.disconnect()
		}
	})

	expect(await focusOnceHidden).toBe(holder)
})

test('hands focus to the toast region before a focused toast starts fading out', () => {
	holdFade()
	raiseToast('Saved')
	const toast = screen.getByRole('button', { name: 'Saved' })
	toast.focus()

	fireEvent.click(toast)

	expect(screen.getByText('Saved').getAttribute('aria-hidden')).toBe('true')
	expect(document.activeElement).toBe(region())
})

/**
 * Renders a form dialog holding a button that raises a toast.
 * @returns The dialog.
 */
function DialogThatRaises() {
	return (
		<FormDialog title="Add Page" submitLabel="Add" onSubmit={() => ({ close: false })} onClose={vi.fn()}>
			<Raise message="Injected failure for the measurement." />
		</FormDialog>
	)
}

test('keeps the toast region inside the application under an open dialog, as WordPress does its snackbar', async () => {
	const { container } = renderAdmin(
		<Toaster>
			<DialogThatRaises />
		</Toaster>,
	)

	fireEvent.click(await screen.findByRole('button', { name: 'Raise' }))

	expect(screen.getByRole('dialog', { name: 'Add Page' })).not.toBeNull()
	expect(region().textContent).toBe('Injected failure for the measurement.')
	expect(region().closest('[data-wp-compat-overlay-slot]')).toBeNull()
	expect(container.contains(region())).toBe(true)
})

test.each(['none', 'moderate', 'pronounced'] as const)(
	'gives the toasts the %s corner preset of the application, as the snackbar of components 45.2 takes it',
	(preset) => {
		renderAdmin(
			<Toaster>
				<Raise message="Saved" />
			</Toaster>,
			{ cornerRadius: preset },
		)
		const raise = screen.getByRole('button', { name: 'Raise' })

		fireEvent.click(raise)

		const cornerPresetOf = (element: Element) =>
			element.closest('[data-wpds-corner-radius]')?.getAttribute('data-wpds-corner-radius')
		expect(cornerPresetOf(screen.getByRole('button', { name: 'Saved' }))).toBe(preset)
		expect(cornerPresetOf(region())).toBe(preset)
		expect(cornerPresetOf(raise)).toBe(preset)
		expect(region().closest('[data-wpds-corner-radius]')).toBe(raise.closest('[data-wpds-corner-radius]'))
	},
)

test('leaves focus where it was when a toast it is not in leaves', () => {
	renderAdmin(
		<Toaster>
			<Raise message="Saved" />
		</Toaster>,
	)
	const raise = screen.getByRole('button', { name: 'Raise' })
	fireEvent.click(raise)
	raise.focus()

	fireEvent.click(screen.getByRole('button', { name: 'Saved' }))

	expect(document.activeElement).toBe(raise)
})

test('hands out a toaster handle that only shows messages', () => {
	let kept: ToasterHandle | undefined
	renderAdmin(
		<Toaster>
			<Keep onHandle={(handle) => (kept = handle)} />
		</Toaster>,
	)

	expect(Object.keys(kept as ToasterHandle)).toEqual(['show'])
})

test('takes no name length', () => {
	expectTypeOf<ToasterProps>().not.toHaveProperty('nameLength')
	expectTypeOf<ToasterHandle>().not.toHaveProperty('name')
})

test('tells a screen it forgot the region rather than failing silently', () => {
	const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})

	expect(() => renderAdmin(<Raise message="Saved" />)).toThrow(/Toaster/)

	quiet.mockRestore()
})
