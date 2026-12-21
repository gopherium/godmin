// SPDX-License-Identifier: Apache-2.0

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

import stylelint from 'stylelint'
import { expect, test } from 'vitest'

import manifest from '../package.json'
import config from '../src/stylelint'

/** What the tests read of an installed package manifest. */
interface InstalledManifest {
	/** The installed version. */
	version: string
	/** The peer ranges the package asks for. */
	peerDependencies?: Record<string, string>
}

/** Returns the version and the peer ranges of an installed package, read from its manifest. */
function installedManifest(name: string): InstalledManifest {
	const manifestPath = createRequire(import.meta.url).resolve(`${name}/package.json`)
	return JSON.parse(readFileSync(manifestPath, 'utf8')) as InstalledManifest
}

/**
 * Returns the rule warnings stylelint reports for the given stylesheet.
 * @param css - The stylesheet source to lint.
 * @returns The rule names that produced a warning.
 */
async function lint(css: string): Promise<string[]> {
	const result = await stylelint.lint({ code: css, config, configBasedir: resolve('.') })
	return result.results.flatMap((one) => one.warnings.map((warning) => warning.rule))
}

test('loads every design system rule from the build tools package', () => {
	expect(config.plugins).toEqual([
		'@wordpress/theme-build-tools/stylelint-plugins/no-unknown-ds-tokens',
		'@wordpress/theme-build-tools/stylelint-plugins/no-setting-wpds-custom-properties',
		'@wordpress/theme-build-tools/stylelint-plugins/no-token-fallback-values',
	])
})

test('turns on every design system rule the build tools package ships', () => {
	expect(Object.keys(config.rules)).toEqual([
		'plugin-wpds/no-unknown-ds-tokens',
		'plugin-wpds/no-setting-wpds-custom-properties',
		'plugin-wpds/no-token-fallback-values',
	])
})

test('accepts a stylesheet reading a real design token', async () => {
	expect(await lint('a { color: var(--wpds-color-foreground-content-neutral); }')).toEqual([])
})

test('rejects a design token the theme does not declare', async () => {
	const warnings = await lint('a { color: var(--wpds-color-foreground-nonsense); }')

	expect(warnings).toContain('plugin-wpds/no-unknown-ds-tokens')
})

test('rejects an application redefining a design system custom property', async () => {
	const warnings = await lint(':root { --wpds-color-foreground-content-neutral: red; }')

	expect(warnings).toContain('plugin-wpds/no-setting-wpds-custom-properties')
})

test('rejects a hand written fallback value on a design token', async () => {
	const warnings = await lint('a { color: var(--wpds-color-foreground-content-neutral, #000); }')

	expect(warnings).toContain('plugin-wpds/no-token-fallback-values')
})

test('passes the stylesheet this package ships', async () => {
	const base = readFileSync(resolve('src/base.css'), 'utf8')

	expect(await lint(base)).toEqual([])
})

test('asks for stylelint 16, 17 or 18, the majors the build tools package lints with', () => {
	const buildToolsRange = installedManifest('@wordpress/theme-build-tools').peerDependencies?.stylelint

	expect(manifest.peerDependencies.stylelint).toBe('^16 || ^17 || ^18')
	expect(manifest.peerDependencies.stylelint).toBe(buildToolsRange)
})

test('develops against stylelint 18, the newest major it asks for', () => {
	expect(manifest.devDependencies.stylelint).toBe('^18.2.0')
	expect(installedManifest('stylelint').version).toMatch(/^18\./)
})
