// SPDX-License-Identifier: Apache-2.0

import { Link } from '@tanstack/react-router'
import { __ } from '@wordpress/i18n'
import { Notice, VisuallyHidden } from '@wordpress/ui'

import { wpdsNoticeIntent } from './notice.js'
import type { ConditionNotice, ConditionNoticeSeverity } from './notice.js'

export interface ConditionNoticeViewProps {
	/** The notice to draw. */
	notice: ConditionNotice
	/** Called when the reader presses the close button. */
	onDismiss: () => void
}

/**
 * Returns the word that names the kind of a notice to a screen reader, as WordPress's own notices name it.
 * @param severity - The severity of the notice, null for none.
 * @returns Error notice for alert, Warning notice, Information notice, and Notice for null.
 */
function noticeKindLabel(severity: ConditionNoticeSeverity | null): string {
	switch (severity) {
		case 'alert':
			return __('Error notice')
		case 'warning':
			return __('Warning notice')
		case 'info':
			return __('Information notice')
		default:
			return __('Notice')
	}
}

/**
 * Renders one condition notice with the WPDS Notice parts, its kind named for a screen reader and its action a link.
 * @param props - The notice and what to do when the reader closes it.
 * @returns The notice element.
 */
export function ConditionNoticeView({ notice, onDismiss }: ConditionNoticeViewProps) {
	const { severity, title, message, acceptLabel, acceptLink, dismissLabel, isDismissible } = notice
	return (
		<Notice.Root intent={wpdsNoticeIntent(severity)} politeness={severity === 'alert' ? 'assertive' : 'polite'}>
			<VisuallyHidden>{noticeKindLabel(severity)}</VisuallyHidden>
			<Notice.Title>{title}</Notice.Title>
			<Notice.Description>{message}</Notice.Description>
			{acceptLabel !== null && acceptLink !== null && (
				<Notice.Actions>
					<Notice.ActionLink render={<Link to={acceptLink} activeOptions={{ exact: true }} />}>
						{acceptLabel}
					</Notice.ActionLink>
				</Notice.Actions>
			)}
			{isDismissible && <Notice.CloseIconButton label={dismissLabel} onClick={onDismiss} />}
		</Notice.Root>
	)
}
