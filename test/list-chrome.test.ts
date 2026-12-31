// SPDX-License-Identifier: Apache-2.0

import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'

import { expect, test } from 'vitest'

import { DEFAULT_TEXT_DOMAIN, defaultDomainCatalogFor } from '../src/index'
import type { DefaultDomainCatalog } from '../src/index'
import spanish from '../src/list-chrome/es-ES'
import french from '../src/list-chrome/fr-FR'

/** One entry of a PO source. */
interface PoEntry {
	context: string
	msgid: string
	plural?: string
	msgstr: string[]
	fuzzy: boolean
}

/** One catalogue the package ships: its PO header and entries, and the module compiled from them. */
interface ShippedCatalogue {
	locale: string
	header: PoEntry
	messages: PoEntry[]
	module: DefaultDomainCatalog
}

/** One message a build asks gettext for. */
interface Message {
	context: string
	msgid: string
	plural?: string
}

/** The part of the i18n runtime the test drives. */
interface I18n {
	__: (text: string) => string
	_x: (text: string, context: string) => string
	_n: (single: string, plural: string, count: number) => string
}

const require = createRequire(import.meta.url)
const dataviewsManifest = require.resolve('@wordpress/dataviews/package.json')
const besideDataViews = createRequire(dataviewsManifest)
const dataviewsBuild = join(dirname(dataviewsManifest), 'build-module')
const componentsBuild = join(dirname(besideDataViews.resolve('@wordpress/components/package.json')), 'build-module')
const uiBuild = join(dirname(besideDataViews.resolve('@wordpress/ui/package.json')), 'build-module')
const a11yBuild = join(dirname(require.resolve('@wordpress/a11y/package.json')), 'build-module')

const QUOTED = String.raw`"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'`
/** The space before an argument of a gettext call, with any translator comment the build keeps there. */
const SPACE_BEFORE_ARGUMENT = String.raw`\s*(?:\/\*[\s\S]*?\*\/\s*)*`
/** A gettext call with its first quoted argument and any second one. */
const GETTEXT_CALL = new RegExp(
	String.raw`\b(__|_x|_n)\(${SPACE_BEFORE_ARGUMENT}(${QUOTED})(?:\s*,${SPACE_BEFORE_ARGUMENT}(${QUOTED}))?`,
	'g',
)
const FIELD = /^(msgctxt|msgid_plural|msgid|msgstr)(?:\[(\d+)\])? (".*")$/
const MARK = /%(?:\d+\$)?[ds]|<\/?[A-Za-z]+(?: \/)?>/g

/** The WordPress Spanish words of each message the DataViews filters ask for, On read as a date, by lookup key. */
const WORDPRESS_FILTER_WORDS: Record<string, string> = {
	'<Name>%1$s between (inc): </Name><Value>%2$s and %3$s</Value>':
		'<Name>%1$s entre (incl.): </Name><Value>%2$s y %3$s</Value>',
	'<Name>%1$s contains: </Name><Value>%2$s</Value>': '<Name>%1$s contiene: </Name><Value>%2$s</Value>',
	"<Name>%1$s doesn't contain: </Name><Value>%2$s</Value>": '<Name>%1$s no contiene: </Name><Value>%2$s</Value>',
	'<Name>%1$s includes all: </Name><Value>%2$s</Value>': '<Name>%1$s incluye todo: </Name><Value>%2$s</Value>',
	'<Name>%1$s includes: </Name><Value>%2$s</Value>': '<Name>%1$s incluye: </Name><Value>%2$s</Value>',
	'<Name>%1$s is after: </Name><Value>%2$s</Value>': '<Name>%1$s es después de: </Name><Value>%2$s</Value>',
	'<Name>%1$s is before: </Name><Value>%2$s</Value>': '<Name>%1$s es antes de: </Name><Value>%2$s</Value>',
	'<Name>%1$s is greater than or equal to: </Name><Value>%2$s</Value>':
		'<Name>%1$s superior o igual a: </Name><Value>%2$s</Value>',
	'<Name>%1$s is greater than: </Name><Value>%2$s</Value>': '<Name>%1$s mayor que: </Name><Value>%2$s</Value>',
	'<Name>%1$s is in the past: </Name><Value>%2$s</Value>': '<Name>%1$s está en el pasado: </Name><Value>%2$s</Value>',
	'<Name>%1$s is less than or equal to: </Name><Value>%2$s</Value>':
		'<Name>%1$s menor o igual a: </Name><Value>%2$s</Value>',
	'<Name>%1$s is less than: </Name><Value>%2$s</Value>': '<Name>%1$s es menor que: </Name><Value>%2$s</Value>',
	'<Name>%1$s is none of: </Name><Value>%2$s</Value>':
		'<Name>%1$s no es ninguno de los siguientes: </Name><Value>%2$s</Value>',
	'<Name>%1$s is not: </Name><Value>%2$s</Value>': '<Name>%1$s no es: </Name><Value>%2$s</Value>',
	'<Name>%1$s is on or after: </Name><Value>%2$s</Value>': '<Name>%1$s es o es después de: </Name><Value>%2$s</Value>',
	'<Name>%1$s is on or before: </Name><Value>%2$s</Value>': '<Name>%1$s es o es antes de: </Name><Value>%2$s</Value>',
	'<Name>%1$s is over: </Name><Value>%2$s</Value>': '<Name>%1$s ha terminado: </Name><Value>%2$s</Value>',
	'<Name>%1$s is: </Name><Value>%2$s</Value>': '<Name>%1$s es: </Name><Value>%2$s</Value>',
	'<Name>%1$s starts with: </Name><Value>%2$s</Value>': '<Name>%1$s empieza por: </Name><Value>%2$s</Value>',
	'Add filter': 'Añadir filtro',
	After: 'Después',
	'After (inc)': 'Después (incl.)',
	Before: 'Antes',
	'Before (inc)': 'Antes (incl.)',
	'Between (inc)': 'Entre (incl.)',
	Conditions: 'Condiciones',
	Contains: 'Contiene',
	"Doesn't contain": 'No contiene',
	'Filter by: %1$s': 'Filtrar por: %1$s',
	'Greater than': 'Mayor que',
	'Greater than or equal': 'Superior a o igual',
	'In the past': 'En el pasado',
	Includes: 'Incluye',
	'Includes all': 'Incluye todos',
	Is: 'Es',
	'Is none of': 'No es ninguno de',
	'Is not': 'No es',
	'Less than': 'Menor que',
	'Less than or equal': 'Inferior a o igual',
	'List of: %1$s': 'Lista de: %1$s',
	'No elements found': 'No se han encontrado elementos',
	'No results found': 'No se encontraron resultados',
	'Not on': 'No el',
	On: 'El',
	Over: 'Hace más de',
	Remove: 'Eliminar',
	Reset: 'Restablecer',
	Search: 'Buscar',
	'Search items': 'Buscar elementos',
	'Starts with': 'Empieza con',
	'Unknown status for %1$s': 'Estado desconocido para %1$s',
	'verb\u0004Filter': 'Filtrar',
}

