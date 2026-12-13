// SPDX-License-Identifier: Apache-2.0

import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { chevronDown, chevronUp, trash } from '@wordpress/icons'
import { Icon } from '@wordpress/ui'
import { startTransition, useLayoutEffect, useState } from 'react'
import type { ComponentProps } from 'react'
import { expect, expectTypeOf, test, vi } from 'vitest'

import { RepeatRows, RowControls } from '../src/rows.js'
import type { RepeatRowsProps, RowControlsProps, RowControlsWithoutMoveProps, RowLabels } from '../src/rows.js'
import { installTestEnvironment, renderAdmin } from '../src/testing.js'

installTestEnvironment()

const labels: RowLabels = {
	add: 'Add entry',
	empty: 'No entries yet.',
	moveUp: 'Move entry up',
	moveDown: 'Move entry down',
	remove: 'Remove entry',
}

/**
 * Renders a rows editor over its own state, each row an uncontrolled note input.
 * @param props - The rows it starts with, the bounds it keeps, and what to call with every change.
 * @returns The rendered editor.
 */
function Notes(props: { initialRows: string[], min?: number, max?: number, onRowsChange?: (rows: string[]) => void }) {
	const [rows, setRows] = useState(props.initialRows)
	return (
		<RepeatRows
			rows={rows}
			onChange={(nextRows) => {
				props.onRowsChange?.(nextRows)
				setRows(nextRows)
			}}
			newRow={() => ''}
			rowLabel={(index) => `Entry ${index + 1}`}
			labels={labels}
			min={props.min}
			max={props.max}
			renderRow={(row, update) => (
				<input aria-label="Note" defaultValue={row} onBlur={(event) => update(event.target.value)} />
			)}
		/>
	)
}

/**
 * Renders a rows editor over rows its owner hands in, each row an uncontrolled note input.
 * @param props - The rows the owner holds.
 * @returns The rendered editor.
 */
function NotesFromProps(props: { rows: string[] }) {
	return (
		<RepeatRows
			rows={props.rows}
			onChange={vi.fn()}
			newRow={() => ''}
			rowLabel={(index) => `Entry ${index + 1}`}
			labels={labels}
			renderRow={(row) => <input aria-label="Note" defaultValue={row} />}
		/>
	)
}

/**
 * Renders a rows editor over its own state that keeps the first edit callback each row is handed.
 * @param props - The rows it starts with, where to keep each callback, and what to call with every change.
 * @returns The rendered editor.
 */
function UpdateRecorder(props: {
	initialRows: string[],
	updatesByRow: Map<string, (row: string) => void>,
	onRowsChange: (rows: string[]) => void,
}) {
	const [rows, setRows] = useState(props.initialRows)
	return (
		<RepeatRows
			rows={rows}
			onChange={(nextRows) => {
				props.onRowsChange(nextRows)
				setRows(nextRows)
			}}
			newRow={() => ''}
			rowLabel={(index) => `Entry ${index + 1}`}
			labels={labels}
			renderRow={(row, update) => {
				if (!props.updatesByRow.has(row)) {
					props.updatesByRow.set(row, update)
				}
				return <span>{row}</span>
			}}
		/>
	)
}

/** A row whose date may still be empty. */
interface Dated {
	date: string | null
}

/**
 * Renders a row's date and fills in a default once the row mounts without one.
 * @param props - The row and what to call when it changes.
 * @returns The rendered date.
 */
function DateCell({ row, update }: { row: Dated, update: (row: Dated) => void }) {
	useLayoutEffect(() => {
		if (row.date === null) {
			update({ date: 'default' })
		}
	})
	return <input aria-label="Date" readOnly value={row.date ?? 'none'} />
}

/**
 * Renders a rows editor of dates whose owner can append a row of its own.
 * @returns The rendered editor and the owner's append button.
 */
function Dates() {
	const [rows, setRows] = useState<Dated[]>([{ date: '2026-01-01' }])
	return (
		<>
			<button type="button" onClick={() => setRows((previousRows) => [...previousRows, { date: null }])}>Append</button>
			<RepeatRows
				rows={rows}
				onChange={setRows}
				newRow={() => ({ date: null })}
				rowLabel={(index) => `Entry ${index + 1}`}
				labels={labels}
				renderRow={(row, update) => <DateCell row={row} update={update} />}
			/>
		</>
	)
}

