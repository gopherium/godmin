// SPDX-License-Identifier: Apache-2.0

import type { Meta, StoryObj } from '@storybook/react-vite'
import {
	Link as RouterLink,
	Outlet,
	RouterProvider,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
} from '@tanstack/react-router'
import { page, post, settings, tool } from '@wordpress/icons'
import { Link } from '@wordpress/ui'
import { useState } from 'react'
import { expect, waitFor, within } from 'storybook/test'

import { Frame } from '../src/frame.js'
import type { MenuItem } from '../src/menu-item.js'
import { NavigationScreen } from '../src/navigation-screen.js'
import { ErrorNotice, Page } from '../src/page.js'
import { RouteNotFound as NotFoundScreen } from '../src/route-not-found.js'
import {
	Navigation,
	NavigationItem,
	NavigationList,
	routerDefaults,
	useFrameLocation,
	useShownPath,
} from '../src/router.js'
import { AdminBar, onlyAt } from './frames.js'
import { find, meets } from './measure.js'

/** How long a story waits for its screen to show. */
const WAIT = 3_000

/** The line of the chevron that points right, the one Back draws in a right to left language. */
const RIGHT_CHEVRON = 'M10 6.5L15 12L10 17.5'

/** The rows of the root screen of the sample admin, in the sections of the menu. */
const ROWS: readonly MenuItem[] = [
	{ label: 'Posts', to: '/posts', icon: post, group: 'content' },
	{ label: 'Pages', to: '/pages', icon: page, group: 'content' },
	{ label: 'Settings', to: '/settings/general', icon: settings, group: 'manage' },
	{ label: 'Tools', to: '/tools', icon: tool, group: 'manage' },
]

/** Renders a page beside the sidebar with a title and one line. */
function TextPage({ title, line }: { title: string; line: string }) {
	return (
		<Page title={title}>
			<p>{line}</p>
		</Page>
	)
}

/** Renders the sub menu of the settings section. */
function SettingsScreen() {
	return (
		<NavigationScreen title="Settings">
			<NavigationList>
				<NavigationItem to="/settings/general">General</NavigationItem>
				<NavigationItem to="/settings/writing">Writing</NavigationItem>
			</NavigationList>
		</NavigationScreen>
	)
}

/** Renders the sub menu of the tools section. */
function ToolsScreen() {
	return (
		<NavigationScreen title="Tools">
			<p>Tool rows</p>
		</NavigationScreen>
	)
}

/** Renders the frame of the sample admin around the page its address shows. */
function Layout() {
	return (
		<Frame.Root shownPath={useShownPath()} location={useFrameLocation()} appName="Admin">
			<AdminBar />
			<Frame.Sidebar>
				<Navigation items={ROWS} home={<RouterLink to="/posts" />} />
			</Frame.Sidebar>
			<Frame.Canvas>
				<Outlet />
			</Frame.Canvas>
		</Frame.Root>
	)
}

/** Returns a router on the router defaults drawing the sample admin at an address, its tools data never arriving. */
function adminRouter(path: string) {
	const rootRoute = createRootRoute({ component: Layout })
	const textRoute = (at: string, title: string) =>
		createRoute({
			getParentRoute: () => rootRoute,
			path: at,
			component: () => <TextPage title={title} line={`The ${title.toLowerCase()} of this site.`} />,
		})
	const settingsRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/settings',
		staticData: { Sidebar: SettingsScreen },
	})
	const settingsPage = (at: string, title: string) =>
		createRoute({
			getParentRoute: () => settingsRoute,
			path: at,
			component: () => <TextPage title={title} line="The choices this site makes." />,
		})
	const toolsRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/tools',
		staticData: { Sidebar: ToolsScreen },
		loader: () => new Promise<void>(() => {}),
		component: () => <TextPage title="Tools" line="The tools of this site." />,
	})
	const newPostRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: '/posts/new',
		component: () => (
			<NotFoundScreen title="Add Post" backLink={<Link render={<RouterLink to="/posts" />}>View Posts</Link>}>
				<ErrorNotice>The draft could not be created.</ErrorNotice>
			</NotFoundScreen>
		),
	})
	return createRouter({
		routeTree: rootRoute.addChildren([
			newPostRoute,
			textRoute('/posts', 'Posts'),
			textRoute('/pages', 'Pages'),
			settingsRoute.addChildren([
				settingsPage('general', 'General settings'),
				settingsPage('writing', 'Writing settings'),
			]),
			toolsRoute,
		]),
		history: createMemoryHistory({ initialEntries: [path] }),
		...routerDefaults(),
	})
}

/** Renders the sample admin at an address, on a router of its own. */
function FrameApp({ path }: { path: string }) {
	const [router] = useState(() => adminRouter(path))
	return <RouterProvider router={router} />
}

/** What Back paints around itself. */
interface Ring {
	style: string
	width: string
	corner: string
}

