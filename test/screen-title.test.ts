// SPDX-License-Identifier: Apache-2.0

import { act, renderHook } from '@testing-library/react'
import { StrictMode, createElement } from 'react'
import type { ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'

import {
	ScreenTitleContext,
	TITLE_WAIT,
	createScreenTitles,
	useDeepestTitle,
	useReportTitle,
} from '../src/screen-title.js'
import type { ScreenTitles } from '../src/screen-title.js'

/** What a hook that reports a title answers on each render, and whether its title is the deepest. */
type DeepestFlag = boolean | undefined

/** What a reporting hook is drawn with: its title and its depth. */
interface ReportTitleProps {
	title: string | undefined
	depth: number
}

/**
 * Returns a wrapper that draws a hook inside a frame holding a store of titles.
 * @param titles - The store of the frame.
 * @param isStrictMode - Whether React draws it under StrictMode.
 * @returns The wrapper component.
 */
function frameWrapper(titles: ScreenTitles, isStrictMode = false) {
	return ({ children }: { children: ReactNode }) => {
		const providerElement = createElement(ScreenTitleContext.Provider, { value: titles }, children)
		return isStrictMode ? createElement(StrictMode, null, providerElement) : providerElement
	}
}

/**
 * Drops each answer that repeats the one before it, so a log reads the answers in turn whatever the render count.
 * @param deepestFlags - Every answer, one per render.
 * @returns The answers with no repeat in a row.
 */
function withoutConsecutiveRepeats(deepestFlags: readonly DeepestFlag[]): DeepestFlag[] {
	return deepestFlags.filter((flag, index) => index === 0 || flag !== deepestFlags[index - 1])
}

/**
 * Draws a hook that reports a title and logs its answer on every render.
 * @param initialProps - The title and the depth it reports first.
 * @param titles - The store of the frame, no frame when absent.
 * @returns The answers logged so far, and the render result.
 */
function renderReportTitle(initialProps: ReportTitleProps, titles?: ScreenTitles) {
	const deepestFlags: DeepestFlag[] = []
	const renderResult = renderHook(
		({ title, depth }: ReportTitleProps) => {
			deepestFlags.push(useReportTitle(title, depth, false))
		},
		{ initialProps, wrapper: titles === undefined ? undefined : frameWrapper(titles) },
	)
	return { deepestFlags, ...renderResult }
}

test('holds no title before a screen reports one', () => {
	expect(createScreenTitles().deepest()).toBeUndefined()
})

test('hands back the title a screen reports, with its depth and whether it waits', () => {
	const titles = createScreenTitles()

	titles.report({ title: 'Contacts', depth: 1, isRecordLoading: false })

	expect(titles.deepest()).toEqual({ title: 'Contacts', depth: 1, isRecordLoading: false })
})

test('lets the deepest title win over a shallower one reported after it', () => {
	const titles = createScreenTitles()

	titles.report({ title: 'General', depth: 2, isRecordLoading: false })
	titles.report({ title: 'Settings', depth: 1, isRecordLoading: false })

	expect(titles.deepest()?.title).toBe('General')
})

test('lets the newest of two titles as deep win', () => {
	const titles = createScreenTitles()

	titles.report({ title: 'Contacts', depth: 1, isRecordLoading: false })
	titles.report({ title: 'Settings', depth: 1, isRecordLoading: false })

	expect(titles.deepest()?.title).toBe('Settings')
})

test('drops a withdrawn title, leaving the one under it, and drops it once only', () => {
	const titles = createScreenTitles()
	titles.report({ title: 'Contacts', depth: 1, isRecordLoading: false })
	const withdraw = titles.report({ title: 'General', depth: 2, isRecordLoading: false })

	withdraw()
	withdraw()

	expect(titles.deepest()?.title).toBe('Contacts')
})

test('hands back the same report while nothing changes, as a store a component reads must', () => {
	const titles = createScreenTitles()
	titles.report({ title: 'Contacts', depth: 1, isRecordLoading: false })

	expect(titles.deepest()).toBe(titles.deepest())
})

test('tells each listener of every report and withdrawal, until it stops listening', () => {
	const titles = createScreenTitles()
	const heard: Array<string | undefined> = []
	const stop = titles.subscribe(() => heard.push(titles.deepest()?.title))

	const withdraw = titles.report({ title: 'Contacts', depth: 1, isRecordLoading: false })
	withdraw()
	stop()
	titles.report({ title: 'Settings', depth: 1, isRecordLoading: false })

	expect(heard).toEqual(['Contacts', undefined])
})

test('holds a waiting title for 1 second at most', () => {
	expect(TITLE_WAIT).toBe(1000)
})

test('answers nothing before its report is made, then that its report is the deepest', () => {
	const { deepestFlags } = renderReportTitle({ title: 'Contacts', depth: 1 }, createScreenTitles())

	expect(withoutConsecutiveRepeats(deepestFlags)).toEqual([undefined, true])
})

test('answers false outside any frame, and in a frame for a screen that reports no title', () => {
	expect(renderReportTitle({ title: 'Contacts', depth: 1 }).deepestFlags).toEqual([false])
	expect(
		withoutConsecutiveRepeats(renderReportTitle({ title: undefined, depth: 0 }, createScreenTitles()).deepestFlags),
	).toEqual([false])
})

test('hands the answer to a deeper report while it is mounted, and takes it back once it leaves', () => {
	const titles = createScreenTitles()
	const outerReport = renderReportTitle({ title: 'Settings', depth: 1 }, titles)

	const innerReport = renderReportTitle({ title: 'General', depth: 2 }, titles)
	const outerFlagsBeforeInnerUnmount = withoutConsecutiveRepeats(outerReport.deepestFlags)
	innerReport.unmount()

	expect(outerFlagsBeforeInnerUnmount).toEqual([undefined, true, false])
	expect(withoutConsecutiveRepeats(innerReport.deepestFlags)).toEqual([undefined, true])
	expect(withoutConsecutiveRepeats(outerReport.deepestFlags)).toEqual([undefined, true, false, true])
})

test('hands the answer to the newer of two reports as deep, and keeps a lone title under a Page', () => {
	const titles = createScreenTitles()
	const olderReport = renderReportTitle({ title: 'Contacts', depth: 1 }, titles)
	const newerReport = renderReportTitle({ title: 'Settings', depth: 1 }, titles)
	const pageTitleReport = renderReportTitle({ title: 'Conversation', depth: 0 }, titles)

	expect(withoutConsecutiveRepeats(olderReport.deepestFlags).at(-1)).toBe(false)
	expect(withoutConsecutiveRepeats(newerReport.deepestFlags).at(-1)).toBe(true)
	expect(withoutConsecutiveRepeats(pageTitleReport.deepestFlags)).toEqual([undefined, false])
})

test('keeps answering true while a record title changes with each keystroke', () => {
	const renderResult = renderReportTitle({ title: 'M', depth: 1 }, createScreenTitles())

	renderResult.rerender({ title: 'Ma', depth: 1 })
	renderResult.rerender({ title: 'Mar', depth: 1 })

	expect(withoutConsecutiveRepeats(renderResult.deepestFlags)).toEqual([undefined, true])
})

test('answers nothing again when a title comes back after a spell with none, never a stale false', () => {
	const renderResult = renderReportTitle({ title: 'Conversation', depth: 0 }, createScreenTitles())

	renderResult.rerender({ title: undefined, depth: 0 })
	renderResult.rerender({ title: 'Conversation', depth: 0 })

	expect(withoutConsecutiveRepeats(renderResult.deepestFlags)).toEqual([undefined, true, false, undefined, true])
})

test('leaves one report in the store under StrictMode, which leaves with the hook', () => {
	const titles = createScreenTitles()
	const deepestFlags: DeepestFlag[] = []
	const renderResult = renderHook(() => deepestFlags.push(useReportTitle('Contacts', 1, true)), {
		wrapper: frameWrapper(titles, true),
	})

	const reportBeforeUnmount = titles.deepest()
	renderResult.unmount()

	expect(reportBeforeUnmount).toEqual({ title: 'Contacts', depth: 1, isRecordLoading: true })
	expect(deepestFlags.at(-1)).toBe(true)
	expect(titles.deepest()).toBeUndefined()
})

test('hands back the deepest title as it is, at once while a record loads, and the one under a title withdrawn', () => {
	const titles = createScreenTitles()
	const { result } = renderHook(() => useDeepestTitle(), { wrapper: frameWrapper(titles) })
	const deepestTitles = [result.current]

	act(() => {
		titles.report({ title: 'Contact', depth: 1, isRecordLoading: true })
	})
	deepestTitles.push(result.current)
	let withdrawGeneral = () => {}
	act(() => {
		withdrawGeneral = titles.report({ title: 'General', depth: 2, isRecordLoading: false })
	})
	deepestTitles.push(result.current)
	act(() => withdrawGeneral())
	deepestTitles.push(result.current)

	expect(deepestTitles).toEqual([undefined, 'Contact', 'General', 'Contact'])
})

test('hands back no deepest title outside any frame', () => {
	expect(renderHook(() => useDeepestTitle()).result.current).toBeUndefined()
})

/**
 * Renders the answer a hook that reports a title gives on its first render, as text.
 * @param props - The title the hook reports.
 * @returns The answer as text.
 */
function FirstDeepestFlag({ title }: { title: string }) {
	return String(useReportTitle(title, 1, false))
}

test('answers on the server as on a first client render, false with no frame and nothing yet inside one', () => {
	const htmlOutsideFrame = renderToString(createElement(FirstDeepestFlag, { title: 'Contacts' }))
	const htmlInsideFrame = renderToString(
		createElement(
			ScreenTitleContext.Provider,
			{ value: createScreenTitles() },
			createElement(FirstDeepestFlag, { title: 'Contacts' }),
		),
	)

	expect([htmlOutsideFrame, htmlInsideFrame]).toEqual(['false', 'undefined'])
})
