// SPDX-License-Identifier: Apache-2.0

import {
	Link,
	Outlet,
	RouterProvider,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	useNavigate,
} from '@tanstack/react-router'
import { act, cleanup, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { InputControl } from '@wordpress/ui'
import { type ReactElement, useState } from 'react'
import { expect, onTestFinished, test, vi } from 'vitest'

import { UnsavedChangesDialog } from '../src/router'
import { installTestEnvironment, renderAdmin } from '../src/testing.js'

installTestEnvironment()

/** The phone the record holds before any edit. */
const STORED_PHONE = '184467235'

/** The address of the record the tests open. */
const RECORD = '/contacts/42'

/** The selector of the confirm the guard asks. */
const CONFIRM_SELECTOR = '[role="alertdialog"]'

/** Renders a record with a phone field and its guard, its handlers that save and leave, and links to leave it by. */
function RecordScreen() {
	const navigate = useNavigate()
	const [storedPhone, setStoredPhone] = useState(STORED_PHONE)
	const [phone, setPhone] = useState(STORED_PHONE)
	const save = () => setStoredPhone(phone)
	return (
		<>
			<Link to="/contacts">Contacts</Link>
			<Link to="/tasks">Tasks</Link>
			<Link to={RECORD} search={{ sort: 'name' }}>
				Sort
			</Link>
			<InputControl label="Phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
			<button type="button" onClick={save}>
				Save
			</button>
			<button
				type="button"
				onClick={() => {
					save()
					void navigate({ to: '/contacts', ignoreBlocker: true })
				}}
			>
				Save and close
			</button>
			<button
				type="button"
				onClick={() => {
					save()
					void navigate({ to: '/contacts' })
				}}
			>
				Save and leave
			</button>
			<UnsavedChangesDialog
				isDirty={phone !== storedPhone}
				title="Discard changes?"
				description="Your changes to Maria Perez are not saved."
				discardLabel="Discard"
				keepLabel="Keep editing"
			/>
		</>
	)
}

/** A save the test ends by hand, as a server answers it. */
interface PendingSave {
	/** What the Save of the record waits on. */
	promise: Promise<void>
	/** Ends the save as one that worked. */
	resolve: () => void
	/** Ends the save as one that failed. */
	reject: (reason: Error) => void
}

/** Returns a new save the test ends by hand. */
function pendingSave(): PendingSave {
	let resolve: () => void = () => {}
	let reject: (reason: Error) => void = () => {}
	const promise = new Promise<void>((resolvePromise, rejectPromise) => {
		resolve = resolvePromise
		reject = rejectPromise
	})
	return { promise, resolve, reject }
}

/** Renders a record with a phone field, its guard, a link to leave by, and a Save that waits on the test's answer. */
function RecordScreenWithPendingSave({ saveAnswer }: { saveAnswer: PendingSave }) {
	const [storedPhone, setStoredPhone] = useState(STORED_PHONE)
	const [phone, setPhone] = useState(STORED_PHONE)
	const [isSaving, setIsSaving] = useState(false)
	const save = () => {
		const sentPhone = phone
		setIsSaving(true)
		void saveAnswer.promise.then(
			() => {
				setStoredPhone(sentPhone)
				setIsSaving(false)
			},
			() => setIsSaving(false),
		)
	}
	return (
		<>
			<Link to="/contacts">Contacts</Link>
			<InputControl label="Phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
			<button type="button" onClick={save}>
				Save
			</button>
			<UnsavedChangesDialog
				isDirty={phone !== storedPhone}
				isSaving={isSaving}
				title="Discard changes?"
				description="Your changes to Maria Perez are not saved."
				discardLabel="Discard"
				keepLabel="Keep editing"
			/>
		</>
	)
}

/** What a test sets on the record it opens. */
interface RecordOptions {
	/** What the list waits for before it shows, settled at once when left out. */
	loadList?: () => Promise<void>
	/** What the record waits for before it shows, settled at once when left out. */
	loadRecord?: () => Promise<void>
	/** The screen the record address draws, the record with its save and leave handlers when left out. */
	recordScreen?: () => ReactElement
}

/**
 * Renders the record on a memory history, beside a list and a task screen.
 * @param options - What the list and the record wait for, and the screen of the record.
 * @returns The router, to read where it stands.
 */
function renderRecord({
	loadList = async () => undefined,
	loadRecord = async () => undefined,
	recordScreen = RecordScreen,
}: RecordOptions = {}) {
	const rootRoute = createRootRoute({ component: Outlet })
	const listRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/contacts',
		loader: loadList,
		component: () => <p>Contacts list</p>,
	})
	const tasksRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/tasks',
		component: () => <p>Tasks list</p>,
	})
	const recordRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/contacts/$id',
		loader: loadRecord,
		component: recordScreen,
		errorComponent: () => <p>The contact could not be loaded.</p>,
	})
	const router = createRouter({
		routeTree: rootRoute.addChildren([listRoute, tasksRoute, recordRoute]),
		history: createMemoryHistory({ initialEntries: [RECORD] }),
	})
	renderAdmin(<RouterProvider router={router} />)
	return router
}