/** Waits until nothing on the page moves any more. */
async function waitForNoAnimations() {
	await waitFor(() => expect(document.getAnimations()).toEqual([]), { timeout: WAIT })
}

/** Returns the link with a name. */
function link(canvasElement: HTMLElement, name: string): HTMLElement {
	return within(canvasElement).getByRole('link', { name })
}

/** Waits for the page with a title to show, its title the h1 in the box of the bar or, on a phone, in its header. */
async function waitForPageTitle(canvasElement: HTMLElement, title: string) {
	const heading = await within(canvasElement).findByRole('heading', { level: 1, name: title }, { timeout: WAIT })
	const titleContainerSelector = matchMedia('(min-width: 782px)').matches ? '.godmin-bar__box' : '.godmin-page__header'
	await expect(heading.closest(titleContainerSelector), 'the title in its place').not.toBeNull()
	await expect(find('header.godmin-bar')).toBeInTheDocument()
}

/** Waits until Back holds the focus and nothing moves, then returns Back. */
async function waitForFocusedBack(canvasElement: HTMLElement): Promise<HTMLElement> {
	const back = await within(canvasElement).findByRole('link', { name: 'Back' }, { timeout: WAIT })
	await waitFor(() => expect(back).toHaveFocus(), { timeout: WAIT })
	await waitForNoAnimations()
	await expect(document.activeElement, 'the settled focus').toBe(back)
	return back
}

/** Focuses an element again as a mouse click leaves it, with no visible focus. */
function focusAsAMouseLeavesIt(element: HTMLElement) {
	element.blur()
	element.focus({ focusVisible: false })
}

/** Returns the outline Back draws and its corner. */
function ringOf(back: HTMLElement): Ring {
	const style = getComputedStyle(back)
	return { style: style.outlineStyle, width: style.outlineWidth, corner: style.borderTopLeftRadius }
}

const meta = {
	title: 'Components/Frame',
	id: 'components-frame',
	component: FrameApp,
	args: { path: '/posts' },
	parameters: { layout: 'fullscreen', argos: { fitToContent: false } },
} satisfies Meta<typeof FrameApp>

export default meta

type Story = StoryObj<typeof meta>

/** What a play is handed. */
type PlayContext = Parameters<NonNullable<Story['play']>>[0]

/** The desktop viewport a story runs at, the size of its shot. */
const DESKTOP = { viewport: { value: 'desktop', isRotated: false } }

/** The phone viewport a story runs at and its only shot. */
const PHONE = onlyAt('phone')

