// SPDX-License-Identifier: Apache-2.0

export { AdminRoot } from './admin-root.js'
export type { AdminRootProps } from './admin-root.js'
export { InitialsAvatar } from './avatar.js'
export type { InitialsAvatarProps } from './avatar.js'
export {
	DENSE_BREAKPOINT,
	EDGE_BREAKPOINT,
	HUGE_BREAKPOINT,
	SHEET_BREAKPOINT,
	SMALL_VIEWPORT,
	TITLE_BREAKPOINT,
} from './breakpoints.js'
export { useBulkRun, useDialogRun } from './bulk-run.js'
export type { BulkRun, DialogRun } from './bulk-run.js'
export { bulkNotes, runEach } from './bulk.js'
export type { BulkFailure, BulkNotes, BulkOutcome, BulkWords } from './bulk.js'
export { ConfirmDialog } from './confirm-dialog.js'
export type { ConfirmDialogProps } from './confirm-dialog.js'
export { CopyButton } from './copy-button.js'
export type { CopyButtonProps } from './copy-button.js'
export type { DialogAnswer } from './dialog-open.js'
export { FileButton } from './file-button.js'
export type { FileButtonProps } from './file-button.js'
export { FileRow, FileRowList } from './file-list.js'
export type { FileRowListProps, FileRowProps } from './file-list.js'
export { focusedTrigger, useFocusBack } from './focus-back.js'
export type { Trigger } from './focus-back.js'
export { FormDialog } from './form-dialog.js'
export type { FormDialogProps } from './form-dialog.js'
export { Frame } from './frame.js'
export type { FrameBarAccount, FrameBarProps } from './frame-bar.js'
export type {
	CanvasMode,
	FrameCanvasProps,
	FrameRootProps,
	FrameSidebarProps,
} from './frame.js'
export { keyFromLabel } from './keys.js'
export type { KeyOptions, KeyStyle } from './keys.js'
export { DEFAULT_TEXT_DOMAIN, defaultDomainCatalogFor } from './list-chrome.js'
export type { DefaultDomainCatalog } from './list-chrome.js'
export { ListEmpty, ListNoResults } from './list-empty.js'
export type { ListEmptyProps } from './list-empty.js'
export { focusInDialog, useListRun } from './list-run.js'
export type { ListRun, ListRunState, RunSettled } from './list-run.js'
export type {
	LayoutDefaults,
	ListDefaults,
	ListFilter,
	ListSearch,
	ListSortDirection,
	ListView,
	ListViewShape,
} from './list-view.js'
export { LoadingScreen } from './loading.js'
export { LogItem, LogList, LogTime } from './log-list.js'
export type { LogItemProps, LogListProps, LogTimeProps } from './log-list.js'
export { MenuCount } from './menu-count.js'
export type { MenuCountProps } from './menu-count.js'
export { MoreItemsSeparator } from './more-items-separator.js'
export type { MoreItemsSeparatorProps } from './more-items-separator.js'
export { NavigationScreen } from './navigation-screen.js'
export type { NavigationScreenProps } from './navigation-screen.js'
export { wpdsNoticeIntent } from './notice.js'
export type {
	ConditionNotice,
	ConditionNoticeSeverity,
	NoticeDismissal,
	NotificationChannel,
	NotificationIntent,
	NotificationSeverity,
	NotificationSurface,
} from './notice.js'
export { useNoticeDismissal } from './notice-dismissal.js'
export { openOnTap } from './open-on-tap.js'
export type { TapList } from './open-on-tap.js'
export { ErrorNotice, LoadMore, Page, PageTitle, SectionTitle } from './page.js'
export type { LoadMoreQuery, PageProps } from './page.js'
export { PageBreadcrumb, PageBreadcrumbs } from './page-breadcrumbs.js'
export type { PageBreadcrumbProps, PageBreadcrumbsProps } from './page-breadcrumbs.js'
export { PageTab, PageTabs } from './page-tabs.js'
export type { PageTabProps, PageTabsProps } from './page-tabs.js'
export { useRejectedField } from './rejected-field.js'
export type { RejectedField, RejectedValidity } from './rejected-field.js'
export { RenameDialog } from './rename-dialog.js'
export type { RenameDialogProps } from './rename-dialog.js'
export { RouteNotFound } from './route-not-found.js'
export type { RouteNotFoundProps } from './route-not-found.js'
export { useRowKeys } from './row-keys.js'
export type { RowBounds, RowKeys } from './row-keys.js'
export { useRowOrder } from './row-order.js'
export type { RowOrder, RowOrderOptions } from './row-order.js'
export { RepeatRows, RowControls } from './rows.js'
export type { RepeatRowsProps, RowControlsProps, RowControlsWithoutMoveProps, RowLabels } from './rows.js'
export { offeredSize, pageWindow, paginationOf, sizedView, useServerPaging } from './server-page.js'
export type { PagedView, PageWindow, PaginationInfo, ServedPage, ServedSize, ServerPaging } from './server-page.js'
export { Toaster, useToaster } from './toaster.js'
export type { ToastAction, ToasterHandle, ToasterProps } from './toaster.js'
export { markLatest, useUnsavedText } from './unsaved-text.js'
export type { UnsavedText } from './unsaved-text.js'
export { useMediaQuery } from './use-media-query.js'
export { useTokenDocument } from './use-token-document.js'
export { offeredView, viewNarrows } from './view-guard.js'
export type { GuardedField, OfferedView, ViewGuard } from './view-guard.js'

/**
 * The design system version window this build was tested against.
 */
export const SUPPORTED_WPDS = {
	'@wordpress/ui': '>=0.29.1 <0.30.0',
	'@wordpress/theme': '>=5.2.1 <6.0.0',
} as const
