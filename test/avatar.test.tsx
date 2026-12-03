// SPDX-License-Identifier: Apache-2.0

import { fireEvent } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { AVATAR_COLORS, InitialsAvatar } from '../src/avatar.js'
import * as entry from '../src/index'
import { installTestEnvironment, renderAdmin } from '../src/testing.js'
import { contrastRatio } from './colors.js'

installTestEnvironment()

afterEach(() => {
	vi.restoreAllMocks()
})

/** The address of the picture the image tests show. */
const AVATAR_URL = 'https://example.com/avatar.png'

/** The address of a second picture, shown after the first one fails. */
const OTHER_AVATAR_URL = 'https://example.com/other-avatar.png'

/**
 * Returns the avatar element drawn for a name.
 * @param name - The name the avatar stands for.
 * @returns The avatar element.
 */
function avatarFor(name: string): HTMLElement {
	const { container } = renderAdmin(<InitialsAvatar name={name} />)
	return container.querySelector('.godmin-avatar') as HTMLElement
}

/** Returns the avatar elements drawn for some names in one admin, in the order of the names. */
function avatarsFor(names: string[]): HTMLElement[] {
	const { container } = renderAdmin(
		<>
			{names.map((name) => (
				<InitialsAvatar key={name} name={name} />
			))}
		</>,
	)
	return [...container.querySelectorAll<HTMLElement>('.godmin-avatar')]
}

/**
 * Returns a colour written as rgb() in the #rrggbb form.
 * @param rgb - The colour as the browser reports it.
 * @returns The colour as #rrggbb.
 */
function hexOf(rgb: string): string {
	const channels = rgb.match(/\d+/g) ?? []
	return `#${channels.map((channel) => Number(channel).toString(16).padStart(2, '0')).join('')}`
}

/**
 * Returns the circle colours of the palette in order.
 * @returns The colours as #rrggbb.
 */
function backgrounds(): string[] {
	return AVATAR_COLORS.map((color) => color.background)
}

test('draws the first letter of the name in capitals', () => {
	expect(avatarFor('maria perez').textContent).toBe('M')
})

test('takes the first letter after the spaces a name starts with', () => {
	expect(avatarFor('  ana lopez').textContent).toBe('A')
})

test('keeps a first letter written with two code units whole', () => {
	expect(avatarFor('\u{1D49C}lpha').textContent).toBe('\u{1D49C}')
})

test('draws an empty circle for an empty name', () => {
	expect(avatarFor('   ').textContent).toBe('')
})

test('hides itself from assistive technology, since the name sits beside it', () => {
	expect(avatarFor('Maria Perez').getAttribute('aria-hidden')).toBe('true')
})

test('paints a name with a colour from the palette', () => {
	expect(backgrounds()).toContain(hexOf(avatarFor('Maria Perez').style.backgroundColor))
})

test.each([
	['Ana Lopez', '#3b59e4', '#f7ecbd'],
	['Maria Perez', '#c6396e', '#ecfaf4'],
	['another@example.com', '#964c9a', '#deefdd'],
])('draws the letter of %s on %s in %s, the pale colour WordPress pairs with it', (name, background, letter) => {
	const avatar = avatarFor(name)

	expect(hexOf(avatar.style.backgroundColor)).toBe(background)
	expect(hexOf(avatar.style.color)).toBe(letter)
})

test.each([
	['reader@example.com', '#007017'],
	['Luis Garcia', '#996800'],
	['Admin', '#50575e'],
])('keeps the letter of %s white on %s, a colour WordPress shows no sample of', (name, background) => {
	const avatar = avatarFor(name)

	expect(hexOf(avatar.style.backgroundColor)).toBe(background)
	expect(hexOf(avatar.style.color)).toBe('#ffffff')
})

test('paints the same name the same colour every time, whatever its case', () => {
	const first = avatarFor('Maria Perez').style.backgroundColor

	expect(avatarFor('Maria Perez').style.backgroundColor).toBe(first)
	expect(avatarFor('maria perez').style.backgroundColor).toBe(first)
})

test('spreads different names over every colour of the palette', () => {
	const names = Array.from({ length: 60 }, (_, index) => `user${index}@example.com`)
	const avatars = avatarsFor(names)
	const avatarBackgrounds = new Set(avatars.map((avatar) => hexOf(avatar.style.backgroundColor)))

	expect(avatars).toHaveLength(names.length)
	expect([...avatarBackgrounds].sort()).toEqual(backgrounds().sort())
})

test('keeps every colour of the palette at 4.5 to 1 or more against its letter', () => {
	for (const { background, letter } of AVATAR_COLORS) {
		const tooLight = `${background} is too light for its ${letter} letter`

		expect(contrastRatio(letter, background), tooLight).toBeGreaterThanOrEqual(4.5)
	}
})