/** Opens the drawer of the phone frame on the settings sub menu and waits until it rests, then returns it. */
async function openDrawer({ canvasElement, userEvent }: PlayContext): Promise<HTMLElement> {
	await waitForPageTitle(canvasElement, 'General settings')
	await userEvent.click(within(canvasElement).getByRole('button', { name: 'Menu' }))
	const drawer = await within(canvasElement).findByRole('dialog', {}, { timeout: WAIT })
	await waitFor(() => expect(drawer).not.toHaveAttribute('data-starting-style'), { timeout: WAIT })
	await waitForNoAnimations()
	await expect(within(drawer).getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
	return drawer
}

export const BackKeyboardFocus: Story = {
	name: 'Back, keyboard focus',
	globals: DESKTOP,
	play: async ({ canvasElement, userEvent }) => {
		await waitForPageTitle(canvasElement, 'Posts')
		link(canvasElement, 'Pages').focus()
		await userEvent.tab()
		await expect(link(canvasElement, 'Settings')).toHaveFocus()
		await userEvent.keyboard('{Enter}')
		const back = await waitForFocusedBack(canvasElement)
		await expect(back.matches(':focus-visible'), 'a keyboard focus').toBe(true)
		await expect(ringOf(back)).toEqual({ style: 'solid', width: '2px', corner: '2px' })
	},
}

export const BackMouseFocus: Story = {
	name: 'Back, mouse focus',
	globals: DESKTOP,
	play: async ({ canvasElement, userEvent }) => {
		await waitForPageTitle(canvasElement, 'Posts')
		await userEvent.click(link(canvasElement, 'Settings'))
		const back = await waitForFocusedBack(canvasElement)
		focusAsAMouseLeavesIt(back)
		await expect(document.activeElement, 'the focus after the click').toBe(back)
		await expect(back.matches(':focus-visible'), 'a mouse focus').toBe(false)
		await expect(ringOf(back).style, 'no ring').toBe('none')
	},
}

export const CanvasKeyboardFocus: Story = {
	name: 'Canvas, keyboard focus',
	globals: DESKTOP,
	args: { path: '/posts/new' },
	play: async ({ canvasElement, userEvent }) => {
		await within(canvasElement).findByRole('heading', { level: 1, name: 'Add Post' }, { timeout: WAIT })
		link(canvasElement, 'View Posts').focus()
		await userEvent.keyboard('{Enter}')
		await waitForPageTitle(canvasElement, 'Posts')
		const canvas = find('.godmin-layout__canvas')
		await waitFor(() => expect(canvas).toHaveFocus(), { timeout: WAIT })
		await waitForNoAnimations()
		await expect(canvas.matches(':focus-visible'), 'a keyboard focus').toBe(true)
		const { outlineStyle, outlineWidth } = getComputedStyle(canvas)
		await expect([outlineStyle, outlineWidth], 'the ring of the canvas').toEqual(['solid', '2px'])
	},
}

export const SubMenuLoading: Story = {
	name: 'Sub menu loading',
	globals: DESKTOP,
	play: async ({ canvasElement, userEvent }) => {
		await waitForPageTitle(canvasElement, 'Posts')
		await userEvent.click(link(canvasElement, 'Tools'))
		await waitFor(() => expect(link(canvasElement, 'Posts')).not.toHaveAttribute('aria-current'), { timeout: WAIT })
		await waitForNoAnimations()
		const navigation = within(within(canvasElement).getByRole('navigation', { name: 'Admin' }))
		await expect(navigation.queryByRole('heading', { level: 1 }), 'no root heading').toBeNull()
		await expect(within(find('.godmin-bar__box')).getByRole('heading', { level: 1, name: 'Posts' })).toBeInTheDocument()
		await expect(canvasElement.querySelector('[aria-current]'), 'no row current').toBeNull()
	},
}

export const PhoneDrawerRightToLeft: Story = {
	name: 'Phone drawer, right to left',
	...PHONE,
	globals: { ...PHONE.globals, direction: 'rtl' },
	args: { path: '/settings/general' },
	play: async (context) => {
		const drawer = await openDrawer(context)
		const box = drawer.getBoundingClientRect()
		await expect([box.left, box.right, box.width], 'at the right edge').toEqual([90, 390, 300])
		await expect(getComputedStyle(drawer).boxShadow, 'the same shadow on both sides').toBe(
			'rgba(0, 0, 0, 0.2) 0px 0px 8px 0px',
		)
		const back = within(drawer).getByRole('link', { name: 'Back' })
		await expect(back.querySelector('path')?.getAttribute('d'), 'Back points to the start side').toBe(RIGHT_CHEVRON)
	},
}

export const PhoneDrawer: Story = {
	name: 'Phone drawer',
	...PHONE,
	args: { path: '/settings/general' },
	play: async (context) => {
		const box = (await openDrawer(context)).getBoundingClientRect()
		await expect([box.left, box.right, box.width], 'at the left edge').toEqual([0, 300, 300])
	},
}

/** Waits for the not found screen with a title to show, its title the h1 in its band and the bar's middle empty. */
async function waitForNotFoundTitle(canvasElement: HTMLElement, title: string) {
	const heading = await within(canvasElement).findByRole('heading', { level: 1, name: title }, { timeout: WAIT })
	await expect(heading.closest('.godmin-not-found__header'), 'the title in the band').not.toBeNull()
	await expect(find('.godmin-bar__middle').childElementCount, 'no box in the bar').toBe(0)
	await waitForNoAnimations()
}

/** Checks the band of the not found screen runs across the top of the canvas, from one inner edge to the other. */
async function expectBandAcrossCanvasTop() {
	const canvas = find('.godmin-layout__canvas')
	const canvasBox = canvas.getBoundingClientRect()
	const bandBox = find('.godmin-not-found__header').getBoundingClientRect()
	await meets(bandBox.top, canvasBox.top + canvas.clientTop, 'the band starts at the canvas top')
	await meets(bandBox.left, canvasBox.left + canvas.clientLeft, 'the band starts at the canvas edge')
	await meets(bandBox.right, canvasBox.left + canvas.clientLeft + canvas.clientWidth, 'the band ends at the canvas edge')
}

export const RouteNotFound: Story = {
	name: 'Route not found',
	globals: DESKTOP,
	args: { path: '/missing' },
	play: async ({ canvasElement }) => {
		await waitForNotFoundTitle(canvasElement, 'Route not found')
		const content = within(find('.godmin-not-found__content'))
		await expect(content.getByText("The page you're looking for does not exist")).toBeInTheDocument()
		await expectBandAcrossCanvasTop()
	},
}

export const CreateThatFailed: Story = {
	name: 'Create that failed',
	globals: DESKTOP,
	args: { path: '/posts/new' },
	play: async ({ canvasElement }) => {
		await waitForNotFoundTitle(canvasElement, 'Add Post')
		const content = within(find('.godmin-not-found__content'))
		await expect(content.getByRole('alert')).toHaveTextContent('The draft could not be created.')
		await expect(content.getByRole('link', { name: 'View Posts' })).toBeInTheDocument()
		await expectBandAcrossCanvasTop()
	},
}
