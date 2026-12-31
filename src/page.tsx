/* oxlint-disable react/only-export-components -- the page kit ships its parts
   beside the type they share. */
import { _x } from '@wordpress/i18n'
import { Button, Notice, Stack, Text } from '@wordpress/ui'
import {
	Children,
	Suspense,
	createContext,
	isValidElement,
	useCallback,
	useContext,
	useImperativeHandle,
	useLayoutEffect,
	useRef,
	useState,
} from 'react'
import type { ComponentProps, HTMLAttributes, ReactNode, Ref } from 'react'
import { createPortal } from 'react-dom'

import { isEmptyNode } from './empty-node.js'
import { FrameContext } from './frame-state.js'
import { LoadingScreen } from './loading.js'
import { useActionsSlot, usePageActions } from './page-actions.js'
import { PageBreadcrumbs, TrailEndProvider } from './page-breadcrumbs.js'
import { useReportTitle } from './screen-title.js'
import { TitleBox } from './title-box.js'
import { WIDE_LIST_CLASS, useWideList } from './wide-list.js'

type TextVariant = ComponentProps<typeof Text>['variant']

/** The level of a page title, 1 or 2 as asked, and in a frame with a bar 1 for the screen's title and 2 for others. */
type PageLevel = 1 | 2

/** The heading element a level renders as. */
type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4'

/** The level of the title of the Page or not found screen around a part, which its sections sit under, 1 by default. */
export const PageLevelContext = createContext<PageLevel>(1)

/** How many Pages hold a part, 0 outside any Page. */
const PageDepthContext = createContext(0)

/**
 * Returns how many Pages hold a part.
 * @returns The count, 0 outside any Page.
 */
export function usePageDepth(): number {
	return useContext(PageDepthContext)
}

/**
 * Returns the heading element of a level.
 * @param level - The heading level, 1 to 4.
 * @returns The element name.
 */
function headingTag(level: number): HeadingTag {
	return `h${level}` as HeadingTag
}

/**
 * Returns the heading element one level under the title of the Page around it, an h2 outside any Page.
 * @returns The element name.
 */
export function useHeadingUnderPage(): HeadingTag {
	return headingTag(useContext(PageLevelContext) + 1)
}

/** Where a screen draws its title: in the box of the bar, in the page, or nowhere until the frame answers. */
type TitlePlace = { kind: 'box'; slot: HTMLElement } | { kind: 'page' } | { kind: 'pending' }

/** A title drawn in the page. */
const IN_PAGE: TitlePlace = { kind: 'page' }

/** A title drawn nowhere yet. */
const PENDING_PLACE: TitlePlace = { kind: 'pending' }

/**
 * Returns where a screen draws its title: in the page at once below 782px under a bar, else nowhere until the frame
 * answers, then in the box of the bar, or in the page with no bar or once another title is deeper.
 * @param isDeepest - Whether the screen's title is the deepest, undefined until the frame answers.
 * @returns The place of the title.
 */
function useTitlePlace(isDeepest: boolean | undefined): TitlePlace {
	const { isSmallViewport, slot } = useContext(FrameContext)
	if (isSmallViewport && slot !== null) {
		return IN_PAGE
	}
	if (isDeepest === undefined) {
		return PENDING_PLACE
	}
	return slot === null || !isDeepest ? IN_PAGE : { kind: 'box', slot }
}

/**
 * Returns the heading level of a title that can name the screen: in a frame with a bar 1 at every width, or 2 while
 * another title outranks it, whatever the screen asked, and elsewhere the level the screen asked for.
 * @param requestedLevel - The level the screen asked for, its headingLevel or level.
 * @param isOutranked - Whether a deeper title, or the Page around a PageTitle, outranks it.
 * @returns The heading level.
 */
function useTitleLevel(requestedLevel: PageLevel, isOutranked: boolean): PageLevel {
	const { hasBar } = useContext(FrameContext)
	if (!hasBar) {
		return requestedLevel
	}
	return isOutranked ? 2 : 1
}

