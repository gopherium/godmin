// SPDX-License-Identifier: Apache-2.0

import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { expect, expectTypeOf, onTestFinished, test, vi } from 'vitest'

import { ConfirmDialog, Page, Toaster, useBulkRun, useDialogRun, useListRun } from '../src/index'
import type { BulkFailure, BulkRun, BulkWords, DialogAnswer, DialogRun, ListRun } from '../src/index'
import { installTestEnvironment, renderAdmin } from '../src/testing.js'

installTestEnvironment()

/** An item a list shows. */
interface Post {
	/** The id of the item. */
	id: string
	/** The title of the item. */
	title: string
}

/** The two items the list shows. */
const POSTS: Post[] = [
	{ id: '1', title: 'Hello' },
	{ id: '2', title: 'Maria Perez' },
]

/** The two items and a third, for a run whose calls end one by one. */
const THREE: Post[] = [...POSTS, { id: '3', title: 'Goodbye' }]

/** The words a run over the list turns its outcome into. */
const WORDS: BulkWords<Post> = {
	done: (count, only) => (only === undefined ? `Moved to the trash: ${count}.` : `"${only.title}" moved to the trash.`),
	failed: (failures, asked) => `Not moved to the trash: ${failures.length} of ${asked}.`,
}

/** The words a dialog shows for a write past its time limit, those of WordPress. */
const NO_RESPONSE = 'Could not get a valid response from the server.'

/** The reason a dialog fires its signal with once its write ran past the time limit. */
const TIME_OUT = new DOMException(NO_RESPONSE, 'TimeoutError')

/** A write time limit in milliseconds short enough for a test to run past it. */
const SHORT_LIMIT = 20

/** What the screen runs and what it hands back to the test. */
interface Bench {
	/** The items the Trash button runs over. */
	items: Post[]
	/** The call made for each item. */
	call: (post: Post) => Promise<unknown>
	/** Reloads the list, given the items the run acted on. */
	refresh: (items: Post[]) => Promise<unknown>
	/** The words the run reports its outcome in. */
	words: BulkWords<Post>
	/** The signal the Rename button hands its dialog run, as a dialog hands the time limit's signal. */
	signal: AbortSignal
	/** The runs the Trash button started, in order. */
	runs: Promise<void>[]
	/** What each dialog run the Rename button started answers its dialog, in order. */
	answers: Promise<DialogAnswer | undefined>[]
	/** Whether the list reloaded on each render, in order. */
	reloads: boolean[]
	/** Whether the Trash button sits in a footer that turns inert while the list reloads, as DataViews' footer does. */
	inertFooter: boolean
	/** Whether Add Post sits in a header part, outside the list group, that turns inert while the list reloads. */
	inertHeader: boolean
}

/** How a run has settled so far. */
interface Settling {
	/** Whether the run is still going, resolved or rejected. */
	state: 'pending' | 'resolved' | 'rejected'
	/** What the run rejected with, once it did. */
	reason?: unknown
}

/**
 * Renders a list with a search field and a Trash button inside it, where DataViews draws its bulk bar, beside Add Post.
 * @param props - The bench the test set up.
 * @returns The page with its list.
 */
function TrashScreen({ bench }: { bench: Bench }) {
	const { run, listRef, isRefreshing } = useListRun('post publish', () => {})
	const bulkRun = useBulkRun<Post>(run, bench.refresh)
	const dialogRun = useDialogRun<Post>(run, bench.refresh)
	bench.reloads.push(isRefreshing)
	return (
		<Page
			title="Posts"
			isList
			listLabel="Posts"
			listRef={listRef}
			actions={
				<div inert={bench.inertHeader && isRefreshing}>
					<button type="button">Add Post</button>
				</div>
			}
		>
			<input type="search" aria-label="Search posts" />
			<p>Hello</p>
			<div inert={bench.inertFooter && isRefreshing}>
				<button type="button" onClick={() => bench.runs.push(bulkRun(bench.items, bench.call, bench.words))}>
					Trash
				</button>
				<button
					type="button"
					onClick={() => bench.answers.push(dialogRun(bench.items, bench.call, bench.words, bench.signal))}
				>
					Rename
				</button>
			</div>
		</Page>
	)
}

/**
 * Renders the list inside a toaster.
 * @param bench - The items, the call and the refresh the run takes.
 * @returns The bench, its runs filled as the Trash button starts them.
 */
function renderTrash(bench: Partial<Bench> = {}): Bench {
	const full: Bench = {
		items: POSTS,
		call: vi.fn(async () => undefined),
		refresh: vi.fn(async () => undefined),
		words: WORDS,
		signal: new AbortController().signal,
		runs: [],
		answers: [],
		reloads: [],
		inertFooter: false,
		inertHeader: false,
		...bench,
	}
	renderAdmin(
		<Toaster>
			<TrashScreen bench={full} />
		</Toaster>,
	)
	return full
}

/**
 * Presses Trash, focused first as a pointer press leaves it.
 */
function pressTrash(): void {
	const button = screen.getByRole('button', { name: 'Trash' })
	button.focus()
	fireEvent.click(button)
}

