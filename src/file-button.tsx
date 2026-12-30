// SPDX-License-Identifier: Apache-2.0

import { Button, IconButton } from '@wordpress/ui'
import { useRef } from 'react'
import type { ChangeEvent, ComponentProps, ReactNode } from 'react'

interface FileButtonBaseProps {
	/** The file types the dialog offers, as the input `accept` attribute takes them. */
	accept?: string
	/** Whether the reader may choose more than one file. */
	multiple?: boolean
	/** Whether an upload is running, the button then busy. */
	loading?: boolean
	/** The name of the hidden file input. */
	inputLabel?: string
	/** The button look, outline when absent, as a list's main action. */
	variant?: ComponentProps<typeof Button>['variant']
	/** The button tone, the neutral one when absent. */
	tone?: ComponentProps<typeof Button>['tone']
	/** The button size, compact when absent, as a page header button. */
	size?: ComponentProps<typeof Button>['size']
	/** Takes the files the reader chose, never called for a dialog closed with none. */
	onChoose: (files: File[]) => void
}

/** Props for a text file button, with an optional leading icon and accessible full name. */
export interface TextFileButtonProps extends FileButtonBaseProps {
	/** The icon drawn before the label. */
	icon?: ComponentProps<typeof Button.Icon>['icon']
	/** The full name a screen reader says for a button that shows a short word, such as "Upload file and import". */
	label?: string
	/** The button label. */
	children: ReactNode
}

/** Props for an icon-only file button, which requires an icon and an accessible label. */
export interface IconFileButtonProps extends FileButtonBaseProps {
	/** The icon drawn inside the button. */
	icon: ComponentProps<typeof IconButton>['icon']
	/** The accessible name and tooltip of the icon button. */
	label: string
	/** Omitted for an icon-only button. */
	children?: undefined
}

export type FileButtonProps = TextFileButtonProps | IconFileButtonProps

/**
 * Empties the input, then hands the files it held to the handler, none for a closed dialog.
 * @param event - The change the input reported.
 * @param onChoose - Takes the files the reader chose.
 */
function handOver(event: ChangeEvent<HTMLInputElement>, onChoose: (files: File[]) => void): void {
	const files = Array.from(event.target.files ?? [])
	event.target.value = ''
	if (files.length > 0) {
		onChoose(files)
	}
}

/**
 * Renders a text or icon-only button, outline, neutral and compact unless told otherwise, that opens the file dialog
 * of a hidden file input.
 * @param props - The file types, the many and loading flags, the icon, the input name, the full name, the look, the
 * handler, and the optional text label.
 * @returns The button beside its hidden input.
 */
export function FileButton({
	accept,
	multiple = false,
	loading = false,
	icon,
	inputLabel,
	label,
	variant = 'outline',
	tone = 'neutral',
	size = 'compact',
	onChoose,
	children,
}: FileButtonProps) {
	const input = useRef<HTMLInputElement>(null)
	const openDialog = () => (input.current as HTMLInputElement).click()
	const trigger =
		children === undefined && icon !== undefined && label !== undefined ? (
			<IconButton
				icon={icon}
				label={label}
				variant={variant}
				tone={tone}
				size={size}
				loading={loading}
				onClick={openDialog}
			/>
		) : (
			<Button
				variant={variant}
				tone={tone}
				size={size}
				aria-label={label}
				loading={loading}
				onClick={openDialog}
			>
				{icon === undefined ? null : <Button.Icon icon={icon} />}
				{children}
			</Button>
		)
	return (
		<>
			{trigger}
			<input
				ref={input}
				type="file"
				accept={accept}
				multiple={multiple}
				hidden
				aria-label={inputLabel}
				onChange={(event) => handOver(event, onChoose)}
			/>
		</>
	)
}