/**
 * Renders a rows editor of dates over rows its owner hands in and never changes.
 * @param props - The rows the owner holds.
 * @returns The rendered editor.
 */
function FixedDates(props: { rows: Dated[] }) {
	return (
		<RepeatRows
			rows={props.rows}
			onChange={vi.fn()}
			newRow={() => ({ date: null })}
			rowLabel={(index) => `Entry ${index + 1}`}
			labels={labels}
			renderRow={(row, update) => <DateCell row={row} update={update} />}
		/>
	)
}

/**
 * Renders a rows editor of dates whose owner takes every change inside a transition.
 * @returns The rendered editor.
 */
function TransitionDates() {
	const [rows, setRows] = useState<Dated[]>([{ date: '2026-01-01' }])
	return (
		<RepeatRows
			rows={rows}
			onChange={(nextRows) => startTransition(() => setRows(nextRows))}
			newRow={() => ({ date: null })}
			rowLabel={(index) => `Entry ${index + 1}`}
			labels={labels}
			renderRow={(row, update) => <DateCell row={row} update={update} />}
		/>
	)
}

/**
 * Renders a row's note with a clear button while the note has text.
 * @param props - The row and what to call when it changes.
 * @returns The rendered note and button.
 */
function ClearableCell({ row, update }: { row: string, update: (row: string) => void }) {
	return (
		<>
			<span>{row}</span>
			{row === '' ? null : <button type="button" onClick={() => update('')}>Clear</button>}
		</>
	)
}

/**
 * Renders a rows editor whose owner can drop the rows left empty.
 * @returns The rendered editor and the owner's prune button.
 */
function NotesWithPruneButton() {
	const [rows, setRows] = useState(['first', 'second', 'third'])
	return (
		<>
			<button type="button" onClick={() => setRows((previousRows) => previousRows.filter((row) => row !== ''))}>
				Prune
			</button>
			<RepeatRows
				rows={rows}
				onChange={setRows}
				newRow={() => ''}
				rowLabel={(index) => `Entry ${index + 1}`}
				labels={labels}
				renderRow={(row, update) => <ClearableCell row={row} update={update} />}
			/>
		</>
	)
}

/**
 * Renders a rows editor whose owner shows an undo button that takes focus once a row goes.
 * @returns The rendered editor and, after a removal, the undo button.
 */
function NotesWithUndoButton() {
	const [rows, setRows] = useState(['first', 'second'])
	const [isRowRemoved, setIsRowRemoved] = useState(false)
	return (
		<>
			{isRowRemoved ? <button type="button" autoFocus>Undo</button> : null}
			<RepeatRows
				rows={rows}
				onChange={(nextRows) => {
					setIsRowRemoved(nextRows.length < rows.length)
					setRows(nextRows)
				}}
				newRow={() => ''}
				rowLabel={(index) => `Entry ${index + 1}`}
				labels={labels}
				renderRow={(row) => <span>{row}</span>}
			/>
		</>
	)
}

/**
 * Renders a rows editor over its own state, each row showing its text and the place it is handed.
 * @param props - The rows it starts with.
 * @returns The rendered editor.
 */
function Places(props: { initialRows: string[] }) {
	const [rows, setRows] = useState(props.initialRows)
	return (
		<RepeatRows
			rows={rows}
			onChange={setRows}
			newRow={() => ''}
			rowLabel={(index) => `Entry ${index + 1}`}
			labels={labels}
			renderRow={(row, _update, index) => <span>{`${row} at ${index}`}</span>}
		/>
	)
}

/**
 * Returns the date inputs' values in row order.
 * @returns The values.
 */
function dates(): string[] {
	return screen.queryAllByLabelText('Date').map((input) => (input as HTMLInputElement).value)
}

/**
 * Runs a check with element scrolling recorded, which jsdom leaves out.
 * @param check - What to run with the recorded calls.
 */
function withScrolling(check: (scrolled: ReturnType<typeof vi.fn>) => void) {
	const scrolled = vi.fn()
	HTMLElement.prototype.scrollIntoView = scrolled
	try {
		check(scrolled)
	} finally {
		delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
	}
}