/**
 * Presses Trash and waits for the run to settle.
 * @param bench - The bench whose run to wait for.
 */
async function trash(bench: Bench): Promise<void> {
	pressTrash()
	await act(async () => {
		await bench.runs.at(-1)
	})
}

/**
 * Lets every promise already on its way run its callbacks, and React render what they changed.
 */
async function drain(): Promise<void> {
	await act(async () => {
		await new Promise((done) => setTimeout(done, 0))
	})
}

/**
 * Watches how a run settles.
 * @param run - The run to watch.
 * @returns How the run has settled so far, kept up to date.
 */
function watch(run: Promise<unknown>): Settling {
	const settling: Settling = { state: 'pending' }
	void run.then(
		() => {
			settling.state = 'resolved'
		},
		(reason: unknown) => {
			settling.state = 'rejected'
			settling.reason = reason
		},
	)
	return settling
}

/**
 * Returns a refresh the test ends or fails by hand.
 * @returns The refresh spy, the function that ends the reload it started and the one that fails it.
 */
function pendingRefresh() {
	let resolveRefresh = () => {}
	let rejectRefresh = (_reason: Error) => {}
	const refresh = vi.fn(
		async () =>
			new Promise<void>((resolve, reject) => {
				resolveRefresh = resolve
				rejectRefresh = reject
			}),
	)
	return { refresh, reload: () => resolveRefresh(), fail: (reason: Error) => rejectRefresh(reason) }
}

/**
 * Returns a call the test ends by hand, for every item at once or for one item at a time.
 * @returns The call spy, the function that finishes every call made so far, and the one that ends one item's call.
 */
