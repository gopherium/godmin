import { __ } from '@wordpress/i18n'
import { bell, menu, plus } from '@wordpress/icons'
import { Avatar, Button, Icon, Popover, Tooltip, Menu as WpdsMenu } from '@wordpress/ui'
import { useContext, useEffect, useLayoutEffect, useRef } from 'react'
import type { ComponentProps, ComponentPropsWithRef, MouseEvent, ReactElement, ReactNode } from 'react'

import { isEmptyNode } from './empty-node.js'
import { FrameContext, useDrawer, useFrameRegistry } from './frame-state.js'
import type { DrawerState } from './frame-state.js'

/** A 24px glyph, such as a WordPress icon. */
type IconElement = ReactElement<ComponentProps<'svg'>>

/** The reader the Account button shows. */
export interface FrameBarAccount {
	/** The reader's name, which the initials read while there is no picture to show. */
	name: string
	/** The address of the reader's picture, the initials alone when absent. */
	avatarUrl?: string
	/** The rows of the Account menu, each a WPDS Menu.Item. */
	menu: ReactNode
}

export interface FrameBarProps {
	/** A 24px glyph Menu shows, godmin's menu glyph when absent. */
	logo?: IconElement
	/** The rows of New, each a WPDS Menu.Item whose press navigates. No New when absent or empty. */
	newMenu?: ReactNode
	/** The reader the Account button shows. No Account when absent. */
	account?: FrameBarAccount
}

/**
 * Renders the bar across the top of the frame, the page's one banner: Menu at its start while the frame draws
 * a sidebar, its middle, where the title box is drawn, and its end holding New, Notifications and Account.
 * @param props - The glyph Menu shows, the rows of New and the reader Account shows.
 * @returns The bar element.
 */
export function Bar({ logo, newMenu, account }: FrameBarProps) {
	const { registerBar } = useFrameRegistry()
	const { menuLabel } = useContext(FrameContext)
	const middle = useRef<HTMLDivElement>(null)
	useLayoutEffect(() => registerBar(middle.current as HTMLDivElement), [registerBar])
	return (
		<header className="godmin-bar">
			<div className="godmin-bar__start">
				{menuLabel === undefined ? null : <Menu label={menuLabel} logo={logo} />}
			</div>
			<div className="godmin-bar__middle" ref={middle} />
			<div className="godmin-bar__end">
				<div className="godmin-bar__global">
					{isEmptyNode(newMenu) ? null : <NewMenu rows={newMenu} />}
					<Notifications />
					{account === undefined ? null : <AccountMenu account={account} />}
				</div>
			</div>
		</header>
	)
}

/** What a button of the bar with a tooltip takes: its name, its glyph and the props of the WPDS button. */
type FrameIconButtonProps = Omit<ComponentPropsWithRef<typeof Button>, 'children'> & {
	/** The name of the button and the words of its tooltip. */
	label: string
	/** The 24px glyph the button shows. */
	icon: IconElement
}

/**
 * Renders a minimal neutral button of the bar named by its label and holding its glyph, with the label in a
 * tooltip drawn inside the frame.
 * @param props - The name, the glyph, the class and the props of the WPDS button.
 * @returns The button element inside its tooltip.
 */
function FrameIconButton({ label, icon, ref, className = 'godmin-bar__button', ...buttonProps }: FrameIconButtonProps) {
	const { layout } = useContext(FrameContext)
	return (
		<Tooltip.Root>
			<Tooltip.Trigger
				ref={ref}
				render={
					<Button variant="minimal" tone="neutral" className={className} aria-label={label} {...buttonProps}>
						<Icon icon={icon} />
					</Button>
				}
			/>
			<Tooltip.Popup className="godmin-bar__tip" portal={<Tooltip.Portal container={layout} />}>
				{label}
			</Tooltip.Popup>
		</Tooltip.Root>
	)
}

/**
 * Renders New, the place that opens the rows the app creates from.
 * @param props - The rows of the menu.
 * @returns The place element.
 */
