// SPDX-License-Identifier: Apache-2.0

import { render, screen } from '@testing-library/react'
import { Button } from '@wordpress/ui'
import type { ReactNode } from 'react'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { AdminRoot } from '../../src/admin-root.js'
import { FileRow, FileRowList } from '../../src/index.js'

/** A write time limit in milliseconds no test here runs into. */
const LONG_WRITE_TIMEOUT = 60_000

/** A file name with no space or hyphen to break at, longer than a phone is wide. */
const LONG_NAME = 'maria_perez_signed_contract_2026_11_30_final_version_scanned.pdf'

/** The parts of a drawn file row a test measures. */
interface FileRowParts {
	row: HTMLElement
	tile: HTMLElement
	icon: SVGElement
	name: HTMLElement
	downloadLink: HTMLElement
}

/**
 * Draws one downloadable file row at a window width and returns its parts.
 * @param width - The window width in pixels.
 * @param name - The file name, a short one when left out.
 * @param referenceButton - A design system button drawn after the list in the same root, for a test to compare with.
 * @returns The row, its tile, the tile icon, the name and the Download link.
 */
async function renderFileRowAt(
	width: number,
	name = 'contract.pdf',
	referenceButton?: ReactNode,
): Promise<FileRowParts> {
	await page.viewport(width, 800)
	render(
		<AdminRoot writeTimeout={LONG_WRITE_TIMEOUT}>
			<FileRowList>
				<FileRow name={name} fileSize="694 B" mimeType="application/pdf" downloadUrl="https://example.com/files/1" />
			</FileRowList>
			{referenceButton}
		</AdminRoot>,
	)
	const row = screen.getByRole('listitem')
	const tile = row.querySelector('.godmin-file-row__tile') as HTMLElement
	return {
		row,
		tile,
		icon: tile.querySelector('svg') as SVGElement,
		name: row.querySelector('.godmin-file-row__name') as HTMLElement,
		downloadLink: screen.getByRole('link', { name: `Download “${name}”` }),
	}
}

/**
 * Returns the size of an element, rounded to whole pixels.
 * @param element - The element to measure.
 * @returns The width and the height.
 */
function sizeOf(element: Element): [width: number, height: number] {
	const box = element.getBoundingClientRect()
	return [Math.round(box.width), Math.round(box.height)]
}

/**
 * Returns how far an element sits below the top of another, rounded to whole pixels.
 * @param element - The element to measure.
 * @param container - The element it sits in.
 * @returns The distance down from the top of the container.
 */
function offsetDown(element: Element, container: Element): number {
	return Math.round(element.getBoundingClientRect().top - container.getBoundingClientRect().top)
}

/**
 * Returns how far the middle of an element sits from the middle of another, across and down.
 * @param element - The element inside.
 * @param container - The element around it.
 * @returns The two distances in pixels.
 */
function offsetFromMiddle(element: Element, container: Element): [across: number, down: number] {
	const elementBox = element.getBoundingClientRect()
	const containerBox = container.getBoundingClientRect()
	return [
		Math.abs(elementBox.left + elementBox.width / 2 - (containerBox.left + containerBox.width / 2)),
		Math.abs(elementBox.top + elementBox.height / 2 - (containerBox.top + containerBox.height / 2)),
	]
}

test('draws the tile 32px round with an 18px icon, 8px below the top of the row, at 782px', async () => {
	const { row, tile, icon } = await renderFileRowAt(782)

	expect([...sizeOf(tile), offsetDown(tile, row)]).toEqual([32, 32, 8])
	expect(getComputedStyle(tile).borderRadius).toBe('50%')
	expect(sizeOf(icon)).toEqual([18, 18])
	expect(offsetFromMiddle(icon, tile).every((distance) => distance < 0.5)).toBe(true)
})

test('draws the tile 40px with a 24px icon, level with the top of the row, at 783px', async () => {
	const { row, tile, icon } = await renderFileRowAt(783)

	expect([...sizeOf(tile), offsetDown(tile, row)]).toEqual([40, 40, 0])
	expect(sizeOf(icon)).toEqual([24, 24])
	expect(offsetFromMiddle(icon, tile).every((distance) => distance < 0.5)).toBe(true)
})

test('wraps a long unbroken name at 390px and keeps the Download link inside the row', async () => {
	const { row, name, downloadLink } = await renderFileRowAt(390, LONG_NAME)

	const rowBox = row.getBoundingClientRect()
	const nameBox = name.getBoundingClientRect()
	const linkBox = downloadLink.getBoundingClientRect()
	expect(nameBox.height).toBeGreaterThan(20)
	expect(linkBox.left).toBeGreaterThanOrEqual(nameBox.right)
	expect(linkBox.top).toBeLessThan(nameBox.bottom)
	expect(linkBox.right).toBeLessThanOrEqual(rowBox.right)
	expect(rowBox.right).toBeLessThanOrEqual(390)
	expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth)
})

test('draws the Download link as a 32px square in the brand outline look', async () => {
	const { downloadLink } = await renderFileRowAt(
		1280,
		'contract.pdf',
		<Button variant="outline" size="compact">
			Outline
		</Button>,
	)

	const downloadLinkStyle = getComputedStyle(downloadLink)
	const outlineButtonStyle = getComputedStyle(screen.getByRole('button', { name: 'Outline' }))
	expect(sizeOf(downloadLink)).toEqual([32, 32])
	expect([downloadLinkStyle.color, downloadLinkStyle.borderTopColor, downloadLinkStyle.borderTopWidth]).toEqual([
		outlineButtonStyle.color,
		outlineButtonStyle.borderTopColor,
		outlineButtonStyle.borderTopWidth,
	])
})

test('shows Download in a tooltip when the link takes focus', async () => {
	const { downloadLink } = await renderFileRowAt(1280)

	await userEvent.tab()

	expect(document.activeElement).toBe(downloadLink)
	const tooltip = await screen.findByText('Download', {}, { timeout: 2_000 })
	expect(downloadLink.contains(tooltip)).toBe(false)
	expect(tooltip.checkVisibility()).toBe(true)
})

test('paints the tile #f4f4f4 on the default canvas seed', async () => {
	const { tile } = await renderFileRowAt(1280)

	expect(getComputedStyle(tile).backgroundColor).toBe('rgb(244, 244, 244)')
})