/**
 * Renders the trail of a screen that gives none of its own: a navigation named Breadcrumbs, holding its title alone.
 * @returns The navigation element.
 */
function TitleOnlyBreadcrumbs() {
	return <PageBreadcrumbs label={_x('Breadcrumbs', 'aria label')}>{null}</PageBreadcrumbs>
}

/**
 * Renders a screen's title as the page heading, and reports its text to the frame when no Page holds it. From
 * 782px in a frame with a bar, while that text is the deepest title, it shows in the box of the bar instead. In a
 * frame with a bar it is the h1, or an h2 inside a Page or while another title names the screen, whatever its level
 * says.
 * @param props - The title text, the type scale to render it at, its heading level outside a frame with a bar, 1 when
 * absent, and whether it only names the kind of record while the record loads, false when absent.
 * @returns The page title element, the box drawn into the bar, or nothing.
 */
export function PageTitle({
	children,
	variant = 'heading-lg',
	level = 1,
	isRecordLoading = false,
}: {
	children: ReactNode
	variant?: TextVariant
	level?: PageLevel
	isRecordLoading?: boolean
}) {
	const isOutsidePage = useContext(PageDepthContext) === 0
	const reportedTitle = isOutsidePage && typeof children === 'string' ? children : undefined
	const isDeepest = useReportTitle(reportedTitle, 0, isRecordLoading)
	const place = useTitlePlace(isDeepest)
	const isOutranked = !isOutsidePage || (reportedTitle !== undefined && isDeepest === false)
	const titleLevel = useTitleLevel(level, isOutranked)
	if (place.kind === 'pending') {
		return null
	}
	if (place.kind === 'box') {
		const trail = (
			<TrailEndProvider title={reportedTitle as string} level={titleLevel} isInTitleBox>
				<TitleOnlyBreadcrumbs />
			</TrailEndProvider>
		)
		return createPortal(<TitleBox trail={trail} />, place.slot)
	}
	const Heading = headingTag(titleLevel)
	return (
		<Text variant={variant} render={<Heading />}>
			{children}
		</Text>
	)
}

/**
 * Renders a section heading one size step above the field labels, one level deeper under a Page whose title is an h2.
 * @param props - The heading text, its rank under a page title that is the h1, and the id and tab index a screen
 * moves focus with.
 * @returns The section heading element.
 */
export function SectionTitle({
	children,
	level = 2,
	id,
	tabIndex,
}: {
	children: ReactNode
	level?: 2 | 3
	id?: string
	tabIndex?: number
}) {
	const pageLevel = useContext(PageLevelContext)
	const Heading = headingTag(level + pageLevel - 1)
	return (
		<Text variant={level === 2 ? 'heading-lg' : 'heading-md'} render={<Heading />} id={id} tabIndex={tabIndex}>
			{children}
		</Text>
	)
}

export interface PageProps {
	title: string
	subtitle?: string
	actions?: ReactNode
	tabs?: ReactNode
	/** The details of a record, in a fixed column at the end of the page. */
	aside?: ReactNode
	/** The name of the details column. */
	asideLabel?: string
	/** The links back to what a record belongs to, one PageBreadcrumbs whose list the title ends. */
	breadcrumbs?: ReactNode
	isList?: boolean
	/** The name of the list group. */
	listLabel?: string
	/** The ref to the list. */
	listRef?: Ref<HTMLDivElement>
	className?: string
	/** The page title's level in a frame with no bar or outside any frame, 1 when absent, 2 for a Page inside another. */
	headingLevel?: PageLevel
	children: ReactNode
}

/**
 * Returns the role and the name of the details column given a label.
 * @param label - The name of the details column.
 * @returns The region role and the name, or nothing with no label.
 */