/**
 * Renders a rows editor whose owner sorts the list it is handed in place.
 * @returns The rendered editor.
 */
function SortedNotes() {
	const [rows, setRows] = useState(['a', 'c'])
	return (
		<RepeatRows
			rows={rows}
			onChange={(nextRows) => setRows(nextRows.sort())}
			newRow={() => 'b'}
			rowLabel={(index) => `Entry ${index + 1}`}
			labels={labels}
			renderRow={(row) => <input aria-label="Note" defaultValue={row} />}
		/>
	)
}

/**
 * Focuses a button and clicks it, the way a keyboard press does.
 * @param button - The button to press.
 */
function press(button: HTMLElement) {
	act(() => button.focus())
	fireEvent.click(button)
}

/**
 * Returns the button with a name inside the row group with a name.
 * @param group - The name of the row group.
 * @param name - The name of the button.
 * @returns The button.
 */
function buttonIn(group: string, name: string): HTMLElement {
	return within(screen.getByRole('group', { name: group })).getByRole('button', { name })
}

/**
 * Reports whether a design system button is disabled, which it marks with aria-disabled.
 * @param button - The button to read.
 * @returns Whether the button is disabled.
 */
function isDisabled(button: HTMLElement | undefined): boolean {
	return button?.getAttribute('aria-disabled') === 'true'
}

/**
 * Returns the note inputs in row order.
 * @returns The inputs.
 */
function notes(): HTMLInputElement[] {
	return screen.queryAllByLabelText('Note') as HTMLInputElement[]
}

/**
 * Returns the outlines drawn inside an element.
 * @param element - The element holding the drawing.
 * @returns The path data of every path in it, in source order.
 */
function outlines(element: Element): string[] {
	return [...element.querySelectorAll('path')].map((path) => path.getAttribute('d') ?? '')
}

/**
 * Returns the outlines a design system icon draws.
 * @param icon - The icon to draw.
 * @returns The path data of every path it draws.
 */
function iconOutlines(icon: ComponentProps<typeof Icon>['icon']): string[] {
	const { container, unmount } = render(<Icon icon={icon} />)
	const drawn = outlines(container)
	unmount()
	return drawn
}

test('row controls stop moving up at the first row and down at the last', () => {
	const onMove = vi.fn()
	renderAdmin(
		<>
			<RowControls index={0} count={2} labels={labels} onMove={onMove} onRemove={vi.fn()} />
			<RowControls index={1} count={2} labels={labels} onMove={onMove} onRemove={vi.fn()} />
		</>,
	)

	const moveUpButtons = screen.getAllByRole('button', { name: 'Move entry up' })
	const moveDownButtons = screen.getAllByRole('button', { name: 'Move entry down' })
	fireEvent.click(moveUpButtons[1] as HTMLElement)
	fireEvent.click(moveDownButtons[0] as HTMLElement)

	expect(isDisabled(moveUpButtons[0])).toBe(true)
	expect(isDisabled(moveDownButtons[1])).toBe(true)
	expect(isDisabled(moveUpButtons[1])).toBe(false)
	expect(onMove.mock.calls).toEqual([[-1], [1]])
})

test('row controls let the row go when isRemovable is left out', () => {
	const onRemove = vi.fn()
	renderAdmin(<RowControls index={0} count={1} labels={labels} onMove={vi.fn()} onRemove={onRemove} />)

	const removeButton = screen.getByRole('button', { name: 'Remove entry' })
	fireEvent.click(removeButton)

	expect(isDisabled(removeButton)).toBe(false)
	expect(onRemove).toHaveBeenCalledTimes(1)
})

test('row controls hold the remove button back when the row may not go', () => {
	const onRemove = vi.fn()
	renderAdmin(
		<RowControls index={0} count={1} isRemovable={false} labels={labels} onMove={vi.fn()} onRemove={onRemove} />,
	)

	const removeButton = screen.getByRole('button', { name: 'Remove entry' })
	fireEvent.click(removeButton)

	expect(isDisabled(removeButton)).toBe(true)
	expect(onRemove).not.toHaveBeenCalled()
})

