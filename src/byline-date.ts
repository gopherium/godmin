// SPDX-License-Identifier: Apache-2.0

import { dateI18n, getSettings, humanTimeDiff } from '@wordpress/date'

import { dateOf } from './list-dates.js'

/** The age in days from which a byline shows the date in place of relative words. */
const RELATIVE_DAY_LIMIT = 30

/** The milliseconds in a day. */
const DAY_IN_MILLISECONDS = 86_400_000

/**
 * Returns the whole days from a moment to now, below zero for a moment ahead.
 * @param date - The moment.
 * @returns The days, rounded down.
 */
function daysSince(date: Date): number {
	return Math.floor((Date.now() - date.getTime()) / DAY_IN_MILLISECONDS)
}

/**
 * Returns a moment as a WordPress byline shows it, relative words under 30 days and the date after.
 * @param dateTime - The moment, as a Date or as the text a server stored.
 * @returns The words, such as 2 days ago, or the date, such as October 13, 2026.
 */
export function bylineDate(dateTime: Date | string): string {
	const date = dateOf(dateTime)
	return daysSince(date) < RELATIVE_DAY_LIMIT ? humanTimeDiff(date) : dateI18n(getSettings().formats.date, date)
}