function namedRegion(label: string | undefined): HTMLAttributes<HTMLDivElement> {
	return label === undefined ? {} : { role: 'region', 'aria-label': label }
}

/**
 * Returns the props that let code focus a list with a name or a ref, and name a list group given a label.
 * @param label - The name of the list group.
 * @param hasRef - Whether code holds a ref to the list.
 * @returns A tab index that keeps the list out of the tab order, and the group role and the name of a named one.
 */
function listAttributes(label: string | undefined, hasRef: boolean): HTMLAttributes<HTMLDivElement> {
	const focusAttributes = label === undefined && !hasRef ? {} : { tabIndex: -1 }
	const groupAttributes = label === undefined ? {} : { role: 'group', 'aria-label': label }
	return { ...focusAttributes, ...groupAttributes }
}

/**
 * Renders the list of a page, marked wide while its DataViews table is wider than its space.
 * @param props - The name of the list group, the ref code holds to it, and the list.
 * @returns The list element.
 */
function PageList({
	label,
	listRef,
	children,
}: {
	label?: string
	listRef?: Ref<HTMLDivElement>
	children: ReactNode
}) {
	const listElement = useRef<HTMLDivElement>(null)
	const isWide = useWideList(listElement)
	useImperativeHandle(listRef, () => listElement.current as HTMLDivElement, [])
	return (
		<div
			className={isWide ? `godmin-page__list ${WIDE_LIST_CLASS}` : 'godmin-page__list'}
			ref={listElement}
			{...listAttributes(label, listRef !== undefined)}
		>
			{children}
		</div>
	)
}

/** Whether the breadcrumbs of a page draw its title, and the function a trail registers the title with. */
interface TrailTitle {
	/** Whether the breadcrumbs draw no title. */
	isTitleMissing: boolean
	/** Tells the page its title is drawn, and returns what tells it the title is gone. */
	registerTitle: () => () => void
}

/**
 * Watches whether the breadcrumbs of a page draw its title.
 * @param breadcrumbs - What the page was given.
 * @returns Whether the title is missing, and the function a trail registers it with.
 */
function useTrailTitle(breadcrumbs: ReactNode): TrailTitle {
	const [isMounted, setIsMounted] = useState(false)
	const [titleCount, setTitleCount] = useState(0)
	const registerTitle = useCallback(() => {
		setTitleCount((count) => count + 1)
		return () => setTitleCount((count) => count - 1)
	}, [])
	useLayoutEffect(() => setIsMounted(true), [])
	return { isTitleMissing: isMounted ? titleCount === 0 : isEmptyNode(breadcrumbs), registerTitle }
}

/** What the trail of a page is drawn from. */
interface PageTrailProps {
	/** The title the trail ends with. */
	title: string
	/** The heading level of the title. */
	level: PageLevel
	/** The breadcrumbs the page was given. */
	breadcrumbs?: ReactNode
	/** Whether the trail sits in the box of the bar. */
	isInTitleBox: boolean
}

/**
 * Renders the trail of a page ending with its title: the breadcrumbs it was given, then a trail of its own while they
 * draw no title or still wait on a promise.
 * @param props - The title, its heading level, the breadcrumbs and whether the trail sits in the box of the bar.
 * @returns The trail.
 */
function PageTrail({ breadcrumbs, ...trailEnd }: PageTrailProps) {
	const { isTitleMissing, registerTitle } = useTrailTitle(breadcrumbs)
	return (
		<>
			<TrailEndProvider {...trailEnd} registerTitle={registerTitle}>
				<Suspense fallback={null}>{breadcrumbs}</Suspense>
			</TrailEndProvider>
			{isTitleMissing ? (
				<TrailEndProvider {...trailEnd}>
					<TitleOnlyBreadcrumbs />
				</TrailEndProvider>
			) : null}
		</>
	)
}

