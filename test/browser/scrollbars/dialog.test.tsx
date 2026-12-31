// SPDX-License-Identifier: Apache-2.0

import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'

import { ConfirmDialog } from '../../../src/index.js'

/** How tall the page grows, well past the window, so the page scrolls. */
const TALL = '3000px'

/** Renders a page taller than the window, outside the admin frame, a line in its middle, under a confirm if asked. */
function TallPage({ isConfirmOpen }: { isConfirmOpen: boolean }) {
	return (
		<>
			<div style={{ blockSize: TALL }}>
				<p style={{ inlineSize: '200px', marginInline: 'auto' }}>Reports</p>
			</div>
			{isConfirmOpen ? (
				<ConfirmDialog
					title="Empty the trash?"
					confirmLabel="Empty trash"
					cancelLabel="Cancel"
					onConfirm={() => undefined}
					onClose={() => {}}
				/>
			) : null}
		</>
	)
}

test('moves nothing on a page with a real scrollbar as a confirm opens over it', async () => {
	const { rerender } = render(<TallPage isConfirmOpen={false} />)
	const line = screen.getByText('Reports')
	const lineBoxBefore = line.getBoundingClientRect()
	expect(window.innerWidth - document.documentElement.clientWidth, 'the width of the real scrollbar').toBeGreaterThan(0)

	rerender(<TallPage isConfirmOpen />)
	const popup = await screen.findByRole('alertdialog')
	await expect.poll(() => popup.hasAttribute('data-starting-style')).toBe(false)
	await Promise.all(popup.getAnimations().map(async (transition) => transition.finished))

	const lineBoxAfter = line.getBoundingClientRect()
	expect([lineBoxAfter.left, lineBoxAfter.width], 'the line once the confirm opened').toEqual([
		lineBoxBefore.left,
		lineBoxBefore.width,
	])
})
