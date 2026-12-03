import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'

/**
 * Renders the box in the middle of the bar that names the screen, an empty start, the trail and the actions,
 * hidden while a Suspense boundary hides the screen that draws it.
 * @param props - The trail ending with the title, and the actions.
 * @returns The box element.
 */
export function TitleBox({ trail, actions }: { trail: ReactNode; actions?: ReactNode }) {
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
			{trail}
			<div className="godmin-bar__box-end">{actions}</div>
		</div>
	)
}