/** Returns the confirm on show, or null. */
function card(): HTMLElement | null {
	return screen.queryByRole('alertdialog')
}

/** Returns the button of the confirm that reads as given. */
function cardButton(name: string): HTMLElement {
	return within(screen.getByRole('alertdialog')).getByRole('button', { name })
}

/** Opens the record and changes its phone, so it holds unsaved work. */
async function editRecord(loadList?: () => Promise<void>) {
	const router = renderRecord({ loadList })
	const user = userEvent.setup()
	const field = await screen.findByRole('textbox', { name: 'Phone' })
	await user.type(field, '0')
	return { router, user, field }
}

/**
 * Holds every motion an element runs from now on, as a browser holds a card through its exit.
 * @returns What ends the held motion.
 */
function holdMotion(): () => void {
	let release = () => {}
	const finished = new Promise<void>((done) => (release = done))
	const motion = { finished, effect: { getTiming: () => ({ duration: 200, iterations: 1 }) } }
	Object.defineProperty(Element.prototype, 'getAnimations', { configurable: true, value: () => [motion] })
	onTestFinished(() => {
		Reflect.deleteProperty(Element.prototype, 'getAnimations')
	})
	return release
}

/**
 * Watches the page from now on for a confirm drawn, however briefly.
 * @returns What tells whether a confirm has shown since the watch began.
 */
function watchForConfirm(): () => boolean {
	let hasConfirmShown = false
	const observer = new MutationObserver((changes) => {
		const addedElements = changes.flatMap(({ addedNodes }) => [...addedNodes]).filter((node) => node instanceof Element)
		hasConfirmShown ||= addedElements.some(
			(element) => element.matches(CONFIRM_SELECTOR) || element.querySelector(CONFIRM_SELECTOR) !== null,
		)
	})
	observer.observe(document.body, { childList: true, subtree: true })
	onTestFinished(() => observer.disconnect())
	return () => hasConfirmShown
}

/** Presses a link of the record and waits for the confirm it asks. */
async function askBy(user: ReturnType<typeof userEvent.setup>, name: string): Promise<HTMLElement> {
	await user.click(screen.getByRole('link', { name }))
	return screen.findByRole('alertdialog')
}

/** Waits long enough for a move that must not happen to show. */
async function waitForAnyMove(): Promise<void> {
	await act(async () => new Promise((resolve) => setTimeout(resolve, 20)))
}

/**
 * Opens the record whose Save waits on the test, edits and saves it, then presses Contacts, and checks nothing asked.
 * @returns The router, the user, the phone field, the save to answer, what reloads the record into its error page, and
 * what tells whether a confirm has shown.
 */
