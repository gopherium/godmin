// SPDX-License-Identifier: Apache-2.0

import { expect, test } from 'vitest'

import { SHEET_BREAKPOINT } from '../src/breakpoints.js'
import { blockOf, ruleOf } from './css-rules.js'
import { base, components } from './styles.js'

test('centres the toasts on the whole window, the sidebar included, as the WordPress new admin does', () => {
	const css = base.replace(/\/\*[\s\S]*?\*\//g, '')
	const selectors = [...css.matchAll(/([^{};]*)\{/g)]
		.map((found) => found[1])
		.filter((prelude) => /\.godmin-toasts(?![\w-])/.test(prelude))
		.flatMap((prelude) => prelude.split(',').map((selector) => selector.trim()))
	const across = ruleOf('.godmin-toasts')
		.split(';')
		.map((declaration) => declaration.trim())
		.filter((declaration) => /^(?:inset|left|right|margin|padding|translate|transform)\b/.test(declaration))

	expect(selectors, 'no rule moves the region beside the sidebar').toEqual(['.godmin-toasts', '.godmin-toasts:focus'])
	expect(across, 'the region moves no toast off the window centre').toEqual(['inset-inline: 0', 'padding-inline: 16px'])
})

test('spans the toast region across the window, so each toast sizes to its own message', () => {
	const region = ruleOf('.godmin-toasts')

	expect(region).toMatch(/position:\s*fixed/)
	expect(region).toMatch(/inset-inline:\s*0/)
	expect(region, 'a fixed width stops a toast growing with its message').not.toMatch(/(?:^|[^-])width:/m)
})

test('stacks the toasts in a column at the bottom, the medium size token up', () => {
	const region = ruleOf('.godmin-toasts')

	expect(region).toMatch(/bottom:\s*var\(--wpds-dimension-size-md\)/)
	expect(region).toMatch(/display:\s*flex/)
	expect(region).toMatch(/flex-direction:\s*column/)
})

test('keeps a 16px gutter between a toast and the window edge', () => {
	const region = ruleOf('.godmin-toasts')

	expect(region).toMatch(/padding-inline:\s*16px/)
	expect(region).toMatch(/box-sizing:\s*border-box/)
})

test('lets clicks through the toast region but not through a toast', () => {
	expect(ruleOf('.godmin-toasts')).toMatch(/pointer-events:\s*none/)
	expect(ruleOf('.godmin-toast')).toMatch(/pointer-events:\s*auto/)
})

/** Returns the design tokens the last declaration of a property in a rule names, those of its fallbacks included. */
function tokensOf(rule: string, property: string): string[] {
	const declarations = [...rule.matchAll(new RegExp(String.raw`(?:^|[\s;])${property}:([^;]*);`, 'g'))]
	return declarations.at(-1)?.[1].match(/--wpds-[\w-]+/g) ?? []
}

test.each(['background', 'border', 'border-radius', 'box-shadow', 'color', 'font-family', 'font-size'])(
	'paints the %s of a toast with the tokens the installed snackbar names',
	(property) => {
		const snackbarTokens = tokensOf(ruleOf('.components-snackbar', components), property)

		expect(snackbarTokens.length, `the snackbar names no token for its ${property}`).toBeGreaterThan(0)
		expect(tokensOf(ruleOf('.godmin-toast'), property)).toEqual(snackbarTokens)
	},
)

test('draws a toast with nothing blurred behind it, as the installed snackbar does', () => {
	expect(ruleOf('.components-snackbar', components)).not.toMatch(/backdrop-filter/)
	expect(ruleOf('.godmin-toast')).not.toMatch(/backdrop-filter/)
})

test('shapes a toast from the design tokens', () => {
	const toast = ruleOf('.godmin-toast')

	expect(toast).toMatch(/padding:\s*var\(--wpds-dimension-padding-md\) var\(--wpds-dimension-padding-xl\)/)
	expect(toast).toMatch(/border-radius:\s*var\(--wpds-border-radius-md\)/)
	expect(toast).toMatch(/font-family:\s*var\(--wpds-typography-font-family-body\)/)
	expect(toast).toMatch(/font-size:\s*var\(--wpds-typography-font-size-md\)/)
})

test('sets a toast line at 1.4 times its text, so one line in its stroke makes a 44px toast, as the snackbar', () => {
	expect(ruleOf('.godmin-toast')).toMatch(/line-height:\s*1\.4;/)
})

test('sets the action of a toast on the first line of its message, as the snackbar does', () => {
	const toast = ruleOf('.godmin-toast')

	expect(toast).toMatch(/display:\s*flex/)
	expect(toast).toMatch(/align-items:\s*baseline/)
	expect(toast, 'the snackbar spaces its action with a margin').not.toMatch(/(?:^|\s)gap:/)
})

test('shows the pointer over every toast, since a click anywhere clears it, as the snackbar does', () => {
	expect(ruleOf('.godmin-toast')).toMatch(/cursor:\s*var\(--wpds-cursor-control\)/)
	expect(ruleOf('.godmin-toast--plain'), 'a plain toast takes the pointer of every toast').not.toMatch(/cursor:/)
})

test('spreads the parts of a toast wider than its message apart, as the snackbar content does', () => {
	expect(ruleOf('.godmin-toast')).toMatch(/justify-content:\s*space-between/)
	expect(base, 'the snackbar message takes no free room of its own').not.toMatch(/\.godmin-toast__message\s*\{/)
})

test('sets the action 32px after the message, as the snackbar does', () => {
	expect(ruleOf('.godmin-toast__action')).toMatch(/margin-inline-start:\s*var\(--wpds-dimension-gap-2xl\)/)
})

test('draws no close button, as the snackbar draws its cross only on a toast with no timer', () => {
	expect(base).not.toMatch(/godmin-toast__dismiss/)
})

test('caps a toast at the large surface width, padding included', () => {
	const toast = ruleOf('.godmin-toast')

	expect(toast).toMatch(/max-width:\s*var\(--wpds-dimension-surface-width-lg\)/)
	expect(toast).toMatch(/box-sizing:\s*border-box/)
})

test('sizes a toast to its message from 600px up', () => {
	expect(ruleOf('.godmin-toast')).toMatch(/(?:^|[^-])width:\s*fit-content/m)
})

test('lets a long unbroken word wrap inside a toast', () => {
	expect(ruleOf('.godmin-toast')).toMatch(/overflow-wrap:\s*anywhere/)
})

test('widens a toast to the region below the sheet breakpoint, keeping the 560px cap, as the snackbar does', () => {
	const toast = ruleOf('.godmin-toast', blockOf(`@media (max-width: ${SHEET_BREAKPOINT - 1}px)`))

	expect(SHEET_BREAKPOINT).toBe(600)
	expect(toast).toMatch(/(?:^|[^-])width:\s*100%/m)
	expect(toast, 'the snackbar keeps its cap below 600px').not.toMatch(/max-width/)
})

test('leaves the toast width alone between 600px and 640px', () => {
	expect(blockOf('@media (max-width: 639px)')).not.toMatch(/godmin-toast/)
})

test('draws the plain toast button like the rest of the snackbar, its stroke included', () => {
	const plainToastRule = ruleOf('.godmin-toast--plain')

	expect(plainToastRule).toMatch(/margin:\s*0/)
	expect(plainToastRule, 'the plain toast keeps the stroke every toast draws').not.toMatch(/border/)
	expect(plainToastRule).toMatch(/text-align:\s*start/)
})

test('draws the action as a link in the brand colour that keeps its width', () => {
	const action = ruleOf('.godmin-toast__action')

	expect(action).toMatch(/flex:\s*none/)
	expect(action).toMatch(/padding:\s*0/)
	expect(action).toMatch(/border:\s*0/)
	expect(action).toMatch(/background:\s*none/)
	expect(action).toMatch(/(?:^|\s)color:\s*var\(--wpds-color-foreground-interactive-brand\);/)
	expect(action).toMatch(/font:\s*inherit/)
	expect(action).toMatch(/text-decoration:\s*underline/)
	expect(action).toMatch(/cursor:\s*var\(--wpds-cursor-control\)/)
})

test('draws the action in the colour of the installed link button, as the snackbar leaves its action', () => {
	const snackbarAction = ruleOf(
		'.components-snackbar__action.components-button,\n.components-snackbar__action.components-external-link',
		components,
	)
	const linkButtonRule = ruleOf('.components-button.is-link', components)
	const linkColour = /^\.components-button \{[^}]*?--_wp-components-button-foreground:\s*var\((--wpds-[\w-]+)/m.exec(
		components,
	)?.[1]

	expect(linkButtonRule, 'the installed link button takes the button foreground').toMatch(
		/(?:^|\s)color:\s*var\(--_wp-components-button-foreground\);/,
	)
	expect(linkColour, 'the installed button names no link colour').toBeDefined()

	expect(snackbarAction, 'the snackbar gives its action no colour of its own').not.toMatch(/(?:^|\s)color:/)
	expect(tokensOf(ruleOf('.godmin-toast__action'), 'color')).toEqual([linkColour])
})

test('sets the action underline 0.2em below the text at the font thickness, as a WordPress link button does', () => {
	const action = ruleOf('.godmin-toast__action')

	expect(action).toMatch(/text-underline-offset:\s*0\.2em/)
	expect(action).toMatch(/text-decoration-thickness:\s*from-font/)
})

test('sets the action box on a normal line, as tall as the snackbar link button', () => {
	const action = ruleOf('.godmin-toast__action')

	expect(action).toMatch(/line-height:\s*normal/)
	expect(action.indexOf('line-height'), 'the font shorthand resets the line').toBeGreaterThan(action.indexOf('font:'))
})

test('widens the press area of the action past its box with a part that paints nothing', () => {
	const action = ruleOf('.godmin-toast__action')
	const area = ruleOf('.godmin-toast__action::after')

	expect(action).toMatch(/position:\s*relative/)
	expect(area).toMatch(/content:\s*'';/)
	expect(area).toMatch(/position:\s*absolute/)
	expect(area).toMatch(/inset:\s*min\(calc\(-1 \* var\(--wpds-dimension-gap-sm\)\), calc\(50% - 12px\)\);/)
	expect(area, 'the part paints nothing').not.toMatch(/background|border|outline|box-shadow/)
})

test('drops the action underline under the pointer, as the snackbar does', () => {
	expect(ruleOf('.godmin-toast__action:hover')).toMatch(/text-decoration:\s*none/)
})

test('turns the action the pressed colour of the installed button while pressed, as the snackbar leaves it', () => {
	const pressedButtonRule = ruleOf(
		'.components-button:not(:disabled, [aria-disabled=true], .is-pressed):active',
		components,
	)
	const pressedColourTokens = tokensOf(pressedButtonRule, 'color')
	const linkButtonRules = [...components.matchAll(/^\.components-button(?:\.is-link)? \{([^}]*)\}/gm)].map(
		(found) => found[1],
	)

	expect(pressedColourTokens, 'the installed button names no pressed colour').toHaveLength(1)
	expect(linkButtonRules.length, 'the installed sheet has no button rule').toBeGreaterThan(0)
	expect(
		linkButtonRules.filter((rule) => rule.includes('--_wp-components-button-foreground-on-active:')),
		'the link button sets its own pressed colour',
	).toEqual([])
	expect(tokensOf(ruleOf('.godmin-toast__action:active'), 'color')).toEqual(pressedColourTokens)
})

test('rings a focused plain toast inside its stroke, as the installed snackbar rings itself', () => {
	const snackbarRing = ruleOf('.components-snackbar:focus', components)
	const ring = ruleOf('.godmin-toast--plain:focus-visible')

	expect(ring).toMatch(/outline:\s*var\(--wpds-border-width-focus\) solid var\(--wpds-color-stroke-focus\);/)
	expect(tokensOf(ring, 'outline')).toEqual(tokensOf(snackbarRing, 'outline'))
	expect(ring).toMatch(
		/outline-offset:\s*calc\(-1 \* \(var\(--wpds-border-width-xs\) \+ 2 \* var\(--wpds-border-width-focus\)\)\);/,
	)
	expect(tokensOf(ring, 'outline-offset')).toEqual(tokensOf(snackbarRing, 'outline-offset'))
	expect(ring, 'the ring leaves the shadow of the toast alone').not.toMatch(/box-shadow/)
})

test('rings a focused action with the design system ring, as the installed link button of the snackbar does', () => {
	const buttonRing = ruleOf('.components-button:focus:not(:active)', components)
	const linkRing = ruleOf('.components-button.is-link:focus:not(:active)', components)
	const ring = ruleOf('.godmin-toast__action:focus-visible')

	expect(ring).toMatch(/outline:\s*var\(--wpds-border-width-focus\) solid var\(--wpds-color-stroke-focus\);/)
	expect(tokensOf(ring, 'outline')).toEqual(tokensOf(buttonRing, 'outline'))
	expect(ring).toMatch(/outline-offset:\s*var\(--wpds-border-width-focus\);/)
	expect(ring).toMatch(/border-radius:\s*var\(--wpds-border-radius-sm\)/)
	expect(tokensOf(ring, 'border-radius')).toEqual(tokensOf(linkRing, 'border-radius'))
	expect(ring).toMatch(/text-decoration:\s*none/)
	expect(ring, 'the snackbar dropped its dotted outline').not.toMatch(/dotted/)
})

test('draws no ring on the toast region, which takes focus only from a leaving or clicked toast', () => {
	expect(ruleOf('.godmin-toasts:focus')).toMatch(/outline:\s*none/)
})
