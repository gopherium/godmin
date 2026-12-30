// SPDX-License-Identifier: Apache-2.0

import { screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { expect, test } from 'vitest'

import { Frame } from '../src/frame.js'
import { LoadingScreen } from '../src/loading.js'
import { Page, PageTitle } from '../src/page.js'
import { installTestEnvironment, renderAdmin } from '../src/testing.js'

installTestEnvironment()

/**
 * Renders a screen in the canvas of a frame, with a bar over it unless the test leaves it out.
 * @param screenContent - What the canvas shows.
 * @param hasBar - Whether the frame draws its bar.
 * @returns The frame tree.
 */
function canvasFrame(screenContent: ReactNode, hasBar = true) {
	return (
		<Frame.Root>
			{hasBar ? <Frame.Bar /> : null}
			<Frame.Canvas>{screenContent}</Frame.Canvas>
		</Frame.Root>
	)
}

/**
 * Returns the canvas element of the frame the test drew.
 * @returns The element Frame.Canvas draws.
 */
function canvasElement(): HTMLElement {
	return document.querySelector('.godmin-layout__canvas') as HTMLElement
}

test('draws the canvas as a section, never a main, so a header inside it is no banner of the page', () => {
	renderAdmin(canvasFrame(<Page title="Contacts">Rows</Page>))

	expect(screen.queryByRole('main')).toBeNull()
	expect(canvasElement().tagName).toBe('SECTION')
	expect(canvasElement().hasAttribute('role')).toBe(false)
})

test.each([
	{ frameKind: 'with a bar', hasBar: true },
	{ frameKind: 'with no bar', hasBar: false },
])('names the canvas a region after the Page it shows in a frame $frameKind, with no tabindex', ({ hasBar }) => {
	renderAdmin(canvasFrame(<Page title="Contacts">Rows</Page>, hasBar))

	expect(screen.getByRole('region', { name: 'Contacts' })).toBe(canvasElement())
	expect(canvasElement().hasAttribute('tabindex')).toBe(false)
})

test('gives the canvas no tabindex, no role and no name while no screen reports a title', () => {
	renderAdmin(canvasFrame(<p>Plain text</p>))

	expect(canvasElement().hasAttribute('tabindex')).toBe(false)
	expect(canvasElement().hasAttribute('role')).toBe(false)
	expect(canvasElement().hasAttribute('aria-label')).toBe(false)
	expect(screen.queryByRole('region')).toBeNull()
})

test('renames the canvas region when the screen reports another title', () => {
	const renderResult = renderAdmin(canvasFrame(<Page title="Contacts">Rows</Page>))

	renderResult.rerender(canvasFrame(<Page title="Settings">Fields</Page>))

	expect(screen.getByRole('region', { name: 'Settings' })).toBe(canvasElement())
	expect(screen.queryByRole('region', { name: 'Contacts' })).toBeNull()
})

test('names the canvas region after the kind of record at once while the record loads', () => {
	renderAdmin(
		canvasFrame(
			<Page title="Contact">
				<LoadingScreen label="Loading contact" />
			</Page>,
		),
	)

	expect(screen.getByRole('region', { name: 'Contact' })).toBe(canvasElement())
})

test('names the canvas region after the inner of two nested Pages', () => {
	renderAdmin(
		canvasFrame(
			<Page title="Settings">
				<Page title="General">Fields</Page>
			</Page>,
		),
	)

	expect(screen.getByRole('region', { name: 'General' })).toBe(canvasElement())
})

test('names the canvas region after a PageTitle drawn outside any Page', () => {
	renderAdmin(canvasFrame(<PageTitle>Conversation</PageTitle>))

	expect(screen.getByRole('region', { name: 'Conversation' })).toBe(canvasElement())
})