test('row controls show remove as an icon that keeps its spoken name', () => {
	renderAdmin(<RowControls index={0} count={1} labels={labels} onMove={vi.fn()} onRemove={vi.fn()} />)

	const removeButton = screen.getByRole('button', { name: 'Remove entry' })
	expect(removeButton.textContent).toBe('')
	expect(removeButton.querySelector('svg')).not.toBeNull()
})

test('row controls mark only the remove button as the one set apart from the arrows', () => {
	renderAdmin(<RowControls index={1} count={3} labels={labels} onMove={vi.fn()} onRemove={vi.fn()} />)

	expect([...screen.getByRole('button', { name: 'Remove entry' }).classList]).toContain('godmin-rows__remove')
	for (const name of ['Move entry up', 'Move entry down']) {
		expect([...screen.getByRole('button', { name }).classList]).not.toContain('godmin-rows__remove')
	}
})

test('row controls line the end of the remove tooltip up with the end of its button', async () => {
	renderAdmin(<RowControls index={0} count={1} labels={labels} onMove={vi.fn()} onRemove={vi.fn()} />)

	act(() => screen.getByRole('button', { name: 'Remove entry' }).focus())

	expect((await screen.findByText('Remove entry')).getAttribute('data-align')).toBe('end')
})

test('row controls keep the arrow tooltips centred over their buttons', async () => {
	renderAdmin(<RowControls index={1} count={3} labels={labels} onMove={vi.fn()} onRemove={vi.fn()} />)

	act(() => screen.getByRole('button', { name: 'Move entry down' }).focus())

	expect((await screen.findByText('Move entry down')).getAttribute('data-align')).toBe('center')
})

test('row controls draw the design system chevrons and trash', () => {
	renderAdmin(<RowControls index={1} count={3} labels={labels} onMove={vi.fn()} onRemove={vi.fn()} />)

	expect(outlines(screen.getByRole('button', { name: 'Move entry up' }))).toEqual(iconOutlines(chevronUp))
	expect(outlines(screen.getByRole('button', { name: 'Move entry down' }))).toEqual(iconOutlines(chevronDown))
	expect(outlines(screen.getByRole('button', { name: 'Remove entry' }))).toEqual(iconOutlines(trash))
})

test.each([
	{
		when: 'isMovable is left out',
		controls: <RowControls index={1} count={3} labels={labels} onMove={vi.fn()} onRemove={vi.fn()} />,
		names: ['Move entry up', 'Move entry down', 'Remove entry'],
	},
	{
		when: 'isMovable is false',
		controls: <RowControls isMovable={false} labels={{ remove: 'Remove entry' }} onRemove={vi.fn()} />,
		names: ['Remove entry'],
	},
])('row controls draw only the buttons they need when $when', ({ controls, names }) => {
	renderAdmin(controls)

	expect(screen.getAllByRole('button')).toEqual(names.map((name) => screen.getByRole('button', { name })))
})

test('row controls without arrows let the row go from the trash, held back only when the row may not go', () => {
	const onRemove = vi.fn()
	renderAdmin(
		<>
			<RowControls isMovable={false} labels={{ remove: 'Remove rule 1' }} onRemove={() => onRemove(1)} />
			<RowControls
				isMovable={false}
				isRemovable={false}
				labels={{ remove: 'Remove rule 2' }}
				onRemove={() => onRemove(2)}
			/>
		</>,
	)

	const trashButtons = ['Remove rule 1', 'Remove rule 2'].map((name) => screen.getByRole('button', { name }))
	trashButtons.forEach((button) => fireEvent.click(button))

	expect(trashButtons.map((button) => isDisabled(button))).toEqual([false, true])
	expect(onRemove.mock.calls).toEqual([[1]])
})

test('row controls set the trash first in their controls only when they draw no arrows', () => {
	renderAdmin(
		<>
			<RowControls isMovable={false} labels={{ remove: 'Remove rule 2' }} onRemove={vi.fn()} />
			<RowControls index={0} count={1} labels={labels} onMove={vi.fn()} onRemove={vi.fn()} />
		</>,
	)

	const trashWithoutArrows = screen.getByRole('button', { name: 'Remove rule 2' })
	const trashAfterArrows = screen.getByRole('button', { name: 'Remove entry' })
	expect(trashWithoutArrows.matches('.godmin-rows__controls > .godmin-rows__remove:first-child')).toBe(true)
	expect(trashAfterArrows.matches('.godmin-rows__controls > .godmin-rows__remove:first-child')).toBe(false)
})