function NewMenu({ rows }: { rows: ReactNode }) {
	return (
		<WpdsMenu.Root>
			<WpdsMenu.Trigger render={<FrameIconButton label={__('New')} icon={plus} />} />
			<WpdsMenu.Popup>{rows}</WpdsMenu.Popup>
		</WpdsMenu.Root>
	)
}

/**
 * Renders Notifications, the bell that opens a panel saying the reader is all caught up.
 * @returns The place element.
 */
function Notifications() {
	return (
		<Popover.Root>
			<Popover.Trigger render={<FrameIconButton label={__('Notifications')} icon={bell} />} />
			<Popover.Popup className="godmin-bar__notifications" positioner={<Popover.Positioner align="end" />}>
				<Popover.Title className="godmin-bar__notifications-title">{__('Notifications')}</Popover.Title>
				<Popover.Description>{__('You’re all caught up.')}</Popover.Description>
			</Popover.Popup>
		</Popover.Root>
	)
}

/**
 * Renders Account, the reader's picture or initials, which opens the Account menu.
 * @param props - The reader.
 * @returns The place element.
 */
function AccountMenu({ account }: { account: FrameBarAccount }) {
	return (
		<WpdsMenu.Root>
			<WpdsMenu.Trigger
				render={
					<Button variant="minimal" tone="neutral" className="godmin-bar__button" aria-label={__('Account')} />
				}
			>
				<Avatar name={account.name} src={account.avatarUrl} size="sm" aria-hidden="true" />
			</WpdsMenu.Trigger>
			<WpdsMenu.Popup>{account.menu}</WpdsMenu.Popup>
		</WpdsMenu.Root>
	)
}

/**
 * Returns what Menu tells a screen reader: the drawer below 782px, the sidebar from 782px.
 * @param isSmallViewport - Whether the window is narrower than 782px.
 * @param drawer - What Menu works.
 * @returns Whether what Menu works shows, and the id of the part it names.
 */
function menuAriaProps(isSmallViewport: boolean, drawer: DrawerState) {
	if (isSmallViewport) {
		return { 'aria-expanded': drawer.open, 'aria-controls': drawer.open ? drawer.id : undefined }
	}
	return { 'aria-expanded': !drawer.isSidebarHidden, 'aria-controls': drawer.sidebarId }
}

/**
 * Returns the press of Menu, which opens the drawer below 782px and hides or shows the sidebar from 782px, taking the
 * focus and moving it to the sidebar's first link or button in use once a keyboard press shows it.
 * @param isSmallViewport - Whether the window is narrower than 782px.
 * @param drawer - What Menu works.
 * @returns The press handler.
 */
function useSidebarToggle(isSmallViewport: boolean, drawer: DrawerState): (event: MouseEvent<HTMLElement>) => void {
	const shouldFocusSidebar = useRef(false)
	const { isSidebarHidden, sidebarId } = drawer
	useEffect(() => {
		if (!isSidebarHidden && shouldFocusSidebar.current) {
			shouldFocusSidebar.current = false
			const sidebar = document.getElementById(sidebarId) as HTMLElement
			sidebar.querySelector<HTMLElement>('a[href], button:not(:disabled)')?.focus()
		}
	}, [isSidebarHidden, sidebarId])
	return (event) => {
		if (isSmallViewport) {
			drawer.setOpen(true)
			return
		}
		event.currentTarget.focus()
		shouldFocusSidebar.current = isSidebarHidden && event.detail === 0
		drawer.setSidebarHidden(!isSidebarHidden)
	}
}

/**
 * Renders Menu, the minimal neutral button that opens the drawer or hides the sidebar, named and tooltipped
 * by its label.
 * @param props - The name of the button and the glyph it shows.
 * @returns The button element inside its tooltip.
 */
export function Menu({ label, logo = menu }: { label: string; logo?: IconElement }) {
	const { isSmallViewport } = useContext(FrameContext)
	const drawer = useDrawer()
	const toggleSidebar = useSidebarToggle(isSmallViewport, drawer)
	return (
		<FrameIconButton
			ref={drawer.menu}
			className="godmin-layout__menu"
			label={label}
			icon={logo}
			{...menuAriaProps(isSmallViewport, drawer)}
			onClick={toggleSidebar}
		/>
	)
}
