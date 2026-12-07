// SPDX-License-Identifier: Apache-2.0

import { render, screen, within } from '@testing-library/react'
import { __, resetLocaleData, setLocaleData } from '@wordpress/i18n'
import { audio, file, image, video } from '@wordpress/icons'
import { Button, Icon } from '@wordpress/ui'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, expect, expectTypeOf, test, vi } from 'vitest'

import { FileRow, FileRowList } from '../src/index'
import type { FileRowProps } from '../src/index'
import spanish from '../src/list-chrome/es-ES.js'
import { installTestEnvironment, renderAdmin, textClasses } from '../src/testing.js'

vi.mock('@wordpress/i18n', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@wordpress/i18n')>()
	return { ...actual, __: vi.fn(actual.__) }
})

installTestEnvironment()
beforeEach(() => {
	vi.mocked(__).mockClear()
})
afterEach(() => {
	resetLocaleData()
})

/** The name, size and media type every file row asks for. */
interface RequiredFileFields {
	name: string
	fileSize: string
	mimeType: string
}

/** The address the sample contract downloads from. */
const CONTRACT_DOWNLOAD_URL = 'https://example.com/files/1'

/** The address the sample photo opens in a new tab. */
const PHOTO_PREVIEW_URL = 'https://example.com/files/2'

/** The row of a contract the reader can download. */
const CONTRACT_ROW: FileRowProps = {
	name: 'contract.pdf',
	fileSize: '694 B',
	mimeType: 'application/pdf',
	downloadUrl: CONTRACT_DOWNLOAD_URL,
}

/** The row of an archive the reader cannot download, with the reason why. */
const ARCHIVE_ROW: FileRowProps = {
	name: 'archive.zip',
	fileSize: '24 MB',
	mimeType: 'application/zip',
	unavailableReason: 'Too large to keep',
}

/**
 * Draws one file row in a file list inside the design system host.
 * @param props - The props of the row.
 * @returns The testing library render result.
 */
function renderFileRow(props: FileRowProps) {
	return renderAdmin(
		<FileRowList>
			<FileRow {...props} />
		</FileRowList>,
	)
}

/**
 * Returns the path data of every path inside an element.
 * @param element - The element holding the drawing.
 * @returns The path data, joined in source order.
 */
function pathDataOf(element: Element): string {
	return [...element.querySelectorAll('path')].map((path) => path.getAttribute('d') ?? '').join(' ')
}

/**
 * Returns the path data a design system icon draws.
 * @param icon - The icon to draw.
 * @returns The path data of every path it draws.
 */
function iconPath(icon: ComponentProps<typeof Icon>['icon']): string {
	const { container, unmount } = render(<Icon icon={icon} />)
	const pathData = pathDataOf(container)
	unmount()
	return pathData
}

/**
 * Returns the path data the tile of a file row draws for a media type.
 * @param mimeType - The media type of the file.
 * @returns The path data of the tile icon.
 */
function tileIconPath(mimeType: string): string {
	const { container, unmount } = renderFileRow({ ...CONTRACT_ROW, mimeType })
	const pathData = pathDataOf(container.querySelector('.godmin-file-row__tile') as Element)
	unmount()
	return pathData
}

/**
 * Returns the size and type line of the file row on the page.
 * @param container - The element the row was rendered into.
 * @returns The text of the line.
 */
function sizeAndTypeLine(container: HTMLElement): string {
	return container.querySelector('.godmin-file-row__size-and-type')?.textContent ?? ''
}

test('renders each row as an item of one list, in the order given', () => {
	const { container } = renderAdmin(
		<FileRowList>
			<FileRow {...CONTRACT_ROW} name="third.pdf" />
			<FileRow {...CONTRACT_ROW} name="first.pdf" />
			<FileRow {...CONTRACT_ROW} name="second.pdf" />
		</FileRowList>,
	)

	const items = within(screen.getByRole('list')).getAllByRole('listitem')
	expect(items.map((item) => item.querySelector('.godmin-file-row__name')?.textContent)).toEqual([
		'third.pdf',
		'first.pdf',
		'second.pdf',
	])
	expect(items.every((item) => item.classList.contains('godmin-file-row'))).toBe(true)
	expect(container.querySelector('ul.godmin-file-list')).toBe(screen.getByRole('list'))
})

test('names the list by the heading it points at', () => {
	renderAdmin(
		<>
			<h3 id="files-heading">Files</h3>
			<FileRowList aria-labelledby="files-heading">
				<FileRow {...CONTRACT_ROW} />
			</FileRowList>
		</>,
	)

	expect(screen.getByRole('list', { name: 'Files' })).not.toBeNull()
})

test('keeps the list role that a list with no markers loses in some screen readers', () => {
	renderFileRow(CONTRACT_ROW)

	expect(screen.getByRole('list').getAttribute('role')).toBe('list')
})

test('draws the image icon on the tile of an image/png file', () => {
	expect(tileIconPath('image/png')).toBe(iconPath(image))
})

test('draws the video icon on the tile of a video/mp4 file', () => {
	expect(tileIconPath('video/mp4')).toBe(iconPath(video))
})

test('draws the audio icon on the tile of an audio/mpeg file', () => {
	expect(tileIconPath('audio/mpeg')).toBe(iconPath(audio))
})

