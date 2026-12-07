// SPDX-License-Identifier: Apache-2.0

import { Button, Stack } from '@wordpress/ui'
import type { MouseEvent, ReactNode } from 'react'

/** What a more items separator needs. */
export interface MoreItemsSeparatorProps {
	/** The label of the button, such as 2 older messages. */
	children: ReactNode
	/** What a click on the button runs, handed the click event. */
	onClick: (event: MouseEvent<HTMLButtonElement>) => void
}

/**
 * Renders a button between two thin rules that stands for items the page does not show.
 * @returns The separator element.
 */
export function MoreItemsSeparator({ children, onClick }: MoreItemsSeparatorProps) {
	return (
		<Stack direction="row" align="center" justify="space-between" className="godmin-more-items-separator">
			<Button variant="minimal" tone="brand" size="compact" onClick={onClick}>
				{children}
			</Button>
		</Stack>
	)
}
