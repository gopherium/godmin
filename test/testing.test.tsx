// SPDX-License-Identifier: Apache-2.0

import { setup, speak } from '@wordpress/a11y'
import { render, screen } from '@testing-library/react'
import { Badge, Button, Text } from '@wordpress/ui'
import { useContext } from 'react'
import type { ReactElement } from 'react'
import { afterEach, beforeAll, describe, expect, onTestFinished, test, vi } from 'vitest'

import { WriteTimeoutContext, answered } from '../src/dialog-open.js'
import {
	WPDS_IGNORE_SELECTOR,
	assertElementPatched,
	badgeClasses,
	buttonClasses,
	clearAnnouncements,
	getAnnouncement,
	installTestEnvironment,
	renderAdmin,
	setViewport,
	stubLayout,
	textClasses,
} from '../src/testing'

interface LegacyMediaQueryList {
	addListener: (listener: () => void) => void
	removeListener: (listener: () => void) => void
}

installTestEnvironment()

beforeAll(() => {
	setup()
})

afterEach(() => {
	vi.unstubAllGlobals()
})

test('names both node kinds the design system announces through', () => {
	expect(WPDS_IGNORE_SELECTOR).toContain('script')
	expect(WPDS_IGNORE_SELECTOR).toContain('style')
	expect(WPDS_IGNORE_SELECTOR).toContain('[id^="a11y-speak"]')
})

test('queries ignore the live region that repeats an announcement', () => {
	renderAdmin(<p>Post saved</p>)

	speak('Post saved')

	expect(screen.getByText('Post saved')).not.toBeNull()
})

test('queries ignore the intro text labelling the live region', () => {
	renderAdmin(<p>Notifications</p>)

	speak('anything')

	expect(screen.getByText('Notifications')).not.toBeNull()
})

test('reports what was announced politely', () => {
	speak('Draft saved')

	expect(getAnnouncement()).toBe('Draft saved')
})

test('reports what was announced assertively', () => {
	speak('Save failed', 'assertive')

	expect(getAnnouncement('assertive')).toBe('Save failed')
})

test('clears announcements on request', () => {
	speak('Draft saved')

	clearAnnouncements()

	expect(getAnnouncement()).toBe('')
})

test('an announcement here must not leak into the next test', () => {
	speak('leaked message')

	expect(getAnnouncement()).toBe('leaked message')
})

test('starts with no announcement left over from the previous test', () => {
	expect(getAnnouncement()).toBe('')
})

test('renders inside the design system host so tokens resolve', () => {
	const { container } = renderAdmin(<p>themed</p>)

	expect(container.querySelector('[style*="isolation"]')).not.toBeNull()
	expect(screen.getByText('themed')).not.toBeNull()
})

test('passes host theme settings through to the rendered tree', () => {
	const { container } = renderAdmin(<p>themed</p>, { as: 'main', color: { primary: '#3858e9' } })

	expect(container.firstElementChild?.tagName).toBe('MAIN')
	expect(container.querySelector('[style*="--wpds"]')).not.toBeNull()
})

/** The write time limit in milliseconds a test hands the host. */
const TEST_LIMIT = 30_000

/**
 * Notes the write time limit the host hands down, on each render.
 * @param props - Where the limit goes.
 * @returns Nothing.
 */
function LimitProbe({ seen }: { seen: (number | undefined)[] }) {
	seen.push(useContext(WriteTimeoutContext))
	return null
}

test('hands the write time limit it is given down to the tree', () => {
	const seen: (number | undefined)[] = []

	renderAdmin(<LimitProbe seen={seen} />, { writeTimeout: TEST_LIMIT })

	expect(seen.at(-1)).toBe(TEST_LIMIT)
})

test('sets no write time limit when given none, so a write never times out', () => {
	const seen: (number | undefined)[] = []
	renderAdmin(<LimitProbe seen={seen} />)
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
	onTestFinished(() => {
		vi.useRealTimers()
	})

	void answered(async () => new Promise(() => {}), seen.at(-1))

	expect(vi.getTimerCount()).toBe(0)
})

test('reports an empty announcement when the region is absent', () => {
	document.getElementById('a11y-speak-polite')?.remove()

	expect(getAnnouncement()).toBe('')
})

test('accepts an element build that loads on React 19', async () => {
	await expect(assertElementPatched()).resolves.toBeUndefined()
})

test('rejects an element build still exposing an api React 19 removed', async () => {
	const unpatched = { findDOMNode: () => null, createRoot: () => ({}), createPortal: () => null }

	await expect(assertElementPatched(async () => unpatched)).rejects.toThrow(/findDOMNode/)
})

test('rejects an element build missing an api it must still provide', async () => {
	const broken = { findDOMNode: undefined, createRoot: undefined, createPortal: () => null }

	await expect(assertElementPatched(async () => broken)).rejects.toThrow(/createRoot/)
})

test('reports an element build that cannot be imported at all, keeping the import error', async () => {
	const failure = new Error("Named export 'findDOMNode' not found")
	const failing = async () => {
		throw failure
	}

	await expect(assertElementPatched(failing))
		.rejects.toMatchObject({ message: '@wordpress/element could not be imported', cause: failure })
})