test('row controls without arrows take the remove word alone and no move handler', () => {
	expectTypeOf(RowControls).toBeCallableWith({ isMovable: false, labels: { remove: 'Remove entry' }, onRemove: vi.fn() })
	expectTypeOf<Extract<ComponentProps<typeof RowControls>, { isMovable: false }>>()
		.toEqualTypeOf<RowControlsWithoutMoveProps>()
	expectTypeOf<RowControlsWithoutMoveProps>().not.toHaveProperty('onMove')
	expectTypeOf<RowControlsWithoutMoveProps['labels']>().toEqualTypeOf<Pick<RowLabels, 'remove'>>()
	expectTypeOf<RowControlsProps['isMovable']>().toEqualTypeOf<true | undefined>()
})

test('row controls take index, isMovable and isRemovable and the rows editor takes newRow, under no other name', () => {
	expectTypeOf<RowControlsProps['index']>().toEqualTypeOf<number>()
	expectTypeOf<RowControlsProps['isRemovable']>().toEqualTypeOf<boolean | undefined>()
	expectTypeOf<RowControlsWithoutMoveProps['isMovable']>().toEqualTypeOf<false>()
	expectTypeOf<RowControlsWithoutMoveProps['isRemovable']>().toEqualTypeOf<boolean | undefined>()
	expectTypeOf<RepeatRowsProps<string>['newRow']>().toEqualTypeOf<() => string>()
	expectTypeOf<RowControlsProps>().not.toHaveProperty('at')
	expectTypeOf<RowControlsProps>().not.toHaveProperty('movable')
	expectTypeOf<RowControlsProps>().not.toHaveProperty('removable')
	expectTypeOf<RowControlsWithoutMoveProps>().not.toHaveProperty('movable')
	expectTypeOf<RowControlsWithoutMoveProps>().not.toHaveProperty('removable')
	expectTypeOf<RepeatRowsProps<string>>().not.toHaveProperty('blank')
})

test('sets the inputs and the controls of a row on one line', () => {
	renderAdmin(<Notes initialRows={['first']} />)

	const line = screen.getByRole('group', { name: 'Entry 1' }).firstElementChild as HTMLElement
	const [inputs, controls] = [...line.children]
	expect([...line.classList]).toContain('godmin-rows__line')
	expect(line.children).toHaveLength(2)
	expect([...inputs.classList]).toContain('godmin-rows__inputs')
	expect(inputs.contains(screen.getByLabelText('Note'))).toBe(true)
	expect([...controls.classList]).toContain('godmin-rows__controls')
	expect(controls.contains(screen.getByRole('button', { name: 'Remove entry' }))).toBe(true)
})

test('shows the empty message when there are no rows', () => {
	renderAdmin(<Notes initialRows={[]} />)

	expect(screen.getByText('No entries yet.')).toBeTruthy()
	expect(notes()).toEqual([])
})

test('names every row as a group of its own', () => {
	renderAdmin(<Notes initialRows={['first', 'second']} />)

	const secondGroup = screen.getByRole('group', { name: 'Entry 2' })

	expect(within(secondGroup).getByLabelText('Note')).toHaveProperty('value', 'second')
	expect(screen.queryByText('No entries yet.')).toBeNull()
})

test('adds a blank row at the end', () => {
	renderAdmin(<Notes initialRows={['first']} />)

	fireEvent.click(screen.getByRole('button', { name: 'Add entry' }))

	expect(notes().map((input) => input.value)).toEqual(['first', ''])
})

test('keeps typed text with its row when the row moves', () => {
	renderAdmin(<Notes initialRows={['first', 'second']} />)
	fireEvent.change(notes()[0] as HTMLInputElement, { target: { value: 'first, edited' } })

	fireEvent.click(screen.getAllByRole('button', { name: 'Move entry down' })[0] as HTMLElement)

	expect(notes().map((input) => input.value)).toEqual(['second', 'first, edited'])
})

