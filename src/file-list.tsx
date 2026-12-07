// SPDX-License-Identifier: Apache-2.0

import { __, sprintf } from '@wordpress/i18n'
import { audio, download, file, image, video } from '@wordpress/icons'
import { ButtonLink, Icon, Link, Text, Tooltip } from '@wordpress/ui'
import type { ComponentProps, ReactNode } from 'react'

/** What a file list needs. */
export interface FileRowListProps {
	/** The rows, each a FileRow the caller keys by its own id, in the order they read. */
	children: ReactNode
	/** The id of the visible heading that names the list. */
	'aria-labelledby'?: string
}

/** What every file row needs. */
interface FileRowBaseProps {
	/** The file name, shown as the row title and given to the download as the saved name. */
	name: string
	/** The file size as the reader reads it, such as 694 B. */
	fileSize: string
	/** The file's media type, such as application/pdf, which picks the tile icon. */
	mimeType: string
	/** The address the name opens in a new tab, the name plain text when absent. */
	previewUrl?: string
	/** Controls drawn after the Download link, such as a Delete button. */
	actions?: ReactNode
}

/** A file the reader can download. */
interface DownloadableFileRowProps extends FileRowBaseProps {
	/** The address the Download link saves the file from. */
	downloadUrl: string
	/** None, since a file the reader can download needs no reason. */
	unavailableReason?: never
}

/** A file the reader cannot download. */
interface UnavailableFileRowProps extends FileRowBaseProps {
	/** Why the file cannot be downloaded, shown under its size and type. */
	unavailableReason: string
	/** None, since a file the reader cannot download has no address. */
	downloadUrl?: never
}

/** What one row of a file list needs, a download address or the reason there is none. */
export type FileRowProps = DownloadableFileRowProps | UnavailableFileRowProps

/**
 * Returns the icon WordPress draws for a media type.
 * @param mimeType - The media type, such as image/png.
 * @returns The image, video or audio icon, or the file icon for any other type.
 */
function mediaTypeIcon(mimeType: string): ComponentProps<typeof Icon>['icon'] {
	if (mimeType.startsWith('image/')) {
		return image
	}
	if (mimeType.startsWith('video/')) {
		return video
	}
	return mimeType.startsWith('audio/') ? audio : file
}

/**
 * Returns the size and type line of a file, such as 694 B, PDF.
 * @param fileSize - The size as the reader reads it.
 * @param name - The file name whose extension names the type.
 * @returns The size and the extension in capitals, or the size alone for a name with no extension.
 */
function sizeAndType(fileSize: string, name: string): string {
	const dotIndex = name.lastIndexOf('.')
	const extension = dotIndex === -1 ? '' : name.slice(dotIndex + 1)
	return extension === '' ? fileSize : sprintf(__('%1$s, %2$s'), fileSize, extension.toUpperCase())
}

/**
 * Renders files one under the other in the order given.
 * @param props - The rows and the id of the heading that names the list.
 * @returns The file list element.
 */
export function FileRowList({ children, 'aria-labelledby': headingId }: FileRowListProps) {
	return (
		<ul role="list" className="godmin-file-list" aria-labelledby={headingId}>
			{children}
		</ul>
	)
}

/**
 * Renders one file as a type tile, its name over its size and type, and its Download link or the reason there is none.
 * @param props - The file name, size, media type, addresses or reason, and the extra controls.
 * @returns The file row element.
 */
export function FileRow(props: FileRowProps) {
	const { name, fileSize, mimeType, previewUrl, actions } = props
	return (
		<li className="godmin-file-row">
			<div className="godmin-file-row__summary">
				<span className="godmin-file-row__tile" aria-hidden="true">
					<Icon icon={mediaTypeIcon(mimeType)} className="godmin-file-row__icon" />
				</span>
				<div className="godmin-file-row__text">
					<FileName name={name} previewUrl={previewUrl} />
					<Text render={<div />} className="godmin-file-row__size-and-type">
						{sizeAndType(fileSize, name)}
					</Text>
					{props.unavailableReason === undefined ? null : (
						<Text render={<p />} className="godmin-file-row__reason">
							{props.unavailableReason}
						</Text>
					)}
				</div>
			</div>
			<div className="godmin-file-row__actions">
				{props.downloadUrl === undefined ? null : <DownloadLink name={name} downloadUrl={props.downloadUrl} />}
				{actions}
			</div>
		</li>
	)
}

/**
 * Renders a file name, as a link that opens a new tab when it has a preview address.
 * @param props - The file name and its preview address.
 * @returns The name element.
 */
function FileName({ name, previewUrl }: Pick<FileRowBaseProps, 'name' | 'previewUrl'>) {
	return (
		<Text render={<div />} className="godmin-file-row__name">
			{previewUrl === undefined ? (
				name
			) : (
				<Link href={previewUrl} openInNewTab>
					{name}
				</Link>
			)}
		</Text>
	)
}

/**
 * Renders the square outline link that saves a file, named after it, with Download in its tooltip.
 * @param props - The file name and the address the file is saved from.
 * @returns The link inside its tooltip.
 */
function DownloadLink({ name, downloadUrl }: { name: string; downloadUrl: string }) {
	return (
		<Tooltip.Root>
			<Tooltip.Trigger
				render={
					<ButtonLink
						href={downloadUrl}
						download={name}
						variant="outline"
						size="compact"
						className="godmin-file-row__download"
						aria-label={sprintf(__('Download “%s”'), name)}
					/>
				}
			>
				<ButtonLink.Icon icon={download} />
			</Tooltip.Trigger>
			<Tooltip.Popup>{__('Download')}</Tooltip.Popup>
		</Tooltip.Root>
	)
}