/** The WordPress Spanish words of each message the date filter popover asks for, by lookup key. */
const WORDPRESS_DATE_FILTER_WORDS: Record<string, string> = {
	'%1$s, %2$s': '%1$s, %2$s',
	'%s, selected': '%s, seleccionado',
	'Coordinated Universal Time': 'Hora universal coordinada',
	'Date calendar': 'Calendario de fechas',
	'Date range calendar': 'Calendario de rango de fechas',
	'Date time': 'Fecha y hora',
	'Navigation bar': 'Barra de navegación',
	'Next month': 'Mes siguiente',
	'Previous month': 'Mes anterior',
	'Timezone: %s': 'Zona horaria: %s',
	'Today, %s': 'Hoy, %s',
	'Today, %s, selected': 'Hoy, %s, seleccionado',
}

/** The WordPress Spanish words of list chrome messages outside the filters, by lookup key. */
const WORDPRESS_LIST_WORDS: Record<string, string> = {
	'Density option for DataView layout\u0004Balanced': 'Equilibrado',
	'Density option for DataView layout\u0004Comfortable': 'Cómodo',
	'Density option for DataView layout\u0004Compact': 'Compacto',
	'Deselect all': 'Anular selección de todo',
	Layout: 'Estructura',
	'Navigate to item': 'Navegar hasta el elemento',
	'No results': 'No hay resultados',
	'Original aspect ratio': 'Relación de aspecto original',
	'Reset view': 'Restablecer vista',
	'Show less': 'Ver menos',
	'Show more': 'Ver más',
	'View is used as a noun\u0004View options': 'Ver opciones',
	'menu item requiring further input\u0004%s…': '%s…',
}

/** The WordPress Spanish words of each message the list dates ask for, by lookup key. */
const WORDPRESS_DATE_WORDS: Record<string, string> = {
	'F j, Y g:i a': String.raw`j \d\e F \d\e Y H:i`,
	'M j, Y g:i a': 'j M Y H:i',
	AM: 'AM',
	'April abbreviation\u0004Apr': 'Abr',
	April: 'abril',
	'August abbreviation\u0004Aug': 'Ago',
	August: 'agosto',
	'December abbreviation\u0004Dec': 'Dic',
	December: 'diciembre',
	'February abbreviation\u0004Feb': 'Feb',
	February: 'febrero',
	Fri: 'Vie',
	Friday: 'viernes',
	'January abbreviation\u0004Jan': 'Ene',
	January: 'enero',
	'July abbreviation\u0004Jul': 'Jul',
	July: 'julio',
	'June abbreviation\u0004Jun': 'Jun',
	June: 'junio',
	'March abbreviation\u0004Mar': 'Mar',
	March: 'marzo',
	'May abbreviation\u0004May': 'May',
	May: 'mayo',
	Mon: 'Lun',
	Monday: 'lunes',
	'November abbreviation\u0004Nov': 'Nov',
	November: 'noviembre',
	'October abbreviation\u0004Oct': 'Oct',
	October: 'octubre',
	PM: 'PM',
	Sat: 'Sáb',
	Saturday: 'sábado',
	'September abbreviation\u0004Sep': 'Sep',
	September: 'septiembre',
	Sun: 'Dom',
	Sunday: 'domingo',
	Thu: 'Jue',
	Thursday: 'jueves',
	Tue: 'Mar',
	Tuesday: 'martes',
	Wed: 'Mié',
	Wednesday: 'miércoles',
	am: 'am',
	pm: 'pm',
	'start of week\u00041': '1',
}

/** The words of the sidebar parts as the WordPress Spanish and French catalogues give them, by language and key. */
const WORDPRESS_SIDEBAR_WORDS: Record<string, Record<string, string>> = {
	'es-ES': {
		Back: 'Volver',
		'Close navigation panel': 'Cerrar el panel de navegación',
		Content: 'Contenido',
		Design: 'Diseño',
		Menu: 'Menú',
		New: 'Nuevo',
	},
	'fr-FR': {
		Back: 'Retour',
		'Close navigation panel': 'Fermer le panneau de navigation',
		Content: 'Contenu',
		Design: 'Conception',
		Menu: 'Menu',
		New: 'Nouveau',
	},
}

/** The tab title pattern and the not found screen's words as the WordPress Spanish and French catalogues give them. */
const WORDPRESS_FRAME_WORDS: Record<string, Record<string, string>> = {
	'es-ES': {
		'%1$s ‹ %2$s': '%1$s ‹ %2$s',
		'Route not found': 'Ruta no encontrada',
		"The page you're looking for does not exist": 'La página que estás buscando no existe',
	},
	'fr-FR': {
		'%1$s ‹ %2$s': '%1$s ‹ %2$s',
		'Route not found': 'Route introuvable',
		"The page you're looking for does not exist": 'La page que vous recherchez n’existe pas',
	},
}

/** The name of the breadcrumbs as the WordPress Spanish and French catalogues give it, by language. */
const WORDPRESS_BREADCRUMBS_NAMES: Record<string, string> = { 'es-ES': 'Migas de pan', 'fr-FR': 'Fils d’Ariane' }

/** The two time-out messages of a busy dialog as the WordPress Spanish and French catalogues give them. */
const WORDPRESS_TIME_OUT_WORDS: Record<string, Record<string, string>> = {
	'es-ES': {
		'Could not get a valid response from the server.': 'No se pudo obtener una respuesta válida del servidor.',
		'Unable to connect. Please check your Internet connection.':
			'No se puede conectar. Revisa tu conexión a Internet.',
	},
	'fr-FR': {
		'Could not get a valid response from the server.': 'Impossible d’obtenir du serveur une réponse valide.',
		'Unable to connect. Please check your Internet connection.':
			'Impossible de se connecter. Veuillez vérifier votre connexion Internet.',
	},
}

/** The words a WordPress dialog, its buttons and its close icon speak, as the WordPress catalogues give them. */
const WORDPRESS_DIALOG_TRANSLATIONS: Record<string, Record<string, string>> = {
	'es-ES': { Close: 'Cerrar', Loading: 'Cargando', 'Scrollable section': 'Sección con desplazamiento' },
	'fr-FR': { Close: 'Fermer', Loading: 'Chargement', 'Scrollable section': 'Section défilante' },
}

