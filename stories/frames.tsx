// SPDX-License-Identifier: Apache-2.0

import {
	Link,
	RouterProvider,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
} from '@tanstack/react-router'
import { page, people, post, settings } from '@wordpress/icons'
import { Button, Menu } from '@wordpress/ui'
import { useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'

import { Frame } from '../src/frame.js'
import type { CanvasMode } from '../src/frame.js'
import type { MenuItem } from '../src/menu-item.js'
import { Page } from '../src/page.js'
import { PageBreadcrumb, PageBreadcrumbs } from '../src/page-breadcrumbs.js'
import { Navigation, routerDefaults } from '../src/router.js'

/** The modes of a story that takes no shot. */
export const NO_SHOT = { desktop: { disabled: true } }

/** Runs a story and its only shot at one viewport, in place of the default desktop shot. */
export function onlyAt(viewport: 'medium' | 'phone') {
	return {
		globals: { viewport: { value: viewport } },
		parameters: { argos: { modes: { desktop: { disabled: true }, [viewport]: { viewport } } } },
	}
}

/** Renders the bar of the sample admin: New with Post, a greyed Media and User, and Account for Maria Perez. */
export function AdminBar() {
	return (
		<Frame.Bar
			newMenu={
				<>
					<Menu.Item>
						<Menu.ItemLabel>Post</Menu.ItemLabel>
					</Menu.Item>
					<Menu.Item disabled>
						<Menu.ItemLabel>Media</Menu.ItemLabel>
					</Menu.Item>
					<Menu.Item>
						<Menu.ItemLabel>User</Menu.ItemLabel>
					</Menu.Item>
				</>
			}
			account={{
				name: 'Maria Perez',
				menu: (
					<>
						<Menu.Item disabled>
							<Menu.ItemLabel>Edit profile</Menu.ItemLabel>
						</Menu.Item>
						<Menu.Item>
							<Menu.ItemLabel>Log out</Menu.ItemLabel>
						</Menu.Item>
					</>
				),
			}}
		/>
	)
}

/** The rows of the sidebar of the sample admin, in the sections of WordPress's new admin. */
const ADMIN_ROWS: readonly MenuItem[] = [
	{ label: 'Posts', to: '/posts', icon: post, group: 'content' },
	{ label: 'Pages', to: '/pages', icon: page, group: 'content' },
	{ label: 'Users', to: '/users', icon: people, group: 'manage' },
	{ label: 'Settings', to: '/settings', icon: settings, group: 'manage' },
]

/** Renders the root screen of the sidebar of the sample admin. */
function AdminMenu() {
	return <Navigation items={ADMIN_ROWS} home={<Link to="/posts" />} />
}

/** Returns a router on the router defaults drawing the sidebar of the sample admin at an address. */
function adminMenuRouter(path: string) {
	const rootRoute = createRootRoute({ component: AdminMenu })
	return createRouter({
		routeTree: rootRoute.addChildren(
			ADMIN_ROWS.map((row) => createRoute({ getParentRoute: () => rootRoute, path: row.to })),
		),
		history: createMemoryHistory({ initialEntries: [path] }),
		...routerDefaults(),
	})
}

/** The canvas mode, the address of the menu, whose row is current, and the content of the sample admin. */
interface AdminProps {
	canvas?: CanvasMode
	menuPath?: string
	children: ReactNode
}

/**
 * Returns the pathname the router of the sample admin's menu shows, following each move it finishes.
 * @param menuRouter - The router of the menu.
 * @returns The pathname.
 */
function useMenuPathname(menuRouter: ReturnType<typeof adminMenuRouter>): string {
	return useSyncExternalStore(
		(onChange) => menuRouter.subscribe('onResolved', onChange),
		() => menuRouter.state.location.pathname,
	)
}

/** Renders an admin frame with the bar, a sidebar of menu rows, none current at the home address, and a canvas. */
export function Admin({ canvas, menuPath = '/', children }: AdminProps) {
	const [menuRouter] = useState(() => adminMenuRouter(menuPath))
	return (
		<Frame.Root location={useMenuPathname(menuRouter)} appName="Acme">
			<AdminBar />
			<Frame.Sidebar>
				<RouterProvider router={menuRouter} />
			</Frame.Sidebar>
			<Frame.Canvas canvas={canvas}>{children}</Frame.Canvas>
		</Frame.Root>
	)
}

/** Renders a list page holding what it is given, beside an aside when it has one. */
export function ListPage({ aside, children }: { aside?: ReactNode; children: ReactNode }) {
	return (
		<Admin>
			<Page title="Reports" isList aside={aside}>
				{children}
			</Page>
		</Admin>
	)
}

/** The link of the crumb above a record page. */
interface Crumb {
	label: string
	href: string
}

/** The title, the canvas, the crumb, the details and their name, and the main work of a record page. */
interface RecordPageProps {
	title?: string
	canvas?: CanvasMode
	crumb?: Crumb
	asideLabel?: string
	aside: ReactNode
	children: ReactNode
}

/** The crumb of a record page that names none, the invoices it belongs to. */
const INVOICES: Crumb = { label: 'Invoices', href: '#invoices' }

/** Renders a record page beside the sidebar, nothing changed so Save is off, its details in the aside. */
export function RecordPage({
	title = 'Invoice 1042',
	canvas,
	crumb = INVOICES,
	asideLabel = 'Invoice details',
	aside,
	children,
}: RecordPageProps) {
	return (
		<Admin canvas={canvas}>
			<Page
				title={title}
				aside={aside}
				asideLabel={asideLabel}
				breadcrumbs={
					<PageBreadcrumbs label="Breadcrumbs">
						<PageBreadcrumb href={crumb.href}>{crumb.label}</PageBreadcrumb>
					</PageBreadcrumbs>
				}
				actions={
					<Button size="compact" disabled>
						Save
					</Button>
				}
			>
				{children}
			</Page>
		</Admin>
	)
}
