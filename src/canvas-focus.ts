// SPDX-License-Identifier: Apache-2.0

import { useEffect, useRef } from 'react'

import type { DrawerCloseCause, DrawerState } from './frame-state.js'
import { isFrameOpenedAfterFirstLoad, isMovePending } from './screen-title.js'

/** The handlers that tell a frame its reader has used it. */
interface FrameUseHandlers {
	/** Notes a focus on any part of the frame. */
	onFocus: () => void
	/** Notes a press on any part of the frame. */
	onClickCapture: () => void
}

/** What a frame shows: the path of its screen and whether its drawer is on the page. */
interface ShownState {
	/** The path the router has finished showing, undefined while a move is pending. */
	shownPath: string | undefined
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
	const isNewScreen = previousState.shownPath !== currentState.shownPath
	return !currentState.isDrawn && (isNewScreen || hasDrawerLeft)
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
 * Moves the focus to the canvas of a frame while no element of the page has it, and keeps it on a canvas Tab reached,
 * which can take no focus of its own once its new screen has nothing to scroll.
 * @param layout - The frame element, null before it is drawn.
 */
function moveLostFocusToCanvas(layout: HTMLElement | null): void {
	const canvas = layout?.querySelector<HTMLElement>('.godmin-layout__canvas')
	if (canvas && [document.body, canvas].some((element) => element === document.activeElement)) {
		canvas.tabIndex = -1
		canvas.addEventListener('blur', removeCanvasTabIndex)
		canvas.focus()
	}
}

/**
 * Moves the focus to the canvas once the control that had it left with the old screen or with the phone drawer,
 * never while the drawer is on the page and never before the reader has used the frame or the page it opened on.
 * @param layout - The frame element, null before it is drawn.
 * @param location - The address the router moves to.
 * @param shownPath - The path the router has finished showing, no focus moved without it.
 * @param drawer - Whether the drawer is on the page, and what closed it last.
 * @returns The handlers for the frame element.
 */
export function useCanvasFocus(
	layout: HTMLElement | null,
	location: string | undefined,
	shownPath: string | undefined,
	{ isDrawn, closeCause }: Pick<DrawerState, 'isDrawn' | 'closeCause'>,
): FrameUseHandlers {
	const lastState = useRef<ShownState>({ shownPath, isDrawn })
	const isFrameUsed = useRef(isFrameOpenedAfterFirstLoad(shownPath))
	useEffect(() => {
		if (shownPath === undefined || isMovePending(location, shownPath)) {
			lastState.current.shownPath = undefined
			return
		}
		const previousState = lastState.current
		lastState.current = { shownPath, isDrawn }
		if (isFrameUsed.current && canControlHaveLeft(previousState, lastState.current, closeCause.current)) {
			moveLostFocusToCanvas(layout)
		}
	}, [layout, location, shownPath, isDrawn, closeCause])
	const markFrameUsed = () => {
		isFrameUsed.current = true
	}
	return { onFocus: markFrameUsed, onClickCapture: markFrameUsed }
}
