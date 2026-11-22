import { menu } from '@wordpress/icons'
import { Button, Icon, Tooltip } from '@wordpress/ui'
import { useContext, useEffect, useLayoutEffect, useRef } from 'react'
import type { ComponentProps, MouseEvent, ReactElement } from 'react'

import { FrameContext, useDrawer, useFrameParts } from './frame-state.js'
import type { DrawerState } from './frame-state.js'

/** A 24px glyph, such as a WordPress icon. */
type Glyph = ReactElement<ComponentProps<'svg'>>

export interface FrameBarProps {
	/** A 24px glyph Menu shows, godmin's menu glyph when absent. */
	logo?: Glyph
}

/**
 * Renders the bar across the top of the frame, the page's one banner: Menu at its start while the frame draws
 * a sidebar, its middle and its end.
 * @param props - The glyph Menu shows.
 * @returns The bar element.
 */
export function Bar({ logo }: FrameBarProps) {
	const { registerBar } = useFrameParts()
	const { menuLabel } = useContext(FrameContext)
	useLayoutEffect(() => registerBar(), [registerBar])
	return (
		<header className="godmin-bar">
			<div className="godmin-bar__start">
				{menuLabel === undefined ? null : <Menu label={menuLabel} logo={logo} />}
			</div>
			<div className="godmin-bar__middle" />
			<div className="godmin-bar__end" />
		</header>
	)
}

/**
 * Returns what Menu tells a screen reader: the drawer below 782px, the sidebar from 782px.
 * @param small - Whether the window is narrower than 782px.
 * @param drawer - What Menu works.
 * @returns Whether what Menu works shows, and the id of the part it names.
 */
function menuStateOf(small: boolean, drawer: DrawerState) {
	if (small) {
		return { 'aria-expanded': drawer.open, 'aria-controls': drawer.open ? drawer.id : undefined }
	}
	return { 'aria-expanded': !drawer.hidden, 'aria-controls': drawer.sidebarId }
}

/**
 * Returns the press of Menu, which opens the drawer below 782px and hides or shows the sidebar from 782px,
 * moving the focus to the sidebar's first link or button once a keyboard press shows it.
 * @param small - Whether the window is narrower than 782px.
 * @param drawer - What Menu works.
 * @returns The press handler.
 */
function useMenuPress(small: boolean, drawer: DrawerState): (event: MouseEvent) => void {
	const focusSidebar = useRef(false)
	const { hidden, sidebarId } = drawer
	useEffect(() => {
		if (!hidden && focusSidebar.current) {
			focusSidebar.current = false
			const sidebar = document.getElementById(sidebarId) as HTMLElement
			sidebar.querySelector<HTMLElement>('a[href], button')?.focus()
		}
	}, [hidden, sidebarId])
	return (event) => {
		if (small) {
			drawer.setOpen(true)
			return
		}
		focusSidebar.current = hidden && event.detail === 0
		drawer.setHidden(!hidden)
	}
}

/**
 * Renders Menu, the minimal neutral button that opens the drawer or hides the sidebar, named and tooltipped
 * by its label.
 * @param props - The name of the button and the glyph it shows.
 * @returns The button element inside its tooltip.
 */
export function Menu({ label, logo = menu }: { label: string; logo?: Glyph }) {
	const { layout, small } = useContext(FrameContext)
	const drawer = useDrawer()
	const press = useMenuPress(small, drawer)
	return (
		<Tooltip.Root>
			<Tooltip.Trigger
				ref={drawer.menu}
				render={
					<Button
						variant="minimal"
						tone="neutral"
						className="godmin-layout__menu"
						aria-label={label}
						{...menuStateOf(small, drawer)}
						onClick={press}
					/>
				}
			>
				<Icon icon={logo} />
			</Tooltip.Trigger>
			<Tooltip.Popup className="godmin-bar__tip" portal={<Tooltip.Portal container={layout} />}>
				{label}
			</Tooltip.Popup>
		</Tooltip.Root>
	)
}