async function leaveWhileSaving() {
	const saveAnswer = pendingSave()
	const loadRecord = vi.fn(async () => undefined)
	const router = renderRecord({
		loadRecord,
		recordScreen: () => <RecordScreenWithPendingSave saveAnswer={saveAnswer} />,
	})
	const reloadIntoErrorPage = async () => {
		loadRecord.mockRejectedValue(new Error('The server is down.'))
		await act(async () => router.invalidate())
	}
	const user = userEvent.setup()
	const hasConfirmShown = watchForConfirm()
	const field = await screen.findByRole('textbox', { name: 'Phone' })
	await user.type(field, '0')
	await user.click(screen.getByRole('button', { name: 'Save' }))

	await user.click(screen.getByRole('link', { name: 'Contacts' }))
	await waitForAnyMove()

	expect([hasConfirmShown(), router.state.location.pathname]).toEqual([false, RECORD])
	return { router, user, field, saveAnswer, reloadIntoErrorPage, hasConfirmShown }
}

test('asks nothing before a link leaves a record with no unsaved work', async () => {
	const router = renderRecord()
	const user = userEvent.setup()

	await user.click(await screen.findByRole('link', { name: 'Contacts' }))

	await screen.findByText('Contacts list')
	expect(router.state.location.pathname).toBe('/contacts')
	expect(card()).toBeNull()
})

test('asks in red with the words given before a link leaves a record with unsaved work', async () => {
	const { router, user } = await editRecord()

	const asking = await askBy(user, 'Contacts')

	expect(
		screen.getByRole('alertdialog', {
			name: 'Discard changes?',
			description: 'Your changes to Maria Perez are not saved.',
		}),
	).toBe(asking)
	expect(cardButton('Discard').className).toMatch(/irreversible/)
	expect(within(asking).getAllByRole('button').map(({ textContent }) => textContent)).toEqual([
		'Keep editing',
		'Discard',
	])
	expect(router.state.location.pathname).toBe(RECORD)
})

test.each(['the Keep editing button', 'Escape'])('stays on the record with its edits on %s', async (keepInput) => {
	const { router, user, field } = await editRecord()
	await askBy(user, 'Contacts')
	await waitFor(() => expect(document.activeElement).toBe(cardButton('Keep editing')))

	await (keepInput === 'Escape' ? user.keyboard('{Escape}') : user.click(cardButton('Keep editing')))

	await waitFor(() => expect(card()).toBeNull())
	expect(router.state.location.pathname).toBe(RECORD)
	expect((field as HTMLInputElement).value).toBe(`${STORED_PHONE}0`)
})

test('leaves on Discard only once the card has left', async () => {
	const { router, user } = await editRecord()
	await askBy(user, 'Contacts')
	const release = holdMotion()

	await user.click(cardButton('Discard'))
	await act(async () => new Promise((done) => setTimeout(done, 20)))
	expect([document.querySelector('[role="alertdialog"]') !== null, router.state.location.pathname]).toEqual([
		true,
		RECORD,
	])

	await act(async () => release())
	await screen.findByText('Contacts list')
	expect(router.state.location.pathname).toBe('/contacts')
})

test('asks nothing on a press after a save', async () => {
	const { router, user } = await editRecord()
	await user.click(screen.getByRole('button', { name: 'Save' }))

	await user.click(screen.getByRole('link', { name: 'Contacts' }))

	await screen.findByText('Contacts list')
	expect(router.state.location.pathname).toBe('/contacts')
	expect(card()).toBeNull()
})

test('asks nothing when one handler saves and leaves past the guard', async () => {
	const { router, user } = await editRecord()

	await user.click(screen.getByRole('button', { name: 'Save and close' }))

	await screen.findByText('Contacts list')
	expect(router.state.location.pathname).toBe('/contacts')
	expect(card()).toBeNull()
})

test(
	'leaves without asking when one handler saves and leaves without passing the guard, once the save has drawn',
	async () => {
		const { router, user } = await editRecord()
		const hasConfirmShown = watchForConfirm()

		await user.click(screen.getByRole('button', { name: 'Save and leave' }))

		await screen.findByText('Contacts list')
		expect(router.state.location.pathname).toBe('/contacts')
		expect(hasConfirmShown()).toBe(false)
	},
)

