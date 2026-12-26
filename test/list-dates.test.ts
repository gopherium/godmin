// SPDX-License-Identifier: Apache-2.0

import { dateI18n, getSettings, humanTimeDiff, setSettings } from '@wordpress/date'
import { resetLocaleData, setLocaleData } from '@wordpress/i18n'
import moment from 'moment'
import { afterEach, expect, test, vi } from 'vitest'

import { listDate, startDates } from '../src/dates'
import { DEFAULT_TEXT_DOMAIN, defaultDomainCatalogFor } from '../src/index'

/** The date settings the date package starts with, restored after each test. */
const DATE_DEFAULTS = getSettings()

/** A summer moment, when Madrid keeps UTC+2. */
const SUMMER = '2026-10-13T15:04:00Z'

/** A winter moment, when Madrid keeps UTC+1. */
const WINTER = '2026-01-05T08:09:00Z'

/** An August noon in UTC, when Madrid keeps UTC+2. */
const AUGUST = '2026-08-16T12:00:00Z'

/** A December evening, when Madrid keeps UTC+1. */
const DECEMBER = '2026-12-01T16:30:00Z'

/** A moment before 1946, when the Chatham Islands kept UTC+12:15. */
const BEFORE_1946 = '1940-06-01T00:00:00Z'

/** The moment the clock stands at in the relative time tests. */
const NOW = '2026-11-30T12:00:00Z'

/** A moment two days before the clock of the relative time tests. */
const TWO_DAYS_AGO = '2026-11-28T12:00:00Z'

/** The relative time phrases WordPress core hands the date package in English, by the key the date package reads. */
const WORDPRESS_RELATIVE_TIME = {
	future: '%s from now',
	past: '%s ago',
	s: 'a second',
	ss: '%d seconds',
	m: 'a minute',
	mm: '%d minutes',
	h: 'an hour',
	hh: '%d hours',
	d: 'a day',
	dd: '%d days',
	M: 'a month',
	MM: '%d months',
	y: 'a year',
	yy: '%d years',
}

/** A few Spanish date words and the Spanish abbreviated format, as a catalogue holds them. */
const SPANISH_WORDS = {
	'January abbreviation\u0004Jan': ['Ene'],
	Monday: ['lunes'],
	'M j, Y g:i a': ['j M Y H:i'],
}

/** Two Spanish relative time phrases and the Spanish date format, as a catalogue holds them. */
const SPANISH_RELATIVE_TIME = {
	'%s ago': ['hace %s'],
	'%d days': ['%d días'],
	'F j, Y': [String.raw`j \d\e F \d\e Y`],
}

/** The words WordPress es_ES writes for the calendar, in the order the date package reads them. */
const SPANISH_CALENDAR = {
	months: [
		'enero',
		'febrero',
		'marzo',
		'abril',
		'mayo',
		'junio',
		'julio',
		'agosto',
		'septiembre',
		'octubre',
		'noviembre',
		'diciembre',
	],
	monthsShort: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
	weekdays: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
	weekdaysShort: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
	meridiem: { am: 'am', pm: 'pm', AM: 'AM', PM: 'PM' },
}

/** The words WordPress fr_FR writes for the calendar, in the order the date package reads them. */
const FRENCH_CALENDAR = {
	months: [
		'janvier',
		'février',
		'mars',
		'avril',
		'mai',
		'juin',
		'juillet',
		'août',
		'septembre',
		'octobre',
		'novembre',
		'décembre',
	],
	monthsShort: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
	weekdays: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
	weekdaysShort: ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'],
	meridiem: { am: 'am', pm: 'pm', AM: 'AM', PM: 'PM' },
}

/**
 * Loads a Spanish catalogue holding the given entries into the domain the list dates read.
 * @param entries - The translations by lookup key.
 */