/** The live region heading of godmin's announcements, as the WordPress Spanish and French catalogues give it. */
const WORDPRESS_ANNOUNCER_WORDS: Record<string, Record<string, string>> = {
	'es-ES': { Notifications: 'Avisos' },
	'fr-FR': { Notifications: 'Notifications' },
}

/** The note a WordPress link speaks when it opens a new tab, as the WordPress Spanish and French catalogues give it. */
const WORDPRESS_LINK_WORDS: Record<string, Record<string, string>> = {
	'es-ES': { '(opens in a new tab)': '(abre en una nueva pestaña)' },
	'fr-FR': { '(opens in a new tab)': '(ouvre un nouvel onglet)' },
}

/** The relative time phrases and the date format as the WordPress Spanish and French catalogues give them. */
const WORDPRESS_RELATIVE_TIME_TRANSLATIONS: Record<string, Record<string, string>> = {
	'es-ES': {
		'%d days': '%d días',
		'%d hours': '%d horas',
		'%d minutes': '%d minutos',
		'%d months': '%d meses',
		'%d seconds': '%d segundos',
		'%d years': '%d años',
		'%s ago': 'hace %s',
		'%s from now': '%s desde ahora',
		'F j, Y': String.raw`j \d\e F \d\e Y`,
		'a day': 'un día',
		'a minute': 'un minuto',
		'a month': 'un mes',
		'a second': 'un segundo',
		'a year': 'un año',
		'an hour': 'una hora',
	},
	'fr-FR': {
		'%d days': '%d jours',
		'%d hours': '%d heures',
		'%d minutes': '%d minutes',
		'%d months': '%d mois',
		'%d seconds': '%d secondes',
		'%d years': '%d\u00a0ans',
		'%s ago': 'il y a %s',
		'%s from now': 'Dans %s',
		'F j, Y': 'j F Y',
		'a day': 'un jour',
		'a minute': 'une minute',
		'a month': 'un mois',
		'a second': 'une seconde',
		'a year': 'une année',
		'an hour': 'une heure',
	},
}

/** The name and the two spoken lines of the copy button as the WordPress Spanish and French catalogues give them. */
const WORDPRESS_COPY_TRANSLATIONS: Record<string, Record<string, string>> = {
	'es-ES': {
		'Copied to clipboard': 'Copiado al portapapeles',
		Copy: 'Copiar',
		"Couldn't copy to clipboard.": 'No se ha podido copiar al portapapeles.',
	},
	'fr-FR': {
		'Copied to clipboard': 'Copié dans le presse-papier',
		Copy: 'Copier',
		"Couldn't copy to clipboard.": 'Impossible de copier dans le presse-papier.',
	},
}

/** The tooltip, the link name and the size and type pattern of a file row as the WordPress catalogues give them. */
const WORDPRESS_DOWNLOAD_TRANSLATIONS: Record<string, Record<string, string>> = {
	'es-ES': {
		'%1$s, %2$s': '%1$s, %2$s',
		Download: 'Descargar',
		'Download “%s”': 'Descargar «%s»',
	},
	'fr-FR': {
		'%1$s, %2$s': '%1$s, %2$s',
		Download: 'Télécharger',
		'Download “%s”': 'Télécharger «\u00a0%s\u00a0»',
	},
}

/** The settings form's DataForm control words as the WordPress catalogues give them, each form, by language and key. */
const WORDPRESS_DATAFORM_TRANSLATIONS: Record<string, Record<string, string[]>> = {
	'es-ES': {
		'%1$s (%2$d of %3$d)': ['%1$s (%2$d de %3$d)'],
		'%d result found, use up and down arrow keys to navigate.': [
			'%d resultado encontrado, utiliza las teclas arriba y abajo para navegar.',
			'%d resultados encontrados, utiliza las teclas arriba y abajo para navegar.',
		],
		'Add item': ['Añadir un elemento'],
		'Could not validate elements.': ['No se han podido validar los elementos.'],
		'Every value must be a string.': ['Cada valor debe ser una cadena.'],
		False: ['False'],
		'Hide password': ['Ocultar la contraseña'],
		'Invalid item': ['Elemento no válido'],
		'Item added.': ['Elemento añadido.'],
		'Item removed.': ['Elemento eliminado.'],
		'Item selected.': ['Elemento seleccionado.'],
		'Max.': ['Máx.'],
		'Min.': ['Mín.'],
		'No items found': ['No se han encontrado elementos'],
		'No results.': ['No hay resultados.'],
		'Remove item': ['Eliminar el elemento'],
		Reset: ['Restablecer'],
		'Separate with commas or the Enter key.': ['Separar con comas o la tecla Intro.'],
		'Separate with commas, spaces, or the Enter key.': ['Separar con comas, espacios o la tecla Intro.'],
		'Show password': ['Mostrar la contraseña'],
		'The max. value must be greater than the min. value.': ['El valor máximo debe ser mayor que el valor mínimo.'],
		True: ['True'],
		'Unknown error when running custom validation asynchronously.': [
			'Error desconocido al ejecutar la validación asíncrona.',
		],
		'Unknown error when running custom validation.': ['Error desconocido al ejecutar la validación personalizada.'],
		'Unknown error when running elements validation asynchronously.': [
			'Error desconocido al ejecutar la validación de elementos de forma asíncrona.',
		],
		'Validating…': ['Validando…'],
		'Validation could not be processed.': ['No se pudo procesar la validación.'],
		'Value does not match the required pattern.': ['El valor no coincide con el patrón requerido.'],
		'Value is above the maximum.': ['El valor está por encima del máximo.'],
		'Value is below the minimum.': ['El valor está por debajo del mínimo.'],
		'Value is too long.': ['El valor es demasiado largo.'],
		'Value is too short.': ['El valor es demasiado corto.'],
		'Value must be an array.': ['El valor debe ser un array.'],
		'Value must be an integer.': ['El valor debe ser un número entero.'],
		'Value must be one of the elements.': ['El valor debe ser uno de los elementos.'],
		'Value must be true, false, or undefined': ['El valor debe ser true, false o indefinido'],
	},
	'fr-FR': {
		'%1$s (%2$d of %3$d)': ['%1$s (%2$d sur %3$d)'],
		'%d result found, use up and down arrow keys to navigate.': [
			'%d résultat trouvé, vous pouvez naviguer avec les touches haut et bas.',
			'%d résultats trouvés, vous pouvez naviguer avec les touches haut et bas.',
		],
		'Add item': ['Ajouter un élément'],
		'Could not validate elements.': ['Impossible de valider les éléments.'],
		'Every value must be a string.': ['Chaque valeur doit être une chaine.'],
		False: ['Faux'],
		'Hide password': ['Masquer le mot de passe'],
		'Invalid item': ['Élément non valide'],
		'Item added.': ['Élément ajouté.'],
		'Item removed.': ['Élément retiré.'],
		'Item selected.': ['Élément sélectionné.'],
		'Max.': ['Max.'],
		'Min.': ['Min.'],
		'No items found': ['Aucun élément trouvé'],
		'No results.': ['Aucun résultat.'],
		'Remove item': ['Retirer l’élément'],
		Reset: ['Réinitialiser'],
		'Separate with commas or the Enter key.': ['Séparez avec une virgule ou avec la touche entrée.'],
		'Separate with commas, spaces, or the Enter key.': ['Séparez avec une virgule, un espace, ou avec la touche entrée.'],
		'Show password': ['Afficher le mot de passe'],
		'The max. value must be greater than the min. value.': [
			'La valeur maximale doit être supérieure à la valeur minimale.',
		],
		True: ['Vrai'],
		'Unknown error when running custom validation asynchronously.': [
			'Erreur inconnue lors de l’exécution asynchrone de la validation personnalisée.',
		],
		'Unknown error when running custom validation.': [
			'Erreur inconnue lors de l’exécution de la validation personnalisée.',
		],
		'Unknown error when running elements validation asynchronously.': [
			'Erreur inconnue lors de la validation des éléments de manière asynchrone.',
		],
		'Validating…': ['Validation…'],
		'Validation could not be processed.': ['La validation n’a pas pu être effectuée.'],
		'Value does not match the required pattern.': ['La valeur ne correspond pas à la composition requise.'],
		'Value is above the maximum.': ['La valeur est supérieure au maximum.'],
		'Value is below the minimum.': ['La valeur est inférieure au minimum.'],
		'Value is too long.': ['La valeur est trop longue.'],
		'Value is too short.': ['La valeur est trop courte.'],
		'Value must be an array.': ['La valeur doit être un tableau.'],
		'Value must be an integer.': ['La valeur doit être un nombre entier.'],
		'Value must be one of the elements.': ['La valeur doit être l’un des éléments.'],
		'Value must be true, false, or undefined': ['La valeur doit être vraie, fausse ou non définie'],
	},
}

