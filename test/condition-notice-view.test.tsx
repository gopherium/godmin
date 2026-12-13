// SPDX-License-Identifier: Apache-2.0

import {
	Outlet,
	RouterProvider,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
} from '@tanstack/react-router'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { resetLocaleData, setLocaleData } from '@wordpress/i18n'
import { Notice } from '@wordpress/ui'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { ConditionNoticeView } from '../src/condition-notice-view.js'
import spanish from '../src/list-chrome/es-ES.js'
import french from '../src/list-chrome/fr-FR.js'
import type { ConditionNotice, ConditionNoticeSeverity } from '../src/notice.js'
import { installTestEnvironment, renderAdmin } from '../src/testing.js'

installTestEnvironment()

afterEach(() => {
	resetLocaleData()
})

/** A warning with its action and its close button, as a storage space that runs low gives it. */
const SPACE_WARNING: ConditionNotice = {
	noticeId: 'storage/space-warning',
	channelName: 'storage/space',
	severity: 'warning',
	title: 'Storage space is running low',
	message: '4.2 GB of 5 GB used.',
	acceptLabel: 'Free up space',
	acceptLink: '/storage',
	isDismissible: true,
}

/**
 * Renders what a screen draws at the address / of an app that also has a storage screen.
 * @param screenContent - What the screen at / draws.
 * @returns The router of the app.
 */
async function renderScreen(screenContent: ReactNode) {
	const rootRoute = createRootRoute({ component: Outlet })
	const homeRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: () => screenContent })
	const storageRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/storage',
		component: () => <p>Storage screen</p>,
	})
	const router = createRouter({
		routeTree: rootRoute.addChildren([homeRoute, storageRoute]),
		history: createMemoryHistory({ initialEntries: ['/'] }),
	})
	await router.load()
	renderAdmin(<RouterProvider router={router} />)
	return router
}

/**
 * Renders one notice on the screen at the address /.
 * @param notice - The notice to draw.
 * @param onDismiss - What a press on its close button calls.
 * @returns The router of the app.
 */
function renderNotice(notice: ConditionNotice, onDismiss: () => void = () => {}) {
	return renderScreen(<ConditionNoticeView notice={notice} onDismiss={onDismiss} />)
}

/**
 * Returns the classes the design system draws a notice of one intent with.
 * @param intent - The intent of the notice.
 * @returns The class names, in order.
 */
function noticeClasses(intent: 'error' | 'warning' | 'info' | 'neutral'): string[] {
	const { container, unmount } = render(<Notice.Root intent={intent} />)
	const classes = [...(container.firstElementChild as Element).classList]
	unmount()
	return classes
}

/**
 * Renders a notice list that is empty and takes no box until Show is pressed, as the docs mount one.
 * @param props - The notice the list shows once Show is pressed.
 * @returns The list with its Show button.
 */
function ListWithShowButton({ notice }: { notice: ConditionNotice }) {
	const [isShown, setIsShown] = useState(false)
	return (
		<>
			<button type="button" onClick={() => setIsShown(true)}>
				Show
			</button>
			<Notice.List style={isShown ? undefined : { display: 'contents' }}>
				{isShown && <ConditionNoticeView key={notice.noticeId} notice={notice} onDismiss={() => {}} />}
			</Notice.List>
		</>
	)
}

test('draws the title and the message as text', async () => {
	await renderNotice(SPACE_WARNING)

	expect(screen.getByText('Storage space is running low')).not.toBeNull()
	expect(screen.getByText('4.2 GB of 5 GB used.')).not.toBeNull()
})

test('shows markup in the title and the message as written, and parses none of it', async () => {
	await renderNotice({
		...SPACE_WARNING,
		title: '<b>Storage</b> space is running low',
		message: '<a href="/storage">4.2 GB</a> of 5 GB used.',
	})

	const titleElement = screen.getByText('<b>Storage</b> space is running low')
	const messageElement = screen.getByText('<a href="/storage">4.2 GB</a> of 5 GB used.')
	expect([titleElement.querySelector('b'), messageElement.querySelector('a')]).toEqual([null, null])
})

test.each([
	{ severity: 'alert', intent: 'error' },
	{ severity: 'warning', intent: 'warning' },
	{ severity: 'info', intent: 'info' },
	{ severity: null, intent: 'neutral' },
] as const)('draws the severity $severity with the WPDS intent $intent', async ({ severity, intent }) => {
	const expectedClasses = noticeClasses(intent)

	await renderNotice({ ...SPACE_WARNING, severity })

	const noticeRoot = screen.getByText('Storage space is running low').parentElement as Element
	expect([...noticeRoot.classList]).toEqual(expectedClasses)
})

test.each([
	{ severity: 'alert', kindLabel: 'Error notice' },
	{ severity: 'warning', kindLabel: 'Warning notice' },
	{ severity: 'info', kindLabel: 'Information notice' },
	{ severity: null, kindLabel: 'Notice' },
] as const)(
	'names the kind first, for a screen reader alone, as $kindLabel for the severity $severity',
	async ({ severity, kindLabel }) => {
		await renderNotice({ ...SPACE_WARNING, severity })

		const noticeRoot = screen.getByText('Storage space is running low').parentElement as Element
		const kindElement = noticeRoot.firstElementChild as Element
		expect([kindElement.textContent, kindElement.hasAttribute('data-visually-hidden')]).toEqual([kindLabel, true])
	},
)