test('opens the palette with the blue, raspberry and purple the WordPress subscriber avatars paint', () => {
	expect(backgrounds().slice(0, 3)).toEqual(['#3b59e4', '#c6396e', '#964c9a'])
})

test('keeps the palette small', () => {
	expect(AVATAR_COLORS.length).toBe(6)
	expect(new Set(backgrounds()).size).toBe(AVATAR_COLORS.length)
})

test('keeps the size of the stylesheet when no size is given', () => {
	const avatar = avatarFor('Maria Perez')

	expect(avatar.style.inlineSize).toBe('')
	expect(avatar.style.blockSize).toBe('')
	expect(avatar.style.fontSize).toBe('')
})

test('draws the circle at the size it is given, as the 16px avatar before an author name', () => {
	const { container } = renderAdmin(<InitialsAvatar name="Maria Perez" size={16} />)
	const avatar = container.querySelector('.godmin-avatar') as HTMLElement

	expect(avatar.style.inlineSize).toBe('16px')
	expect(avatar.style.blockSize).toBe('16px')
})

test('scales the letter with the circle, as the default draws a 12px letter in 32px', () => {
	const { container } = renderAdmin(<InitialsAvatar name="Maria Perez" size={24} />)

	expect((container.querySelector('.godmin-avatar') as HTMLElement).style.fontSize).toBe('9px')
})

test('offers the avatar from the package entry', () => {
	expect(entry.InitialsAvatar).toBe(InitialsAvatar)
})

test('shows the picture it is given in the round box, as decorative as the letter', () => {
	const { container } = renderAdmin(<InitialsAvatar name="Maria Perez" src={AVATAR_URL} />)
	const avatar = container.querySelector('.godmin-avatar') as HTMLElement
	const image = avatar.querySelector('img') as HTMLImageElement

	expect(image.getAttribute('src')).toBe(AVATAR_URL)
	expect(image.getAttribute('alt')).toBe('')
	expect(avatar.getAttribute('aria-hidden')).toBe('true')
	expect(avatar.textContent).toBe('')
	expect(avatar.style.backgroundColor).toBe('')
})

test('draws the picture at the size it is given', () => {
	const { container } = renderAdmin(<InitialsAvatar name="Maria Perez" src={AVATAR_URL} size={16} />)
	const avatar = container.querySelector('.godmin-avatar') as HTMLElement

	expect(avatar.style.inlineSize).toBe('16px')
	expect(avatar.style.blockSize).toBe('16px')
})

test('draws the letter for an empty picture address', () => {
	const { container } = renderAdmin(<InitialsAvatar name="Maria Perez" src="" />)
	const avatar = container.querySelector('.godmin-avatar') as HTMLElement

	expect(avatar.querySelector('img')).toBeNull()
	expect(avatar.textContent).toBe('M')
})

test('draws the letter in its colours when the picture fails to load', () => {
	const { container } = renderAdmin(<InitialsAvatar name="Maria Perez" src={AVATAR_URL} />)
	fireEvent.error(container.querySelector('.godmin-avatar img') as HTMLImageElement)
	const avatar = container.querySelector('.godmin-avatar') as HTMLElement

	expect(avatar.querySelector('img')).toBeNull()
	expect(avatar.textContent).toBe('M')
	expect(hexOf(avatar.style.backgroundColor)).toBe('#c6396e')
})

test('tries a new picture address after one failed', () => {
	const { container, rerender } = renderAdmin(<InitialsAvatar name="Maria Perez" src={AVATAR_URL} />)
	fireEvent.error(container.querySelector('.godmin-avatar img') as HTMLImageElement)
	rerender(<InitialsAvatar name="Maria Perez" src={OTHER_AVATAR_URL} />)

	expect(container.querySelector('.godmin-avatar img')?.getAttribute('src')).toBe(OTHER_AVATAR_URL)
})

test('tries a picture again when its address comes back after another one', () => {
	const { container, rerender } = renderAdmin(<InitialsAvatar name="Maria Perez" src={AVATAR_URL} />)
	fireEvent.error(container.querySelector('.godmin-avatar img') as HTMLImageElement)
	rerender(<InitialsAvatar name="Maria Perez" src={OTHER_AVATAR_URL} />)
	rerender(<InitialsAvatar name="Maria Perez" src={AVATAR_URL} />)

	expect(container.querySelector('.godmin-avatar img')?.getAttribute('src')).toBe(AVATAR_URL)
})

test('picks the colour and the letter without the browser locale, as the server does', () => {
	vi.spyOn(String.prototype, 'toLocaleLowerCase').mockImplementation(function (this: string) {
		return this.replaceAll('I', 'ı').toLowerCase()
	})
	vi.spyOn(String.prototype, 'toLocaleUpperCase').mockImplementation(function (this: string) {
		return this.replaceAll('i', 'İ').toUpperCase()
	})

	expect(hexOf(avatarFor('Ines').style.backgroundColor)).toBe('#50575e')
	expect(avatarFor('ines').textContent).toBe('I')
})