test('removes only the row asked for', () => {
	renderAdmin(<Notes initialRows={['first', 'second', 'third']} />)

	fireEvent.click(screen.getAllByRole('button', { name: 'Remove entry' })[1] as HTMLElement)

	expect(notes().map((input) => input.value)).toEqual(['first', 'third'])
})

test('hands a row edit back as the whole list', () => {
	const onRowsChange = vi.fn()
	renderAdmin(<Notes initialRows={['first', 'second']} onRowsChange={onRowsChange} />)
	const secondNote = notes()[1] as HTMLInputElement

	fireEvent.change(secondNote, { target: { value: 'second, edited' } })
	fireEvent.blur(secondNote)
	fireEvent.click(screen.getByRole('button', { name: 'Add entry' }))

	expect(onRowsChange.mock.calls).toEqual([[['first', 'second, edited']], [['first', 'second, edited', '']]])
	expect(notes().map((input) => input.value)).toEqual(['first', 'second, edited', ''])
})

test('lets a row fill a default as it mounts after the owner appends it', () => {
	renderAdmin(<Dates />)

	fireEvent.click(screen.getByRole('button', { name: 'Append' }))

	expect(screen.getAllByLabelText('Date').map((input) => (input as HTMLInputElement).value))
		.toEqual(['2026-01-01', 'default'])
})

test('lets a row fill a default as it mounts under an owner that refuses the change', () => {
	renderAdmin(<FixedDates rows={[{ date: '2026-01-01' }, { date: null }]} />)

	expect(dates()).toEqual(['2026-01-01', 'none'])
})

test('lets a row fill a default as it mounts under an owner that takes changes in a transition', () => {
	renderAdmin(<TransitionDates />)

	fireEvent.click(screen.getByRole('button', { name: 'Add entry' }))

	expect(dates()).toEqual(['2026-01-01', 'default'])
})

test('hands each row the place it holds after a row before it goes', () => {
	renderAdmin(<Places initialRows={['first', 'second', 'third']} />)

	fireEvent.click(buttonIn('Entry 1', 'Remove entry'))

	expect(screen.getByText('second at 0')).toBeTruthy()
	expect(screen.getByText('third at 1')).toBeTruthy()
})

test('keeps typed text in its row when the owner refuses a move of two equal rows', () => {
	renderAdmin(<NotesFromProps rows={['', '']} />)
	fireEvent.change(notes()[0] as HTMLInputElement, { target: { value: 'typed' } })

	press(buttonIn('Entry 1', 'Move entry down'))

	expect(notes().map((input) => input.value)).toEqual(['typed', ''])
})

test('shows the order an owner sorts the handed list into', () => {
	renderAdmin(<SortedNotes />)

	fireEvent.click(screen.getByRole('button', { name: 'Add entry' }))

	expect(notes().map((input) => input.value)).toEqual(['a', 'b', 'c'])
})

test('moves focus to the row that takes the place of a removed row', () => {
	renderAdmin(<Notes initialRows={['first', 'second', 'third']} />)

	press(buttonIn('Entry 2', 'Remove entry'))

	expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Entry 2' }))
	expect(within(document.activeElement as HTMLElement).getByLabelText('Note')).toHaveProperty('value', 'third')
})

test('moves focus to the row before a removed last row', () => {
	renderAdmin(<Notes initialRows={['first', 'second']} />)

	press(buttonIn('Entry 2', 'Remove entry'))

	expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Entry 1' }))
})

test('moves focus to the add button when the only row goes', () => {
	renderAdmin(<Notes initialRows={['first']} />)

	press(buttonIn('Entry 1', 'Remove entry'))

	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add entry' }))
})

test('moves focus to the row that takes the place of a removed row an add appended', () => {
	renderAdmin(<Notes initialRows={['first']} />)
	const addButton = screen.getByRole('button', { name: 'Add entry' })
	press(addButton)
	press(addButton)

	press(buttonIn('Entry 2', 'Remove entry'))

	expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Entry 2' }))
})

test('moves focus to the row that takes the place of a removed row that moved', () => {
	renderAdmin(<Notes initialRows={['first', 'second', 'third']} />)
	press(buttonIn('Entry 3', 'Move entry up'))
	press(buttonIn('Entry 2', 'Move entry up'))

	press(buttonIn('Entry 1', 'Remove entry'))

	expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Entry 1' }))
	expect(within(document.activeElement as HTMLElement).getByLabelText('Note')).toHaveProperty('value', 'first')
})

