import { useNavigate, useRouterState } from '@tanstack/react-router'
import type { ParsedLocation } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import type { ComponentType, ReactNode } from 'react'

import type { CanvasMode } from './frame.js'
import { locationAddress } from './path-matching.js'
import { RouteNotFound } from './route-not-found.js'
import { useToaster } from './toaster.js'

export { ConditionNoticeView } from './condition-notice-view.js'
export type { ConditionNoticeViewProps } from './condition-notice-view.js'
export { DrilldownItem } from './drilldown-item.js'
export type { DrilldownItemProps } from './drilldown-item.js'
export { listSearch, openOnTap, useListView } from './list-view.js'
export type {
	LayoutDefaults,
	ListDefaults,
	ListFilter,
	ListSearch,
	ListSortDirection,
	ListView,
	ListViewShape,
} from './list-view.js'
export { useCanAccess } from './menu-item.js'
export type { MenuGroup, MenuItem } from './menu-item.js'
export { Navigation } from './navigation.js'
export type { NavigationProps } from './navigation.js'
export { NavigationItem } from './navigation-item.js'
export type { NavigationItemProps } from './navigation-item.js'
export { NavigationList } from './navigation-list.js'
export type { NavigationListProps } from './navigation-list.js'
export { UnsavedChangesDialog } from './unsaved-changes-dialog.js'
export type { UnsavedChangesDialogProps } from './unsaved-changes-dialog.js'

declare module '@tanstack/react-router' {
	interface StaticDataRouteOption {
		canvas?: CanvasMode
		/** The sidebar screen every page under this route shows, a NavigationScreen. */
		Sidebar?: ComponentType
		/** The capability a reader must hold to open the route. */
		capability?: string
	}
}

/**
 * Returns the canvas the deepest matching route asks for.
 * @returns The canvas mode, padded when no route asks for one.
 */
export function useCanvas(): CanvasMode {
	return useRouterState({
		select: (state) => {
			const asking = [...state.matches].reverse().find((match) => match.staticData.canvas)
			return asking?.staticData.canvas ?? 'padded'
		},
	})
}

/**
 * Returns the current pathname and search, for a frame to close its drawer on.
 * @returns The pathname of the active location followed by its search.
 */
export function useFrameLocation(): string {
	return useRouterState({ select: (state) => locationAddress(state.location) })
}

/**
 * Returns the path the router has finished showing, for a frame to speak the new title and move a lost focus on.
 * @returns The pathname of the location the router has drawn, undefined until it has drawn one.
 */
export function useShownPath(): string | undefined {
	return useRouterState({ select: (state) => state.resolvedLocation?.pathname })
}

/** A flag an app may put in the address, and the toast it raises. */
export interface AddressNotice {
	/** The search key the flag sits under, such as `updated`. */
	searchKey: string
	/** The toast the flag raises, in the reader's language. */
	message: string
}

/**
 * Returns a search without the given keys.
 * @param search - The search the address holds.
 * @param keysToDrop - The keys to leave out.
 * @returns The search with every other key.
 */
function searchWithout(search: Record<string, unknown>, keysToDrop: ReadonlySet<string>): Record<string, unknown> {
	return Object.fromEntries(Object.entries(search).filter(([key]) => !keysToDrop.has(key)))
}

/**
 * Raises through the Toaster above one toast per flag the address holds on the first draw, then drops those flags.
 * @param notices - The flags an app may put in the address and their toasts, in the order the toasts show.
 */
export function useAddressNotices(notices: readonly AddressNotice[]): void {
	const addressSearch = useRouterState({ select: (state) => state.location.search })
	const navigate = useNavigate()
	const toaster = useToaster()
	const hasReadAddress = useRef(false)
	useEffect(() => {
		if (hasReadAddress.current) {
			return
		}
		hasReadAddress.current = true
		const noticesInAddress = notices.filter((notice) => Object.hasOwn(addressSearch, notice.searchKey))
		if (noticesInAddress.length === 0) {
			return
		}
		for (const notice of noticesInAddress) {
			toaster.show(notice.message)
		}
		const keysToDrop = new Set(noticesInAddress.map((notice) => notice.searchKey))
		void navigate({
			to: '.',
			unsafeRelative: 'path',
			search: (currentSearch: Record<string, unknown>) => searchWithout(currentSearch, keysToDrop),
			hash: true,
			replace: true,
			resetScroll: false,
			viewTransition: false,
		})
	}, [addressSearch, navigate, notices, toaster])
}

/** The media query of a reader who asks for less motion. */
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** The CSS query a browser matches when it gives view transitions their types. */
const VIEW_TRANSITION_TYPES_QUERY = 'selector(:active-view-transition-type(a))'

/** What the router tells of a move: where it comes from, undefined on the first load, and whether its path changes. */
interface LocationChange {
	fromLocation?: ParsedLocation
	pathChanged: boolean
}

/** The options routerDefaults gives a router. */
interface RouterDefaults {
	defaultPreload: 'intent'
	defaultNotFoundComponent: () => ReactNode
	defaultViewTransition: { types: (change: LocationChange) => string[] | false } | false
}

/**
 * Tells whether the reader asks for less motion.
 * @returns Whether the reduced motion media query matches.
 */
function isMotionReduced(): boolean {
	return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

/**
 * Returns the view transition types of a move, none on the first load, on a search or hash move, or for less motion.
 * @param change - Where the move comes from and whether its path changes.
 * @returns The types of the crossfade, or false for none.
 */
function viewTransitionTypesOf(change: LocationChange): string[] | false {
	if (change.fromLocation === undefined) {
		return false
	}
	if (!change.pathChanged) {
		return false
	}
	if (isMotionReduced()) {
		return false
	}
	return ['navigate']
}

/**
 * Tells whether the browser gives view transitions their types, without which the router fades every move.
 * @returns Whether it does, false where no browser answers.
 */
function hasViewTransitionTypes(): boolean {
	const { CSS: css }: { CSS?: Partial<typeof CSS> } = globalThis
	return css?.supports?.(VIEW_TRANSITION_TYPES_QUERY) === true
}

/**
 * Returns the options a router spreads into createRouter, as WordPress's new admin sets them.
 * @returns Preload on intent, the Route not found screen, the crossfade between screens in a browser that can leave
 * it out of a move, and no pending screen.
 */
export function routerDefaults(): RouterDefaults {
	return {
		defaultPreload: 'intent',
		defaultNotFoundComponent: RouteNotFound,
		defaultViewTransition: hasViewTransitionTypes() && { types: viewTransitionTypesOf },
	}
}
