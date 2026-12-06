// SPDX-License-Identifier: Apache-2.0

import { getSettings, setSettings } from '@wordpress/date'
import { resetLocaleData, setLocaleData } from '@wordpress/i18n'
import moment from 'moment'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { bylineDate, startListDates } from '../src/dates'
import { LIST_CHROME_DOMAIN, listChromeCatalogFor } from '../src/index'

/** The date settings the date package starts with, restored after each test. */
const DATE_DEFAULTS = getSettings()

/** The moment the clock stands at in every test. */
const NOW = '2026-11-30T12:00:00Z'

/** A moment ten seconds before the clock. */
const TEN_SECONDS_AGO = '2026-11-30T11:59:50Z'

/** A moment two days before the clock. */
const TWO_DAYS_AGO = '2026-11-28T12:00:00Z'

/** A moment two days after the clock. */
const TWO_DAYS_AHEAD = '2026-12-02T12:00:00Z'

/** A moment four hundred days after the clock. */
const FOUR_HUNDRED_DAYS_AHEAD = '2028-01-04T12:00:00Z'

/** A moment one millisecond less than 30 days before the clock. */
const JUST_UNDER_THIRTY_DAYS_AGO = '2026-10-31T12:00:00.001Z'

/** A moment exactly 30 days before the clock. */
const THIRTY_DAYS_AGO = '2026-10-31T12:00:00Z'

/** Two Spanish relative time phrases, the Spanish date format and one month name, as a catalogue holds them. */
const SPANISH_RELATIVE_TIME = {
	'%s ago': ['hace %s'],
	'%d days': ['%d días'],
	'F j, Y': [String.raw`j \d\e F \d\e Y`],
	October: ['octubre'],
}

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(NOW) })
})

afterEach(() => {
	setSettings(DATE_DEFAULTS)
	moment.locale('en')
	resetLocaleData()
	vi.useRealTimers()
})

test('writes a moment under 30 days old in relative words, as a WordPress byline does', () => {
	startListDates('en-US', 'Europe/Madrid')

	expect(bylineDate(TWO_DAYS_AGO)).toBe('2 days ago')
})

test('writes a moment under a minute old as a second ago, as WordPress words it', () => {
	startListDates('en-US', 'Europe/Madrid')

	expect(bylineDate(TEN_SECONDS_AGO)).toBe('a second ago')
})

test('writes a moment ahead of the clock in relative words, however far ahead', () => {
	startListDates('en-US', 'Europe/Madrid')

	expect(bylineDate(TWO_DAYS_AHEAD)).toBe('2 days from now')
	expect(bylineDate(FOUR_HUNDRED_DAYS_AHEAD)).toBe('a year from now')
})

test('writes the date from 30 days on, and a month ago just under it', () => {
	startListDates('en-US', 'Europe/Madrid')

	expect(bylineDate(THIRTY_DAYS_AGO)).toBe('October 31, 2026')
	expect(bylineDate(JUST_UNDER_THIRTY_DAYS_AGO)).toBe('a month ago')
})

test('writes the date on the clock of the zone it booted', () => {
	startListDates('en-US', 'Pacific/Kiritimati')

	expect(bylineDate(THIRTY_DAYS_AGO)).toBe('November 1, 2026')
})

test('writes a Date and the text a server stored alike', () => {
	startListDates('en-US', 'Europe/Madrid')

	for (const dateTime of [new Date(TWO_DAYS_AGO), TWO_DAYS_AGO, '2026-11-28T12:00:00.123456Z']) {
		expect(bylineDate(dateTime), String(dateTime)).toBe('2 days ago')
	}
})

test('reads the relative words and the date format from the loaded catalogue', () => {
	setLocaleData(SPANISH_RELATIVE_TIME, LIST_CHROME_DOMAIN)

	startListDates('es-ES', 'Europe/Madrid')

	expect(bylineDate(TWO_DAYS_AGO)).toBe('hace 2 días')
	expect(bylineDate(THIRTY_DAYS_AGO)).toBe('31 de octubre de 2026')
})

test.each([
	{ dateTime: TEN_SECONDS_AGO, byline: 'hace un segundo' },
	{ dateTime: TWO_DAYS_AGO, byline: 'hace 2 días' },
	{ dateTime: TWO_DAYS_AHEAD, byline: '2 días desde ahora' },
	{ dateTime: JUST_UNDER_THIRTY_DAYS_AGO, byline: 'hace un mes' },
	{ dateTime: THIRTY_DAYS_AGO, byline: '31 de octubre de 2026' },
])('writes a byline as WordPress es_ES does for a Spanish reader: $dateTime', async ({ dateTime, byline }) => {
	setLocaleData(await listChromeCatalogFor('es-ES'), LIST_CHROME_DOMAIN)

	startListDates('es-ES', 'Europe/Madrid')

	expect(bylineDate(dateTime)).toBe(byline)
})

test.each([
	{ dateTime: TEN_SECONDS_AGO, byline: 'il y a une seconde' },
	{ dateTime: TWO_DAYS_AGO, byline: 'il y a 2 jours' },
	{ dateTime: TWO_DAYS_AHEAD, byline: '2 jours à partir de maintenant' },
	{ dateTime: JUST_UNDER_THIRTY_DAYS_AGO, byline: 'il y a un mois' },
	{ dateTime: THIRTY_DAYS_AGO, byline: '31 octobre 2026' },
])('writes a byline in the WordPress French words for a French reader: $dateTime', async ({ dateTime, byline }) => {
	setLocaleData(await listChromeCatalogFor('fr-FR'), LIST_CHROME_DOMAIN)

	startListDates('fr-FR', 'Europe/Madrid')

	expect(bylineDate(dateTime)).toBe(byline)
})
