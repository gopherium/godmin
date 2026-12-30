/* oxlint-disable react/only-export-components -- a compound component is an
   object export standing beside the parts it is built from. */
import { __ } from '@wordpress/i18n'
import { ThemeProvider } from '@wordpress/theme'
import { Drawer, Text, VisuallyHidden } from '@wordpress/ui'
import { Children, createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { SMALL_VIEWPORT } from './breakpoints.js'
import { useCanvasFocus } from './canvas-focus.js'
import { Bar, Menu } from './frame-bar.js'
import {
	DrawerContext,
	FrameContext,
	FrameRegistryContext,
	useDrawer,
	useFrameRegistry,
	useSidebarHidden,
} from './frame-state.js'
import type { DrawerCloseCause, DrawerState, FrameRegistry } from './frame-state.js'
import { NavigationStateContext, createNavigationState, takeDrawerStays } from './navigation-state.js'
import type { NavigationState } from './navigation-state.js'
import {
	ScreenTitleContext,
	TitleWatch,
	createScreenTitles,
	useDeepestTitle,
	usePathBeforeFrame,
} from './screen-title.js'
import { siteAddress } from './site-address.js'
import { useInteractionType } from './use-interaction-type.js'
import { useMediaQuery } from './use-media-query.js'

type ThemeColor = ComponentProps<typeof ThemeProvider>['color']

/**
 * The chrome background seeded when an application names none.
 */
const CHROME_COLOR = { background: '#26292b' }

/**
 * The canvas background seeded when an application names none, the design system default background.
 */
const CANVAS_COLOR = { background: '#fcfcfc' }

export interface FrameRootProps {
	children: ReactNode
	location?: string
	/** The path the router has shown, whose change speaks the new title and moves a lost focus to the canvas. */
	shownPath?: string
	/** The name of the app, which heads the menu and the drawer and ends the tab title, left alone without it. */
	appName?: string
	/** The theme colour of the frame, a #26292b background when absent. */
	chromeColor?: ThemeColor
	/** The theme colour of the canvas, a #fcfcfc background when absent. */
	canvasColor?: ThemeColor
}

/** What a frame draws, which its drawer and its sidebar follow. */
interface FrameShape {
	/** Whether the window is narrower than 782px. */
	isSmallViewport: boolean
	/** Whether the frame draws a bar, whose Menu stays drawn at every width. */
	hasBar: boolean
	/** Whether the frame draws a sidebar. */
	hasSidebar: boolean
}

/**
 * Holds whether a Menu press is moving the sidebar, from the press until the window crosses 782px or the
 * sidebar is drawn anew.
 * @param shape - What the frame draws.
 * @returns Whether the sidebar is moving, and what starts a move.
 */
function useSidebarMove({ isSmallViewport, hasSidebar }: FrameShape): [boolean, () => void] {
	const [isMoving, setIsMoving] = useState(false)
	const [previousShape, setPreviousShape] = useState({ isSmallViewport, hasSidebar })
	if (previousShape.isSmallViewport !== isSmallViewport || previousShape.hasSidebar !== hasSidebar) {
		setPreviousShape({ isSmallViewport, hasSidebar })
		setIsMoving(false)
	}
	return [isMoving, () => setIsMoving(true)]
}

/**
 * Holds the drawer of a frame and whether a reader hid its sidebar. The frame shuts the drawer on a page change
 * no drilldown row or Back made, on a widen, which puts the focus on the Menu of a bar, and once its sidebar goes.
 * @param shape - What the frame draws.
 * @param location - The location the frame shows.
 * @param navigation - The moves the sidebar parts record.
 * @returns The drawer state.
 */
function useFrameDrawer(shape: FrameShape, location: string | undefined, navigation: NavigationState): DrawerState {
	const { isSmallViewport, hasBar, hasSidebar } = shape
	const [open, setDrawerOpen] = useState(false)
	const [isSidebarHidden, setIsSidebarHidden] = useSidebarHidden()
	const [isSidebarMoving, startMove] = useSidebarMove(shape)
	const id = useId()
	const sidebarId = useId()
	const menu = useRef<HTMLButtonElement>(null)
	const closeCause = useRef<DrawerCloseCause>('reader')
	const [isDrawn, setIsDrawn] = useState(false)
	const hasDrawer = isSmallViewport && hasSidebar
	useEffect(() => {
		if (!takeDrawerStays(navigation, location)) {
			closeCause.current = 'page change'
			setDrawerOpen(false)
		}
	}, [location, navigation])
	useEffect(() => {
		if (!open || hasDrawer) {
			return
		}
		if (hasBar && hasSidebar) {
			const button = menu.current as HTMLButtonElement
			button.focus()
		}
		closeCause.current = 'layout change'
		setDrawerOpen(false)
	}, [open, hasDrawer, hasBar, hasSidebar])
	const setOpen = (isOpen: boolean) => {
		closeCause.current = 'reader'
		setDrawerOpen(isOpen)
	}
	const setSidebarHidden = (isHidden: boolean) => {
		startMove()
		setIsSidebarHidden(isHidden)
	}
	const finalFocus = () => (closeCause.current === 'reader' ? menu.current : false)
	return {
		open,
		id,
		menu,
		setOpen,
		closeCause,
		finalFocus,
		isDrawn,
		setIsDrawn,
		sidebarId,
		isSidebarHidden,
		setSidebarHidden,
		isSidebarMoving,
	}
}

/** What the parts drawn in a frame tell it, and the parts that tell it. */
interface RegisteredParts {
	/** Whether a bar is drawn. */
	hasBar: boolean
	/** The middle of the bar while one is drawn, null while none is. */
	slot: HTMLElement | null
	/** The name of Menu while a sidebar is drawn, nothing while none is. */
	menuLabel: string | undefined
	/** The parts that register through the frame. */
	registry: FrameRegistry
}

/**
 * Holds what the parts drawn in a frame tell it as they mount and unmount: the middle of the bar drawn, and the
 * sidebar's Menu name.
 * @returns Whether a bar is drawn, its middle, the name of Menu while a sidebar is drawn, and the parts that register.
 */
function useRegisteredParts(): RegisteredParts {
	const [slot, setSlot] = useState<HTMLElement | null>(null)
	const [menuLabel, setMenuLabel] = useState<string>()
	const [registry] = useState<FrameRegistry>(() => ({
		registerBar: (middle) => {
			setSlot(middle)
			return () => setSlot(null)
		},
		registerSidebar: (label) => {
			setMenuLabel(label)
			return () => setMenuLabel(undefined)
		},
	}))
	return { hasBar: slot !== null, slot, menuLabel, registry }
}

/**
 * Returns the classes of the frame element.
 * @param shape - What the frame draws.
 * @param drawer - Whether a reader hid the sidebar, and whether a Menu press is moving it.
 * @returns The class names, space separated.
 */
function frameClasses(
	{ isSmallViewport, hasBar, hasSidebar }: FrameShape,
	drawer: Pick<DrawerState, 'isSidebarHidden' | 'isSidebarMoving'>,
): string {
	const canMenuHideSidebar = hasBar && hasSidebar && !isSmallViewport
	const modifierClasses = [
		isSmallViewport ? ' godmin-layout--small' : '',
		canMenuHideSidebar && drawer.isSidebarHidden ? ' godmin-layout--menu-hidden' : '',
		canMenuHideSidebar && drawer.isSidebarMoving ? ' godmin-layout--menu-moving' : '',
	]
	return `godmin-layout${modifierClasses.join('')}`
}

/**
 * Frames an admin application, folding its sidebar away on a narrow viewport, holds the moves its sidebar
 * parts share, its drawer, whether a reader hid its sidebar and the parts it draws, speaks the title of
 * each new screen, sets the tab title from it, and moves a focus the screen change lost to the canvas.
 * @param props - The regions, the current location, the shown path, the app name, and the region colors.
 * @returns The frame element.
 */
function Root({
	children,
	location,
	shownPath,
	appName,
	chromeColor = CHROME_COLOR,
	canvasColor = CANVAS_COLOR,
}: FrameRootProps) {
	const isSmallViewport = useMediaQuery(SMALL_VIEWPORT)
	const [layout, setLayout] = useState<HTMLElement | null>(null)
	const [navigation] = useState(createNavigationState)
	const [titles] = useState(createScreenTitles)
	const { hasBar, slot, menuLabel, registry } = useRegisteredParts()
	const shape = { isSmallViewport, hasBar, hasSidebar: menuLabel !== undefined }
	const drawer = useFrameDrawer(shape, location, navigation)
	const paths = { shownPath, location, pathBeforeFrame: usePathBeforeFrame(location, shownPath) }
	const frameUseHandlers = useCanvasFocus(layout, titles, paths, drawer)
	return (
		<ThemeProvider color={chromeColor}>
			<FrameContext.Provider value={{ isSmallViewport, location, layout, navigation, appName, hasBar, slot, menuLabel }}>
				<FrameRegistryContext.Provider value={registry}>
					<DrawerContext.Provider value={drawer}>
						<NavigationStateContext.Provider value={navigation}>
							<ScreenTitleContext.Provider value={titles}>
								<TitleWatch titles={titles} appName={appName} {...paths} />
								<div ref={setLayout} className={frameClasses(shape, drawer)} {...frameUseHandlers}>
									<CanvasColorContext.Provider value={canvasColor}>
										{children}
									</CanvasColorContext.Provider>
								</div>
							</ScreenTitleContext.Provider>
						</NavigationStateContext.Provider>
					</DrawerContext.Provider>
				</FrameRegistryContext.Provider>
			</FrameContext.Provider>
		</ThemeProvider>
	)
}

const CanvasColorContext = createContext<ThemeColor>(undefined)

export interface FrameSidebarProps {
	children: ReactNode
	/** The name of Menu and its tooltip, godmin's translated "Menu" when absent. */
	menuLabel?: string
	/** The name of the column's nav and of the drawer, godmin's translated "Admin" when absent. */
	label?: string
}

/**
 * Renders the identity block heading the menu: the app name over the host the admin is served at, as plain text.
 * @returns The identity block element.
 */
function SidebarIdentity() {
	const { appName } = useContext(FrameContext)
	return (
		<div className="godmin-sidebar__identity">
			{appName === undefined ? null : (
				<Text variant="body-md" className="godmin-sidebar__name">
					{appName}
				</Text>
			)}
			<Text variant="body-sm" className="godmin-sidebar__address">
				{siteAddress(window.location.host)}
			</Text>
		</div>
	)
}

/**
 * Renders the sidebar column beside the canvas, a nav Menu names, out of sight and reach while a reader hid it.
 * @param props - The nav name and the sidebar content.
 * @returns The nav element.
 */
function SidebarColumn({ label, children }: { label: string; children: ReactNode }) {
	const { hasBar } = useContext(FrameContext)
	const drawer = useDrawer()
	const isHidden = hasBar && drawer.isSidebarHidden
	return (
		<nav
			id={drawer.sidebarId}
			className={isHidden ? 'godmin-layout__sidebar godmin-layout__sidebar--hidden' : 'godmin-layout__sidebar'}
			aria-label={label}
			inert={isHidden}
		>
			{children}
		</nav>
	)
}

/**
 * Renders the admin nav, as a sidebar when there is room and as a drawer when there is not, under a top bar
 * in a frame with no bar, its identity block and content in both, and tells the frame it is drawn.
 * @param props - The sidebar content, the menu button label and the nav name.
 * @returns The sidebar element.
 */
function Sidebar({ children, menuLabel = __('Menu'), label = __('Admin') }: FrameSidebarProps) {
	const { isSmallViewport, hasBar } = useContext(FrameContext)
	const drawer = useDrawer()
	const { registerSidebar } = useFrameRegistry()
	useLayoutEffect(() => registerSidebar(menuLabel), [registerSidebar, menuLabel])
	const content = (
		<>
			<SidebarIdentity />
			<div className="godmin-sidebar__content">{children}</div>
		</>
	)
	if (!isSmallViewport) {
		return <SidebarColumn label={label}>{content}</SidebarColumn>
	}
	return (
		<>
			{hasBar ? null : <TopBar menuLabel={menuLabel} />}
			<SidebarDrawer drawer={drawer} label={label}>
				{content}
			</SidebarDrawer>
		</>
	)
}

/**
 * Returns the edge the drawer opens from and swipes away to, the start edge of the frame.
 * @param layout - The frame element, null before it is drawn.
 * @returns Right in a right-to-left frame, else left.
 */
function drawerSide(layout: HTMLElement | null): 'left' | 'right' {
	return layout !== null && getComputedStyle(layout).direction === 'rtl' ? 'right' : 'left'
}

/**
 * Tells the frame that its drawer is on the page, until the drawer has left, drawing nothing.
 * @returns Nothing.
 */
function DrawerWatch(): null {
	const { setIsDrawn } = useDrawer()
	useLayoutEffect(() => {
		setIsDrawn(true)
		return () => setIsDrawn(false)
	}, [setIsDrawn])
	return null
}

/**
 * Renders the drawer, titled by the nav name and ending in a close button only assistive technology meets.
 * @param props - The drawer, the nav name and the sidebar content.
 * @returns The drawer root around its popup, which portals into the frame.
 */
function SidebarDrawer({ drawer, label, children }: { drawer: DrawerState; label: string; children: ReactNode }) {
	const { layout } = useContext(FrameContext)
	const popup = useRef<HTMLDivElement>(null)
	const interactionType = useInteractionType()
	return (
		<Drawer.Root open={drawer.open} onOpenChange={drawer.setOpen} swipeDirection={drawerSide(layout)}>
			<Drawer.Popup
				ref={popup}
				id={drawer.id}
				className="godmin-layout__drawer"
				portal={<Drawer.Portal container={layout} />}
				initialFocus={() => (interactionType.current === 'touch' ? popup.current : true)}
				finalFocus={() => drawer.finalFocus() ?? false}
			>
				<DrawerWatch />
				<VisuallyHidden render={<Drawer.Title />}>{label}</VisuallyHidden>
				{children}
				<VisuallyHidden render={<Drawer.Action variant="unstyled" tabIndex={-1} />}>
					{__('Close navigation panel')}
				</VisuallyHidden>
			</Drawer.Popup>
		</Drawer.Root>
	)
}

/**
 * Renders the narrow viewport chrome of a frame with no bar, Menu alone.
 * @param props - The name of Menu.
 * @returns The top bar element.
 */
function TopBar({ menuLabel }: Required<Pick<FrameSidebarProps, 'menuLabel'>>) {
	return (
		<div className="godmin-layout__topbar">
			<Menu label={menuLabel} />
		</div>
	)
}

/**
 * How a screen fills its canvas region.
 */
export type CanvasMode = 'padded' | 'bleed'

export interface FrameCanvasProps {
	children: ReactNode
	canvas?: CanvasMode
	/** The notices drawn in a band above the screen, such as a notice that an update is available. */
	notices?: ReactNode
}

/**
 * Tells whether notices hold anything React draws.
 * @param notices - The notices the app gives.
 * @returns Whether any of them is something other than nothing or an empty string.
 */
function hasNotices(notices: ReactNode): boolean {
	return Children.toArray(notices).some((notice) => notice !== '')
}

/**
 * Renders the notices in a band of their own, with square corners on a bleed canvas, or nothing when there are none.
 * @param props - The notices and how the screen fills the canvas.
 * @returns The band element, or null.
 */
function Notices({ notices, canvas }: { notices: ReactNode; canvas: CanvasMode }) {
	if (!hasNotices(notices)) {
		return null
	}
	const band = <div className="godmin-layout__notices">{notices}</div>
	return canvas === 'bleed' ? <ThemeProvider cornerRadius="none">{band}</ThemeProvider> : band
}

/**
 * Renders the region showing the active screen, named after its deepest title, under a band of notices.
 * @param props - The screen, whether it fills the canvas edge to edge, and the notices.
 * @returns The canvas element.
 */
function Canvas({ children, canvas = 'padded', notices }: FrameCanvasProps) {
	const color = useContext(CanvasColorContext)
	const screenTitle = useDeepestTitle()
	const classes =
		canvas === 'bleed'
			? 'godmin-layout__canvas godmin-layout__canvas--bleed'
			: 'godmin-layout__canvas'
	return (
		<ThemeProvider color={color}>
			<section className={classes} style={{ isolation: 'isolate' }} aria-label={screenTitle}>
				<Notices notices={notices} canvas={canvas} />
				{children}
			</section>
		</ThemeProvider>
	)
}

/**
 * The admin frame, whose regions are present when their element is rendered.
 */
export const Frame = { Root, Bar, Sidebar, Canvas }