/** The labels of a required and an optional field, WordPress's own in Spanish, with its words in brackets in French. */
const FIELD_LABEL_TRANSLATIONS: Record<string, Record<string, string>> = {
	'es-ES': { '%s (Optional)': '%s (opcional)', '%s (Required)': '%s (obligatorio)' },
	'fr-FR': { '%s (Optional)': '%s (Facultatif)', '%s (Required)': '%s (Obligatoire)' },
}

/** The close button and the four kind words of a notice as the WordPress Spanish and French catalogues give them. */
const WORDPRESS_NOTICE_TRANSLATIONS: Record<string, Record<string, string>> = {
	'es-ES': {
		Dismiss: 'Descartar',
		'Error notice': 'Aviso de error',
		'Information notice': 'Aviso informativo',
		Notice: 'Aviso',
		'Warning notice': 'Aviso de advertencia',
	},
	'fr-FR': {
		Dismiss: 'Ignorer',
		'Error notice': 'Notification d’erreur',
		'Information notice': 'Notification d’information',
		Notice: 'Notification',
		'Warning notice': 'Notification d’avertissement',
	},
}

/** The DataViews modules that check a field of the settings form or draw its control, by path inside the build. */
const SETTINGS_FORM_DATAVIEWS_MODULES = [
	'hooks/use-form-validity.mjs',
	'field-types/text.mjs',
	'field-types/integer.mjs',
	'field-types/boolean.mjs',
	'field-types/password.mjs',
	'field-types/array.mjs',
	'components/dataform-controls/text.mjs',
	'components/dataform-controls/integer.mjs',
	'components/dataform-controls/checkbox.mjs',
	'components/dataform-controls/adaptive-select.mjs',
	'components/dataform-controls/select.mjs',
	'components/dataform-controls/combobox.mjs',
	'components/dataform-controls/array.mjs',
	'components/dataform-controls/password.mjs',
	'components/dataform-controls/utils/validated-input.mjs',
	'components/dataform-controls/utils/validated-number.mjs',
]

/** The messages each godmin source file asks gettext for, by its path inside the source folder. */
const SOURCE_MESSAGES = new Map(
	readdirSync(resolve('src'), { recursive: true, encoding: 'utf8' })
		.filter((path) => /\.tsx?$/.test(path))
		.map(
			(path) => [path, [...readFileSync(resolve('src', path), 'utf8').matchAll(GETTEXT_CALL)].map(callOf)] as const,
		),
)

const SPANISH = shippedCatalogueOf('es-ES', spanish)
const CATALOGUES = [SPANISH, shippedCatalogueOf('fr-FR', french)]
const LIST_DATE_MESSAGES = SOURCE_MESSAGES.get('list-dates.ts') ?? []
const NO_RESULTS_MESSAGES = SOURCE_MESSAGES.get('list-empty.tsx') ?? []
const SIDEBAR_AND_BAR_MESSAGES = [
	'frame.tsx',
	'frame-bar.tsx',
	'navigation.tsx',
	'navigation-screen.tsx',
	'navigation-list.tsx',
].flatMap((path) => SOURCE_MESSAGES.get(path) ?? [])
const FRAME_MESSAGES = ['screen-title.ts', 'route-not-found.tsx'].flatMap((path) => SOURCE_MESSAGES.get(path) ?? [])
const TIME_OUT_MESSAGES = SOURCE_MESSAGES.get('dialog-open.tsx') ?? []
const COPY_MESSAGES = SOURCE_MESSAGES.get('copy-button.tsx') ?? []
const OWN_MESSAGES = [...SOURCE_MESSAGES.values()].flat()
const SETTINGS_FORM_MESSAGES = [
	...messagesIn(dataviewsBuild, checksOrDrawsSettingsField),
	...messagesIn(componentsBuild, drawsTokenFieldOrCombobox),
	...messagesIn(uiBuild, drawsControlWithError),
]
const NOTICE_MESSAGES = [
	...messagesIn(uiBuild, drawsNoticeCloseButton),
	...(SOURCE_MESSAGES.get('condition-notice-view.tsx') ?? []),
]

/**
 * Returns a catalogue the package ships, read from its PO source beside the module compiled from it.
 * @param locale - The language of the catalogue.
 * @param module - The compiled catalogue.
 * @returns The PO header and entries, and the module.
 */
function shippedCatalogueOf(locale: string, module: DefaultDomainCatalog): ShippedCatalogue {
	const [header, ...messages] = parsePo(readFileSync(resolve(`src/list-chrome/${locale}.po`), 'utf8'))
	return { locale, header, messages, module }
}

/**
 * Returns the text a quoted string literal holds, in single or double quotes.
 * @param literal - The literal, quotes included.
 * @returns The text.
 */
