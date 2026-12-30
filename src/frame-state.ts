import { createContext, useContext, useState } from 'react'
import type { RefObject } from 'react'

import { createNavigationState } from './navigation-state.js'
import type { NavigationState } from './navigation-state.js'

/** What a frame tells the parts drawn inside it. */
export interface FrameState {
	/** Whether the window is narrower than 782px, so the sidebar folds into the drawer. */
	isSmallViewport: boolean
	/** The location the frame shows. */
	location: string | undefined
	/** The frame element, null before it is drawn. */
	layout: HTMLElement | null
	/** The moves the sidebar parts record, read by the drawer. */
	navigation: NavigationState
	/** The name of the app, which heads the menu and the drawer. */
	appName: string | undefined
	/** Whether the frame draws a bar across its top. */
	hasBar: boolean
	/** The middle of the bar, where the deepest title draws its box, null while no bar is drawn. */
	slot: HTMLElement | null
	/** The name of Menu, from the sidebar drawn in the frame, nothing while no sidebar is drawn. */
	menuLabel: string | undefined
}

/** The frame a part sits in, a wide one with no bar, no sidebar and nothing recorded outside any Frame.Root. */
export const FrameContext = createContext<FrameState>({
	isSmallViewport: false,
	location: undefined,
	layout: null,
	navigation: createNavigationState(),
	appName: undefined,
	hasBar: false,
	slot: null,
	menuLabel: undefined,
})

/** The parts that tell a frame they are drawn, which a Frame.Root lays out around them. */
export interface FrameRegistry {
	/** Tells the frame a bar is drawn with its middle, and returns what tells it the bar is gone. */
	registerBar: (slot: HTMLElement) => () => void
	/** Tells the frame a sidebar is drawn with the name of its Menu, and returns what tells it the sidebar is gone. */
	registerSidebar: (menuLabel: string) => () => void
}

/** The parts of the frame a part sits in, which a Frame.Root holds. */
export const FrameRegistryContext = createContext<FrameRegistry | undefined>(undefined)

/** The error a bar throws with no Frame.Root above it. */
const NO_BAR_FRAME = 'Frame.Bar must sit inside a Frame.Root, which lays it out.'

/**
 * Returns the parts of the frame around a bar.
 * @returns The frame parts.
 */
export function useFrameRegistry(): FrameRegistry {
	const registry = useContext(FrameRegistryContext)
	if (registry === undefined) {
		throw new Error(NO_BAR_FRAME)
	}
	return registry
}

/** Whether the reader hid the sidebar with Menu, and what hides it or shows it again. */
export type SidebarHiddenState = [isSidebarHidden: boolean, setIsSidebarHidden: (isHidden: boolean) => void]

/** The hidden sidebar an AdminRoot keeps for every frame drawn in it, undefined outside any AdminRoot. */
export const SidebarHiddenContext = createContext<SidebarHiddenState | undefined>(undefined)

/**
 * Returns whether the reader hid the sidebar, kept by the AdminRoot around the frame, else by the frame alone.
 * @returns Whether the sidebar is hidden, and what hides it or shows it again.
 */
export function useSidebarHidden(): SidebarHiddenState {
	const frameSidebarHiddenState = useState(false)
	return useContext(SidebarHiddenContext) ?? frameSidebarHiddenState
}

/** The path of the last screen a frame showed, empty once a move away starts, undefined outside any AdminRoot. */
export const LastFramePathContext = createContext<RefObject<string | undefined> | undefined>(undefined)

/** What closed the drawer: the reader, a page change, or a layout change, such as a widen or a sidebar that goes. */
export type DrawerCloseCause = 'reader' | 'page change' | 'layout change'

/** What Menu works: the drawer that holds the sidebar below 782px, and the sidebar it hides from 782px. */
export interface DrawerState {
	/** Whether the drawer is open. */
	open: boolean
	/** The id of the drawer popup, which Menu names while the drawer is open. */
	id: string
	/** Menu, where the focus goes back once the reader closes the drawer. */
	menu: RefObject<HTMLButtonElement | null>
	/** Opens the drawer, or closes it as the reader asks. */
	setOpen: (open: boolean) => void
	/** What closed the drawer last. */
	closeCause: RefObject<DrawerCloseCause>
	/** Returns where the focus goes as the drawer leaves: Menu, or nowhere when the frame closed it. */
	finalFocus: () => HTMLElement | null | false
	/** Whether the drawer is on the page, also while it closes. */
	isDrawn: boolean
	/** Tells the frame whether the drawer is on the page. */
	setIsDrawn: (isDrawn: boolean) => void
	/** The id of the sidebar nav, which Menu names from 782px. */
	sidebarId: string
	/** Whether the reader hid the sidebar with Menu, kept for the page's life and read from 782px only. */
	isSidebarHidden: boolean
	/** Hides the sidebar, or shows it again, moving it from 782px. */
	setSidebarHidden: (isHidden: boolean) => void
	/** Whether a Menu press is moving the sidebar, until the window crosses 782px or the sidebar is drawn anew. */
	isSidebarMoving: boolean
}

/** The drawer of the frame a part sits in, which a Frame.Root holds. */
export const DrawerContext = createContext<DrawerState | undefined>(undefined)

/** The error a sidebar part throws with no Frame.Root above it. */
const NO_FRAME = 'Frame.Sidebar must sit inside a Frame.Root, which holds its drawer.'

/**
 * Returns the drawer of the frame around the part.
 * @returns The drawer state.
 */
export function useDrawer(): DrawerState {
	const drawer = useContext(DrawerContext)
	if (drawer === undefined) {
		throw new Error(NO_FRAME)
	}
	return drawer
}
