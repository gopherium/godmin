// SPDX-License-Identifier: Apache-2.0

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'

/** Finds a file of an installed package. */
const packageFile = createRequire(import.meta.url).resolve

/** The stylesheet godmin ships. */
export const base = readFileSync(resolve(import.meta.dirname, '../src/base.css'), 'utf8')

/** The selector godmin paints the backdrop of its phone drawer with: the layer just before the drawer's viewport. */
export const DRAWER_BACKDROP = "[role='presentation']:has(+ * > .godmin-layout__drawer)"

/** The design tokens the stylesheet imports. */
const tokens = readFileSync(packageFile('@wordpress/theme/design-tokens.css'), 'utf8')

/** The stylesheet the WordPress modal draws with. */
export const components = readFileSync(packageFile('@wordpress/components/build-style/style.css'), 'utf8')

/** Returns the path of a file inside an installed scoped package, such as `@wordpress/ui/build-module/index.mjs`. */
function installedPath(file: string): string {
	const [scope, name, ...path] = file.split('/')
	return join(dirname(packageFile(`${scope}/${name}/package.json`)), ...path)
}

/** Returns the text of a file inside an installed scoped package, such as `@wordpress/ui/build-module/index.mjs`. */
export function installedFile(file: string): string {
	return readFileSync(installedPath(file), 'utf8')
}

/** The import line of a style module, such as `import styles from "./style.module.scss.mjs"`, its path captured. */
const STYLE_IMPORT = /^import \w+ from "(\.[^"]+\.module\.s?css\.mjs)";$/gm

/** Returns the text of an installed module followed by the text of each style module it imports. */
export function installedModuleWithStyles(file: string): string {
	const modulePath = installedPath(file)
	const moduleText = readFileSync(modulePath, 'utf8')
	const styleTexts = [...moduleText.matchAll(STYLE_IMPORT)].map(([, stylePath]) =>
		readFileSync(resolve(dirname(modulePath), stylePath), 'utf8'),
	)
	return [moduleText, ...styleTexts].join('\n')
}

/** The @wordpress/ui drawer popup module and the stylesheets it imports, the backdrop rule among them. */
export const drawerPopupWithStyles = installedModuleWithStyles('@wordpress/ui/build-module/drawer/popup.mjs')

/** The stylesheet DataViews draws its lists with. */
export const dataviews = installedFile('@wordpress/dataviews/build-style/style.css')

/**
 * Returns the pixels one design token holds.
 * @param name - The custom property name of the token.
 * @returns The token in pixels.
 */
function tokenPixels(name: string): number {
	const found = new RegExp(`${name}:\\s*(\\d+)px;`).exec(tokens)
	if (found === null) {
		throw new Error(`the design tokens hold no ${name} in pixels`)
	}
	return Number(found[1])
}

/**
 * Returns the pixels a gap comes to, one token or a sum of tokens.
 * @param value - The gap value, such as `calc(var(--a) + var(--b))`.
 * @returns The gap in pixels.
 */
function pixelsOf(value: string): number {
	const terms = value.replace(/^calc\((.*)\)$/, '$1').split(' + ')
	return terms.reduce((sum, term) => sum + tokenPixels(/^var\((--[\w-]+)\)$/.exec(term.trim())?.[1] ?? term), 0)
}

/**
 * Returns the value the rule starting at an index of the stylesheet gives a property.
 * @param at - The index the rule starts at.
 * @param property - The property, such as gap.
 * @returns The value as written, none when the rule does not set it.
 */
function valueAt(at: number, property: string): string | undefined {
	return new RegExp(`(?:^|\\s)${property}:\\s*([^;]+);`).exec(base.slice(at, base.indexOf('}', at)))?.[1]
}

/**
 * Returns the value the stylesheet gives an element for a property, from the last of its class rules that sets it.
 * @param element - The element whose classes the stylesheet styles.
 * @param property - The property, such as gap.
 * @returns The value as written, none when no rule of its classes sets it.
 */
export function declaredValue(element: Element, property: string): string | undefined {
	const values = [...element.classList]
		.map((name) => base.indexOf(`.${name} {`))
		.filter((at) => at > -1)
		.sort((one, other) => one - other)
		.flatMap((at) => valueAt(at, property) ?? [])
	return values.at(-1)
}

/**
 * Returns the value the rule a selector opens gives a property.
 * @param selector - The exact selector the rule starts with.
 * @param property - The property, such as display.
 * @returns The value as written, none when the stylesheet has no such rule or the rule does not set it.
 */
export function ruleValue(selector: string, property: string): string | undefined {
	const at = base.indexOf(`${selector} {`)
	return at === -1 ? undefined : valueAt(at, property)
}

/**
 * Returns the space in pixels the stylesheet leaves between the children of an element, from the last of its rules.
 * @param element - The element whose classes the stylesheet styles.
 * @returns The gap in pixels.
 */
export function gapInPixels(element: Element): number {
	const gap = declaredValue(element, 'gap')
	if (gap === undefined) {
		throw new Error(`no rule of ${element.className} sets a gap`)
	}
	return pixelsOf(gap)
}