function unquote(literal: string): string {
	const inner = literal.slice(1, -1)
	const json = literal.startsWith("'") ? inner.replaceAll("\\'", "'").replaceAll('"', '\\"') : inner
	return JSON.parse(`"${json}"`) as string
}

/**
 * Returns the key the i18n runtime looks a message up under.
 * @param message - The message, with its context when it has one.
 * @returns The context and message joined, or the message alone.
 */
function keyOf(message: Message): string {
	return message.context === '' ? message.msgid : `${message.context}\u0004${message.msgid}`
}

/**
 * Returns a line that tells two messages apart, plural included.
 * @param message - The message to sign.
 * @returns The lookup key and the plural, joined.
 */
function signatureOf(message: Message): string {
	return `${keyOf(message)}\u0000${message.plural ?? ''}`
}

/**
 * Returns the entries of a PO source, the header entry first.
 * @param source - The PO text.
 * @returns The entries in source order.
 */
function parsePo(source: string): PoEntry[] {
	return source.trim().split(/\n{2,}/).map(parseEntry)
}

/**
 * Returns the entry one blank line separated PO block holds.
 * @param block - The lines of one entry.
 * @returns The entry.
 */
function parseEntry(block: string): PoEntry {
	const entry: PoEntry = { context: '', msgid: '', msgstr: [], fuzzy: false }
	let append = (text: string): void => {
		expect.fail(`a continuation line opens ${block}`, text)
	}
	for (const line of block.split('\n')) {
		append = readLine(entry, line, append)
	}
	return entry
}

/**
 * Applies one PO line to an entry.
 * @param entry - The entry being read.
 * @param line - The line to apply.
 * @param append - Where a continuation line adds its text.
 * @returns Where the next continuation line adds its text.
 */
function readLine(entry: PoEntry, line: string, append: (text: string) => void): (text: string) => void {
	if (line.startsWith('#')) {
		entry.fuzzy ||= line.startsWith('#,') && line.includes('fuzzy')
		return append
	}
	if (line.startsWith('"')) {
		append(JSON.parse(line) as string)
		return append
	}
	const [, keyword, index, quoted] = FIELD.exec(line) ?? []
	expect(keyword, `an unreadable PO line: ${line}`).toBeDefined()
	const write = writerFor(entry, keyword, Number(index ?? 0))
	write(JSON.parse(quoted) as string)
	return write
}

/**
 * Returns the writer adding text to the part of an entry a keyword names.
 * @param entry - The entry being read.
 * @param keyword - The PO keyword opening the line.
 * @param index - The plural form a msgstr line fills.
 * @returns The writer.
 */
function writerFor(entry: PoEntry, keyword: string, index: number): (text: string) => void {
	switch (keyword) {
		case 'msgctxt':
			return (text) => (entry.context += text)
		case 'msgid':
			return (text) => (entry.msgid += text)
		case 'msgid_plural':
			return (text) => (entry.plural = (entry.plural ?? '') + text)
		default:
			return (text) => (entry.msgstr[index] = (entry.msgstr[index] ?? '') + text)
	}
}

/**
 * Returns the catalogue the i18n runtime reads, compiled from the PO entries.
 * @param catalogue - The PO header and entries.
 * @returns The metadata entry and one entry per message.
 */
function compiledCatalogueOf(catalogue: ShippedCatalogue): Record<string, unknown> {
	const headers = new Map(
		catalogue.header.msgstr[0]
			.split('\n')
			.filter((line) => line !== '')
			.map((line) => line.split(': ', 2) as [string, string]),
	)
	return Object.fromEntries([
		['', { lang: headers.get('Language'), 'plural-forms': headers.get('Plural-Forms') }],
		...catalogue.messages.map((entry) => [keyOf(entry), entry.msgstr]),
	])
}

/**
 * Returns the messages the modules of a build ask gettext for.
 * @param buildFolder - The build folder.
 * @param isCountedModule - Whether a module path counts.
 * @returns The messages in module order.
 */
function messagesIn(buildFolder: string, isCountedModule: (path: string) => boolean): Message[] {
	return readdirSync(buildFolder, { recursive: true, encoding: 'utf8' })
		.filter((path) => path.endsWith('.mjs') && isCountedModule(path))
		.flatMap((path) => [...readFileSync(join(buildFolder, path), 'utf8').matchAll(GETTEXT_CALL)])
		.map(callOf)
}

/**
 * Returns the message one matched gettext call asks for.
 * @param match - The call: the function called and its quoted arguments.
 * @returns The message, with its context or plural.
 */
function callOf([, call, msgid, second]: RegExpMatchArray): Message {
	return messageOf(call, unquote(msgid), second)
}

/**
 * Returns the message one gettext call asks for.
 * @param call - The gettext function called.
 * @param msgid - The message.
 * @param second - The quoted second argument, if it is a string.
 * @returns The message, with its context or plural.
 */
function messageOf(call: string, msgid: string, second: string | undefined): Message {
	const text = second === undefined ? undefined : unquote(second)
	if (call === '_x') {
		return { context: text ?? '', msgid }
	}
	return call === '_n' ? { context: '', msgid, plural: text } : { context: '', msgid }
}

/**
 * Reports whether a DataViews module draws list chrome rather than a form.
 * @param path - The module path inside the build.
 * @returns Whether the module belongs to the list chrome.
 */
function drawsListChrome(path: string): boolean {
	return path.startsWith('components/dataviews-') || path.startsWith('utils/') || path === 'constants.mjs'
}

/**
 * Reports whether a components module is one a DataViews list renders a message of.
 * @param path - The module path inside the build.
 * @returns Whether the module is the search box or the modal.
 */
function rendersInList(path: string): boolean {
	return path.startsWith('search-control/') || path.startsWith('modal/')
}

/**
 * Reports whether a DataViews module draws the list filters.
 * @param path - The module path inside the build.
 * @returns Whether the module is the filter operators or a filter component.
 */
function drawsFilters(path: string): boolean {
	return path === 'utils/operators.mjs' || path.startsWith('components/dataviews-filters/')
}

/**
 * Reports whether a DataViews module draws the date and time field of a date filter.
 * @param path - The module path inside the build.
 * @returns Whether the module is the date and time control or its time zone line.
 */
function drawsDateControl(path: string): boolean {
	return (
		path === 'components/dataform-controls/datetime.mjs' ||
		path === 'components/dataform-controls/utils/get-timezone-description.mjs'
	)
}

/**
 * Reports whether a WordPress UI module draws the calendar a date filter opens.
 * @param path - The module path inside the build.
 * @returns Whether the module belongs to the calendar.
 */
function drawsCalendar(path: string): boolean {
	return path.startsWith('calendar/')
}