function pendingCalls() {
	const settlersByPost = new Map<Post, { resolve: () => void; reject: (reason: Error) => void }>()
	const call = vi.fn(
		async (post: Post) =>
			new Promise<void>((resolve, reject) => {
				settlersByPost.set(post, { resolve, reject })
			}),
	)
	const finish = () => {
		for (const { resolve } of settlersByPost.values()) {
			resolve()
		}
	}
	const end = async (post: Post, isSuccess = true) => {
		const settlers = settlersByPost.get(post)
		await act(async () => (isSuccess ? settlers?.resolve() : settlers?.reject(new Error('refused'))))
		await drain()
	}
	return { call, finish, end }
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
 * Returns the messages of the toasts on screen.
 * @returns Each toast's text, oldest first.
 */
function toasts(): string[] {
	return [...document.querySelectorAll('.godmin-toast')].map((toast) => toast.textContent ?? '')
}

/**
 * Returns the list group a finished run focuses.
 * @returns The group named Posts.
 */
function listGroup(): HTMLElement {
	return screen.getByRole('group', { name: 'Posts' })
}

/**
 * Fails the call for the item titled Hello.
 * @param post - The item the call is made for.
 * @returns A promise that rejects for Hello and fulfils for every other item.
 */
async function failHello(post: Post): Promise<unknown> {
	if (post.title === 'Hello') {
		throw new Error('refused')
	}
	return undefined
}

/**
 * Fails every call.
 * @returns A promise that rejects.
 */
async function failAll(): Promise<unknown> {
	throw new Error('refused')
}

/**
 * Returns the trash words with an Undo that records the items it was handed.
 * @param undone - Where each Undo's items go.
 * @returns The words.
 */
function undoWords(undone: Post[][]): BulkWords<Post> {
	return { ...WORDS, undo: (items) => ({ label: 'Undo', onAct: () => void undone.push(items) }) }
}

test('offers Undo on the done toast once every item worked, handing it the items', async () => {
	const undone: Post[][] = []
	const bench = renderTrash({ words: undoWords(undone) })

	await trash(bench)
	const shown = toasts()
	fireEvent.click(screen.getByRole('button', { name: 'Undo' }))

	expect(shown).toEqual(['Moved to the trash: 2.Undo'])
	expect(undone).toEqual([POSTS])
})

test('hands Undo the items the run was given, though the caller emptied its own array during the run', async () => {
	const undone: Post[][] = []
	const items = [...POSTS]
	const bench = renderTrash({
		items,
		words: undoWords(undone),
		call: vi.fn(async () => {
			items.length = 0
		}),
	})

	await trash(bench)
	fireEvent.click(screen.getByRole('button', { name: 'Undo' }))

	expect(undone).toEqual([POSTS])
})

test('offers no Undo once an item failed, the failure toast standing alone', async () => {
	const bench = renderTrash({ words: undoWords([]), call: failHello })

	await trash(bench)

	expect(toasts()).toEqual(['Not moved to the trash: 1 of 2.'])
	expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
})

test('offers no action on the done toast when the words give no Undo', async () => {
	const bench = renderTrash()

	await trash(bench)

	expect(document.querySelector('.godmin-toast__action')).toBeNull()
})

/**
 * Renders a list whose confirm runs over the two items.
 * @param props - The call, the refresh, what runs once the confirm left and the reloads seen.
 * @returns The page with the confirm.
 */
function ConfirmedTrash({
	call,
	refresh,
	onClose,
	reloads,
}: Pick<Bench, 'call' | 'refresh' | 'reloads'> & { onClose: () => void }) {
	const { run, listRef, isRefreshing } = useListRun('post publish', () => {})
	const bulkRun = useBulkRun<Post>(run, refresh)
	reloads.push(isRefreshing)
	return (
		<Page title="Posts" isList listLabel="Posts" listRef={listRef}>
			<ConfirmDialog
				title="Move these posts to the trash?"
				confirmLabel="Trash"
				cancelLabel="Cancel"
				onConfirm={async () => bulkRun(POSTS, call, WORDS)}
				onClose={onClose}
			/>
		</Page>
	)
}

test('holds a confirm over a run busy until its last call ends, then closes it before the reload ends', async () => {
	const calls = pendingCalls()
	const refreshControls = pendingRefresh()
	const onClose = vi.fn()
	const reloads: boolean[] = []
	renderAdmin(
		<Toaster>
			<ConfirmedTrash call={calls.call} refresh={refreshControls.refresh} onClose={onClose} reloads={reloads} />
		</Toaster>,
	)
	const confirmButton = await screen.findByRole('button', { name: 'Trash' })

	await act(async () => {
		fireEvent.click(confirmButton)
	})
	await calls.end(POSTS[0])

	expect(reloads.at(-1), 'the list after the first call').toBe(true)
	expect(onClose, 'the close after the first call').not.toHaveBeenCalled()
	expect(confirmButton.getAttribute('aria-disabled'), 'the button after the first call').toBe('true')

	await calls.end(POSTS[1])

	expect(onClose, 'the close after the last call').toHaveBeenCalledOnce()
	expect(refreshControls.refresh, 'the reload after the last call').toHaveBeenCalledOnce()
	expect(reloads.at(-1), 'the list after the last call').toBe(true)
	await act(async () => refreshControls.reload())
})

test('runs one call per item, shows one toast in the given words, then refreshes the list', async () => {
	const order: string[] = []
	const bench = renderTrash({
		call: vi.fn(async (post: Post) => order.push(`call ${post.title}`)),
		refresh: vi.fn(async () => order.push('refresh')),
		words: {
			...WORDS,
			done: (count, only) => {
				order.push('toast')
				return WORDS.done(count, only)
			},
		},
	})

	await trash(bench)

	expect(order).toEqual(['call Hello', 'call Maria Perez', 'toast', 'refresh'])
	expect(bench.refresh).toHaveBeenCalledExactlyOnceWith(POSTS)
	expect(toasts()).toEqual(['Moved to the trash: 2.'])
})

test('names the one item in the toast when only one was asked', async () => {
	const bench = renderTrash({ items: [POSTS[1]] })

	await trash(bench)

	expect(toasts()).toEqual(['"Maria Perez" moved to the trash.'])
})

test('shows one toast with the failure words when an item failed, as the WordPress Trash does', async () => {
	const bench = renderTrash({ call: failHello })

	await trash(bench)

	expect(toasts()).toEqual(['Not moved to the trash: 1 of 2.'])
	expect(screen.queryByRole('alert')).toBeNull()
})

test('shows one toast with the failure words when every item failed', async () => {
	const bench = renderTrash({ call: failAll })

	await trash(bench)

	expect(toasts()).toEqual(['Not moved to the trash: 2 of 2.'])
	expect(screen.queryByRole('alert')).toBeNull()
})

test('shows no toast for a run handed no items', async () => {
	const bench = renderTrash({ items: [] })

	await trash(bench)

	expect(toasts()).toEqual([])
	expect(bench.refresh).toHaveBeenCalledExactlyOnceWith([])
})

test('focuses the list once an item finished, and leaves the focus alone when every item failed', async () => {
	const { refresh, reload } = pendingRefresh()
	await trash(renderTrash({ call: failHello, refresh }))
	expect(document.activeElement).toBe(listGroup())
	await act(async () => reload())
	cleanup()

	await trash(renderTrash({ call: failAll }))
	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Trash' }))
})

test('shows its toast and settles the run as the calls end, while the refresh still runs', async () => {
	const { refresh, reload } = pendingRefresh()
	renderTrash({ call: failHello, refresh })

	pressTrash()
	await drain()

	expect(refresh).toHaveBeenCalledOnce()
	expect(toasts()).toEqual(['Not moved to the trash: 1 of 2.'])
	expect(document.activeElement).toBe(listGroup())
	await act(async () => reload())
})

test('marks the list reloading while refresh runs, and no longer once it ends', async () => {
	const { refresh, reload } = pendingRefresh()
	const bench = renderTrash({ refresh })
	const isReloadingBeforeRun = bench.reloads.at(-1)

	pressTrash()
	await drain()
	const isReloadingDuringRefresh = bench.reloads.at(-1)
	await act(async () => reload())
	await drain()

	expect(refresh).toHaveBeenCalledOnce()
	expect([isReloadingBeforeRun, isReloadingDuringRefresh, bench.reloads.at(-1)]).toEqual([false, true, false])
})

test('ends the reload it marked when refresh settles at once', async () => {
	const bench = renderTrash()

	await trash(bench)
	await drain()

	expect(bench.refresh).toHaveBeenCalledOnce()
	expect(bench.reloads.at(-1)).toBe(false)
})

test('marks the list again for a second run on the same list', async () => {
	const { refresh, reload } = pendingRefresh()
	const bench = renderTrash({ refresh })
	pressTrash()
	await drain()
	const isReloadingAfterFirstRun = bench.reloads.at(-1)
	await act(async () => reload())
	await drain()
	const isReloadingBetweenRuns = bench.reloads.at(-1)

	pressTrash()
	await drain()

	expect([isReloadingAfterFirstRun, isReloadingBetweenRuns, bench.reloads.at(-1)]).toEqual([true, false, true])
	expect(refresh).toHaveBeenCalledTimes(2)
	await act(async () => reload())
})

test('leaves the list unmarked when every call failed, and still refreshes it', async () => {
	const { refresh, reload } = pendingRefresh()
	const bench = renderTrash({ call: failAll, refresh })

	pressTrash()
	await drain()

	expect(refresh).toHaveBeenCalledExactlyOnceWith(POSTS)
	expect(bench.reloads).not.toContain(true)
	await act(async () => reload())
})

test('hands the failure words the error each call rejected or answered with, and marks no reload', async () => {
	const refused = new Error('refused')
	const answered = { message: 'not allowed' }
	const seen: unknown[] = []
	const bench = renderTrash({
		call: async (post) => {
			if (post.title === 'Hello') {
				throw refused
			}
			return { error: answered }
		},
		words: {
			...WORDS,
			failed: (failures, asked) => {
				seen.push(...failures.map((failure) => failure.error))
				return WORDS.failed(failures, asked)
			},
		},
	})

	await trash(bench)

	expect(seen).toHaveLength(2)
	expect(seen[0]).toBe(refused)
	expect(seen[1]).toBe(answered)
	expect(bench.reloads).not.toContain(true)
})

test('marks the list reloading as its first call that works ends, while the other calls still run', async () => {
	const calls = pendingCalls()
	const { refresh, reload } = pendingRefresh()
	const bench = renderTrash({ call: calls.call, refresh })
	pressTrash()
	const run = watch(bench.runs[0])
	await drain()
	const isReloadingBeforeFirstCall = bench.reloads.at(-1)

	await calls.end(POSTS[0])

	expect([isReloadingBeforeFirstCall, bench.reloads.at(-1)]).toEqual([false, true])
	expect(run.state).toBe('pending')
	expect(refresh).not.toHaveBeenCalled()
	await calls.end(POSTS[1])
	await act(async () => reload())
})

test('shows its toast, settles and resolves only once the last call ended, the list already reloading', async () => {
	const calls = pendingCalls()
	const { refresh, reload } = pendingRefresh()
	const bench = renderTrash({ call: calls.call, refresh })
	pressTrash()
	const run = watch(bench.runs[0])
	await calls.end(POSTS[0])
	const midway = [bench.reloads.at(-1), run.state, toasts(), document.activeElement?.textContent]

	await calls.end(POSTS[1])

	expect(midway).toEqual([true, 'pending', [], 'Trash'])
	expect([run.state, toasts()]).toEqual(['resolved', ['Moved to the trash: 2.']])
	expect(document.activeElement).toBe(listGroup())
	expect(refresh).toHaveBeenCalledExactlyOnceWith(POSTS)
	await act(async () => reload())
})

test('marks the list once however many calls work, so it is no longer marked once refresh ends', async () => {
	const calls = pendingCalls()
	const { refresh, reload } = pendingRefresh()
	const bench = renderTrash({ items: THREE, call: calls.call, refresh })
	pressTrash()
	const reloadFlagsPerCall: (boolean | undefined)[] = []
	for (const post of THREE) {
		await calls.end(post)
		reloadFlagsPerCall.push(bench.reloads.at(-1))
	}

	await act(async () => reload())
	await drain()

	expect(reloadFlagsPerCall).toEqual([true, true, true])
	expect(bench.reloads.at(-1)).toBe(false)
})

test('marks the list reloading at the first call that works after earlier calls failed', async () => {
	const calls = pendingCalls()
	const { refresh, reload } = pendingRefresh()
	const bench = renderTrash({ items: THREE, call: calls.call, refresh })
	pressTrash()

	await calls.end(THREE[0], false)
	const isReloadingAfterFailure = bench.reloads.at(-1)
	await calls.end(THREE[1])

	expect([isReloadingAfterFailure, bench.reloads.at(-1)]).toEqual([false, true])
	expect(toasts()).toEqual([])
	await calls.end(THREE[2])
	expect(toasts()).toEqual(['Not moved to the trash: 1 of 3.'])
	await act(async () => reload())
})

test('focuses the list at the last call when the focus fell to the page as the list went inert mid run', async () => {
	const calls = pendingCalls()
	const { refresh, reload } = pendingRefresh()
	const bench = renderTrash({ call: calls.call, refresh })
	pressTrash()
	await calls.end(POSTS[0])
	const isReloadingMidRun = bench.reloads.at(-1)
	act(() => (document.activeElement as HTMLElement).blur())
	const focusAfterBlur = document.activeElement

	await calls.end(POSTS[1])

	expect([isReloadingMidRun, focusAfterBlur]).toEqual([true, document.body])
	expect(document.activeElement).toBe(listGroup())
	await act(async () => reload())
})

test('moves the focus to the list group as the first call that works makes its part inert, mid run', async () => {
	const calls = pendingCalls()
	const { refresh, reload } = pendingRefresh()
	const bench = renderTrash({ call: calls.call, refresh, inertFooter: true })
	pressTrash()
	const run = watch(bench.runs[0])

	await calls.end(POSTS[0])

	expect([bench.reloads.at(-1), run.state, document.activeElement]).toEqual([true, 'pending', listGroup()])
	await calls.end(POSTS[1])
	expect(document.activeElement).toBe(listGroup())
	await act(async () => reload())
})

test('leaves a focus outside the list group where it is as a run marks the list reloading', async () => {
	const calls = pendingCalls()
	const { refresh, reload } = pendingRefresh()
	renderTrash({ call: calls.call, refresh, inertFooter: true })
	pressTrash()
	const addPostButton = screen.getByRole('button', { name: 'Add Post' })
	act(() => addPostButton.focus())

	await calls.end(POSTS[0])

	expect(document.activeElement).toBe(addPostButton)
	await calls.end(POSTS[1])
	await act(async () => reload())
})

test('never pulls a focus from an inert part outside the list group into the list as a run marks it', async () => {
	const calls = pendingCalls()
	const { refresh, reload } = pendingRefresh()
	renderTrash({ call: calls.call, refresh, inertHeader: true })
	pressTrash()
	const addPostButton = screen.getByRole('button', { name: 'Add Post' })
	act(() => addPostButton.focus())

	await calls.end(POSTS[0])

	expect(addPostButton.closest('[inert]'), 'the header part is inert').not.toBeNull()
	expect(document.activeElement).toBe(addPostButton)
	await calls.end(POSTS[1])
	await act(async () => reload())
})

test('leaves the focus on the list group as a run marks the list reloading', async () => {
	const calls = pendingCalls()
	const { refresh, reload } = pendingRefresh()
	renderTrash({ call: calls.call, refresh, inertFooter: true })
	pressTrash()
	act(() => listGroup().focus())

	await calls.end(POSTS[0])

	expect(document.activeElement).toBe(listGroup())
	await calls.end(POSTS[1])
	await act(async () => reload())
})

test('leaves a focus in a part of the list that stays live, such as its search field, as a run marks it', async () => {
	const calls = pendingCalls()
	const { refresh, reload } = pendingRefresh()
	renderTrash({ call: calls.call, refresh, inertFooter: true })
	pressTrash()
	const search = screen.getByRole('searchbox', { name: 'Search posts' })
	act(() => search.focus())

	await calls.end(POSTS[0])

	expect(document.activeElement).toBe(search)
	await calls.end(POSTS[1])
	await act(async () => reload())
})

test('resolves as the toast shows, before refresh ends', async () => {
	const calls = pendingCalls()
	const { refresh, reload } = pendingRefresh()
	const bench = renderTrash({ call: calls.call, refresh })
	pressTrash()
	const run = watch(bench.runs[0])
	await drain()
	const runStateWhileCalling = run.state

	await act(async () => calls.finish())
	await drain()

	expect([runStateWhileCalling, run.state]).toEqual(['pending', 'resolved'])
	expect(toasts()).toEqual(['Moved to the trash: 2.'])
	expect(refresh).toHaveBeenCalledOnce()
	expect(bench.reloads.at(-1)).toBe(true)
	await act(async () => reload())
})

test('ends the reload when refresh rejects, with no unhandled rejection, and stays resolved', async () => {
	const reasons = heardRejections()
	const { refresh, fail } = pendingRefresh()
	const bench = renderTrash({ call: failHello, refresh })

	pressTrash()
	const run = watch(bench.runs[0])
	await drain()
	const isReloadingBeforeFailure = bench.reloads.at(-1)
	await act(async () => fail(new Error('offline')))
	await drain()
	await drain()

	expect(run).toEqual({ state: 'resolved' })
	expect(toasts()).toEqual(['Not moved to the trash: 1 of 2.'])
	expect([isReloadingBeforeFailure, bench.reloads.at(-1)]).toEqual([true, false])
	expect(reasons).toEqual([])
})

test('puts the focus back on the pressed control when the reload fails', async () => {
	const { refresh, fail } = pendingRefresh()
	renderTrash({ call: failHello, refresh })
	pressTrash()
	await drain()
	const focusDuringReload = document.activeElement

	await act(async () => fail(new Error('offline')))
	await drain()

	expect([focusDuringReload, document.activeElement]).toEqual([
		listGroup(),
		screen.getByRole('button', { name: 'Trash' }),
	])
})

test('still refreshes and ends the reload when the words throw, settles, then hands the error on', async () => {
	const wordsError = new Error('no words')
	const { refresh, reload } = pendingRefresh()
	const bench = renderTrash({
		call: failHello,
		refresh,
		words: {
			...WORDS,
			failed: () => {
				throw wordsError
			},
		},
	})

	pressTrash()
	const run = watch(bench.runs[0])
	await drain()
	const isReloadingDuringRefresh = bench.reloads.at(-1)
	await act(async () => reload())
	await drain()

	expect(run).toEqual({ state: 'rejected', reason: wordsError })
	expect(refresh).toHaveBeenCalledExactlyOnceWith(POSTS)
	expect([isReloadingDuringRefresh, bench.reloads.at(-1)]).toEqual([true, false])
})

/** A hook that hands a run over a list, for a bulk action or for a dialog. */
type RunHook = (list: ListRun, refresh: (items: Post[]) => Promise<unknown>) => BulkRun<Post> | DialogRun<Post>

/**
 * Records the run a list hands on each render.
 * @param props - The hook that hands the run, the refresh the run takes and the runs seen so far.
 * @returns Nothing.
 */
function RunRecorder({ useRun, refresh, seen }: { useRun: RunHook; refresh: Bench['refresh']; seen: unknown[] }) {
	const { run } = useListRun('post publish', () => {})
	seen.push(useRun(run, refresh))
	return null
}

test.each([
	['bulk run', useBulkRun<Post>],
	['dialog run', useDialogRun<Post>],
])('hands the same %s while the list run and refresh stay, and a new one for a new refresh', (_run, useRun) => {
	const seen: unknown[] = []
	const refresh = vi.fn(async () => undefined)
	const { rerender } = renderAdmin(
		<Toaster>
			<RunRecorder useRun={useRun} refresh={refresh} seen={seen} />
		</Toaster>,
	)

	rerender(
		<Toaster>
			<RunRecorder useRun={useRun} refresh={refresh} seen={seen} />
		</Toaster>,
	)
	expect(seen.at(-1)).toBe(seen[0])

	rerender(
		<Toaster>
			<RunRecorder useRun={useRun} refresh={vi.fn(async () => undefined)} seen={seen} />
		</Toaster>,
	)
	expect(seen.at(-1)).not.toBe(seen[0])
})

/**
 * Presses Rename, focused first as a pointer press leaves it.
 */
function pressRename(): void {
	const button = screen.getByRole('button', { name: 'Rename' })
	button.focus()
	fireEvent.click(button)
}

/**
 * Presses Rename and waits for what its dialog run answers.
 * @param bench - The bench whose dialog run to wait for.
 * @returns What the run answered its dialog.
 */
async function rename(bench: Bench): Promise<DialogAnswer | undefined> {
	pressRename()
	let answer: DialogAnswer | undefined
	await act(async () => {
		answer = await bench.answers.at(-1)
	})
	return answer
}

test('answers nothing for one item that worked, toasts, focuses the list and marks it reloading', async () => {
	const refreshControls = pendingRefresh()
	const bench = renderTrash({ items: [POSTS[0]], refresh: refreshControls.refresh })

	const answer = await rename(bench)

	expect(answer).toBeUndefined()
	expect(toasts()).toEqual(['"Hello" moved to the trash.'])
	expect(document.activeElement).toBe(listGroup())
	expect(bench.reloads.at(-1)).toBe(true)
	await act(async () => refreshControls.reload())
})

test('answers the failure words for one item that failed, with no toast, the focus and list left alone', async () => {
	const bench = renderTrash({ items: [POSTS[0]], call: failAll })

	const answer = await rename(bench)
	await drain()

	expect(answer).toEqual({ error: 'Not moved to the trash: 1 of 1.' })
	expect(toasts()).toEqual([])
	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Rename' }))
	expect(bench.reloads).not.toContain(true)
})

test('answers nothing for several items with a failure, and shows one toast in the failure words', async () => {
	const bench = renderTrash({ call: failHello })

	const answer = await rename(bench)

	expect(answer).toBeUndefined()
	expect(toasts()).toEqual(['Not moved to the trash: 1 of 2.'])
})

test('hands the failure words of one item the error object its call answered, as it came', async () => {
	const raw = { message: 'The name is taken.' }
	const failed = vi.fn(
		(failures: BulkFailure<Post>[]) => `Could not rename. ${(failures[0].error as typeof raw).message}`,
	)
	const call = async () => ({ data: null, error: raw })
	const bench = renderTrash({ items: [POSTS[0]], call, words: { ...WORDS, failed } })

	const answer = await rename(bench)

	expect(answer).toEqual({ error: 'Could not rename. The name is taken.' })
	expect(failed).toHaveBeenCalledExactlyOnceWith([{ item: POSTS[0], error: raw }], 1)
})

test('answers its dialog before the reload ends', async () => {
	const refreshControls = pendingRefresh()
	const bench = renderTrash({ items: [POSTS[0]], refresh: refreshControls.refresh })
	const button = screen.getByRole('button', { name: 'Rename' })
	button.focus()
	fireEvent.click(button)

	const answerWatch = watch(bench.answers[0])
	await drain()

	expect(answerWatch.state).toBe('resolved')
	expect(refreshControls.refresh).toHaveBeenCalledOnce()
	await act(async () => refreshControls.reload())
})

test('asks a dialog run for the signal as its last argument, and leaves the bulk run as it was', () => {
	expectTypeOf<DialogRun<Post>>().parameters.toEqualTypeOf<
		[Post[], (item: Post) => Promise<unknown>, BulkWords<Post>, AbortSignal]
	>()
	expectTypeOf<BulkRun<Post>>().parameters.toEqualTypeOf<[Post[], (item: Post) => Promise<unknown>, BulkWords<Post>]>()
})

/**
 * Returns a signal the test fires by hand, as a dialog fires it once its write ran past the time limit.
 * @returns The signal, and what fires it with the time-out reason and lets the run answer.
 */
function manualAbortSignal() {
	const controller = new AbortController()
	const fire = async () => {
		await act(async () => controller.abort(TIME_OUT))
		await drain()
	}
	return { signal: controller.signal, fire }
}

/**
 * Starts a call that never ends and never listens to a signal, as one the network dropped does.
 * @returns The call, still running.
 */
async function neverEnds(): Promise<unknown> {
	return new Promise(() => {})
}

/**
 * Returns a call that never ends on its own and rejects with an abort of its own once the signal fires.
 * @param signal - The signal the call listens to.
 * @returns The call.
 */
function callStoppingOnAbort(signal: AbortSignal): () => Promise<unknown> {
	return () =>
		new Promise((_, reject) => {
			signal.addEventListener('abort', () => reject(new DOMException('The call stopped.', 'AbortError')))
		})
}

/**
 * Tells whether an error is the very reason the dialog fired its signal with.
 * @param error - The error of a failure.
 * @returns Whether it is the time-out reason itself.
 */
function isTimeOut(error: unknown): boolean {
	return error === TIME_OUT
}

/**
 * Returns the trash words with failure words that record the error of each failure.
 * @param errors - Where the error of each failure goes, in the order the run gives them.
 * @returns The words.
 */
function recordingWords(errors: unknown[]): BulkWords<Post> {
	return {
		...WORDS,
		failed: (failures, asked) => {
			errors.push(...failures.map((failure) => failure.error))
			return WORDS.failed(failures, asked)
		},
	}
}

test('fails one item still running as the signal fires with its reason, and answers the failure words', async () => {
	const abortControls = manualAbortSignal()
	const errors: unknown[] = []
	const bench = renderTrash({
		items: [POSTS[0]],
		call: neverEnds,
		words: recordingWords(errors),
		signal: abortControls.signal,
	})
	pressRename()
	const answerWatch = watch(bench.answers[0])
	await drain()
	const answerStateBeforeAbort = answerWatch.state

	await abortControls.fire()

	expect([answerStateBeforeAbort, answerWatch.state]).toEqual(['pending', 'resolved'])
	expect(await bench.answers[0]).toEqual({ error: 'Not moved to the trash: 1 of 1.' })
	expect(errors.map(isTimeOut)).toEqual([true])
	expect(toasts()).toEqual([])
})

test('counts a call that honours the signal and one that ignores it both as failed, and toasts both', async () => {
	const abortControls = manualAbortSignal()
	const errors: unknown[] = []
	const stoppingCall = callStoppingOnAbort(abortControls.signal)
	const bench = renderTrash({
		call: async (post) => (post === POSTS[0] ? stoppingCall() : neverEnds()),
		words: recordingWords(errors),
		signal: abortControls.signal,
	})
	pressRename()
	const answerWatch = watch(bench.answers[0])
	await drain()

	await abortControls.fire()

	expect(answerWatch.state).toBe('resolved')
	expect(await bench.answers[0]).toBeUndefined()
	expect(toasts()).toEqual(['Not moved to the trash: 2 of 2.'])
	expect(errors.map(isTimeOut)).toEqual([true, true])
	expect(bench.reloads).not.toContain(true)
})

test('fails a call that rejects with its own abort as the signal fires with the signal reason', async () => {
	const abortControls = manualAbortSignal()
	const errors: unknown[] = []
	const bench = renderTrash({
		items: [POSTS[0]],
		call: callStoppingOnAbort(abortControls.signal),
		words: recordingWords(errors),
		signal: abortControls.signal,
	})
	pressRename()
	await drain()

	await abortControls.fire()

	expect(errors.map(isTimeOut)).toEqual([true])
	expect(await bench.answers[0]).toEqual({ error: 'Not moved to the trash: 1 of 1.' })
})

test('ends the reload of a run the signal stopped, and a call that answers late changes nothing', async () => {
	const abortControls = manualAbortSignal()
	const calls = pendingCalls()
	const refreshControls = pendingRefresh()
	const bench = renderTrash({ call: calls.call, refresh: refreshControls.refresh, signal: abortControls.signal })
	pressRename()
	const answerWatch = watch(bench.answers[0])
	await calls.end(POSTS[0])
	const isReloadingAfterFirstCall = bench.reloads.at(-1)

	await abortControls.fire()
	const answerStateAfterAbort = answerWatch.state
	await act(async () => refreshControls.reload())
	await drain()
	await calls.end(POSTS[1])

	expect([isReloadingAfterFirstCall, answerStateAfterAbort, bench.reloads.at(-1)]).toEqual([true, 'resolved', false])
	expect(await bench.answers[0]).toBeUndefined()
	expect(toasts()).toEqual(['Not moved to the trash: 1 of 2.'])
	expect(refreshControls.refresh).toHaveBeenCalledExactlyOnceWith(POSTS)
})

test('fails each call at once and starts none when the run is handed a signal that already fired', async () => {
	const call = vi.fn(neverEnds)
	const errors: unknown[] = []
	const bench = renderTrash({ call, words: recordingWords(errors), signal: AbortSignal.abort(TIME_OUT) })
	pressRename()
	const answerWatch = watch(bench.answers[0])
	await drain()

	expect(answerWatch.state).toBe('resolved')
	expect(toasts()).toEqual(['Not moved to the trash: 2 of 2.'])
	expect(errors.map(isTimeOut)).toEqual([true, true])
	expect(call).not.toHaveBeenCalled()
})

test('fails a call that throws with what it threw, and hears no rejection as the signal fires later', async () => {
	const reasons = heardRejections()
	const callError = new Error('rejected')
	const abortControls = manualAbortSignal()
	const errors: unknown[] = []
	const bench = renderTrash({
		call: (post) => {
			if (post === POSTS[0]) {
				throw callError
			}
			return Promise.resolve()
		},
		words: recordingWords(errors),
		signal: abortControls.signal,
	})

	await rename(bench)
	await abortControls.fire()
	await drain()

	expect(errors).toEqual([callError])
	expect(toasts()).toEqual(['Not moved to the trash: 1 of 2.'])
	expect(reasons).toEqual([])
})

/** What a confirm on the short time limit runs over, and what it makes for each item. */
interface Timed {
	/** The items the confirm's dialog run is over. */
	items: Post[]
	/** The call made for each item, handed the signal of the time limit. */
	call: (post: Post, signal: AbortSignal) => Promise<unknown>
	/** Runs once the confirm left. */
	onClose: () => void
}

/**
 * Renders a list whose confirm hands its dialog run the signal of the time limit.
 * @param props - The items, the call made for each and what runs once the confirm left.
 * @returns The page with the confirm.
 */
function TimedTrash({ items, call, onClose }: Timed) {
	const { run, listRef } = useListRun('post publish', () => {})
	const dialogRun = useDialogRun<Post>(run, async () => undefined)
	return (
		<Page title="Posts" isList listLabel="Posts" listRef={listRef}>
			<ConfirmDialog
				title="Move these posts to the trash?"
				confirmLabel="Trash"
				cancelLabel="Cancel"
				onConfirm={async (signal) => dialogRun(items, async (post) => call(post, signal), WORDS, signal)}
				onClose={onClose}
			/>
		</Page>
	)
}

/**
 * Renders the timed confirm under a toaster on the short time limit, and presses Trash.
 * @param timed - The items and the call made for each.
 * @returns The close spy.
 */
async function trashTimed(timed: Omit<Timed, 'onClose'>) {
	const onClose = vi.fn()
	renderAdmin(
		<Toaster>
			<TimedTrash {...timed} onClose={onClose} />
		</Toaster>,
		{ writeTimeout: SHORT_LIMIT },
	)
	const confirm = await screen.findByRole('button', { name: 'Trash' })
	await act(async () => {
		fireEvent.click(confirm)
	})
	return { onClose }
}

/**
 * Starts a call that rejects with the reason of its signal once the signal fires, as a fetch does.
 * @param _post - The item the call is made for.
 * @param signal - The signal the dialog handed its run.
 * @returns The call, still running.
 */
async function stopsOnSignal(_post: Post, signal: AbortSignal): Promise<unknown> {
	return new Promise((_, fail) => {
		signal.addEventListener('abort', () => fail(signal.reason))
	})
}

test('shows the failure words of one item inside the confirm once its write runs past the time limit', async () => {
	const { onClose } = await trashTimed({ items: [POSTS[0]], call: neverEnds })

	expect(await screen.findByText('Not moved to the trash: 1 of 1.')).not.toBeNull()
	expect(screen.queryByRole('alertdialog')).not.toBeNull()
	expect(screen.queryByText(NO_RESPONSE)).toBeNull()
	expect(toasts()).toEqual([])
	expect(onClose).not.toHaveBeenCalled()
})

test('closes the confirm with the failed toast once a run over several items runs past the time limit', async () => {
	const { onClose } = await trashTimed({
		items: POSTS,
		call: async (post, signal) => (post === POSTS[0] ? stopsOnSignal(post, signal) : neverEnds()),
	})

	await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
	expect(toasts()).toEqual(['Not moved to the trash: 2 of 2.'])
	expect(screen.queryByText(NO_RESPONSE)).toBeNull()
})
