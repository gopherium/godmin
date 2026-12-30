import { __ } from '@wordpress/i18n'
import { Stack, Text } from '@wordpress/ui'
import type { ReactNode } from 'react'

import { isEmptyNode } from './empty-node.js'
import { PageLevelContext, usePageDepth } from './page.js'
import { useReportTitle } from './screen-title.js'

/** The title, the content and the link back of the not found screen. */
export interface RouteNotFoundProps {
	/** The heading of the screen, Route not found when absent. */
	title?: string
	/** What sits under the band, the line that the page does not exist when absent. */
	children?: ReactNode
	/** The link back, drawn as a line of body text after the content, none when absent. */
	backLink?: ReactNode
}

/**
 * Renders the screen of an address no route serves or a record that failed to load, as WordPress's new admin does.
 * @param props - The title, the content and the link back.
 * @returns The not found screen, its title in a header band and never in the box of the bar.
 */
export function RouteNotFound({ title = __('Route not found'), children, backLink }: RouteNotFoundProps = {}) {
	useReportTitle(title, usePageDepth() + 1, false, true)
	return (
		<div className="godmin-not-found">
			<Stack direction="column" className="godmin-not-found__header">
				<Stack direction="row" align="center" className="godmin-not-found__head">
					<Text variant="heading-lg" render={<h1 />} className="godmin-not-found__title">
						{title}
					</Text>
				</Stack>
			</Stack>
			<PageLevelContext.Provider value={1}>
				<Stack direction="column" gap="lg" className="godmin-not-found__content">
					{isEmptyNode(children) ? (
						<Text variant="body-md" render={<p />}>
							{__("The page you're looking for does not exist")}
						</Text>
					) : (
						children
					)}
					{isEmptyNode(backLink) ? null : (
						<Text variant="body-md" render={<p />}>
							{backLink}
						</Text>
					)}
				</Stack>
			</PageLevelContext.Provider>
		</div>
	)
}
