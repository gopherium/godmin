// SPDX-License-Identifier: Apache-2.0

import { useEffect, useRef, useSyncExternalStore } from 'react'

import type { DrawerCloseCause, DrawerState } from './frame-state.js'
import { isFrameOpenedAfterFirstLoad, isMovePending, isNewScreen, screenAfter } from './screen-title.js'
import type { FramePaths, ScreenTitles, ShownScreen } from './screen-title.js'

/** The handlers that tell a frame its reader has used it. */
interface FrameUseHandlers {
	/** Notes a focus on any part of the frame. */
	onFocus: () => void
	/** Notes a press on any part of the frame. */
	onClickCapture: () => void
}

/** What a frame shows: its screen, with no path while a move is pending, and whether its drawer is on the page. */
interface ShownState extends ShownScreen {
	/** Whether the drawer is on the page. */
	isDrawn: boolean
}

/**
 * Tells whether a control of a frame can have left since its last state, with the old screen or with the drawer.
 * @param previousState - What the frame showed before.
 * @param currentState - What the frame shows now.
 * @param closeCause - What closed the drawer last.
 * @returns Whether one can have left, false while the drawer is on the page.
 */
function canControlHaveLeft(
	previousState: ShownState,
	currentState: ShownState,
	closeCause: DrawerCloseCause,
): boolean {
	const hasDrawerLeft = previousState.isDrawn && closeCause === 'page change'
	return !currentState.isDrawn && (isNewScreen(previousState, currentState) || hasDrawerLeft)
}

/**
 * Tells whether a frame shows the not found screen.
 * @param titles - The titles the screens of the frame report.
 * @returns Whether it does, undefined while no screen reports a title or a record loads.
 */
function isNotFoundShown(titles: ScreenTitles): boolean | undefined {
	const deepestReport = titles.deepest()
	return deepestReport?.isRecordLoading === false ? deepestReport.isNotFound === true : undefined
}

/**
 * Takes the tabindex off the canvas once the focus is off it, so Tab reaches a canvas that scrolls only text.
 * @param event - The blur of the canvas, which also fires as the reader goes to another window.
 */
function removeCanvasTabIndex(event: FocusEvent): void {
	const canvas = event.currentTarget as HTMLElement
	if (document.activeElement !== canvas) {
		canvas.removeAttribute('tabindex')
		canvas.removeEventListener('blur', removeCanvasTabIndex)
	}
}

/**
 * Tells whether no control that shows has the focus.
 * @param canvas - The canvas of the frame.
 * @returns Whether the body, the canvas or a hidden control has it, such as one React hides while a screen loads.
 */
function isNoControlFocused(canvas: HTMLElement): boolean {
	const { activeElement } = document
	const isHidden = activeElement?.checkVisibility?.() === false
	return isHidden || [document.body, canvas].some((element) => element === activeElement)
}

/**
 * Moves the focus to the canvas of a frame while no control that shows has it, and keeps it on a canvas Tab reached,
 * which can take no focus of its own once its new screen has nothing to scroll.
 * @param layout - The frame element.
 */
function moveLostFocusToCanvas(layout: HTMLElement): void {
	const canvas = layout.querySelector<HTMLElement>('.godmin-layout__canvas')
	if (canvas && isNoControlFocused(canvas)) {
		canvas.tabIndex = -1
		canvas.addEventListener('blur', removeCanvasTabIndex)
		canvas.focus()
	}
}

/**
 * Moves the focus to the canvas once the control that had it left with the old screen or with the phone drawer,
 * never while the drawer is on the page and never before the reader has used the frame or the page it opened on.
 * @param layout - The frame element, null before it is drawn.
 * @param titles - The titles the screens of the frame report.
 * @param paths - The paths the router tells the frame.
 * @param drawer - Whether the drawer is on the page, and what closed it last.
 * @returns The handlers for the frame element.
 */
export function useCanvasFocus(
	layout: HTMLElement | null,
	titles: ScreenTitles,
	{ shownPath, location, pathBeforeFrame }: FramePaths,
	{ isDrawn, closeCause }: Pick<DrawerState, 'isDrawn' | 'closeCause'>,
): FrameUseHandlers {
	const isNotFound = useSyncExternalStore(titles.subscribe, () => isNotFoundShown(titles))
	const lastState = useRef<ShownState>({ path: pathBeforeFrame, isDrawn })
	const isFrameUsed = useRef(isFrameOpenedAfterFirstLoad(shownPath))
	useEffect(() => {
		if (layout === null || shownPath === undefined) {
			return
		}
		if (isMovePending(location, shownPath)) {
			lastState.current.path = undefined
			return
		}
		const previousState = lastState.current
		lastState.current = { ...screenAfter(previousState, shownPath, isNotFoundShown(titles)), isDrawn }
		if (isFrameUsed.current && canControlHaveLeft(previousState, lastState.current, closeCause.current)) {
			moveLostFocusToCanvas(layout)
		}
	}, [layout, titles, location, shownPath, isNotFound, isDrawn, closeCause])
	const markFrameUsed = () => {
		isFrameUsed.current = true
		lastState.current.isNotFound ??= false
	}
	return { onFocus: markFrameUsed, onClickCapture: markFrameUsed }
}
