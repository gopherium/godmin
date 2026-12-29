import { Link, Text } from '@wordpress/ui'
import { createContext, useContext, useLayoutEffect } from 'react'
import type { ComponentProps, ReactNode } from 'react'

/** The title a trail ends with, its heading level and where the trail sits. */
interface TrailEnd {
	/** The title of the Page the trail heads. */
	title: string
	/** The heading level of the title. */
	level: 1 | 2
	/** Whether the trail sits in the box of the bar, where the title takes the body size of the links. */
	isInTitleBox: boolean
	/** Tells the Page its title is drawn, and returns what tells it the title is gone. */
	registerTitle?: () => () => void
}

/** The title the trail of a Page ends with, undefined outside the trail of any Page. */
const TrailEndContext = createContext<TrailEnd | undefined>(undefined)

/**
 * Hands a trail the title it ends with.
 * @param props - The title, its heading level, whether the trail sits in the box of the bar, what tells the Page its
 * title is drawn, and the trail.
 * @returns The trail, ending with the title.
 */
export function TrailEndProvider({ children, ...trailEnd }: TrailEnd & { children: ReactNode }) {
	return <TrailEndContext.Provider value={trailEnd}>{children}</TrailEndContext.Provider>
}

export interface PageBreadcrumbsProps {
	/** The name of the navigation, read by assistive technology. */
	label: string
	/** The links, one PageBreadcrumb each. */
	children: ReactNode
}

/**
 * Renders the links that lead back from a record as a navigation holding a list, as admin-ui draws its trail, ending
 * with the title of the Page it heads.
 * @param props - The navigation name and the links.
 * @returns The navigation element.
 */
export function PageBreadcrumbs({ label, children }: PageBreadcrumbsProps) {
	const end = useContext(TrailEndContext)
	return (
		<nav aria-label={label} className="godmin-page__breadcrumbs">
			<ul role="list">
				{children}
				{end === undefined ? null : <TrailTitleItem {...end} />}
			</ul>
		</nav>
	)
}

/**
 * Renders the title a trail ends with as its last list item, a heading with no link, at the heading size in a page
 * header and at the body size in the box of the bar.
 * @param props - The title, its heading level, whether the trail sits in the box of the bar, and what tells the Page
 * its title is drawn.
 * @returns The list item element.
 */
function TrailTitleItem({ title, level, isInTitleBox, registerTitle }: TrailEnd) {
	useLayoutEffect(() => registerTitle?.(), [registerTitle])
	const Heading = level === 1 ? 'h1' : 'h2'
	return (
		<li className="godmin-page__current">
			<Text variant={isInTitleBox ? 'body-md' : 'heading-lg'} render={<Heading />} className="godmin-page__title">
				{title}
			</Text>
		</li>
	)
}

export interface PageBreadcrumbProps {
	/** The address the link leads to, when it renders as a plain link. */
	href?: string
	/** The link element the breadcrumb renders through, such as a router link. */
	render?: ComponentProps<typeof Link>['render']
	/** The link label. */
	children: ReactNode
}

/**
 * Renders one link of the breadcrumbs as a list item, with the slash after it.
 * @param props - The address or the link element, and the label.
 * @returns The list item element.
 */
export function PageBreadcrumb({ href, render, children }: PageBreadcrumbProps) {
	return (
		<li>
			<Text variant="body-lg" render={<Link tone="neutral" href={href} render={render} />}>
				{children}
			</Text>
			<Text variant="body-lg" aria-hidden="true" className="godmin-page__separator">
				/
			</Text>
		</li>
	)
}
