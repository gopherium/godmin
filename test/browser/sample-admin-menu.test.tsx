// SPDX-License-Identifier: Apache-2.0

import { composeStories } from '@storybook/react-vite'
import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { RecordPage } from '../../stories/frames.js'
import { boxOf, find } from '../../stories/measure.js'
import * as pageTabs from '../../stories/page-tabs.stories.js'

const { Tabs } = composeStories(pageTabs)

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** The labels of the rows the sidebar of the sample admin shows, in order. */
const ROW_LABELS = ['Posts', 'Pages', 'Users', 'Settings']

/** Draws a record page of the sample admin at 1280px wide and waits for its first menu row. */
async function renderRecordPage() {
	await page.viewport(1280, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<RecordPage aside={<p>Details</p>}>
				<p>Work</p>
			</RecordPage>
		</AdminRoot>,
	)
	await screen.findByRole('link', { name: ROW_LABELS[0] })
}

/** Returns the row links of the sidebar of the sample admin. */
function sidebarRows(): HTMLElement[] {
	return [...find('.godmin-layout__sidebar').querySelectorAll<HTMLElement>('a.godmin-navigation-item')]
}

test('draws the menu rows of the sample admin in its sidebar, none of them current', async () => {
	await renderRecordPage()

	expect(sidebarRows().map((row) => row.textContent)).toEqual(ROW_LABELS)
	expect(sidebarRows().filter((row) => row.hasAttribute('aria-current'))).toEqual([])
})

test('marks the Users row current beside the Users page of the page tabs story, and no other row', async () => {
	await page.viewport(1280, 800)
	render(<Tabs />)
	await screen.findByRole('link', { name: ROW_LABELS[0] })

	await expect
		.poll(() => sidebarRows().map((row) => row.getAttribute('aria-current')))
		.toEqual([null, null, 'page', null])
	expect(screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent)).toEqual(['Users'])
})

test('lines the row icons of the sample admin up with its app name, 16px in from the edge', async () => {
	await renderRecordPage()

	const appNameLeft = boxOf('.godmin-sidebar__name').left
	expect(appNameLeft).toBe(16)
	expect(sidebarRows().map((row) => (row.querySelector('svg') as Element).getBoundingClientRect().left)).toEqual(
		ROW_LABELS.map(() => appNameLeft),
	)
})

test('shuts the phone drawer of the sample admin once a menu row is picked in it', async () => {
	await page.viewport(390, 844)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<RecordPage aside={<p>Details</p>}>
				<p>Work</p>
			</RecordPage>
		</AdminRoot>,
	)
	await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
	const drawer = await screen.findByRole('dialog', { name: 'Admin' })

	await userEvent.click(await within(drawer).findByRole('link', { name: 'Users' }))

	await expect.poll(() => screen.queryByRole('dialog', { name: 'Admin' })).toBeNull()
})

test('keeps the page title the only h1 of the sample admin, in the box of the bar', async () => {
	await renderRecordPage()

	const headings = screen.getAllByRole('heading', { level: 1 })
	expect(headings.map((heading) => heading.textContent)).toEqual(['Invoice 1042'])
	expect(within(find('.godmin-bar__box')).getByRole('heading', { level: 1 })).toBe(headings[0])
})
