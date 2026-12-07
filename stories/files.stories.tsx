// SPDX-License-Identifier: Apache-2.0

import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '@wordpress/ui'
import { expect, within } from 'storybook/test'

import { FileRow, FileRowList } from '../src/file-list.js'
import { Page, SectionTitle } from '../src/page.js'
import { Admin, onlyAt } from './frames.js'
import { meets } from './measure.js'

/** A file name with no space in it, longer than a phone is wide. */
const LONG_NAME = 'maria-perez-signed-contract-2026-11-30-final-version.pdf'

/** The window the desktop story opens at, for its play and its shot. */
const DESKTOP = { viewport: { value: 'desktop', isRotated: false } }

/** Renders a message page whose files show as a file list, one row of each kind a mail card shows. */
function MessageFilesPage() {
	return (
		<Admin>
			<Page title="Message">
				<SectionTitle id="files-heading">Files</SectionTitle>
				<FileRowList aria-labelledby="files-heading">
					<FileRow
						name="contract.pdf"
						fileSize="694 B"
						mimeType="application/pdf"
						downloadUrl="https://example.com/files/1"
					/>
					<FileRow
						name="photo.jpg"
						fileSize="1.2 MB"
						mimeType="image/jpeg"
						previewUrl="https://example.com/files/2"
						downloadUrl="https://example.com/files/2"
						actions={
							<Button variant="minimal" size="compact">
								Delete
							</Button>
						}
					/>
					<FileRow name="clip.mp4" fileSize="8.4 MB" mimeType="video/mp4" downloadUrl="https://example.com/files/3" />
					<FileRow
						name="voice-note.mp3"
						fileSize="512 KB"
						mimeType="audio/mpeg"
						downloadUrl="https://example.com/files/4"
					/>
					<FileRow name={LONG_NAME} fileSize="2.1 MB" mimeType="application/pdf" downloadUrl="https://example.com/files/5" />
					<FileRow
						name="archive.zip"
						fileSize="24 MB"
						mimeType="application/zip"
						unavailableReason="Too large to keep"
					/>
				</FileRowList>
			</Page>
		</Admin>
	)
}

/** Returns the row of the story whose file has the given name. */
function rowOf(canvasElement: HTMLElement, name: string): HTMLElement {
	const row = within(canvasElement)
		.getAllByRole('listitem')
		.find((item) => item.querySelector('.godmin-file-row__name')?.textContent?.startsWith(name))
	if (row === undefined) {
		throw new Error(`no file row is named ${name}`)
	}
	return row
}

/** Checks the tile of every row of the story is a square of the given size. */
async function checkTileSize(canvasElement: HTMLElement, size: number) {
	for (const tile of canvasElement.querySelectorAll('.godmin-file-row__tile')) {
		const box = tile.getBoundingClientRect()
		await meets(box.width, size, 'the tile width')
		await meets(box.height, size, 'the tile height')
	}
}

/** Checks the long name wraps and its Download link stays beside it, inside the row. */
async function checkLongNameWraps(canvasElement: HTMLElement) {
	const row = rowOf(canvasElement, LONG_NAME)
	const nameBox = (row.querySelector('.godmin-file-row__name') as HTMLElement).getBoundingClientRect()
	const linkBox = within(row).getByRole('link', { name: `Download “${LONG_NAME}”` }).getBoundingClientRect()
	await expect(nameBox.height, 'the long name takes more than one line').toBeGreaterThan(20)
	await expect(linkBox.left, 'the link sits after the name').toBeGreaterThanOrEqual(nameBox.right)
	await expect(linkBox.right, 'the link stays inside the row').toBeLessThanOrEqual(row.getBoundingClientRect().right)
}

const meta = {
	title: 'Components/Files',
	id: 'components-files',
	component: MessageFilesPage,
	parameters: { layout: 'fullscreen', argos: { fitToContent: false } },
} satisfies Meta<typeof MessageFilesPage>

export default meta

type Story = StoryObj<typeof meta>

export const FileRows: Story = {
	name: 'File rows',
	globals: DESKTOP,
	play: async ({ canvasElement }) => {
		await checkTileSize(canvasElement, 40)
		const archiveRow = rowOf(canvasElement, 'archive.zip')
		await expect(within(archiveRow).getByText('Too large to keep').tagName).toBe('P')
		await expect(within(archiveRow).queryByRole('link')).toBeNull()
	},
}

export const FileRowsOnAPhone: Story = {
	name: 'File rows on a phone',
	...onlyAt('phone'),
	play: async ({ canvasElement }) => {
		await checkTileSize(canvasElement, 32)
		await checkLongNameWraps(canvasElement)
	},
}
