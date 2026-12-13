// SPDX-License-Identifier: Apache-2.0

import { chevronDown, chevronUp, trash } from '@wordpress/icons'
import { Button, IconButton, Stack, Text, Tooltip } from '@wordpress/ui'
import { memo, useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'

import { useRowKeys } from './row-keys.js'
import type { RowBounds, RowKeys } from './row-keys.js'

/** The words a rows editor shows, each supplied by the application. */
export interface RowLabels {
	/** The button that appends a row. */
	add: string
	/** The message shown when the list holds no rows. */
	empty: string
	/** The button that moves a row up. */
	moveUp: string
	/** The button that moves a row down. */
	moveDown: string
	/** The button that takes a row away. */
	remove: string
}

/** What the controls of one row need. */
export interface RowControlsProps {
	/** The row's place in the list. */
	index: number
	/** How many rows the list holds. */
	count: number
	/** Whether the row shows the arrows that move it, true by default. */
	isMovable?: true
	/** Whether the row may be taken away, true by default. */
	isRemovable?: boolean
	/** The words the controls show. */
	labels: Pick<RowLabels, 'moveUp' | 'moveDown' | 'remove'>
	/** What to call with the offset a move asks for. */
	onMove: (offset: number) => void
	/** What to call when the row is taken away. */
	onRemove: () => void
}

/** What the controls of one row need in a list whose order means nothing: the trash alone. */
export interface RowControlsWithoutMoveProps {
	/** Draws no arrows. */
	isMovable: false
	/** Whether the row may be taken away, true by default. A row that may not go shows its trash held back. */
	isRemovable?: boolean
	/** The word the trash shows. */
	labels: Pick<RowLabels, 'remove'>
	/** What to call when the row is taken away. */
	onRemove: () => void
}

/** What a rows editor needs. */
export interface RepeatRowsProps<T> extends RowBounds {
	/** The rows the list holds, each known by its identity. */
	rows: readonly T[]
	/** What to call with a copy of the rows a change leaves, set right away and never in a transition. */
	onChange: (rows: T[]) => void
	/** Returns the row an added row starts as. */
	newRow: () => T
	/** Renders the inputs of one row, with what to call when the row changes and the row's place in the list. */
	renderRow: (row: T, update: (row: T) => void, index: number) => ReactNode
	/** Returns the name a row's group is announced by. */
	rowLabel: (index: number) => string
	/** The words the editor shows. */
	labels: RowLabels
}

/** Where focus goes after the rows shown change: a row's key, the add button, or nowhere. */
type FocusTarget = number | 'add' | undefined

/** What holds focus: nothing, the add button, or anything else. */
type FocusHolder = 'none' | 'add' | 'other'

/** The row that last took focus and the element in it that did. */
interface LastFocus {
	key: number
	target: EventTarget
}

/** What changed between two commits of a rows editor, as focus sees it. */
interface FocusChange {
	/** The keys shown before the change. */
	previousKeys: readonly number[]
	/** The keys shown now. */
	keys: readonly number[]
	/** The key of the row that held focus as it went, or null. */
	lostFocusKey: number | null
	/** Whether the add button was pressed since the last commit. */
	isAddPressed: boolean
	/** What holds focus now. */
	focusHolder: FocusHolder
}

/** The refs and handlers that keep keyboard focus in a rows editor as rows come and go. */
interface RowFocus {
	/** Registers the group of the row holding a key, or lets it go. */
	registerGroup: (key: number, element: HTMLDivElement | null) => void
	/** Records that an element in the row holding a key took focus. */
	recordFocus: (key: number, target: EventTarget) => void
	/** Records that the add button was pressed. */
	recordAddPress: () => void
	/** The ref of the add button. */
	addButtonRef: RefObject<HTMLButtonElement | null>
}

/** What one row of a rows editor needs. */
interface RowGroupProps<T> {
	/** The key of the row. */
	rowKey: number
	/** The row. */
	row: T
	/** The row's place in the list. */
	index: number
	/** How many rows the list holds. */
	count: number
	/** Whether the row may be taken away. */
	isRemovable: boolean
	/** The words the row's controls show. */
	labels: RowLabels
	/** Renders the inputs of the row. */
	renderRow: RepeatRowsProps<T>['renderRow']
	/** Returns the name the row's group is announced by. */
	rowLabel: (index: number) => string
	/** Replaces the row holding a key. */
	update: RowKeys<T>['update']
	/** Moves the row holding a key. */
	move: RowKeys<T>['move']
	/** Takes away the row holding a key. */
	remove: RowKeys<T>['remove']
	/** Registers the group of the row holding a key, or lets it go. */
	registerGroup: RowFocus['registerGroup']
	/** Records that an element in the row holding a key took focus. */
	recordFocus: RowFocus['recordFocus']
}

/**
 * Renders the buttons that move a row up and down among its siblings.
 * @param props - The row's place, the list's length, the words and what to call with a move.
 * @returns The two arrow buttons.
 */
function MoveButtons({
	index, count, labels, onMove,
}: Pick<RowControlsProps, 'index' | 'count' | 'labels' | 'onMove'>) {
	return (
		<>
			<IconButton
				icon={chevronUp}
				label={labels.moveUp}
				size="compact"
				variant="minimal"
				tone="neutral"
				disabled={index === 0}
				onClick={() => onMove(-1)}
			/>
			<IconButton
				icon={chevronDown}
				label={labels.moveDown}
				size="compact"
				variant="minimal"
				tone="neutral"
				disabled={index === count - 1}
				onClick={() => onMove(1)}
			/>
		</>
	)
}

/**
 * Renders the buttons that move a row among its siblings and take it away, or the trash alone when it does not move.
 * @param props - The row's place, the list's length, whether it moves, the words and what to call on a change.
 * @returns The controls element.
 */
export function RowControls(props: RowControlsProps | RowControlsWithoutMoveProps) {
	const { isRemovable = true, labels, onRemove } = props
	return (
		<Stack direction="row" gap="xs" align="center" className="godmin-rows__controls">
			{props.isMovable === false ? null : <MoveButtons {...props} />}
			<IconButton
				icon={trash}
				label={labels.remove}
				className="godmin-rows__remove"
				positioner={<Tooltip.Positioner align="end" />}
				size="compact"
				variant="minimal"
				tone="neutral"
				disabled={!isRemovable}
				onClick={onRemove}
			/>
		</Stack>
	)
}

/**
 * Returns where focus goes after the rows shown change.
 * @param change - The keys before and after, the row that held focus as it went, the add press and the focus holder.
 * @returns The key of the row to focus, the add button, or undefined to leave focus alone.
 */
function focusTarget({ previousKeys, keys, lostFocusKey, isAddPressed, focusHolder }: FocusChange): FocusTarget {
	if (focusHolder === 'none' && lostFocusKey !== null) {
		return keys[Math.min(previousKeys.indexOf(lostFocusKey), keys.length - 1)] ?? 'add'
	}
	if (focusHolder !== 'add' || !isAddPressed) {
		return undefined
	}
	const newKeys = keys.filter((key) => !previousKeys.includes(key))
	return newKeys.length > 0 ? Math.max(...newKeys) : undefined
}

/**
 * Returns what holds focus now.
 * @param addButton - The add button.
 * @returns Nothing, the add button, or anything else.
 */
function focusHolderOf(addButton: HTMLElement | null): FocusHolder {
	const activeElement = document.activeElement
	if (activeElement === null || activeElement === document.body) {
		return 'none'
	}
	return activeElement === addButton ? 'add' : 'other'
}

/**
 * Scrolls the focused element into view when the row holding it changed place.
 * @param previousKeys - The keys shown before the change.
 * @param keys - The keys shown now.
 * @param lastFocus - The row that last took focus and the element in it that did.
 */
function keepInView(previousKeys: readonly number[], keys: readonly number[], lastFocus: LastFocus | null): void {
	if (lastFocus === null || lastFocus.target !== document.activeElement) {
		return
	}
	if (previousKeys.indexOf(lastFocus.key) !== keys.indexOf(lastFocus.key)) {
		const focusedElement = lastFocus.target as HTMLElement
		focusedElement.scrollIntoView?.({ block: 'nearest' })
	}
}

/**
 * Returns the handlers that record the row groups, the focus inside them and the add press.
 * @param groupsRef - The group of each row shown, by key.
 * @param lastFocusRef - The row that last took focus and the element in it that did.
 * @param lostFocusKeyRef - The key of the row that held focus as it went.
 * @param isAddPressedRef - Whether the add button was pressed since the last commit.
 * @returns The handlers.
 */
function focusHandlers(
	groupsRef: RefObject<Map<number, HTMLDivElement>>,
	lastFocusRef: RefObject<LastFocus | null>,
	lostFocusKeyRef: RefObject<number | null>,
	isAddPressedRef: RefObject<boolean>,
): Omit<RowFocus, 'addButtonRef'> {
	return {
		registerGroup: (key, element) => {
			if (element !== null) {
				groupsRef.current.set(key, element)
				return
			}
			if (lastFocusRef.current?.key === key && lastFocusRef.current.target === document.activeElement) {
				lostFocusKeyRef.current = key
			}
			groupsRef.current.delete(key)
		},
		recordFocus: (key, target) => {
			lastFocusRef.current = { key, target }
		},
		recordAddPress: () => {
			isAddPressedRef.current = true
		},
	}
}

/**
 * Returns what moves focus to a neighbour when the focused row goes, and into the row an add made.
 * @param keys - The keys of the rows shown.
 * @returns The refs and handlers to wire into the rows and the add button.
 */
function useRowFocus(keys: readonly number[]): RowFocus {
	const groupsRef = useRef(new Map<number, HTMLDivElement>())
	const addButtonRef = useRef<HTMLButtonElement>(null)
	const lastFocusRef = useRef<LastFocus | null>(null)
	const lostFocusKeyRef = useRef<number | null>(null)
	const isAddPressedRef = useRef(false)
	const keysOnScreenRef = useRef(keys)
	const [handlers] = useState(() => focusHandlers(groupsRef, lastFocusRef, lostFocusKeyRef, isAddPressedRef))
	useLayoutEffect(() => {
		const focusHolder = focusHolderOf(addButtonRef.current)
		const previousKeys = keysOnScreenRef.current
		const target = focusTarget({
			previousKeys,
			keys,
			lostFocusKey: lostFocusKeyRef.current,
			isAddPressed: isAddPressedRef.current,
			focusHolder,
		})
		keysOnScreenRef.current = keys
		lostFocusKeyRef.current = null
		isAddPressedRef.current = false
		if (target === undefined) {
			keepInView(previousKeys, keys, lastFocusRef.current)
		} else {
			(target === 'add' ? addButtonRef.current : groupsRef.current.get(target))?.focus()
		}
	})
	return { ...handlers, addButtonRef }
}

/**
 * Renders the group of one row, its inputs and its controls.
 * @param props - The row, its key and place, the list's length, the words and what changes the list.
 * @returns The row's group element.
 */
function RowGroup<T>({
	rowKey, row, index, count, isRemovable, labels, renderRow, rowLabel, update, move, remove, registerGroup, recordFocus,
}: RowGroupProps<T>) {
	const updateRow = useCallback((nextRow: T) => update(rowKey, nextRow), [update, rowKey])
	const ref = useCallback((element: HTMLDivElement | null) => registerGroup(rowKey, element), [registerGroup, rowKey])
	return (
		<div
			ref={ref}
			role="group"
			aria-label={rowLabel(index)}
			tabIndex={-1}
			className="godmin-rows__row"
			onFocus={(event) => recordFocus(rowKey, event.target)}
		>
			<div className="godmin-rows__line">
				<div className="godmin-rows__inputs">{renderRow(row, updateRow, index)}</div>
				<RowControls
					index={index}
					count={count}
					isRemovable={isRemovable}
					labels={labels}
					onMove={(offset) => move(rowKey, offset)}
					onRemove={() => remove(rowKey)}
				/>
			</div>
		</div>
	)
}

/** The group of one row, rendered again only when its own props change. */
const Row = memo(RowGroup) as typeof RowGroup

/**
 * Renders one group of inputs per row with controls to add, move and remove rows.
 * @param props - The rows, what to call with a change, how to render a row, the words and the bounds.
 * @returns The rows editor element.
 */
export function RepeatRows<T>({
	rows, onChange, newRow, renderRow, rowLabel, labels, min, max,
}: RepeatRowsProps<T>) {
	const { keys, canAdd, canRemove, add, update, move, remove } = useRowKeys(rows, onChange, { min, max })
	const rowFocus = useRowFocus(keys)
	return (
		<Stack direction="column" gap="md" className="godmin-rows">
			{rows.length === 0 ? <Text>{labels.empty}</Text> : null}
			{keys.map((key, index) => (
				<Row
					key={key}
					rowKey={key}
					row={rows[index]}
					index={index}
					count={rows.length}
					isRemovable={canRemove}
					labels={labels}
					renderRow={renderRow}
					rowLabel={rowLabel}
					update={update}
					move={move}
					remove={remove}
					registerGroup={rowFocus.registerGroup}
					recordFocus={rowFocus.recordFocus}
				/>
			))}
			<div>
				<Button
					ref={rowFocus.addButtonRef}
					variant="outline"
					disabled={!canAdd}
					onClick={() => {
						rowFocus.recordAddPress()
						add(newRow())
					}}
				>
					{labels.add}
				</Button>
			</div>
		</Stack>
	)
}