/**
 * Reports whether a WordPress UI module is the button a dialog's actions are drawn with.
 * @param path - The module path inside the build.
 * @returns Whether the module is the button.
 */
function drawsButton(path: string): boolean {
	return path === 'button/button.mjs'
}

/**
 * Reports whether a WordPress UI module draws a link that can open a new tab.
 * @param path - The module path inside the build.
 * @returns Whether the module is the link or the link item of a menu.
 */
function drawsLink(path: string): boolean {
	return path === 'link/link.mjs' || path === 'menu/link-item.mjs'
}

/**
 * Reports whether a WordPress UI module draws the close button of a notice.
 * @param path - The module path inside the build.
 * @returns Whether the module is that close button.
 */
function drawsNoticeCloseButton(path: string): boolean {
	return path === 'notice/close-icon-button.mjs'
}

/**
 * Reports whether a DataViews module checks a field of the settings form or draws its control.
 * @param path - The module path inside the build.
 * @returns Whether the module is a check, a field type or a control the settings form reaches.
 */
function checksOrDrawsSettingsField(path: string): boolean {
	return SETTINGS_FORM_DATAVIEWS_MODULES.includes(path) || path.startsWith('components/validated-form-controls/')
}

/**
 * Reports whether a components module is the token field or the combobox DataForm draws a list and a long choice with.
 * @param path - The module path inside the build.
 * @returns Whether the module belongs to the token field or the combobox.
 */
function drawsTokenFieldOrCombobox(path: string): boolean {
	return path.startsWith('form-token-field/') || path.startsWith('combobox-control/')
}

/**
 * Reports whether a WordPress UI module is the wrapper that marks a field required or optional and shows its message.
 * @param path - The module path inside the build.
 * @returns Whether the module belongs to the control with error.
 */
function drawsControlWithError(path: string): boolean {
	return path.startsWith('form/primitives/control-with-error/')
}

/**
 * Returns the placeholders and tags a message carries, sorted.
 * @param text - The message or one of its translations.
 * @returns The marks.
 */
function marksOf(text: string): string[] {
	return [...text.matchAll(MARK)].map((found) => found[0]).sort()
}

test('names the WordPress default text domain the list chrome reads its strings from', () => {
	expect(DEFAULT_TEXT_DOMAIN).toBe('default')
})

test('loads the Spanish list chrome for es-ES', async () => {
	expect(await defaultDomainCatalogFor('es-ES')).toEqual(spanish)
})

test('loads the French list dates for fr-FR', async () => {
	expect(await defaultDomainCatalogFor('fr-FR')).toEqual(french)
})

test('ships no list chrome for a language it has none for', async () => {
	expect(await defaultDomainCatalogFor('de-DE')).toBeUndefined()
})

test('names Spanish and its two plural forms in the catalogue header', () => {
	expect(spanish['']).toEqual({ lang: 'es-ES', 'plural-forms': 'nplurals=2; plural=(n != 1);' })
})

test('names French and the WordPress French plural rule in the catalogue header', () => {
	expect(french['']).toEqual({ lang: 'fr-FR', 'plural-forms': 'nplurals=2; plural=(n > 1);' })
})

test('compiles each catalogue from the PO source beside it', () => {
	for (const catalogue of CATALOGUES) {
		expect(catalogue.module, catalogue.locale).toEqual(compiledCatalogueOf(catalogue))
	}
})

test(
	'ships only messages DataViews, the components it renders with, a link, a notice, the announcer or godmin asks for',
	() => {
		const askedSignatures = new Set(
			[
				...messagesIn(dataviewsBuild, () => true),
				...messagesIn(componentsBuild, rendersInList),
				...messagesIn(componentsBuild, drawsTokenFieldOrCombobox),
				...messagesIn(uiBuild, drawsCalendar),
				...messagesIn(uiBuild, drawsButton),
				...messagesIn(uiBuild, drawsLink),
				...messagesIn(uiBuild, drawsNoticeCloseButton),
				...messagesIn(a11yBuild, () => true),
				...OWN_MESSAGES,
			].map(signatureOf),
		)

		for (const entry of CATALOGUES.flatMap((catalogue) => catalogue.messages)) {
			expect(askedSignatures.has(signatureOf(entry)), `${keyOf(entry)} is asked for nowhere in the build`).toBe(true)
		}
	},
)

test('covers every message the DataViews list chrome asks for', () => {
	const ships = new Set(SPANISH.messages.map(signatureOf))
	const asked = messagesIn(dataviewsBuild, drawsListChrome)

	expect(asked.length, 'the reader found no message in the build').toBeGreaterThan(90)
	for (const message of asked) {
		expect(ships.has(signatureOf(message)), `${keyOf(message)} ships no translation`).toBe(true)
	}
})

test('words a dialog, its buttons and its close icon as the WordPress Spanish and French catalogues do', () => {
	for (const catalogue of CATALOGUES) {
		for (const [key, translation] of Object.entries(WORDPRESS_DIALOG_TRANSLATIONS[catalogue.locale])) {
			expect(catalogue.module[key], `${catalogue.locale} ${key}`).toEqual([translation])
		}
	}
})

test('reads Admin, Back, Menu, the close panel words, the section names and the bar places from the frame', () => {
	expect(new Set(SIDEBAR_AND_BAR_MESSAGES.map(keyOf))).toEqual(
		new Set([
			'Account',
			'Admin',
			'Back',
			'Close navigation panel',
			'Content',
			'Design',
			'Manage',
			'Menu',
			'New',
		]),
	)
})

test('words the sidebar parts as the WordPress Spanish and French catalogues do', () => {
	for (const catalogue of CATALOGUES) {
		for (const [key, words] of Object.entries(WORDPRESS_SIDEBAR_WORDS[catalogue.locale])) {
			expect(catalogue.module[key], `${catalogue.locale} ${key}`).toEqual([words])
		}
	}
})

test('reads the tab title pattern from the screen titles and the two lines of the not found screen', () => {
	expect(new Set(FRAME_MESSAGES.map(keyOf))).toEqual(
		new Set(['%1$s ‹ %2$s', 'Route not found', "The page you're looking for does not exist"]),
	)
})

test('words the tab title and the not found screen as the WordPress Spanish and French catalogues do', () => {
	for (const catalogue of CATALOGUES) {
		for (const [key, words] of Object.entries(WORDPRESS_FRAME_WORDS[catalogue.locale])) {
			expect(catalogue.module[key], `${catalogue.locale} ${key}`).toEqual([words])
		}
	}
})

test('names the breadcrumbs as the WordPress Spanish and French catalogues do', () => {
	for (const catalogue of CATALOGUES) {
		expect(catalogue.module['aria label\u0004Breadcrumbs'], catalogue.locale).toEqual([
			WORDPRESS_BREADCRUMBS_NAMES[catalogue.locale],
		])
	}
})

