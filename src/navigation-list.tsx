// SPDX-License-Identifier: Apache-2.0

import { useRouter, useRouterState } from '@tanstack/react-router'
import type { AnyRouter } from '@tanstack/react-router'
import { __ } from '@wordpress/i18n'
import { Text } from '@wordpress/ui'
import { Children, isValidElement, useContext, useId } from 'react'
import type { ReactElement, ReactNode } from 'react'

import { DrilldownItem } from './drilldown-item.js'
import { MenuCount } from './menu-count.js'
import { canOpenRoutes, useCanAccess } from './menu-item.js'
import type { MenuGroup, MenuItem } from './menu-item.js'
import { NavigationItem } from './navigation-item.js'
import { IconPlaceholderContext, ScreenContext } from './navigation-state.js'
import type { Can } from './navigation-state.js'
import { findDrilldownParent, findRouteCapabilities, findSidebarMatch } from './path-matching.js'
import type { RowAddress } from './path-matching.js'

export interface NavigationListProps {
	/** The rows as data, checked against the can of the Navigation the list sits in. */
	items?: readonly MenuItem[]
	/** Rows the app draws itself, each a NavigationItem or a DrilldownItem, after the rows of items. */
	children?: ReactNode
}

/**
 * Returns the row a reader sees in a menu item's place: the item, else its fallback, else nothing.
 * @param item - The menu item, or the fallback of one.
 * @param canAccess - Tells whether the reader may access a row.
 * @returns The first of the item and its fallbacks the reader may access, or undefined.
 */
function shownRow(item: MenuItem | undefined, canAccess: (row: MenuItem) => boolean): MenuItem | undefined {
	if (item === undefined || canAccess(item)) {
		return item
	}
	return shownRow(item.fallback, canAccess)
}

/**
 * Tells whether a row the app draws shows with an icon.
 * @param child - The row element.
 * @param router - The router its address resolves on.
 * @param can - Tells whether the reader holds a capability.
 * @returns Whether the row has an icon and the reader may open every route its address opens.
 */
function showsIcon(child: ReactNode, router: AnyRouter, can: Can | undefined): boolean {
	if (!isValidElement<RowAddress & { icon?: ReactElement }>(child) || child.props.icon === undefined) {
		return false
	}
	return canOpenRoutes(findRouteCapabilities(router, child.props), can)
}

/**
 * Returns the MenuCount a row of data draws after its label, none when its count is absent or not above zero.
 * @param count - The count of the row.
 * @returns The count element, or undefined.
 */
function countSuffix(count: MenuItem['count']): ReactElement | undefined {
	return count !== undefined && count.value > 0 ? <MenuCount count={count.value} label={count.label} /> : undefined
}

/**
 * Renders a row of data as a DrilldownItem when it opens a sub menu other than the one shown, else a NavigationItem.
 * @param props - The row, and the id of the sub menu route shown now, undefined on the root screen.
 * @returns The row element.
 */
function DataRow({ item, shownSubMenuId }: { item: MenuItem; shownSubMenuId: string | undefined }) {
	const router = useRouter()
	const rowSubMenuId = findDrilldownParent(router, { to: item.to })
	const suffix = countSuffix(item.count)
	if (rowSubMenuId !== undefined && rowSubMenuId !== shownSubMenuId) {
		return (
			<DrilldownItem to={item.to} icon={item.icon} suffix={suffix}>
				{item.label}
			</DrilldownItem>
		)
	}
	return (
		<NavigationItem to={item.to} icon={item.icon} suffix={suffix}>
			{item.label}
		</NavigationItem>
	)
}

/** A row of data the reader sees, in the part of the item it stands for. */
interface ShownRow {
	/** The row drawn, the item or one of its fallbacks. */
	row: MenuItem
	/** The section of the item, whatever section a fallback names. */
	group: MenuGroup | undefined
	/** The key of the part the item sits in, as itemPartKey gives it. */
	partKey: string
	/** The place of the item among all the items, as itemPlace gives it. */
	place: number
}

/** One part of a list: a section and its rows, or rows outside every section. */
interface ListPart {
	/** The key of the part, the same for every reader. */
	key: string
	/** The section, undefined for rows outside every section. */
	group: MenuGroup | undefined
	/** The rows of the part, in the order given. */
	rows: MenuItem[]
}

/**
 * Returns the place of an item, the same for every reader: that of the first item of its section, else its own.
 * @param items - Every item of the screen, those the reader does not see too.
 * @param index - The index of the item among them.
 * @returns The index of the item its place comes from.
 */
function itemPlace(items: readonly MenuItem[], index: number): number {
	const { group } = items[index]
	return group === undefined ? index : items.findIndex((item) => item.group === group)
}

/** The key of the list after every section, which holds the rows the app draws. */
const LAST_LIST_KEY = 'rows-last'

/**
 * Returns the key of the part an item sits in, the same for every reader: its section, else the section after it.
 * @param items - Every item of the screen, those the reader does not see too.
 * @param index - The index of the item among them.
 * @returns The key.
 */
