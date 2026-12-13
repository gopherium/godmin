// SPDX-License-Identifier: Apache-2.0

import type { Notice } from '@wordpress/ui'
import type { ComponentProps } from 'react'

/** Where a channel's notifications show: the hub behind the bell, or a notice on a screen. */
export type NotificationSurface = 'hub' | 'admin_notice'

/**
 * Why a channel speaks, one of the five intents of WordPress's declared intent post.
 * operational: something changed or needs attention. setup: something is unfinished.
 * activity: "Another entity did something that involves you", an entity being a person or an agent.
 * feedback: the reader's own action. promotional: the sender started it.
 */
export type NotificationIntent = 'operational' | 'setup' | 'activity' | 'feedback' | 'promotional'

/** How urgent a notification is, in WordPress's four words. */
export type NotificationSeverity = 'alert' | 'warning' | 'info' | 'success'

/** The severity a condition notice may carry, which leaves success out. */
export type ConditionNoticeSeverity = 'alert' | 'warning' | 'info'

/** The one declaration of a topic that notices and notifications are sent on. */
export interface NotificationChannel {
	/** namespace/topic in lowercase, at most 50 characters. Never renamed once anything is stored under it. */
	name: string
	/** A short translated label. */
	title: string
	/** The one reason the channel speaks. Two intents need two channels. */
	intent: NotificationIntent
	/** Where the channel shows, always written out. */
	surfaces: NotificationSurface[]
}

/** One notice shown to one reader while its condition holds. */
export interface ConditionNotice {
	/** namespace/slug, stable across versions. It keys the reader's close, and a worse state takes a new one. */
	noticeId: string
	/** The name of the channel the notice is sent on. */
	channelName: string
	/** How urgent the notice is, null for none. */
	severity: ConditionNoticeSeverity | null
	/** One plain line, at most 255 bytes of UTF-8. */
	title: string
	/** Plain text with no link inside it, at most 255 bytes of UTF-8. */
	message: string
	/** The label of the one action, null with no action. */
	acceptLabel: string | null
	/**
	 * The app path the action opens, starting with /. Drawn through GodMin's router entry, so a click does not
	 * reload the page.
	 */
	acceptLink: string | null
	/** The name of the close button, "Dismiss" when left out. */
	dismissLabel?: string
	/** Whether the reader can close the notice. */
	isDismissible: boolean
}

/** One reader's close of one notice. */
export interface NoticeDismissal {
	/** The id of the reader who closed the notice. */
	userId: string
	/** The noticeId of the notice that was closed. */
	noticeId: string
	/** When it was closed, an RFC 3339 string in UTC. */
	dismissedAt: string
}

/** The intent a WPDS Notice.Root takes. */
type WpdsNoticeIntent = NonNullable<ComponentProps<typeof Notice.Root>['intent']>

/** The WPDS intent each severity is drawn with, WordPress's alert as WPDS's error. */
const WPDS_NOTICE_INTENTS: Record<ConditionNoticeSeverity, WpdsNoticeIntent> = {
	alert: 'error',
	warning: 'warning',
	info: 'info',
}

/**
 * Returns the intent a WPDS Notice.Root takes for the severity of a condition notice.
 * @param severity - The severity of the notice, null for none.
 * @returns error for alert, warning and info as they are, and neutral for null.
 */
export function wpdsNoticeIntent(severity: ConditionNoticeSeverity | null): WpdsNoticeIntent {
	return severity === null ? 'neutral' : WPDS_NOTICE_INTENTS[severity]
}