function loadCatalogue(entries: Record<string, string[]>): void {
	const header = { lang: 'es-ES', 'plural-forms': 'nplurals=2; plural=(n != 1);' }
	setLocaleData({ '': header, ...entries }, DEFAULT_TEXT_DOMAIN)
}

afterEach(() => {
	setSettings(DATE_DEFAULTS)
	moment.locale('en')
	resetLocaleData()
	vi.useRealTimers()
	vi.unstubAllEnvs()
})

test('writes a summer moment as WordPress lists do, on the Madrid clock', () => {
	startDates('en-US', 'Europe/Madrid')

	expect(listDate(new Date(SUMMER))).toBe('Oct 13, 2026 5:04 pm')
})

test('writes a winter moment an hour closer to UTC, as Madrid keeps standard time', () => {
	startDates('en-US', 'Europe/Madrid')

	expect(listDate(new Date(WINTER))).toBe('Jan 5, 2026 9:09 am')
})

test('shows the moment in the time zone it is given', () => {
	startDates('en-US', 'Asia/Kolkata')
	expect(listDate(new Date(SUMMER))).toBe('Oct 13, 2026 8:34 pm')

	startDates('en-US', 'America/St_Johns')
	expect(listDate(new Date(SUMMER))).toBe('Oct 13, 2026 12:34 pm')
})

test('describes the zone it is given as WordPress does', () => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(SUMMER) })

	startDates('en-US', 'Asia/Kolkata')
	expect(getSettings().timezone).toEqual({ offset: 5.5, offsetFormatted: '5:30', string: 'Asia/Kolkata', abbr: 'IST' })

	startDates('en-US', 'America/St_Johns')
	expect(getSettings().timezone).toEqual({
		offset: -2.5,
		offsetFormatted: '-2:30',
		string: 'America/St_Johns',
		abbr: 'NDT',
	})

	startDates('en-US', 'Asia/Kathmandu')
	expect(getSettings().timezone).toEqual({
		offset: 5.75,
		offsetFormatted: '5:45',
		string: 'Asia/Kathmandu',
		abbr: '+0545',
	})

	startDates('en-US', 'Europe/Madrid')
	expect(getSettings().timezone).toEqual({ offset: 2, offsetFormatted: '2', string: 'Europe/Madrid', abbr: 'CEST' })

	vi.setSystemTime(new Date(WINTER))
	startDates('en-US', 'Europe/Madrid')
	expect(getSettings().timezone).toEqual({ offset: 1, offsetFormatted: '1', string: 'Europe/Madrid', abbr: 'CET' })

	vi.setSystemTime(new Date(BEFORE_1946))
	startDates('en-US', 'Pacific/Chatham')
	expect(getSettings().timezone).toEqual({
		offset: 12.25,
		offsetFormatted: '12:15',
		string: 'Pacific/Chatham',
		abbr: '+1215',
	})
})

test('takes the browser time zone when it is given none', () => {
	vi.stubEnv('TZ', 'Europe/Madrid')

	startDates('en-US')

	expect(getSettings().timezone.string).toBe('Europe/Madrid')
	expect(listDate(new Date(WINTER))).toBe('Jan 5, 2026 9:09 am')
})

test('writes a Date and the text a server stored alike', () => {
	startDates('en-US', 'Europe/Madrid')

	for (const dateTime of [new Date(SUMMER), '2026-10-13T15:04:00Z', '2026-10-13T15:04:05.123456Z']) {
		expect(listDate(dateTime), String(dateTime)).toBe('Oct 13, 2026 5:04 pm')
	}
})

test('reads text with no offset on the clock of the zone it booted', () => {
	startDates('en-US', 'Europe/Madrid')

	expect(listDate('2026-10-13T17:04')).toBe('Oct 13, 2026 5:04 pm')
})

test('keeps the time format, which nothing reads', () => {
	startDates('en-US', 'Europe/Madrid')

	expect(getSettings().formats.time).toBe('g:i a')
})