test('provides the media query API', () => {
	expect(typeof window.matchMedia).toBe('function')

	const query = window.matchMedia('(min-width: 600px)')

	expect(query.matches).toBe(false)
	expect(query.media).toBe('(min-width: 600px)')
	query.addEventListener('change', () => {})
	query.removeEventListener('change', () => {})
})

test('provides the media query listeners the animation library still calls', () => {
	const query = window.matchMedia('(prefers-reduced-motion: reduce)') as LegacyMediaQueryList

	expect(typeof query.addListener).toBe('function')
	expect(typeof query.removeListener).toBe('function')
	query.addListener(() => {})
	query.removeListener(() => {})
})

test('provides the feature query when the environment has no CSS object', () => {
	vi.stubGlobal('CSS', undefined)

	installTestEnvironment()

	expect(typeof CSS.supports).toBe('function')
	expect(CSS.supports('scrollbar-gutter', 'stable')).toBe(false)
	expect(CSS.supports('-webkit-backdrop-filter:none')).toBe(false)
})

test('provides the resize observer jsdom lacks', () => {
	expect(typeof globalThis.ResizeObserver).toBe('function')

	const observer = new globalThis.ResizeObserver(() => {})

	observer.observe(document.body)
	observer.unobserve(document.body)
	observer.disconnect()
})

test('leaves an existing feature query alone', () => {
	const existing = CSS.supports

	installTestEnvironment()

	expect(CSS.supports).toBe(existing)
})

test('leaves an existing resize observer alone', () => {
	const existing = globalThis.ResizeObserver

	installTestEnvironment()

	expect(globalThis.ResizeObserver).toBe(existing)
})

/**
 * Returns the classes the outer element of a tree draws with, rendered here for comparison.
 * @param tree - The tree to draw.
 * @returns The class names in order.
 */
function drawn(tree: ReactElement): string[] {
	const { container, unmount } = render(tree)
	const classes = [...(container.firstElementChild as Element).classList]
	unmount()
	return classes
}

test('samples the classes a text draws at a variant', () => {
	expect(textClasses('heading-lg')).toEqual(drawn(<Text variant="heading-lg" />))
	expect(textClasses('heading-lg')).not.toEqual(textClasses('body-md'))
})

test('samples the classes a badge draws at an intent', () => {
	expect(badgeClasses('none')).toEqual(drawn(<Badge intent="none">probe</Badge>))
	expect(badgeClasses('none')).not.toEqual(badgeClasses('stable'))
})

test('samples the classes a button draws at a variant and a size', () => {
	expect(buttonClasses('solid', 'compact')).toEqual(drawn(<Button variant="solid" size="compact">probe</Button>))
	expect(buttonClasses('solid', 'compact')).not.toEqual(buttonClasses('solid'))
	expect(buttonClasses('minimal')).toEqual(drawn(<Button variant="minimal">probe</Button>))
	expect(buttonClasses('minimal', undefined, 'neutral')).toEqual(
		drawn(
			<Button variant="minimal" tone="neutral">
				probe
			</Button>,
		),
	)
	expect(buttonClasses('minimal', undefined, 'neutral')).not.toEqual(buttonClasses('minimal'))
})

test('leaves nothing on the page once it sampled', () => {
	buttonClasses('outline')

	expect(document.body.textContent).not.toContain('probe')
})

test('gives every element one layout box while a test asks for it, so focus code finds it', () => {
	const { container } = render(<button type="button">Cancel</button>)
	const button = container.querySelector('button') as HTMLButtonElement
	expect(button.getClientRects()).toHaveLength(0)

	stubLayout()

	expect(button.getClientRects()).toHaveLength(1)
	expect(document.createElement('div').getClientRects()[0]).toMatchObject({ width: 1, height: 1 })
})

test('takes the layout box away once the test ends', () => {
	expect(document.createElement('button').getClientRects()).toHaveLength(0)
	expect(vi.isMockFunction(Element.prototype.getClientRects)).toBe(false)
})

/** Returns a media query list that never matches, the stand-in for a media query API an environment brings. */
function environmentMatchMedia(media: string): MediaQueryList {
	return { media, matches: false } as MediaQueryList
}

let hasMediaQuerySuiteRun = false

describe('over a media query implementation the environment brings', () => {
	window.matchMedia = environmentMatchMedia
	installTestEnvironment()

	beforeAll(() => {
		hasMediaQuerySuiteRun = true
	})

	test('answers media queries with its own implementation', () => {
		expect(window.matchMedia).not.toBe(environmentMatchMedia)
	})

	test('lets setViewport drive the media queries', () => {
		setViewport({ width: 500 })

		expect(window.matchMedia('(max-width: 599px)').matches).toBe(true)

		setViewport({ width: 700 })

		expect(window.matchMedia('(max-width: 599px)').matches).toBe(false)
	})
})

test('gives the environment its own media query implementation back once the tests end', ({ skip }) => {
	skip(!hasMediaQuerySuiteRun, 'the suite that installs over it did not run')

	expect(window.matchMedia).toBe(environmentMatchMedia)
})
