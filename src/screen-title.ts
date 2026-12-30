// SPDX-License-Identifier: Apache-2.0

import { speak } from '@wordpress/a11y'
import { __, sprintf } from '@wordpress/i18n'
import {
	createContext,
	useContext,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from 'react'

import { hideAnnouncerHeading } from './announcer-heading.js'
import { LastFramePathContext } from './frame-state.js'

/** The id `@wordpress/a11y` gives the live region it speaks assertive messages into. */
const ASSERTIVE_REGION_ID = 'a11y-speak-assertive'

/** How long in milliseconds a waiting title holds after the shown path changes, before the frame takes it as it is. */
export const TITLE_WAIT = 1000

/** The title one mounted screen reports. */
interface TitleReport {
	/** The title of the screen. */
	title: string
	/** How many Pages hold the one that reports, 1 for a Page inside no other, 0 for a PageTitle outside any Page. */
	depth: number
	/** Whether the Page holds nothing but one LoadingScreen, so its title only names the kind of record. */
	isRecordLoading: boolean
	/** Whether the title is the one of the not found screen, false when absent. */
	isNotFound?: boolean
}

/** The titles the mounted screens of one frame report. */
export interface ScreenTitles {
	/** Reports a title and returns the function that withdraws it. */
	report: (report: TitleReport) => () => void
	/** Returns the deepest title, the newest of those as deep, or undefined while no screen reports one. */
	deepest: () => TitleReport | undefined
	/** Calls a listener whenever a title is reported or withdrawn, and returns the function that stops it. */
	subscribe: (listener: () => void) => () => void
}

/** The titles of the frame around a screen, undefined outside any frame. */
export const ScreenTitleContext = createContext<ScreenTitles | undefined>(undefined)

/**
 * Returns the deepest of the reported titles, the newest of those as deep.
 * @param reports - The reported titles, oldest first.
 * @returns That title, or undefined when there is none.
 */
function deepestOf(reports: readonly TitleReport[]): TitleReport | undefined {
	return reports.reduce<TitleReport | undefined>(
		(found, report) => (found === undefined || report.depth >= found.depth ? report : found),
		undefined,
	)
}

/**
 * Creates the store of the titles the mounted screens of one frame report.
 * @returns The store, holding no title.
 */
export function createScreenTitles(): ScreenTitles {
	let reports: TitleReport[] = []
	let deepest: TitleReport | undefined
	const listeners = new Set<() => void>()
	const changed = (next: TitleReport[]) => {
		reports = next
		deepest = deepestOf(reports)
		listeners.forEach((listener) => listener())
	}
	return {
		report: (report) => {
			changed([...reports, report])
			return () => changed(reports.filter((held) => held !== report))
		},
		deepest: () => deepest,
		subscribe: (listener) => {
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		},
	}
}

/**
 * Listens to the titles of no frame, for a part drawn outside any frame.
 * @returns The function that stops listening, which has nothing to stop.
 */
function subscribeToNothing(): () => void {
	return () => {}
}

/**
 * Returns whether a report is the deepest the frame holds.
 * @param titles - The titles of the frame, undefined outside any frame.
 * @param title - The title the part reports, undefined for a part that reports none.
 * @param report - The report the part made, undefined until it is made.
 * @returns False with no frame or no title, undefined until the report is made, then whether it is the deepest.
 */
function isDeepestReport(
	titles: ScreenTitles | undefined,
	title: string | undefined,
	report: TitleReport | undefined,
): boolean | undefined {
	if (titles === undefined || title === undefined) {
		return false
	}
	return report === undefined ? undefined : titles.deepest() === report
}

/**
 * Reports a screen title to the frame around it while the screen is mounted.
 * @param title - The title, undefined for a screen that reports none.
 * @param depth - How many Pages hold the one that reports.
 * @param isRecordLoading - Whether the title only names the kind of record while the record loads.
 * @param isNotFound - Whether the title is the one of the not found screen, false when absent.
 * @returns Undefined until its report is made, then whether its report is the deepest, false with none.
 */
export function useReportTitle(
	title: string | undefined,
	depth: number,
	isRecordLoading: boolean,
	isNotFound?: boolean,
): boolean | undefined {
	const titles = useContext(ScreenTitleContext)
	const [currentReport, setCurrentReport] = useState<TitleReport>()
	useLayoutEffect(() => {
		if (titles === undefined || title === undefined) {
			setCurrentReport(undefined)
			return
		}
		const report = { title, depth, isRecordLoading, isNotFound }
		setCurrentReport(report)
		return titles.report(report)
	}, [titles, title, depth, isRecordLoading, isNotFound])
	const isDeepest = () => isDeepestReport(titles, title, currentReport)
	return useSyncExternalStore(titles?.subscribe ?? subscribeToNothing, isDeepest, isDeepest)
}

/**
 * Tells whether a waiting title still holds, for at most TITLE_WAIT after the shown path changes.
 * @param isRecordLoading - Whether the title only names the kind of record.
 * @param shownPath - The path the router has finished showing.
 * @returns Whether the title waits and the cap has not passed since this wait began.
 */
function useIsTitleDelayed(isRecordLoading: boolean, shownPath: string | undefined): boolean {
	const titleDelay = useMemo(() => ({ isRecordLoading, shownPath }), [isRecordLoading, shownPath])
	const [expiredDelay, setExpiredDelay] = useState<typeof titleDelay>()
	useEffect(() => {
		if (!titleDelay.isRecordLoading) {
			return
		}
		const timer = setTimeout(() => setExpiredDelay(titleDelay), TITLE_WAIT)
		return () => clearTimeout(timer)
	}, [titleDelay])
	return isRecordLoading && expiredDelay !== titleDelay
}

/** The paths a router tells a frame of. */
export interface FramePaths {
	/** The path the router has finished showing, nothing spoken and no focus moved without it. */
	shownPath?: string
	/** The address the router moves to. */
	location?: string
	/** The path to compare the first screen of the frame with. */
	pathBeforeFrame?: string
}

/** The screen a frame shows. */
export interface ShownScreen {
	/** Its path, undefined before the first. */
	path?: string
	/** Whether it is the not found screen, undefined before the first title. */
	isNotFound?: boolean
}

/**
 * Tells whether a frame shows another screen: one of another path, or the not found screen in place of another one.
 * @param previousScreen - The screen shown before.
 * @param screen - The screen shown now.
 * @returns Whether it does, false for the first title on the path the frame opened on.
 */
export function isNewScreen(previousScreen: ShownScreen, screen: ShownScreen): boolean {
	return previousScreen.path !== screen.path || (screen.isNotFound === true && previousScreen.isNotFound === false)
}

/**
 * Returns the screen a frame shows after another one.
 * @param previousScreen - The screen shown before.
 * @param path - The path shown now.
 * @param isNotFound - Whether the not found screen shows now, undefined while no title tells.
 * @returns The screen, one with no title taken for one that is found unless the frame awaits its first title.
 */
export function screenAfter(previousScreen: ShownScreen, path: string, isNotFound: boolean | undefined): ShownScreen {
	const isFirstTitleAwaited = previousScreen.path === path && previousScreen.isNotFound === undefined
	return { path, isNotFound: isNotFound ?? (isFirstTitleAwaited ? undefined : false) }
}

/** What a frame keeps of the screens its router showed. */
interface ShownPaths extends ShownScreen {
	/** Whether the first load is over, after which the title of each new path is spoken. */
	isFirstLoadOver: boolean
	/** Whether the title of the path shown is still to be spoken. */
	shouldSpeakTitle: boolean
	/** The text the last title put in the assertive region, undefined before the first is spoken. */
	spokenText?: string
}

/**
 * Notes the screen the router shows: the title of a new screen is to be spoken once the first load is over.
 * @param shownPaths - What the frame keeps of the paths shown.
 * @param path - The path shown now.
 * @param isNotFound - Whether the path holds the not found screen now, undefined while no title tells.
 */
function noteScreen(shownPaths: ShownPaths, path: string, isNotFound: boolean | undefined): void {
	const screen = screenAfter(shownPaths, path, isNotFound)
	if (isNewScreen(shownPaths, screen)) {
		shownPaths.shouldSpeakTitle = shownPaths.isFirstLoadOver
	}
	Object.assign(shownPaths, screen)
}

/**
 * Speaks a title assertively two animation frames from now.
 * @param title - The title.
 * @param shownPaths - What the frame keeps of the paths shown, told once the title is spoken.
 * @returns The function that cancels both frames.
 */
function speakLater(title: string, shownPaths: ShownPaths): () => void {
	let secondFrame = 0
	const firstFrame = requestAnimationFrame(() => {
		secondFrame = requestAnimationFrame(() => {
			shownPaths.shouldSpeakTitle = false
			speak(title, 'assertive')
			shownPaths.spokenText = document.getElementById(ASSERTIVE_REGION_ID)?.textContent
		})
	})
	return () => {
		cancelAnimationFrame(firstFrame)
		cancelAnimationFrame(secondFrame)
	}
}

/**
 * Empties the assertive region and hides the live region heading while the region holds the last title spoken.
 * @param shownPaths - What the frame keeps of the paths shown.
 */
function clearSpokenTitle({ spokenText }: ShownPaths): void {
	const region = document.getElementById(ASSERTIVE_REGION_ID)
	if (spokenText && region?.textContent === spokenText) {
		region.textContent = ''
		hideAnnouncerHeading()
	}
}

/**
 * Tells whether a move to another path has started and not shown yet.
 * @param location - The address the router moves to, its path before any search or hash.
 * @param shownPath - The path the router has finished showing.
 * @returns Whether the path of the address differs from the shown path, never without an address.
 */
export function isMovePending(location: string | undefined, shownPath: string): boolean {
	return location !== undefined && location.split(/[?#]/)[0] !== shownPath
}

/**
 * Tells whether a frame opens after the first load, such as once the reader leaves an editor drawn with no frame.
 * @param shownPath - The path the router has finished showing as the frame opens.
 * @returns Whether a path has shown and the reader has used the page, false where the browser cannot tell.
 */
export function isFrameOpenedAfterFirstLoad(shownPath: string | undefined): boolean {
	return shownPath !== undefined && 'userActivation' in navigator && navigator.userActivation.hasBeenActive
}

/**
 * Returns the path to compare the first screen of a frame with, and keeps the path of each screen the frame shows, an
 * empty one once a move away from it starts.
 * @param location - The address the router moves to.
 * @param shownPath - The path the router has finished showing.
 * @returns The shown path as the frame opened, or the path of the frame before it when no move was pending then.
 */
export function usePathBeforeFrame(location: string | undefined, shownPath: string | undefined): string | undefined {
	const lastFramePath = useContext(LastFramePathContext)
	const isSettled = shownPath !== undefined && !isMovePending(location, shownPath)
	const [pathBeforeFrame] = useState(() => (isSettled ? (lastFramePath?.current ?? shownPath) : shownPath))
	useEffect(() => {
		if (lastFramePath !== undefined && shownPath !== undefined) {
			lastFramePath.current = isSettled ? shownPath : ''
		}
	}, [lastFramePath, isSettled, shownPath])
	return pathBeforeFrame
}

/**
 * Speaks the title of each new screen, never while a move is pending and never during the first load, which lasts until
 * the frame first holds a title it would speak with no move pending unless the frame opened after it, and clears the
 * last one once the frame leaves the page.
 * @param title - The title to speak, undefined while no screen reports one or it still waits.
 * @param isNotFound - Whether the title is the one of the not found screen, undefined with no title.
 * @param paths - The shown path, the address the router moves to and the path shown before the frame opened.
 */
function useSpokenTitle(
	title: string | undefined,
	isNotFound: boolean | undefined,
	{ shownPath, location, pathBeforeFrame }: FramePaths,
): void {
	const shownPaths = useRef<ShownPaths>({
		path: pathBeforeFrame,
		isFirstLoadOver: isFrameOpenedAfterFirstLoad(shownPath),
		shouldSpeakTitle: false,
	})
	const isPending = shownPath !== undefined && isMovePending(location, shownPath)
	useEffect(() => {
		if (shownPath === undefined) {
			return
		}
		noteScreen(shownPaths.current, shownPath, isPending ? shownPaths.current.isNotFound : isNotFound)
		if (title === undefined) {
			return
		}
		if (!shownPaths.current.isFirstLoadOver) {
			shownPaths.current.isFirstLoadOver = !isPending
			return
		}
		return shownPaths.current.shouldSpeakTitle && !isPending ? speakLater(title, shownPaths.current) : undefined
	}, [title, isNotFound, shownPath, isPending])
	useEffect(() => {
		const framePaths = shownPaths.current
		return () => clearSpokenTitle(framePaths)
	}, [])
}

/** The last tab title a frame set. */
interface FrameTabTitle {
	/** The title element that holds it, null before the frame sets one. */
	element: Element | null
	/** Its text. */
	text: string
}

/**
 * Sets the tab title to the screen title and the app name, through the translated pattern, and puts the app name alone
 * in its place once the frame leaves the page.
 * @param title - The screen title, undefined while no screen reports one or it still waits.
 * @param appName - The name of the app, undefined to leave the tab title alone.
 */
function useTabTitle(title: string | undefined, appName: string | undefined): void {
	const frameTabTitle = useRef<FrameTabTitle>({ element: null, text: '' })
	useEffect(() => {
		if (title !== undefined && appName !== undefined) {
			const text = sprintf(__('%1$s ‹ %2$s'), title, appName)
			document.title = text
			frameTabTitle.current = { element: document.querySelector('head > title'), text }
		}
	}, [title, appName])
	useEffect(() => {
		if (appName === undefined) {
			return
		}
		return () => {
			const { element, text } = frameTabTitle.current
			if (element?.textContent === text) {
				element.textContent = appName
			}
		}
	}, [appName])
}

/** What a frame hands the part that speaks its titles. */
interface TitleWatchProps extends FramePaths {
	/** The titles the screens of the frame report. */
	titles: ScreenTitles
	/** The name of the app the tab title ends with, the tab title left alone without it. */
	appName?: string
}

/**
 * Speaks the title of each new screen of a frame and sets the tab title from it, drawing nothing.
 * @param props - The titles of the frame, the paths its router tells it and the app name.
 * @returns Nothing.
 */
export function TitleWatch({ titles, appName, ...paths }: TitleWatchProps): null {
	const deepestReport = useSyncExternalStore(titles.subscribe, titles.deepest)
	const isTitleDelayed = useIsTitleDelayed(deepestReport?.isRecordLoading === true, paths.shownPath)
	const title = isTitleDelayed ? undefined : deepestReport?.title
	useTabTitle(title, appName)
	useSpokenTitle(title, title === undefined ? undefined : deepestReport?.isNotFound === true, paths)
	return null
}

/**
 * Returns the deepest title the frame holds, at once while a record loads, with no wait.
 * @returns The title, undefined outside any frame or while no screen reports one.
 */
export function useDeepestTitle(): string | undefined {
	const titles = useContext(ScreenTitleContext)
	const deepestTitle = () => titles?.deepest()?.title
	return useSyncExternalStore(titles?.subscribe ?? subscribeToNothing, deepestTitle, deepestTitle)
}