test('asks nothing when only the search of the record changes, and keeps its edits', async () => {
	const { router, user, field } = await editRecord()

	await user.click(screen.getByRole('link', { name: 'Sort' }))

	await waitFor(() => expect(router.state.location.search).toEqual({ sort: 'name' }))
	expect(router.state.location.pathname).toBe(RECORD)
	expect(card()).toBeNull()
	expect((field as HTMLInputElement).value).toBe(`${STORED_PHONE}0`)
})

test('keeps the reader from the next place on Keep editing in a card asked while a Discard still loads', async () => {
	let listShows = () => {}
	const { router, user } = await editRecord(async () => new Promise<void>((done) => (listShows = done)))
	await askBy(user, 'Contacts')
	await user.click(cardButton('Discard'))
	await waitFor(() => expect(router.state.location.pathname).toBe('/contacts'))
	await waitFor(() => expect(card()).toBeNull())

	await askBy(user, 'Tasks')
	await user.click(cardButton('Keep editing'))
	await waitFor(() => expect(card()).toBeNull())
	await act(async () => listShows())

	await screen.findByText('Contacts list')
	expect(router.state.location.pathname).toBe('/contacts')
})

test('waits for a running save before a link leaves, then leaves without asking once nothing is unsaved', async () => {
	const { router, saveAnswer, hasConfirmShown } = await leaveWhileSaving()

	await act(async () => saveAnswer.resolve())

	await screen.findByText('Contacts list')
	expect(router.state.location.pathname).toBe('/contacts')
	expect(hasConfirmShown()).toBe(false)
})

test(
	'waits for a running save before a link leaves, then asks once an edit made meanwhile is still unsaved',
	async () => {
		const { router, user, field, saveAnswer } = await leaveWhileSaving()
		await user.type(field, '1')

		await act(async () => saveAnswer.resolve())

		await screen.findByRole('alertdialog')
		expect([(field as HTMLInputElement).value, router.state.location.pathname]).toEqual([`${STORED_PHONE}01`, RECORD])
	},
)

test('waits for a running save before a link leaves, then asks once the save failed', async () => {
	const { router, field, saveAnswer } = await leaveWhileSaving()

	await act(async () => saveAnswer.reject(new Error('The customer is closed.')))

	await screen.findByRole('alertdialog')
	expect([(field as HTMLInputElement).value, router.state.location.pathname]).toEqual([`${STORED_PHONE}0`, RECORD])
})

test('leaves by the link pressed during a save once the record turns into its error page', async () => {
	const { router, reloadIntoErrorPage, hasConfirmShown } = await leaveWhileSaving()

	await reloadIntoErrorPage()

	await screen.findByText('Contacts list')
	expect([router.state.location.pathname, hasConfirmShown()]).toEqual(['/contacts', false])
})

test('stays on the error page the record turns into while the confirm still waits on the reader', async () => {
	const { router, saveAnswer, reloadIntoErrorPage } = await leaveWhileSaving()
	await act(async () => saveAnswer.reject(new Error('The customer is closed.')))
	await screen.findByRole('alertdialog')

	await reloadIntoErrorPage()
	await waitForAnyMove()

	screen.getByText('The contact could not be loaded.')
	expect([router.state.location.pathname, card()]).toEqual([RECORD, null])
})

test('stays where the app moved during a save, past a link pressed before', async () => {
	const { router } = await leaveWhileSaving()

	await act(async () => router.navigate({ to: '/tasks', ignoreBlocker: true }))
	await waitForAnyMove()

	screen.getByText('Tasks list')
	expect(router.state.location.pathname).toBe('/tasks')
})

test('keeps the address of the record when the whole app unmounts during a save, as at a sign out', async () => {
	const { router } = await leaveWhileSaving()

	cleanup()
	await waitForAnyMove()

	expect(router.history.location.pathname).toBe(RECORD)
})
