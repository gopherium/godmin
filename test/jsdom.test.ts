// SPDX-License-Identifier: Apache-2.0

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

import { expect, test } from 'vitest'

import manifest from '../package.json'

/** Returns the version of the jsdom the unit tests run on, read from its installed manifest. */
function installedJsdomVersion(): string {
	const manifestPath = createRequire(import.meta.url).resolve('jsdom/package.json')
	return (JSON.parse(readFileSync(manifestPath, 'utf8')) as { version: string }).version
}

test('runs the unit tests on jsdom 31, whose window brings its own media query API', () => {
	expect(manifest.devDependencies.jsdom).toBe('^31.3.0')
	expect(installedJsdomVersion()).toMatch(/^31\./)
	expect(typeof window.matchMedia).toBe('function')
})