function itemPartKey(items: readonly MenuItem[], index: number): string {
	const { group } = items[index]
	if (group !== undefined) {
		return group
	}
	const nextSectionItem = items.find(
		(item, itemIndex) => itemIndex > index && item.group !== undefined && itemPlace(items, itemIndex) === itemIndex,
	)
	return nextSectionItem === undefined ? LAST_LIST_KEY : `rows-before-${nextSectionItem.group}`
}

/**
 * Returns the part a row joins: the last one when it has the same key, else a new part.
 * @param parts - The parts so far, in order, which a new part joins at the end.
 * @param key - The key of the part the row sits in.
 * @param group - The section of the row, undefined outside every section.
 * @returns The part.
 */
function partFor(parts: ListPart[], key: string, group: MenuGroup | undefined): ListPart {
	const lastPart = parts.at(-1)
	if (lastPart !== undefined && lastPart.key === key) {
		return lastPart
	}
	const newPart: ListPart = { key, group, rows: [] }
	parts.push(newPart)
	return newPart
}

/**
 * Splits the shown rows into the sections and lists of a screen.
 * @param rows - The rows the reader sees, in the order of their places.
 * @param drawsRows - Whether the app draws rows of its own after them.
 * @returns The parts, in order.
 */
function partsOf(rows: readonly ShownRow[], drawsRows: boolean): ListPart[] {
	const parts: ListPart[] = []
	for (const { row, group, partKey } of rows) {
		partFor(parts, partKey, group).rows.push(row)
	}
	if (drawsRows || parts.length === 0) {
		partFor(parts, LAST_LIST_KEY, undefined)
	}
	return parts
}

/**
 * Returns the name of a section in the reader language, the words of WordPress's new admin.
 * @param group - The section.
 * @returns Its name.
 */
function sectionName(group: MenuGroup): string {
	const names: Record<MenuGroup, string> = { content: __('Content'), design: __('Design'), manage: __('Manage') }
	return names[group]
}

/** What a list of rows draws. */
interface RowListProps {
	/** The rows as data. */
	rows: MenuItem[]
	/** The id of the sub menu route shown now, undefined on the root screen. */
	shownSubMenuId: string | undefined
	/** The rows the app draws itself, after the rows of data. */
	children?: ReactNode
}

/**
 * Renders rows as a list: the rows of data, then any rows the app draws.
 * @param props - The rows as data, the id of the sub menu route shown now, and the rows the app draws.
 * @returns The list element.
 */
function RowList({ rows, shownSubMenuId, children }: RowListProps) {
	return (
		<ul role="list" className="godmin-navigation-list">
			{rows.map((row) => (
				<DataRow key={row.to} item={row} shownSubMenuId={shownSubMenuId} />
			))}
			{children}
		</ul>
	)
}

/** What a menu section draws. */
interface MenuSectionProps {
	/** The section. */
	group: MenuGroup
	/** The rows of the section. */
	rows: MenuItem[]
	/** The id of the sub menu route shown now, undefined on the root screen. */
	shownSubMenuId: string | undefined
}

/**
 * Renders a menu section as WordPress's new admin does: a group named by its small label, over a list of its rows.
 * @param props - The section, its rows and the id of the sub menu route shown now.
 * @returns The section element.
 */
function MenuSection({ group, rows, shownSubMenuId }: MenuSectionProps) {
	const labelId = useId()
	return (
		<div role="group" aria-labelledby={labelId} className="godmin-navigation-group">
			<Text id={labelId} variant="body-sm" className="godmin-navigation-group__label">
				{sectionName(group)}
			</Text>
			<RowList rows={rows} shownSubMenuId={shownSubMenuId} />
		</div>
	)
}

/**
 * Renders the rows of a sidebar screen the reader may access in their sections, then the rows the app draws.
 * @param props - The rows as data and the rows the app draws itself.
 * @returns The lists and sections of the screen.
 */
export function NavigationList({ items = [], children }: NavigationListProps) {
	const router = useRouter()
	const { can } = useContext(ScreenContext)
	const canAccess = useCanAccess(can)
	const shownSubMenuId = useRouterState({
		select: (state): string | undefined => findSidebarMatch(state.matches)?.routeId,
	})
	const rows = items
		.flatMap((item, index): ShownRow[] => {
			const row = shownRow(item, canAccess)
			const { group } = item
			return row === undefined
				? []
				: [{ row, group, partKey: itemPartKey(items, index), place: itemPlace(items, index) }]
		})
		.sort((firstRow, secondRow) => firstRow.place - secondRow.place)
	const appRows = Children.toArray(children)
	const needsIconPlaceholder =
		rows.some(({ row }) => row.icon !== undefined) || appRows.some((child) => showsIcon(child, router, can))
	const parts = partsOf(rows, appRows.length > 0)
	return (
		<IconPlaceholderContext.Provider value={needsIconPlaceholder}>
			{parts.map(({ key, group, rows: partRows }) =>
				group === undefined ? (
					<RowList key={key} rows={partRows} shownSubMenuId={shownSubMenuId}>
						{key === LAST_LIST_KEY ? children : null}
					</RowList>
				) : (
					<MenuSection key={key} group={group} rows={partRows} shownSubMenuId={shownSubMenuId} />
				),
			)}
		</IconPlaceholderContext.Provider>
	)
}
