import { useLayoutEffect, useRef } from 'react'
import type { FocusEvent, ReactNode, Ref } from 'react'

/**
 * Scrolls the trail to a link of it the keyboard moves the focus to, and leaves it still under a press.
 * @param event - The focus event of the link, or of an element in a popup the trail opened.
 */
function scrollToFocusedLink({ currentTarget: trailColumn, target }: FocusEvent<HTMLElement>): void {
	if (trailColumn.contains(target) && target.matches(':focus-visible')) {
		target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
	}
}

/**
 * Renders the box in the middle of the bar that names the screen, an empty start, the trail and the place of the
 * actions, hidden while a Suspense boundary hides the screen that draws it.
 * @param props - The trail ending with the title, and the ref of the place of the actions, none for a PageTitle.
 * @returns The box element.
 */
export function TitleBox({ trail, actionsRef }: { trail: ReactNode; actionsRef?: Ref<HTMLDivElement> }) {
	const box = useRef<HTMLDivElement>(null)
	useLayoutEffect(() => {
		const boxElement = box.current as HTMLDivElement
		boxElement.hidden = false
		return () => {
			boxElement.hidden = true
		}
	}, [])
	return (
		<div className="godmin-bar__box" ref={box}>
			<div className="godmin-bar__box-start" />
			<div className="godmin-bar__box-trail" onFocus={scrollToFocusedLink}>
				{trail}
			</div>
			<div className="godmin-bar__box-end" ref={actionsRef} />
		</div>
	)
}
