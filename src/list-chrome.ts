// SPDX-License-Identifier: Apache-2.0

/** A compiled catalogue as the i18n runtime reads it, the metadata entry first. */
export type ListChromeCatalog = Record<string, string[] | Record<string, string>>

/** The text domain the list chrome, list dates, settings form controls and godmin's own words read from. */
export const LIST_CHROME_DOMAIN = 'default'

/** The loader of each list chrome, list dates and settings form catalogue this package ships, by language. */
const CATALOG_LOADERS: Record<string, () => Promise<{ default: ListChromeCatalog }>> = {
	'es-ES': () => import('./list-chrome/es-ES.js'),
	'fr-FR': () => import('./list-chrome/fr-FR.js'),
}

/**
 * Returns the list chrome, list dates and settings form catalogue this package ships for a language.
 * @param locale - The language the reader settled on.
 * @returns The catalogue, or nothing when the package ships none for it.
 */
export async function listChromeCatalogFor(locale: string): Promise<ListChromeCatalog | undefined> {
	return Object.hasOwn(CATALOG_LOADERS, locale) ? (await CATALOG_LOADERS[locale]()).default : undefined
}