test('leaves focus alone on later renders after the only row goes', () => {
	const { rerender } = renderAdmin(<Notes initialRows={['first']} />)
	press(buttonIn('Entry 1', 'Remove entry'))
	const addButton = screen.getByRole('button', { name: 'Add entry' })

	act(() => addButton.blur())
	rerender(<Notes initialRows={['first']} />)

	expect(document.activeElement).toBe(document.body)
})

test('leaves focus alone when the owner drops a row that focus already left', () => {
	const { rerender } = renderAdmin(<NotesFromProps rows={['first', 'second', 'third']} />)
	const secondNote = notes()[1] as HTMLInputElement
	act(() => secondNote.focus())
	act(() => secondNote.blur())

	rerender(<NotesFromProps rows={['first', 'third']} />)

	expect(document.activeElement).toBe(document.body)
})

test('leaves focus alone when the owner drops a row whose focused control went first', () => {
	renderAdmin(<NotesWithPruneButton />)
	press(buttonIn('Entry 2', 'Clear'))

	fireEvent.click(screen.getByRole('button', { name: 'Prune' }))

	expect(screen.queryByRole('group', { name: 'Entry 3' })).toBeNull()
	expect(document.activeElement).toBe(document.body)
})

test('leaves focus on what the owner focuses as a row goes', () => {
	renderAdmin(<NotesWithUndoButton />)

	press(buttonIn('Entry 1', 'Remove entry'))

	expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Undo' }))
})

test('leaves focus on the add button when the owner ignores the add', () => {
	renderAdmin(<NotesFromProps rows={['first']} />)
	const addButton = screen.getByRole('button', { name: 'Add entry' })

	press(addButton)

	expect(document.activeElement).toBe(addButton)
})

test('leaves focus on the add button when the owner ignores the add and later adds a row itself', () => {
	const { rerender } = renderAdmin(<NotesFromProps rows={['first']} />)
	const addButton = screen.getByRole('button', { name: 'Add entry' })
	press(addButton)

	rerender(<NotesFromProps rows={['first', 'second']} />)

	expect(document.activeElement).toBe(addButton)
})

test('leaves focus on the add button while rows arrive without a press', () => {
	const { rerender } = renderAdmin(<NotesFromProps rows={[]} />)
	const addButton = screen.getByRole('button', { name: 'Add entry' })
	act(() => addButton.focus())

	rerender(<NotesFromProps rows={['first', 'second']} />)

	expect(document.activeElement).toBe(addButton)
})

test('moves focus into the row an add made wherever the owner sorts it', () => {
	renderAdmin(<SortedNotes />)

	press(screen.getByRole('button', { name: 'Add entry' }))

	expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Entry 2' }))
	expect(within(document.activeElement as HTMLElement).getByLabelText('Note')).toHaveProperty('value', 'b')
})

test('keeps the focused button in view after a keyboard move', () => {
	withScrolling((scrollIntoView) => {
		renderAdmin(<Notes initialRows={['first', 'second', 'third']} />)
		const moveDownButton = buttonIn('Entry 1', 'Move entry down')

		press(moveDownButton)

		expect(document.activeElement).toBe(moveDownButton)
		expect(scrollIntoView.mock.contexts).toEqual([moveDownButton])
		expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
	})
})

test('leaves the scroll alone when the rows change around a row that holds focus', () => {
	withScrolling((scrollIntoView) => {
		const { rerender } = renderAdmin(<NotesFromProps rows={['first']} />)
		act(() => (notes()[0] as HTMLInputElement).focus())

		rerender(<NotesFromProps rows={['first', 'second']} />)

		expect(scrollIntoView).not.toHaveBeenCalled()
	})
})

test('leaves focus on the remove button when the owner keeps the row', () => {
	renderAdmin(<NotesFromProps rows={['first', 'second']} />)
	const removeButton = buttonIn('Entry 1', 'Remove entry')

	press(removeButton)

	expect(document.activeElement).toBe(removeButton)
})

