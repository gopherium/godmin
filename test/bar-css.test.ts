// SPDX-License-Identifier: Apache-2.0

import { expect, test } from 'vitest'

import { blockOf, blocksOf, ruleOf } from './css-rules.js'
import { base, installedModuleWithStyles } from './styles.js'

/** The WPDS tooltip popup module and the stylesheets it imports. */
const tooltipPopupWithStyles = installedModuleWithStyles('@wordpress/ui/build-module/tooltip/popup.mjs')

/** The canvas of a frame with a bar, weighed as the canvas class alone so the small window rules still win. */
const BAR_CANVAS = ':where(.godmin-layout--bar) .godmin-layout__canvas'

/** The canvas of a frame with a bar and no sidebar beside the canvas. */
const BAR_CANVAS_WITHOUT_SIDEBAR =
	':where(.godmin-layout--bar:not(:has(> .godmin-layout__sidebar))) .godmin-layout__canvas'

/** The rules of the stylesheet below 782px, where the bar takes its phone shape. */
const smallViewportRules = () => blockOf('@media (max-width: 781px)')

test('names the bar height on the root, 64px as the new admin draws its bar from 782px', () => {
	expect(ruleOf(':root')).toMatch(/--godmin-bar-height:\s*64px;/)
})

test('names the bar height 46px on the root below 782px, as WordPress draws its phone admin bar', () => {
	expect(ruleOf(':root', smallViewportRules())).toMatch(/--godmin-bar-height:\s*46px;/)
})

test('lays a frame with a bar out as a grid, the bar row over a row that holds the canvas alone', () => {
	const frame = ruleOf('.godmin-layout--bar')

	expect(frame).toMatch(/display:\s*grid;/)
	expect(frame).toMatch(/grid-template-rows:\s*var\(--godmin-bar-height\) minmax\(0, 1fr\);/)
	expect(frame).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\);/)
})

test('gives the sidebar a column of its own width beside the canvas, under the bar', () => {
	const sidebar = ruleOf('.godmin-layout--bar > .godmin-layout__sidebar')

	expect(ruleOf('.godmin-layout--bar:has(> .godmin-layout__sidebar)')).toMatch(
		/grid-template-columns:\s*var\(--godmin-nav-sidebar-width\) minmax\(0, 1fr\);/,
	)
	expect(sidebar).toMatch(/grid-row:\s*2;/)
	expect(sidebar).toMatch(/grid-column:\s*1;/)
	expect(sidebar).toMatch(/min-block-size:\s*0;/)
})

test('draws the bar as a row across the whole frame, its items centred and 4px apart, with no padding', () => {
	const bar = ruleOf('.godmin-bar')

	expect(bar).toMatch(/grid-row:\s*1;/)
	expect(bar).toMatch(/grid-column:\s*1 \/ -1;/)
	expect(bar).toMatch(/display:\s*flex;/)
	expect(bar).toMatch(/align-items:\s*center;/)
	expect(bar).toMatch(/(?:^|\s)gap:\s*var\(--wpds-dimension-gap-xs\);/)
	expect(bar).toMatch(/min-width:\s*0;/)
	expect(bar).not.toMatch(/padding/)
})

test('lets the frame surface show through the bar, with no fill, shadow, line or stacking of its own', () => {
	const bar = ruleOf('.godmin-bar')

	expect(bar).toMatch(/position:\s*relative;/)
	expect(bar).toMatch(/(?:^|\s)color:\s*var\(--wpds-color-foreground-content-neutral\);/)
	expect(bar).not.toMatch(/background|box-shadow|border|z-index/)
})

test('holds the start of the bar in a square as tall as the bar from 782px, its content centred', () => {
	const start = ruleOf('.godmin-bar__start')

	expect(start).toMatch(/display:\s*flex;/)
	expect(start).toMatch(/(?:^|\s)flex:\s*none;/)
	expect(start).toMatch(/align-items:\s*center;/)
	expect(start).toMatch(/justify-content:\s*center;/)
	expect(start).toMatch(/inline-size:\s*var\(--godmin-bar-height\);/)
	expect(start).toMatch(/block-size:\s*var\(--godmin-bar-height\);/)
})

test('lets the start of the bar hug Menu below 782px, so Menu fills its slot at the start edge', () => {
	const start = ruleOf('.godmin-bar__start', smallViewportRules())

	expect(start).toMatch(/inline-size:\s*auto;/)
	expect(start).not.toMatch(/block-size/)
})

test('lets the middle of the bar take the free room, so the end of the bar sits at the end edge', () => {
	const middle = ruleOf('.godmin-bar__middle')

	expect(middle).toMatch(/(?:^|\s)flex:\s*1;/)
	expect(middle).toMatch(/min-width:\s*0;/)
})