/** What the top of a page shows: its title and trail, its actions and its subtitle. */
interface PageHeaderProps {
	/** Where the title is drawn. */
	place: TitlePlace
	/** The title. */
	title: string
	/** The heading level of the title. */
	level: PageLevel
	/** The breadcrumbs before the title. */
	breadcrumbs?: ReactNode
	/** The actions at the end of the title row. */
	actions?: ReactNode
	/** The line under the title. */
	subtitle?: string
}

/**
 * Renders the header a page draws above its content: its trail and its actions in one row, and its subtitle under them.
 * @param props - The trail, the actions, undefined for a page with none, the ref of their row, and the subtitle.
 * @returns The header element.
 */
function InPageHeader({
	trail,
	actions,
	actionsRef,
	subtitle,
}: {
	trail: ReactNode
	actions: ReactNode
	actionsRef?: Ref<HTMLDivElement>
	subtitle: ReactNode
}) {
	return (
		<Stack direction="column" className="godmin-page__header">
			<Stack direction="row" wrap="wrap" gap="md" align="center" justify="space-between" className="godmin-page__head">
				{trail}
				{actions !== undefined && (
					<Stack direction="row" gap="sm" align="center" ref={actionsRef}>
						{actions}
					</Stack>
				)}
			</Stack>
			{subtitle}
		</Stack>
	)
}

/**
 * Renders the top of a page under a bar: its trail and actions in the box of the bar with its subtitle as the page's
 * first line, or the header, its actions the same ones in both.
 * @param props - The middle of the bar, whether the title is drawn there, the trail, the actions and the subtitle.
 * @returns The box drawn into the bar or the header, and the actions drawn into either.
 */
function PageHeaderUnderBar({
	slot,
	isInTitleBox,
	trail,
	actions,
	subtitle,
}: {
	slot: HTMLElement
	isInTitleBox: boolean
	trail: ReactNode
	actions: ReactNode
	subtitle: ReactNode
}) {
	const { actionsPortal, actionsPlaceRef } = usePageActions(actions, slot)
	return (
		<>
			{isInTitleBox ? (
				<>
					{createPortal(<TitleBox trail={trail} actionsRef={actionsPlaceRef} />, slot)}
					{subtitle}
				</>
			) : (
				<InPageHeader
					trail={trail}
					actions={actions === undefined ? undefined : null}
					actionsRef={actionsPlaceRef}
					subtitle={subtitle}
				/>
			)}
			{actionsPortal}
		</>
	)
}

/**
 * Renders the top of a page: its title, trail, actions and subtitle, or nothing until the frame answers.
 * @param props - Where the title is drawn, the title, its level, the breadcrumbs, the actions and the subtitle.
 * @returns The box drawn into the bar beside the subtitle, the header, or nothing.
 */
function PageHeader({ place, title, level, breadcrumbs, actions, subtitle }: PageHeaderProps) {
	const actionsSlot = useActionsSlot(useContext(FrameContext).slot)
	if (place.kind === 'pending') {
		return null
	}
	const isInTitleBox = place.kind === 'box'
	const trail = <PageTrail title={title} level={level} breadcrumbs={breadcrumbs} isInTitleBox={isInTitleBox} />
	const subtitleParagraph =
		subtitle === undefined ? null : (
			<Text variant="body-md" render={<p />} className="godmin-page__subtitle">
				{subtitle}
			</Text>
		)
	const parts = { trail, actions, subtitle: subtitleParagraph }
	return actionsSlot === null ? (
		<InPageHeader {...parts} />
	) : (
		<PageHeaderUnderBar slot={actionsSlot} isInTitleBox={isInTitleBox} {...parts} />
	)
}

/**
 * Tells whether a page waits for its record: its whole content is one LoadingScreen element and it has no aside.
 * @param aside - The aside the page was given.
 * @param children - The content the page was given.
 * @returns Whether the page holds nothing but that LoadingScreen.
 */