test('moves focus into the row an add appends', () => {
	renderAdmin(<Notes initialRows={['first']} />)

	press(screen.getByRole('button', { name: 'Add entry' }))

	expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Entry 2' }))
})

test('leaves focus alone when the owner appends a row', () => {
	renderAdmin(<Dates />)
	const append = screen.getByRole('button', { name: 'Append' })

	press(append)

	expect(document.activeElement).toBe(append)
})

test('shows the rows an owner hands in over the rows they replace', () => {
	const { rerender } = renderAdmin(<NotesFromProps rows={['first', 'second']} />)

	rerender(<NotesFromProps rows={['third', 'fourth']} />)

	expect(notes().map((input) => input.value)).toEqual(['third', 'fourth'])
})

test('keeps typed text with its row when the owner puts a row in front', () => {
	const { rerender } = renderAdmin(<NotesFromProps rows={['first', 'second']} />)
	fireEvent.change(notes()[0] as HTMLInputElement, { target: { value: 'first, typed' } })

	rerender(<NotesFromProps rows={['zero', 'first', 'second']} />)

	expect(notes().map((input) => input.value)).toEqual(['zero', 'first, typed', 'second'])
})

test('sends an edit held from before a move to the row that moved', () => {
	const updatesByRow = new Map<string, (row: string) => void>()
	const onRowsChange = vi.fn()
	renderAdmin(
		<UpdateRecorder initialRows={['first', 'second']} updatesByRow={updatesByRow} onRowsChange={onRowsChange} />,
	)
	const edit = updatesByRow.get('first') as (row: string) => void

	fireEvent.click(screen.getAllByRole('button', { name: 'Move entry down' })[0] as HTMLElement)
	act(() => edit('first, edited'))

	expect(onRowsChange).toHaveBeenLastCalledWith(['second', 'first, edited'])
})

test('drops an edit held from a row that was removed', () => {
	const updatesByRow = new Map<string, (row: string) => void>()
	const onRowsChange = vi.fn()
	renderAdmin(
		<UpdateRecorder initialRows={['first', 'second']} updatesByRow={updatesByRow} onRowsChange={onRowsChange} />,
	)
	const edit = updatesByRow.get('first') as (row: string) => void

	fireEvent.click(screen.getAllByRole('button', { name: 'Remove entry' })[0] as HTMLElement)
	act(() => edit('first, edited'))

	expect(onRowsChange.mock.calls).toEqual([[['second']]])
})

test('stops adding at the most rows allowed', () => {
	renderAdmin(<Notes initialRows={['first', 'second']} max={2} />)

	expect(isDisabled(screen.getByRole('button', { name: 'Add entry' }))).toBe(true)
})

test('stops adding at the most rows allowed when two clicks come before the list does', () => {
	renderAdmin(<Notes initialRows={['first']} max={2} />)
	const addButton = screen.getByRole('button', { name: 'Add entry' })

	act(() => {
		addButton.click()
		addButton.click()
	})

	expect(notes().map((input) => input.value)).toEqual(['first', ''])
})

test('stops removing at the fewest rows allowed when two clicks come before the list does', () => {
	renderAdmin(<Notes initialRows={['first', 'second']} min={1} />)
	const removeButtons = screen.getAllByRole('button', { name: 'Remove entry' })

	act(() => {
		removeButtons[0]?.click()
		removeButtons[1]?.click()
	})

	expect(notes().map((input) => input.value)).toEqual(['second'])
})

test('stops removing at the fewest rows allowed', () => {
	renderAdmin(<Notes initialRows={['first']} min={1} />)

	expect(isDisabled(screen.getByRole('button', { name: 'Remove entry' }))).toBe(true)
})

test('holds the add button back when the most rows allowed is not a number', () => {
	renderAdmin(<Notes initialRows={['first']} max={Number.NaN} />)

	expect(isDisabled(screen.getByRole('button', { name: 'Add entry' }))).toBe(true)
})

test('shows the rows the owner holds even below the fewest rows allowed', () => {
	const onRowsChange = vi.fn()
	renderAdmin(<Notes initialRows={[]} min={1} onRowsChange={onRowsChange} />)

	expect(notes()).toEqual([])
	expect(onRowsChange).not.toHaveBeenCalled()
})