test('draws the file icon on the tile of an application/pdf file and of a message/rfc822 file', () => {
	const fileIconPath = iconPath(file)

	expect(tileIconPath('application/pdf')).toBe(fileIconPath)
	expect(tileIconPath('message/rfc822')).toBe(fileIconPath)
})

test('hides the tile from assistive technology, since the size and type line names the type', () => {
	const { container } = renderFileRow(CONTRACT_ROW)

	expect(container.querySelector('.godmin-file-row__tile')?.getAttribute('aria-hidden')).toBe('true')
})

test('shows the size and the extension in capitals, 694 B, PDF for contract.pdf', () => {
	const { container } = renderFileRow(CONTRACT_ROW)

	expect(sizeAndTypeLine(container)).toBe('694 B, PDF')
})

test('shows the size alone for a name with no extension and for a name that ends in a dot', () => {
	const noExtensionRow = renderFileRow({ ...CONTRACT_ROW, name: 'invoice', fileSize: '48 KB' })
	expect(sizeAndTypeLine(noExtensionRow.container)).toBe('48 KB')
	noExtensionRow.unmount()

	const trailingDotRow = renderFileRow({ ...CONTRACT_ROW, name: 'invoice.', fileSize: '48 KB' })
	expect(sizeAndTypeLine(trailingDotRow.container)).toBe('48 KB')
})

test("words the size and type line through the Spanish catalogue's comma pattern", () => {
	setLocaleData(spanish)
	const { container } = renderFileRow(CONTRACT_ROW)

	expect(__).toHaveBeenCalledWith('%1$s, %2$s')
	expect(spanish['%1$s, %2$s']).toEqual(['%1$s, %2$s'])
	expect(sizeAndTypeLine(container)).toBe('694 B, PDF')
})

test('shows the name as plain text with no preview address', () => {
	const { container } = renderFileRow(CONTRACT_ROW)

	const name = container.querySelector('.godmin-file-row__name') as Element
	expect(name.textContent).toBe('contract.pdf')
	expect(name.querySelector('a')).toBeNull()
})

test('shows the name as a link to the preview address that opens a new tab, in the body text of a plain name', () => {
	const { container } = renderFileRow({
		name: 'photo.jpg',
		fileSize: '1.2 MB',
		mimeType: 'image/jpeg',
		previewUrl: PHOTO_PREVIEW_URL,
		downloadUrl: PHOTO_PREVIEW_URL,
	})

	const name = container.querySelector('.godmin-file-row__name') as Element
	expect([...name.classList]).toEqual(expect.arrayContaining(textClasses('body-md')))
	const nameLink = name.querySelector('a') as HTMLAnchorElement
	expect(nameLink.textContent).toContain('photo.jpg')
	expect(nameLink.getAttribute('href')).toBe(PHOTO_PREVIEW_URL)
	expect(nameLink.getAttribute('target')).toBe('_blank')
	expect(nameLink.hasAttribute('download')).toBe(false)
})

test('links Download to the download address and gives the file name as the saved name', () => {
	renderFileRow(CONTRACT_ROW)

	const downloadLink = screen.getByRole('link', { name: 'Download “contract.pdf”' })
	expect(downloadLink.getAttribute('href')).toBe(CONTRACT_DOWNLOAD_URL)
	expect(downloadLink.getAttribute('download')).toBe('contract.pdf')
	expect(downloadLink.hasAttribute('target')).toBe(false)
})

test('names the Download link after its file, Download “contract.pdf”', () => {
	const { container } = renderFileRow(CONTRACT_ROW)

	expect(container.querySelector('.godmin-file-row__download')?.getAttribute('aria-label')).toBe(
		'Download “contract.pdf”',
	)
})

test('shows the reason as a paragraph in place of the Download link for a file that cannot be downloaded', () => {
	const { container } = renderFileRow(ARCHIVE_ROW)

	const reason = container.querySelector('.godmin-file-row__text p.godmin-file-row__reason') as Element
	expect(reason.textContent).toBe('Too large to keep')
	expect(container.querySelector('.godmin-file-row__size-and-type')?.compareDocumentPosition(reason)).toBe(
		Node.DOCUMENT_POSITION_FOLLOWING,
	)
	expect(screen.queryByRole('link')).toBeNull()
})

test("draws the app's controls after the Download link", () => {
	const { container } = renderFileRow({ ...CONTRACT_ROW, actions: <Button size="compact">Delete</Button> })

	const actions = container.querySelector('.godmin-file-row__actions') as HTMLElement
	const downloadLink = within(actions).getByRole('link', { name: 'Download “contract.pdf”' })
	const deleteButton = within(actions).getByRole('button', { name: 'Delete' })
	expect(downloadLink.compareDocumentPosition(deleteButton)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
})

test('leaves the controls box empty for an unavailable file with no controls, so the stylesheet hides it', () => {
	const { container } = renderFileRow(ARCHIVE_ROW)

	expect(container.querySelector('.godmin-file-row__actions:empty')).not.toBeNull()
})

test('takes a download address or a reason and never both, by type', () => {
	expectTypeOf<RequiredFileFields & { downloadUrl: string }>().toExtend<FileRowProps>()
	expectTypeOf<RequiredFileFields & { unavailableReason: string }>().toExtend<FileRowProps>()
	expectTypeOf<RequiredFileFields & { downloadUrl: string; unavailableReason: string }>().not.toExtend<FileRowProps>()
	expectTypeOf<RequiredFileFields>().not.toExtend<FileRowProps>()
})