function waitsForRecord(aside: ReactNode, children: ReactNode): boolean {
	const content = Children.toArray(children)
	return aside === undefined && content.length === 1 && isValidElement(content[0]) && content[0].type === LoadingScreen
}

/**
 * Renders a screen: a header with the trail ending in the title, the actions and the subtitle, then optional tabs
 * and the content, and reports its title to the frame, as waiting while it holds nothing but one LoadingScreen.
 * From 782px in a frame with a bar, while its title is the deepest, the trail and the actions show in the box of
 * the bar and the subtitle is the page's first line. In a frame with a bar its title is the h1 at every width while
 * it names the screen and an h2 while another Page does, whatever headingLevel says, its sections one level under it.
 * @param props - The title, subtitle, actions, tabs, aside and its name, breadcrumbs, list flag, list name and ref,
 * extra class, title level outside a frame with a bar, and content.
 * @returns The page element.
 */
export function Page({
	title,
	subtitle,
	actions,
	tabs,
	aside,
	asideLabel,
	breadcrumbs,
	isList = false,
	listLabel,
	listRef,
	className,
	headingLevel = 1,
	children,
}: PageProps) {
	const classes = className === undefined ? 'godmin-page' : `godmin-page ${className}`
	const depth = useContext(PageDepthContext) + 1
	const isDeepest = useReportTitle(title, depth, waitsForRecord(aside, children))
	const place = useTitlePlace(isDeepest)
	const level = useTitleLevel(headingLevel, isDeepest === false)
	return (
		<PageDepthContext.Provider value={depth}>
			<PageLevelContext.Provider value={level}>
				<Stack direction="column" gap="lg" className={classes}>
					<PageHeader
						place={place}
						title={title}
						level={level}
						breadcrumbs={breadcrumbs}
						actions={actions}
						subtitle={subtitle}
					/>
					{tabs !== undefined && <div className="godmin-page__tabs">{tabs}</div>}
					<PageBody aside={aside} asideLabel={asideLabel}>
						{isList ? (
							<PageList label={listLabel} listRef={listRef}>
								{children}
							</PageList>
						) : (
							children
						)}
					</PageBody>
				</Stack>
			</PageLevelContext.Provider>
		</PageDepthContext.Provider>
	)
}

/**
 * Renders a page's content, beside its aside when it has one.
 * @param props - The content, the optional aside and the name of the aside.
 * @returns The content alone, or a main column followed by the aside.
 */
function PageBody({ aside, asideLabel, children }: { aside?: ReactNode; asideLabel?: string; children: ReactNode }) {
	if (aside === undefined) {
		return children
	}
	return (
		<div className="godmin-page__split">
			<Stack direction="column" gap="lg" className="godmin-page__main">
				{children}
			</Stack>
			<Stack direction="column" gap="lg" className="godmin-page__aside" {...namedRegion(asideLabel)}>
				{aside}
			</Stack>
		</div>
	)
}

/**
 * Renders a failure message that a screen reader announces.
 * @param props - The message to announce.
 * @returns The error notice element.
 */
export function ErrorNotice({ children }: { children: ReactNode }) {
	return (
		<Notice.Root intent="error" role="alert">
			<Notice.Description>{children}</Notice.Description>
		</Notice.Root>
	)
}

export interface LoadMoreQuery {
	hasNextPage: boolean
	isFetchingNextPage: boolean
	fetchNextPage: () => Promise<unknown>
}

/**
 * Renders the cursor pagination button for an infinite query, or nothing once
 * every page is loaded.
 * @param props - The query to page through and the button label.
 * @returns The load more button, or null.
 */
export function LoadMore({ query, children }: { query: LoadMoreQuery; children: ReactNode }) {
	if (!query.hasNextPage) {
		return null
	}
	return (
		<Button
			variant="minimal"
			tone="neutral"
			size="compact"
			onClick={() => void query.fetchNextPage()}
			disabled={query.isFetchingNextPage}
		>
			{children}
		</Button>
	)
}