test('spaces the end of the bar 4px apart, 12px in from what comes before it', () => {
	const end = ruleOf('.godmin-bar__end')

	expect(end).toMatch(/display:\s*flex;/)
	expect(end).toMatch(/(?:^|\s)flex:\s*none;/)
	expect(end).toMatch(/align-items:\s*center;/)
	expect(end).toMatch(/(?:^|\s)gap:\s*var\(--wpds-dimension-gap-xs\);/)
	expect(end).toMatch(/padding-inline-start:\s*var\(--wpds-dimension-padding-md\);/)
})

test('groups the places 4px apart, 12px in from each side and 8px after what comes before them', () => {
	const group = ruleOf('.godmin-bar__global')

	expect(group).toMatch(/display:\s*flex;/)
	expect(group).toMatch(/(?:^|\s)flex:\s*none;/)
	expect(group).toMatch(/align-items:\s*center;/)
	expect(group).toMatch(/(?:^|\s)gap:\s*var\(--wpds-dimension-gap-xs\);/)
	expect(group).toMatch(/padding-inline:\s*var\(--wpds-dimension-padding-md\);/)
	expect(group).toMatch(
		/margin-inline-start:\s*calc\(var\(--wpds-dimension-padding-md\) - var\(--wpds-dimension-gap-xs\)\);/,
	)
	expect(base).not.toContain('.godmin-bar__global::after')
})

test('sets the places in flush slots below 782px, with no gap and no end padding, Account at the end edge', () => {
	const group = ruleOf('.godmin-bar__global', smallViewportRules())

	expect(group).toMatch(/(?:^|\s)gap:\s*0;/)
	expect(group).toMatch(/padding-inline:\s*0;/)
})

test('squares every place as the WPDS icon button squares itself, its glyph 1px into the border', () => {
	const button = ruleOf('.godmin-bar__button')

	expect(button).toMatch(/--wp-ui-button-aspect-ratio:\s*1;/)
	expect(button).toMatch(/--wp-ui-button-padding-inline:\s*0px;/)
	expect(button).toMatch(/--wp-ui-button-min-width:\s*unset;/)
	expect(button).toMatch(/(?:^|\s)flex:\s*none;/)
	expect(ruleOf('.godmin-bar__button > svg')).toMatch(/(?:^|\s)margin:\s*-1px;/)
})

test('fits every place below 782px to the 52 by 46 slot of Menu, square cornered and ringed inside it', () => {
	const smallViewportButtonRule = ruleOf('.godmin-bar__button', smallViewportRules())

	expect(smallViewportButtonRule).toMatch(/--wp-ui-button-aspect-ratio:\s*auto;/)
	expect(smallViewportButtonRule).toMatch(/--wp-ui-button-padding-block:\s*0px;/)
	expect(smallViewportButtonRule).toMatch(/(?:^|\s)inline-size:\s*52px;/)
	expect(smallViewportButtonRule).toMatch(/(?:^|\s)block-size:\s*46px;/)
	expect(smallViewportButtonRule).toMatch(/border-radius:\s*0;/)
	expect(smallViewportButtonRule).toMatch(/outline-offset:\s*calc\(-1 \* var\(--wpds-border-width-focus\)\);/)
})

test('leaves the colours of every place to the WPDS minimal neutral button, with no state rule of its own', () => {
	expect(ruleOf('.godmin-bar__button')).not.toMatch(/(?:^|\s)(?:color|background|border|outline)[\w-]*:/)
	expect(ruleOf('.godmin-bar__button', smallViewportRules())).not.toMatch(
		/(?:^|\s)(?:color|background|border|cursor|display|outline):/,
	)
	expect(base).not.toMatch(/\.godmin-bar__button:/)
})

test('draws the panel of the bell 280px wide, its title 4px over the line under it', () => {
	expect(ruleOf('.godmin-bar__notifications')).toMatch(/inline-size:\s*280px;/)
	expect(ruleOf('.godmin-bar__notifications-title')).toMatch(
		/margin-block-end:\s*var\(--wpds-dimension-gap-xs\);/,
	)
})

test('stacks the canvas over the sidebar under a bar, so the canvas covers the sidebar where they meet', () => {
	const canvas = ruleOf(BAR_CANVAS)

	expect(ruleOf('.godmin-layout--bar > .godmin-layout__sidebar')).toMatch(/z-index:\s*0;/)
	expect(canvas).toMatch(/position:\s*relative;/)
	expect(canvas).toMatch(/z-index:\s*1;/)
})