test('ships every message the godmin parts ask for, in each language', () => {
	expect(OWN_MESSAGES.length, 'the reader found no message in the godmin parts').toBeGreaterThan(50)
	for (const catalogue of CATALOGUES) {
		const ships = new Set(catalogue.messages.map(signatureOf))
		for (const message of OWN_MESSAGES) {
			expect(ships.has(signatureOf(message)), `${catalogue.locale} ships no ${keyOf(message)}`).toBe(true)
		}
	}
})

test('ships every word the announcer speaks, the heading of its live region among them, in each language', () => {
	const spoken = messagesIn(a11yBuild, () => true)

	expect(spoken.length, 'the reader found no message in the announcer').toBeGreaterThan(0)
	for (const catalogue of CATALOGUES) {
		const ships = new Set(catalogue.messages.map(signatureOf))
		for (const message of spoken) {
			expect(ships.has(signatureOf(message)), `${catalogue.locale} ships no ${keyOf(message)}`).toBe(true)
		}
	}
})

test('words the heading of the live region as the WordPress Spanish and French catalogues do', () => {
	for (const catalogue of CATALOGUES) {
		for (const [key, words] of Object.entries(WORDPRESS_ANNOUNCER_WORDS[catalogue.locale])) {
			expect(catalogue.module[key], `${catalogue.locale} ${key}`).toEqual([words])
		}
	}
})

test('ships every word a WordPress link speaks when it opens a new tab, in each language', () => {
	const spoken = messagesIn(uiBuild, drawsLink)

	expect(spoken.length, 'the reader found no message in the link').toBeGreaterThan(0)
	for (const catalogue of CATALOGUES) {
		const ships = new Set(catalogue.messages.map(signatureOf))
		for (const message of spoken) {
			expect(ships.has(signatureOf(message)), `${catalogue.locale} ships no ${keyOf(message)}`).toBe(true)
		}
	}
})

test('words the new tab note of a link as the WordPress Spanish and French catalogues do', () => {
	for (const catalogue of CATALOGUES) {
		for (const [key, words] of Object.entries(WORDPRESS_LINK_WORDS[catalogue.locale])) {
			expect(catalogue.module[key], `${catalogue.locale} ${key}`).toEqual([words])
		}
	}
})

test('reads the two time-out messages from the time limit of a busy dialog', () => {
	expect(new Set(TIME_OUT_MESSAGES.map(keyOf))).toEqual(
		new Set([
			'Could not get a valid response from the server.',
			'Unable to connect. Please check your Internet connection.',
		]),
	)
})

test('words the time-out of a busy dialog as the WordPress Spanish and French catalogues do', () => {
	for (const catalogue of CATALOGUES) {
		for (const [key, words] of Object.entries(WORDPRESS_TIME_OUT_WORDS[catalogue.locale])) {
			expect(catalogue.module[key], `${catalogue.locale} ${key}`).toEqual([words])
		}
	}
})

test.each(CATALOGUES)(
	'words the relative time and the date format as the WordPress catalogue does for $locale',
	({ locale, module }) => {
		const translations = WORDPRESS_RELATIVE_TIME_TRANSLATIONS[locale]
		const sourceKeys = LIST_DATE_MESSAGES.map(keyOf).filter((key) => !Object.hasOwn(WORDPRESS_DATE_WORDS, key))

		expect(new Set(Object.keys(translations))).toEqual(new Set(sourceKeys))
		for (const [key, translation] of Object.entries(translations)) {
			expect(module[key], `${locale} ${key}`).toEqual([translation])
		}
	},
)

test('reads Copy, the copied line and the failed copy line from the copy button', () => {
	expect(new Set(COPY_MESSAGES.map(keyOf))).toEqual(
		new Set(['Copied to clipboard', 'Copy', "Couldn't copy to clipboard."]),
	)
})

test('words the copy button as the WordPress Spanish and French catalogues do', () => {
	for (const catalogue of CATALOGUES) {
		for (const [key, translation] of Object.entries(WORDPRESS_COPY_TRANSLATIONS[catalogue.locale])) {
			expect(catalogue.module[key], `${catalogue.locale} ${key}`).toEqual([translation])
		}
	}
})

test('words the download words as the WordPress Spanish and French catalogues do', () => {
	for (const catalogue of CATALOGUES) {
		for (const [key, translation] of Object.entries(WORDPRESS_DOWNLOAD_TRANSLATIONS[catalogue.locale])) {
			expect(catalogue.module[key], `${catalogue.locale} ${key}`).toEqual([translation])
		}
	}
})

test('covers every message the DataForm controls of the settings form ask for, in Spanish and in French', () => {
	expect(SETTINGS_FORM_MESSAGES.length, 'the reader found no message in the form controls').toBeGreaterThan(30)
	for (const catalogue of CATALOGUES) {
		const shippedSignatures = new Set(catalogue.messages.map(signatureOf))
		for (const message of SETTINGS_FORM_MESSAGES) {
			expect(shippedSignatures.has(signatureOf(message)), `${catalogue.locale} ships no ${keyOf(message)}`).toBe(true)
		}
	}
})

test('words the DataForm controls of the settings form as the WordPress Spanish and French catalogues do', () => {
	const askedKeys = new Set(SETTINGS_FORM_MESSAGES.map(keyOf))
	for (const catalogue of CATALOGUES) {
		const translations = WORDPRESS_DATAFORM_TRANSLATIONS[catalogue.locale]
		const fieldLabels = Object.keys(FIELD_LABEL_TRANSLATIONS[catalogue.locale])
		expect(new Set([...Object.keys(translations), ...fieldLabels]), catalogue.locale).toEqual(askedKeys)
		for (const [key, forms] of Object.entries(translations)) {
			expect(catalogue.module[key], `${catalogue.locale} ${key}`).toEqual(forms)
		}
	}
})

test('labels a required and an optional field as WordPress does in Spanish, and with its words in French', () => {
	for (const catalogue of CATALOGUES) {
		for (const [key, translation] of Object.entries(FIELD_LABEL_TRANSLATIONS[catalogue.locale])) {
			expect(catalogue.module[key], `${catalogue.locale} ${key}`).toEqual([translation])
		}
	}
})

test('ships the name of the close button and the kind words of a notice, in each language', () => {
	expect(NOTICE_MESSAGES.map(keyOf).sort()).toEqual([
		'Dismiss',
		'Error notice',
		'Information notice',
		'Notice',
		'Warning notice',
	])
	for (const catalogue of CATALOGUES) {
		const shippedSignatures = new Set(catalogue.messages.map(signatureOf))
		for (const message of NOTICE_MESSAGES) {
			expect(shippedSignatures.has(signatureOf(message)), `${catalogue.locale} ships no ${keyOf(message)}`).toBe(true)
		}
	}
})