test('hands the date package the WordPress relative time and date format in English when no catalogue answers', () => {
	startDates('en-US', 'Europe/Madrid')

	expect(getSettings().l10n.relative).toEqual(WORDPRESS_RELATIVE_TIME)
	expect(getSettings().formats.date).toBe('F j, Y')
})

test('reads the relative time and the date format from the loaded catalogue', () => {
	loadCatalogue(SPANISH_RELATIVE_TIME)

	startDates('es-ES', 'Europe/Madrid')

	expect(getSettings().l10n.relative).toMatchObject({ past: 'hace %s', dd: '%d días' })
	expect(getSettings().formats.date).toBe(String.raw`j \d\e F \d\e Y`)
})

test('makes the booted language the one moment speaks, so relative time from the date package speaks it', () => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(NOW) })
	loadCatalogue(SPANISH_RELATIVE_TIME)

	startDates('es-ES', 'Europe/Madrid')

	expect(humanTimeDiff(TWO_DAYS_AGO)).toBe('hace 2 días')
})

test('writes the relative time of a second boot whose month words did not change', () => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(NOW) })

	startDates('es-ES', 'Europe/Madrid')
	expect(humanTimeDiff(TWO_DAYS_AGO)).toBe('2 days ago')

	loadCatalogue({ '%s ago': ['hace %s'], '%d days': ['%d días'] })
	startDates('es-ES', 'Europe/Madrid')
	expect(humanTimeDiff(TWO_DAYS_AGO)).toBe('hace 2 días')

	resetLocaleData()
	startDates('es-ES', 'Europe/Madrid')
	expect(humanTimeDiff(TWO_DAYS_AGO)).toBe('2 days ago')
})

test('hands the calendars the reader language', () => {
	startDates('de-DE')

	expect(new Intl.Locale(getSettings().l10n.locale).baseName).toBe('de-DE')
})

test('writes the catalogue words when the language name was registered before with other words', () => {
	const monthsShort = SPANISH_CALENDAR.monthsShort.map((abbreviation) => abbreviation.toLowerCase())
	setSettings({ ...DATE_DEFAULTS, l10n: { ...DATE_DEFAULTS.l10n, locale: 'es-MX', monthsShort } })
	loadCatalogue(SPANISH_WORDS)

	startDates('es-MX', 'Europe/Madrid')

	expect(listDate(new Date(WINTER))).toBe('5 Ene 2026 09:09')
})

test('reads the month and weekday words and the formats from the loaded catalogue', () => {
	loadCatalogue(SPANISH_WORDS)

	startDates('es-ES', 'Europe/Madrid')

	expect(listDate(new Date(WINTER))).toBe('5 Ene 2026 09:09')
	expect(getSettings().l10n.weekdays).toEqual([
		'Sunday',
		'lunes',
		'Tuesday',
		'Wednesday',
		'Thursday',
		'Friday',
		'Saturday',
	])
})

test('hands the date filters the full date and time format of the catalogue', () => {
	loadCatalogue({ 'F j, Y g:i a': ['j \\d\\e F \\d\\e Y H:i'], October: ['octubre'] })

	startDates('es-ES', 'Europe/Madrid')

	expect(dateI18n(getSettings().formats.datetime, SUMMER)).toBe('13 de octubre de 2026 17:04')
})

test('writes am and pm in the words of the catalogue', () => {
	loadCatalogue({ pm: ['p. m.'] })

	startDates('es-ES', 'Europe/Madrid')

	expect(listDate(new Date(SUMMER))).toBe('Oct 13, 2026 5:04 p. m.')
})

test('writes the morning and afternoon words of the catalogue in either case', () => {
	loadCatalogue({ am: ['a. m.'], pm: ['p. m.'], AM: ['A. M.'], PM: ['P. M.'] })

	startDates('es-ES', 'Europe/Madrid')

	expect(dateI18n('a A', WINTER)).toBe('a. m. A. M.')
	expect(dateI18n('a A', SUMMER)).toBe('p. m. P. M.')
})

