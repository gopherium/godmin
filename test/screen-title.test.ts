// SPDX-License-Identifier: Apache-2.0

import { renderHook } from '@testing-library/react'
import { StrictMode, createElement } from 'react'
import type { ReactNode } from 'react'
import { expect, test } from 'vitest'

import { ScreenTitleContext, TITLE_WAIT, createScreenTitles, useReportTitle } from '../src/screen-title.js'
import type { ScreenTitles } from '../src/screen-title.js'

/** What a hook that reports a title answers on each render, and whether its title is the deepest. */
type Answer = boolean | undefined

/** What a reporting hook is drawn with: its title and its depth. */
interface Reported {
	title: string | undefined
	depth: number
}

/**
 * Returns a wrapper that draws a hook inside a frame holding a store of titles.
 * @param titles - The store of the frame.
 * @param strict - Whether React draws it under StrictMode.
 * @returns The wrapper component.
 */
function inFrame(titles: ScreenTitles, strict = false) {
	return ({ children }: { children: ReactNode }) => {
		const frame = createElement(ScreenTitleContext.Provider, { value: titles }, children)
		return strict ? createElement(StrictMode, null, frame) : frame
	}
}

/**
 * Drops each answer that repeats the one before it, so a log reads the answers in turn whatever the render count.
 * @param answers - Every answer, one per render.
 * @returns The answers with no repeat in a row.
 */
function inTurn(answers: readonly Answer[]): Answer[] {
	return answers.filter((answer, at) => at === 0 || answer !== answers[at - 1])
}

/**
 * Draws a hook that reports a title and logs its answer on every render.
 * @param reported - The title and the depth it reports first.
 * @param titles - The store of the frame, no frame when absent.
 * @returns The answers logged so far, and the render result.
 */
function reportAndLog(reported: Reported, titles?: ScreenTitles) {
	const answers: Answer[] = []
	const drawn = renderHook(
		({ title, depth }: Reported) => {
			answers.push(useReportTitle(title, depth, false))
		},
		{ initialProps: reported, wrapper: titles === undefined ? undefined : inFrame(titles) },
	)
	return { answers, ...drawn }
}

test('holds no title before a screen reports one', () => {
	expect(createScreenTitles().deepest()).toBeUndefined()
})

test('hands back the title a screen reports, with its depth and whether it waits', () => {
	const titles = createScreenTitles()

	titles.report({ title: 'Contacts', depth: 1, waiting: false })

	expect(titles.deepest()).toEqual({ title: 'Contacts', depth: 1, waiting: false })
})

test('lets the deepest title win over a shallower one reported after it', () => {
	const titles = createScreenTitles()

	titles.report({ title: 'General', depth: 2, waiting: false })
	titles.report({ title: 'Settings', depth: 1, waiting: false })

	expect(titles.deepest()?.title).toBe('General')
})

test('lets the newest of two titles as deep win', () => {
	const titles = createScreenTitles()

	titles.report({ title: 'Contacts', depth: 1, waiting: false })
	titles.report({ title: 'Settings', depth: 1, waiting: false })

	expect(titles.deepest()?.title).toBe('Settings')
})

test('drops a withdrawn title, leaving the one under it, and drops it once only', () => {
	const titles = createScreenTitles()
	titles.report({ title: 'Contacts', depth: 1, waiting: false })
	const withdraw = titles.report({ title: 'General', depth: 2, waiting: false })

	withdraw()
	withdraw()

	expect(titles.deepest()?.title).toBe('Contacts')
})

test('hands back the same report while nothing changes, as a store a component reads must', () => {
	const titles = createScreenTitles()
	titles.report({ title: 'Contacts', depth: 1, waiting: false })

	expect(titles.deepest()).toBe(titles.deepest())
})

test('tells each listener of every report and withdrawal, until it stops listening', () => {
	const titles = createScreenTitles()
	const heard: Array<string | undefined> = []
	const stop = titles.subscribe(() => heard.push(titles.deepest()?.title))

	const withdraw = titles.report({ title: 'Contacts', depth: 1, waiting: false })
	withdraw()
	stop()
	titles.report({ title: 'Settings', depth: 1, waiting: false })

	expect(heard).toEqual(['Contacts', undefined])
})

test('holds a waiting title for 1 second at most', () => {
	expect(TITLE_WAIT).toBe(1000)
})

test('answers nothing before its report is made, then that its report is the deepest', () => {
	const { answers } = reportAndLog({ title: 'Contacts', depth: 1 }, createScreenTitles())

	expect(inTurn(answers)).toEqual([undefined, true])
})

test('answers false outside any frame, and in a frame for a screen that reports no title', () => {
	expect(reportAndLog({ title: 'Contacts', depth: 1 }).answers).toEqual([false])
	expect(inTurn(reportAndLog({ title: undefined, depth: 0 }, createScreenTitles()).answers)).toEqual([false])
})

test('hands the answer to a deeper report while it is mounted, and takes it back once it leaves', () => {
	const titles = createScreenTitles()
	const outer = reportAndLog({ title: 'Settings', depth: 1 }, titles)

	const inner = reportAndLog({ title: 'General', depth: 2 }, titles)
	const whileInner = inTurn(outer.answers)
	inner.unmount()

	expect(whileInner).toEqual([undefined, true, false])
	expect(inTurn(inner.answers)).toEqual([undefined, true])
	expect(inTurn(outer.answers)).toEqual([undefined, true, false, true])
})

test('hands the answer to the newer of two reports as deep, and keeps a lone title under a Page', () => {
	const titles = createScreenTitles()
	const older = reportAndLog({ title: 'Contacts', depth: 1 }, titles)
	const newer = reportAndLog({ title: 'Settings', depth: 1 }, titles)
	const lone = reportAndLog({ title: 'Conversation', depth: 0 }, titles)

	expect(inTurn(older.answers).at(-1)).toBe(false)
	expect(inTurn(newer.answers).at(-1)).toBe(true)
	expect(inTurn(lone.answers)).toEqual([undefined, false])
})

test('keeps answering true while a record title changes with each keystroke', () => {
	const drawn = reportAndLog({ title: 'M', depth: 1 }, createScreenTitles())

	drawn.rerender({ title: 'Ma', depth: 1 })
	drawn.rerender({ title: 'Mar', depth: 1 })

	expect(inTurn(drawn.answers)).toEqual([undefined, true])
})

test('answers nothing again when a title comes back after a spell with none, never a stale false', () => {
	const drawn = reportAndLog({ title: 'Conversation', depth: 0 }, createScreenTitles())

	drawn.rerender({ title: undefined, depth: 0 })
	drawn.rerender({ title: 'Conversation', depth: 0 })

	expect(inTurn(drawn.answers)).toEqual([undefined, true, false, undefined, true])
})

test('leaves one report in the store under StrictMode, which leaves with the hook', () => {
	const titles = createScreenTitles()
	const answers: Answer[] = []
	const drawn = renderHook(() => answers.push(useReportTitle('Contacts', 1, true)), {
		wrapper: inFrame(titles, true),
	})

	const held = titles.deepest()
	drawn.unmount()

	expect(held).toEqual({ title: 'Contacts', depth: 1, waiting: true })
	expect(answers.at(-1)).toBe(true)
	expect(titles.deepest()).toBeUndefined()
})