test.each(CATALOGUES)(
	'words the close button and the kind of a notice as the WordPress catalogue does for $locale',
	({ locale, module }) => {
		const translations = WORDPRESS_NOTICE_TRANSLATIONS[locale]

		expect(new Set(Object.keys(translations))).toEqual(new Set(NOTICE_MESSAGES.map(keyOf)))
		for (const [key, translation] of Object.entries(translations)) {
			expect(module[key], `${locale} ${key}`).toEqual([translation])
		}
	},
)

test('ships every message the list dates ask for, in each language', () => {
	expect(LIST_DATE_MESSAGES.length, 'the reader found no message in the list dates').toBeGreaterThan(40)
	for (const catalogue of CATALOGUES) {
		const ships = new Set(catalogue.messages.map(signatureOf))
		for (const message of LIST_DATE_MESSAGES) {
			expect(ships.has(signatureOf(message)), `${catalogue.locale} ships no ${keyOf(message)}`).toBe(true)
		}
	}
})

test('ships the words ListNoResults asks for, in each language, marked fuzzy', () => {
	expect(NO_RESULTS_MESSAGES.map(keyOf)).toEqual([
		'No results found',
		"Try adjusting your search or filters to find what you're looking for.",
	])
	for (const catalogue of CATALOGUES) {
		for (const message of NO_RESULTS_MESSAGES) {
			const entry = catalogue.messages.find((shipped) => signatureOf(shipped) === signatureOf(message))
			expect(entry?.fuzzy, `${catalogue.locale} ships no fuzzy ${keyOf(message)}`).toBe(true)
			expect(entry?.msgstr, `${catalogue.locale} ${keyOf(message)}`).not.toEqual([message.msgid])
		}
	}
})

test('words the list dates as the WordPress Spanish catalogue does', () => {
	const relativeTimeKeys = Object.keys(WORDPRESS_RELATIVE_TIME_TRANSLATIONS['es-ES'])

	expect(new Set([...Object.keys(WORDPRESS_DATE_WORDS), ...relativeTimeKeys])).toEqual(
		new Set(LIST_DATE_MESSAGES.map(keyOf)),
	)
	for (const [key, translation] of Object.entries(WORDPRESS_DATE_WORDS)) {
		expect(spanish[key], key).toEqual([translation])
	}
})

test('marks every entry fuzzy until a translator checks it', () => {
	for (const catalogue of CATALOGUES) {
		for (const entry of catalogue.messages) {
			expect(entry.fuzzy, `${catalogue.locale} ${keyOf(entry)}`).toBe(true)
		}
	}
})

test('reads every kind of gettext call the DataViews list chrome makes', () => {
	for (const path of readdirSync(dataviewsBuild, { recursive: true, encoding: 'utf8' })) {
		if (path.endsWith('.mjs') && drawsListChrome(path)) {
			expect(readFileSync(join(dataviewsBuild, path), 'utf8'), path).not.toMatch(/\b_nx\(/)
		}
	}
})

test('knows the WordPress Spanish words of every message the DataViews filters ask for', () => {
	const askedKeys = new Set(messagesIn(dataviewsBuild, drawsFilters).map(keyOf))

	expect(askedKeys.size, 'the reader found no filter message in the build').toBeGreaterThan(40)
	expect(new Set(Object.keys(WORDPRESS_FILTER_WORDS))).toEqual(askedKeys)
})

test('words every list filter as the WordPress Spanish catalogue does', () => {
	for (const [key, words] of Object.entries(WORDPRESS_FILTER_WORDS)) {
		expect(spanish[key], key).toEqual([words])
	}
})

test('knows the WordPress Spanish words of every message the date filter popover asks for', () => {
	const askedKeys = new Set(
		[...messagesIn(dataviewsBuild, drawsDateControl), ...messagesIn(uiBuild, drawsCalendar)].map(keyOf),
	)
	const fieldLabels = Object.keys(FIELD_LABEL_TRANSLATIONS['es-ES'])

	expect(askedKeys.size, 'the reader found no date filter message in the build').toBeGreaterThan(10)
	expect(new Set([...Object.keys(WORDPRESS_DATE_FILTER_WORDS), ...fieldLabels])).toEqual(askedKeys)
})

test('words the date filter popover as the WordPress Spanish catalogue does', () => {
	for (const [key, words] of Object.entries(WORDPRESS_DATE_FILTER_WORDS)) {
		expect(spanish[key], key).toEqual([words])
	}
})

test('words the list chrome outside the filters as the WordPress Spanish catalogue does', () => {
	for (const [key, words] of Object.entries(WORDPRESS_LIST_WORDS)) {
		expect(spanish[key], key).toEqual([words])
	}
})

test('reads the date operator On as a date beside Not on, never as the switch word Conectado', () => {
	expect(spanish.On).toEqual(['El'])
	expect(spanish['Not on']).toEqual(['No el'])
	expect(spanish.On).not.toContain('Conectado')
})

test('translates every form of every message', () => {
	for (const entry of CATALOGUES.flatMap((catalogue) => catalogue.messages)) {
		expect(entry.msgstr, entry.msgid).toHaveLength(entry.plural === undefined ? 1 : 2)
		for (const form of entry.msgstr) {
			expect(form, entry.msgid).not.toBe('')
		}
	}
})

test('keeps every placeholder and tag of a message in each of its translations', () => {
	for (const entry of CATALOGUES.flatMap((catalogue) => catalogue.messages)) {
		for (const form of entry.msgstr) {
			expect(marksOf(form), entry.msgid).toEqual(marksOf(entry.msgid))
		}
	}
})

test('answers the list chrome in Spanish through the i18n runtime DataViews reads', () => {
	const { createI18n } = besideDataViews('@wordpress/i18n') as {
		createI18n: (data: object, domain: string) => I18n
	}
	const i18n = createI18n(spanish, DEFAULT_TEXT_DOMAIN)

	expect(i18n.__('Search')).toBe('Buscar')
	expect(i18n._x('View options', 'View is used as a noun')).toBe('Ver opciones')
	expect(i18n._x('Filter', 'verb')).toBe('Filtrar')
	expect(i18n._n('%s item', '%s items', 1)).toBe('%s elemento')
	expect(i18n._n('%s item', '%s items', 3)).toBe('%s elementos')
	expect(i18n._n('%s item selected', '%s items selected', 3)).toBe('%s elementos seleccionados')
	expect(i18n._n('%1$s of %2$s item', '%1$s of %2$s items', 1)).toBe('%1$s de %2$s elemento')
})