test('draws one action link named by acceptLabel that leads to acceptLink', async () => {
	await renderNotice(SPACE_WARNING)

	const links = screen.getAllByRole('link')
	expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([['Free up space', '/storage']])
})

test.each([
	['acceptLabel', { acceptLabel: null }],
	['acceptLink', { acceptLink: null }],
	['both action fields', { acceptLabel: null, acceptLink: null }],
])('draws no action when %s is null', async (_name, actionFields) => {
	await renderNotice({ ...SPACE_WARNING, ...actionFields })

	expect(screen.queryByRole('link')).toBeNull()
	expect(screen.queryByText('Free up space')).toBeNull()
})

test('a press on the action moves inside the app and loads no page', async () => {
	const router = await renderNotice(SPACE_WARNING)

	const wasLeftToTheBrowser = fireEvent.click(screen.getByRole('link', { name: 'Free up space' }))

	expect(wasLeftToTheBrowser).toBe(false)
	expect(await screen.findByText('Storage screen')).not.toBeNull()
	expect(router.state.location.pathname).toBe('/storage')
})

test('marks the action as the current page only on the address it leads to', async () => {
	await renderNotice({ ...SPACE_WARNING, acceptLink: '/' })

	expect(screen.getByRole('link', { name: 'Free up space' }).getAttribute('aria-current')).toBe('page')
})

test('leaves the action unmarked on an address under the one it leads to', async () => {
	const rootRoute = createRootRoute({ component: Outlet })
	const storageRoute = createRoute({ getParentRoute: () => rootRoute, path: '/storage', component: () => null })
	const filesRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/storage/files',
		component: () => <ConditionNoticeView notice={SPACE_WARNING} onDismiss={() => {}} />,
	})
	const router = createRouter({
		routeTree: rootRoute.addChildren([storageRoute, filesRoute]),
		history: createMemoryHistory({ initialEntries: ['/storage/files'] }),
	})
	await router.load()

	renderAdmin(<RouterProvider router={router} />)

	expect(screen.getByRole('link', { name: 'Free up space' }).hasAttribute('aria-current')).toBe(false)
})

test('draws the close button of a dismissible notice named Dismiss, and a press calls the handler', async () => {
	const onDismiss = vi.fn()
	await renderNotice(SPACE_WARNING, onDismiss)

	fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))

	expect(onDismiss).toHaveBeenCalledTimes(1)
})

test('names the close button by dismissLabel when the notice gives one', async () => {
	await renderNotice({ ...SPACE_WARNING, dismissLabel: 'Hide for now' })

	expect(screen.getByRole('button', { name: 'Hide for now' })).not.toBeNull()
	expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull()
})

test('draws no close button when the notice is not dismissible', async () => {
	await renderNotice({ ...SPACE_WARNING, isDismissible: false })

	expect(screen.queryByRole('button')).toBeNull()
})

test.each([
	['Spanish', spanish, 'Descartar'],
	['French', french, 'Ignorer'],
])('names the close button in %s once that catalogue is loaded', async (_language, catalogue, buttonName) => {
	setLocaleData(catalogue)

	await renderNotice(SPACE_WARNING)

	expect(screen.getByRole('button', { name: buttonName })).not.toBeNull()
})

test.each([
	['Spanish', spanish, 'Aviso de advertencia'],
	['French', french, 'Notification d’avertissement'],
])('names the kind of a warning in %s once that catalogue is loaded', async (_language, catalogue, kindLabel) => {
	setLocaleData(catalogue)

	await renderNotice(SPACE_WARNING)

	expect(screen.getByText(kindLabel).hasAttribute('data-visually-hidden')).toBe(true)
})

test.each<[ConditionNoticeSeverity | null, 'alert' | 'status']>([
	['alert', 'alert'],
	['warning', 'status'],
	['info', 'status'],
	[null, 'status'],
])('inside a Notice.List the severity %s speaks once in the %s region when it first shows', async (severity, role) => {
	const silentRole = role === 'alert' ? 'status' : 'alert'
	await renderScreen(<ListWithShowButton notice={{ ...SPACE_WARNING, severity }} />)
	expect([screen.getByRole('alert').textContent, screen.getByRole('status').textContent]).toEqual(['', ''])

	fireEvent.click(screen.getByRole('button', { name: 'Show' }))

	await waitFor(() =>
		expect(screen.getByRole(role).textContent).toBe('Storage space is running low. 4.2 GB of 5 GB used.'),
	)
	expect(screen.getByRole(silentRole).textContent).toBe('')
})

test('a notice already in the list when the list mounts is not spoken, as the design system rules', async () => {
	await renderScreen(
		<Notice.List>
			<ConditionNoticeView notice={{ ...SPACE_WARNING, severity: 'alert' }} onDismiss={() => {}} />
		</Notice.List>,
	)

	await waitFor(() => expect(screen.getByText('Storage space is running low')).not.toBeNull())
	expect([screen.getByRole('alert').textContent, screen.getByRole('status').textContent]).toEqual(['', ''])
})

test('speaks neither the kind, the action nor the close button', async () => {
	await renderScreen(<ListWithShowButton notice={SPACE_WARNING} />)

	fireEvent.click(screen.getByRole('button', { name: 'Show' }))

	await waitFor(() => expect(screen.getByRole('status').textContent).not.toBe(''))
	expect(screen.getByRole('status').textContent).not.toContain('Warning notice')
	expect(screen.getByRole('status').textContent).not.toContain('Free up space')
	expect(screen.getByRole('status').textContent).not.toContain('Dismiss')
})
