// SPDX-License-Identifier: Apache-2.0

/**
 * The packages that must resolve to a single copy in an application bundle.
 */
export const godminDedupe = [
	'react',
	'react-dom',
	'@wordpress/a11y',
	'@wordpress/compose',
	'@wordpress/date',
	'moment',
	'@wordpress/element',
	'@wordpress/i18n',
	'@wordpress/theme',
	'@wordpress/ui',
	'@gopherium/react-auth',
	'@gopherium/godmin',
]

const NODE_MODULES = '/node_modules/'

/**
 * The package that holds a resolved module, and the folder it is installed in.
 */
interface OwningPackage {
	name: string
	root: string
}

/**
 * Returns the innermost installed package of a resolved module id, when it is one of the given packages.
 * @param id - The resolved module id to inspect.
 * @param packages - The package names to look for.
 * @returns The package name and its folder, or nothing when the innermost package is not given.
 */
function owningPackage(id: string, packages: string[]): OwningPackage | undefined {
	const nodeModulesStart = id.lastIndexOf(NODE_MODULES)
	if (nodeModulesStart === -1) {
		return undefined
	}
	const nameStart = nodeModulesStart + NODE_MODULES.length
	const [scopeOrName, nameInScope] = id.slice(nameStart).split('/')
	const name = scopeOrName.startsWith('@') ? `${scopeOrName}/${nameInScope}` : scopeOrName
	if (!packages.includes(name)) {
		return undefined
	}
	return { name, root: id.slice(0, nameStart + name.length + 1) }
}

/**
 * Returns each watched package that resolved to more than one file tree.
 * @param moduleIds - The resolved module ids in the bundle.
 * @param packages - The package names that must be singletons.
 * @returns A map of package name to the distinct roots it resolved to.
 */
export function duplicateCopies(moduleIds: Iterable<string>, packages: string[]): Map<string, string[]> {
	const rootsByPackage = new Map<string, Set<string>>()
	for (const id of moduleIds) {
		const owner = owningPackage(id, packages)
		if (owner === undefined) {
			continue
		}
		const packageRoots = rootsByPackage.get(owner.name) ?? new Set<string>()
		packageRoots.add(owner.root)
		rootsByPackage.set(owner.name, packageRoots)
	}
	const duplicates = new Map<string, string[]>()
	for (const [name, packageRoots] of rootsByPackage) {
		if (packageRoots.size > 1) {
			duplicates.set(name, [...packageRoots])
		}
	}
	return duplicates
}

const STYLESHEET = /[ \t]*<link[^>]+rel="stylesheet"[^>]*>\n?/g
const MODULE_SCRIPT = /[ \t]*<script[^>]+type="module"[^>]*><\/script>/

/**
 * Returns the page with its stylesheets moved above the first module script.
 * @param html - The built page source.
 * @returns The page source, stylesheets first.
 */
export function hoistStylesheet(html: string): string {
	const sheets = html.match(STYLESHEET)
	const script = html.match(MODULE_SCRIPT)
	if (sheets === null || script === null || script.index === undefined) {
		return html
	}
	if (html.indexOf(sheets[0]) < script.index) {
		return html
	}
	return html.replace(STYLESHEET, '').replace(MODULE_SCRIPT, sheets.join('') + script[0])
}

/**
 * Returns a bundler plugin requesting the stylesheet before the module script.
 * @returns The plugin to add to the bundler configuration.
 */
export function godminStylesheetFirst() {
	return {
		name: 'godmin-stylesheet-first',
		transformIndexHtml: {
			order: 'post' as const,
			handler: hoistStylesheet,
		},
	}
}

/**
 * The subset of the bundler context this plugin reads.
 */
interface BuildContext {
	getModuleIds: () => Iterable<string>
}

/**
 * Returns a bundler plugin failing the build when a singleton package is duplicated.
 * @returns The plugin to add to the bundler configuration.
 */
export function godminSingleCopy() {
	return {
		name: 'godmin-single-copy',
		buildEnd(this: BuildContext) {
			const duplicates = duplicateCopies(this.getModuleIds(), godminDedupe)
			if (duplicates.size === 0) {
				return
			}
			const report = [...duplicates]
				.map(([name, roots]) => `${name} resolved to ${roots.length} copies:\n  ${roots.join('\n  ')}`)
				.join('\n')
			throw new Error(`godmin: these packages must resolve to one copy.\n${report}`)
		},
	}
}
