// SPDX-License-Identifier: Apache-2.0

import type { Meta, StoryObj } from '@storybook/react-vite'
import { RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { Notice } from '@wordpress/ui'
import { useState } from 'react'
import { expect, waitFor, within } from 'storybook/test'

import { ConditionNoticeView } from '../src/condition-notice-view.js'
import type { ConditionNotice } from '../src/notice.js'
import { Page } from '../src/page.js'
import { Admin } from './frames.js'

/** How long a story waits for its screen to show. */
const WAIT = 3_000

/** A warning with its action and its close button. */
const SPACE_WARNING: ConditionNotice = {
	noticeId: 'storage/space-warning',
	channelName: 'storage/space',
	severity: 'warning',
	title: 'Storage space is running low',
	message: 'Free up space to keep new files.',
	acceptLabel: 'Free up space',
	acceptLink: '/storage',
	isDismissible: true,
}

/** An alert the reader cannot close. */
const SPACE_LIMIT: ConditionNotice = {
	noticeId: 'storage/space-limit',
	channelName: 'storage/space',
	severity: 'alert',
	title: 'Storage space is full',
	message: 'New files are not kept until space is freed.',
	acceptLabel: 'Free up space',
	acceptLink: '/storage',
	isDismissible: false,
}

/** A notice with no severity and no action. */
const MAINTENANCE: ConditionNotice = {
	noticeId: 'core/maintenance',
	channelName: 'core/maintenance',
	severity: null,
	title: 'Maintenance on Friday',
	message: 'The site is read only from 22:00 to 23:00.',
	acceptLabel: null,
	acceptLink: null,
	isDismissible: true,
}

/** The three sample notices, in the order the screen shows them. */
const SAMPLE_NOTICES: ConditionNotice[] = [SPACE_WARNING, SPACE_LIMIT, MAINTENANCE]

/** Renders a screen with the sample notices the reader has not closed above its content. */
function NoticesScreen() {
	const [shownNotices, setShownNotices] = useState(SAMPLE_NOTICES)
	return (
		<Admin>
			<Page title="Dashboard" headingLevel={2}>
				<Notice.List>
					{shownNotices.map((notice) => (
						<ConditionNoticeView
							key={notice.noticeId}
							notice={notice}
							onDismiss={() =>
								setShownNotices((currentNotices) =>
									currentNotices.filter((shownNotice) => shownNotice.noticeId !== notice.noticeId),
								)
							}
						/>
					))}
				</Notice.List>
				<p>The work of this screen.</p>
			</Page>
		</Admin>
	)
}

/** Returns a router that draws the notices screen at / and a storage screen for the action to open. */
function noticesRouter() {
	const rootRoute = createRootRoute()
	const homeRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: NoticesScreen })
	const storageRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/storage',
		component: () => <p>Storage</p>,
	})
	return createRouter({
		routeTree: rootRoute.addChildren([homeRoute, storageRoute]),
		history: createMemoryHistory({ initialEntries: ['/'] }),
	})
}

/** Renders the notices screen on a router of its own. */
function NoticesApp() {
	const [router] = useState(noticesRouter)
	return <RouterProvider router={router} />
}

const meta = {
	title: 'Components/Feedback/Notices',
	id: 'components-notices',
	component: NoticesApp,
	parameters: { layout: 'fullscreen', argos: { fitToContent: false } },
} satisfies Meta<typeof NoticesApp>

export default meta

type Story = StoryObj<typeof meta>

export const Notices: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement)
		await waitFor(() => expect(canvas.getByText('Storage space is full')).toBeVisible(), { timeout: WAIT })
		const actionLinks = canvas.getAllByRole('link', { name: 'Free up space' })
		await expect(actionLinks.map((link) => link.getAttribute('href'))).toEqual(['/storage', '/storage'])
		await expect(canvas.getAllByRole('button', { name: 'Dismiss' })).toHaveLength(2)
	},
}

export const AfterAClose: Story = {
	name: 'After a close',
	play: async ({ canvasElement, userEvent }) => {
		const canvas = within(canvasElement)
		await waitFor(() => expect(canvas.getByText('Maintenance on Friday')).toBeVisible(), { timeout: WAIT })
		const [, maintenanceDismissButton] = canvas.getAllByRole('button', { name: 'Dismiss' })
		await userEvent.click(maintenanceDismissButton)
		await waitFor(() => expect(canvas.queryByText('Maintenance on Friday')).toBeNull(), { timeout: WAIT })
		await expect(canvas.getByText('Storage space is running low')).toBeVisible()
		await expect(canvas.getAllByRole('button', { name: 'Dismiss' })).toHaveLength(1)
	},
}