test('lifts the tooltips of the frame over the canvas, through the property the installed WPDS tooltip reads', () => {
	expect(ruleOf('.godmin-layout')).toMatch(/--wp-ui-tooltip-z-index:\s*2;/)
	expect(tooltipPopupWithStyles).toMatch(/z-index:var\(--wp-ui-tooltip-z-index,/)
})

test('maps the bar tooltips from the two tokens the installed WPDS tooltip still paints with', () => {
	expect(tooltipPopupWithStyles).toMatch(/background-color:var\(--wpds-color-background-surface-neutral-strong,/)
	expect(tooltipPopupWithStyles).toMatch(/(?:^|[;{])color:var\(--wpds-color-foreground-content-neutral,/)
})

test('sets the canvas flush under the bar and beside the sidebar, 8px from the window end and bottom', () => {
	const canvas = ruleOf(BAR_CANVAS)

	expect(canvas).toMatch(/grid-row:\s*2;/)
	expect(canvas).toMatch(/grid-column:\s*-2 \/ -1;/)
	expect(canvas).toMatch(/margin-block:\s*0 8px;/)
	expect(canvas).toMatch(/margin-inline:\s*0 8px;/)
})

test('keeps the canvas 8px from the start edge too in a frame with a bar and no sidebar', () => {
	expect(ruleOf(BAR_CANVAS_WITHOUT_SIDEBAR)).toMatch(/margin-inline-start:\s*8px;/)
})

/** The canvas of a frame whose sidebar a Menu press is hiding or showing. */
const MOVING_CANVAS = ':where(.godmin-layout--menu-moving) .godmin-layout__canvas'

/** The sidebar under a bar once a reader hid it with Menu. */
const HIDDEN_SIDEBAR = '.godmin-layout--bar > .godmin-layout__sidebar--hidden'

/** The motion rules of the stylesheet, which reduced motion leaves out. */
const motionRules = () => blocksOf('@media not (prefers-reduced-motion)').join('\n')

test('hides the sidebar under a bar out of sight, faded and 24px toward the start edge', () => {
	const hiddenSidebarRule = ruleOf(HIDDEN_SIDEBAR)

	expect(hiddenSidebarRule).toMatch(/visibility:\s*hidden;/)
	expect(hiddenSidebarRule).toMatch(/(?:^|\s)opacity:\s*0;/)
	expect(hiddenSidebarRule).toMatch(/transform:\s*translateX\(-24px\);/)
	expect(ruleOf(`${HIDDEN_SIDEBAR}:dir(rtl)`)).toMatch(/transform:\s*translateX\(24px\);/)
})

test('moves the sidebar back in 200ms on the balanced curve, shown and opaque at once', () => {
	const sidebar = ruleOf('.godmin-layout--menu-moving > .godmin-layout__sidebar', motionRules())

	expect(sidebar).toMatch(/transition-property:\s*transform, visibility, opacity;/)
	expect(sidebar).toMatch(/transition-duration:\s*var\(--wpds-motion-duration-md\), 0s, 0s;/)
	expect(sidebar).toMatch(/transition-timing-function:\s*var\(--wpds-motion-easing-balanced\);/)
})

test('moves and fades the sidebar out over 200ms as it hides, then hides it once the fade ends', () => {
	const hiddenSidebarRule = ruleOf('.godmin-layout--menu-moving > .godmin-layout__sidebar--hidden', motionRules())

	expect(hiddenSidebarRule).toMatch(
		/transition-duration:\s*var\(--wpds-motion-duration-md\), 0s, var\(--wpds-motion-duration-md\);/,
	)
	expect(hiddenSidebarRule).toMatch(/transition-delay:\s*0s, var\(--wpds-motion-duration-md\), 0s;/)
	expect(hiddenSidebarRule).toMatch(
		/transition-timing-function:\s*var\(--wpds-motion-easing-balanced\), linear, cubic-bezier\(0\.55, 0, 1, 0\.45\);/,
	)
})

test('slides the canvas over a hidden sidebar to 8px from the window start, in 200ms on the balanced curve', () => {
	expect(ruleOf('.godmin-layout--bar.godmin-layout--menu-hidden .godmin-layout__canvas')).toMatch(
		/margin-inline-start:\s*calc\(8px - var\(--godmin-nav-sidebar-width\)\);/,
	)
	expect(ruleOf(MOVING_CANVAS, motionRules())).toMatch(
		/transition:\s*margin-inline-start var\(--wpds-motion-duration-md\) var\(--wpds-motion-easing-balanced\);/,
	)
})

test('moves the sidebar and the canvas only while a Menu press moves them, never as the frame draws or folds', () => {
	const motion = motionRules()

	for (const selector of ['.godmin-layout--bar > .godmin-layout__sidebar', HIDDEN_SIDEBAR, BAR_CANVAS]) {
		expect(motion, selector).not.toContain(`${selector} {`)
	}
	expect(motion).not.toContain('.godmin-layout--bar:has(> .godmin-layout__sidebar)')
})

test('moves nothing under the bar outside the motion rules, so reduced motion hides and shows at once', () => {
	for (const selector of ['.godmin-layout--bar > .godmin-layout__sidebar', HIDDEN_SIDEBAR, BAR_CANVAS]) {
		expect(ruleOf(selector), selector).not.toMatch(/transition/)
	}
})

test('leaves the small window rule that sets the canvas against the screen edges below 782px', () => {
	expect(blockOf('@media (max-width: 781px)')).toMatch(/\.godmin-layout__canvas \{\s*margin:\s*0;/)
})