test.each([
	{ startOfWeekTranslation: undefined, startOfWeek: 1 },
	{ startOfWeekTranslation: '0', startOfWeek: 0 },
	{ startOfWeekTranslation: '6', startOfWeek: 6 },
	{ startOfWeekTranslation: 'lunes', startOfWeek: 1 },
])(
	'starts the weeks on the day the catalogue names, Monday when it names none: $startOfWeekTranslation',
	({ startOfWeekTranslation, startOfWeek }) => {
		loadCatalogue(
			startOfWeekTranslation === undefined ? {} : { 'start of week\u00041': [startOfWeekTranslation] },
		)

		startDates('es-ES', 'Europe/Madrid')

		expect(getSettings().l10n.startOfWeek).toBe(startOfWeek)
	},
)

test('follows a language change after boot', () => {
	startDates('en-US', 'Europe/Madrid')
	expect(listDate(new Date(WINTER))).toBe('Jan 5, 2026 9:09 am')

	loadCatalogue(SPANISH_WORDS)
	startDates('es-ES', 'Europe/Madrid')
	expect(listDate(new Date(WINTER))).toBe('5 Ene 2026 09:09')

	resetLocaleData()
	startDates('en-US', 'Europe/Madrid')
	expect(listDate(new Date(WINTER))).toBe('Jan 5, 2026 9:09 am')
})

test('writes the words of a second boot of the same language', () => {
	startDates('es-ES', 'Europe/Madrid')
	expect(listDate(new Date(WINTER))).toBe('Jan 5, 2026 9:09 am')

	loadCatalogue(SPANISH_WORDS)
	startDates('es-ES', 'Europe/Madrid')
	expect(listDate(new Date(WINTER))).toBe('5 Ene 2026 09:09')

	resetLocaleData()
	startDates('es-ES', 'Europe/Madrid')
	expect(listDate(new Date(WINTER))).toBe('Jan 5, 2026 9:09 am')
})

test.each([
	{ dateTime: SUMMER, dateText: '13 Oct 2026 17:04' },
	{ dateTime: AUGUST, dateText: '16 Ago 2026 14:00' },
	{ dateTime: WINTER, dateText: '5 Ene 2026 09:09' },
	{ dateTime: DECEMBER, dateText: '1 Dic 2026 17:30' },
])('writes a moment as WordPress es_ES lists do for a Spanish reader: $dateTime', async ({ dateTime, dateText }) => {
	setLocaleData(await defaultDomainCatalogFor('es-ES'), DEFAULT_TEXT_DOMAIN)

	startDates('es-ES', 'Europe/Madrid')

	expect(listDate(new Date(dateTime))).toBe(dateText)
})

test.each([
	{ locale: 'es-ES', calendar: SPANISH_CALENDAR },
	{ locale: 'fr-FR', calendar: FRENCH_CALENDAR },
])('hands the date package every calendar word it ships, in calendar order: $locale', async ({ locale, calendar }) => {
	setLocaleData(await defaultDomainCatalogFor(locale), DEFAULT_TEXT_DOMAIN)

	startDates(locale, 'Europe/Madrid')

	expect(getSettings().l10n).toMatchObject(calendar)
})

test.each([
	{ dateTime: SUMMER, dateText: '13 octobre 2026 17h04' },
	{ dateTime: AUGUST, dateText: '16 août 2026 14h00' },
	{ dateTime: WINTER, dateText: '05 janvier 2026 9h09' },
	{ dateTime: DECEMBER, dateText: '01 décembre 2026 17h30' },
])('writes a moment in the French words and format for a French reader: $dateTime', async ({ dateTime, dateText }) => {
	setLocaleData(await defaultDomainCatalogFor('fr-FR'), DEFAULT_TEXT_DOMAIN)

	startDates('fr-FR', 'Europe/Madrid')

	expect(listDate(new Date(dateTime))).toBe(dateText)
})
