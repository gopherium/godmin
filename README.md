# GodMin

Gopherium's admin kit

GodMin is the base layer for a React admin application built on the WordPress
Design System. It handles the groundwork such an application needs before its
first screen renders: loading the design tokens, ordering the CSS, keeping
overlays on top, and preparing your bundler and your test runner.

The design system already ships the tokens, the primitives, the data screens
and the page chrome. Inside WordPress, the glue underneath them comes from
WordPress itself. An application that is not WordPress gets nothing, and ends
up hand-writing that glue. GodMin is the glue as a package, and nothing more.

**[Documentation](https://docs.gopherium.org/admin-ui/overview/)**

The same pages ship in this package under [`docs/`](docs/overview.md), so
you can read the ones that match the version you install.

## Install

```sh
pnpm add @gopherium/godmin
```

The design system packages are peer dependencies, so your application resolves
and pins them. GodMin never redistributes them.

## Setup

Import the stylesheet once at your entry point, then mount `AdminRoot` around
your tree.

```tsx
import '@gopherium/godmin/base.css'
import { AdminRoot } from '@gopherium/godmin'

createRoot(document.getElementById('app')!).render(
    <AdminRoot writeTimeout={settings.writeTimeout}>
        <YourApp />
    </AdminRoot>,
)
```

`writeTimeout` is how long, in milliseconds, a busy dialog waits on its write
before it gives up. Read it from your app's own settings, here
`settings.writeTimeout`. GodMin sets no limit of its own.

That is the whole host setup. See [the overview](docs/overview.md) for what
those two lines do for you.

## What is in it

| Entry point | Contents |
| --- | --- |
| `@gopherium/godmin` | `AdminRoot`, `Frame`, `Page`, `PageTitle`, `PageTabs`, `PageTab`, `PageBreadcrumbs`, `PageBreadcrumb`, `SectionTitle`, `InitialsAvatar`, `NavigationScreen`, `MenuCount`, `ErrorNotice`, `LoadMore`, `LogList`, `LogItem`, `LogTime`, `MoreItemsSeparator`, `FileRowList`, `FileRow`, `LoadingScreen`, `RouteNotFound`, `Toaster`, `useToaster`, `useNoticeDismissal`, `wpdsNoticeIntent`, `RepeatRows`, `RowControls`, `useRowKeys`, `useRowOrder`, `keyFromLabel`, `defaultDomainCatalogFor`, `DEFAULT_TEXT_DOMAIN`, `ListEmpty`, `ListNoResults`, `ConfirmDialog`, `FormDialog`, `RenameDialog`, `FileButton`, `CopyButton`, `useServerPaging`, `pageWindow`, `paginationOf`, `runEach`, `bulkNotes`, `useListRun`, `useBulkRun`, `useDialogRun`, `focusInDialog`, `useFocusBack`, `focusedTrigger`, `openOnTap`, `useUnsavedText`, `markLatest`, `useRejectedField`, `viewNarrows`, `offeredView`, `offeredSize`, `sizedView`, `useMediaQuery`, `useTokenDocument`, the breakpoints `HUGE_BREAKPOINT`, `EDGE_BREAKPOINT`, `DENSE_BREAKPOINT`, `SHEET_BREAKPOINT`, `TITLE_BREAKPOINT` and `SMALL_VIEWPORT`, `SUPPORTED_WPDS` |
| `@gopherium/godmin/base.css` | Cascade layer order, design tokens, host rules, frame and screen styles |
| `@gopherium/godmin/dates` | `startDates`, `listDate`, `bylineDate`, the only entry that loads `@wordpress/date` and `moment` |
| `@gopherium/godmin/router` | `Navigation`, `NavigationList`, `NavigationItem`, `DrilldownItem`, `useCanAccess` and the `MenuItem` type with its optional `count` and `group`, the `MenuGroup` type, `useListView`, `listSearch`, `openOnTap`, `useCanvas`, `useFrameLocation`, `useShownPath`, `useAddressNotices` and its `AddressNotice` type, `routerDefaults`, which gives the not found screen and the crossfade, `UnsavedChangesDialog`, `ConditionNoticeView`, the `canvas`, `Sidebar` and `capability` route static data |
| `@gopherium/godmin/settings-form` | `SettingsForm`, `formValues`, `settingChanges`, `canShowRejection` and the `Setting` and `SettingsFormLabels` types, the only entry that loads `@wordpress/dataviews` |
| `@gopherium/godmin/testing` | `installTestEnvironment`, `renderAdmin`, `setViewport` and its `TestViewport` type, `getAnnouncement`, `clearAnnouncements`, `assertElementPatched`, `WPDS_IGNORE_SELECTOR`, `textClasses`, `badgeClasses`, `buttonClasses`, `stubLayout` |
| `@gopherium/godmin/vite` | `godminDedupe`, `godminSingleCopy`, `godminStylesheetFirst`, `duplicateCopies`, `hoistStylesheet` |
| `@gopherium/godmin/stylelint` | The design system stylelint rules |

## Translations

GodMin speaks a few words of its own. Back sits on a sidebar screen. Admin
names the sidebar column and its phone drawer, and Menu names the menu
button. The drawer also has a close button that only a screen reader meets.
The admin bar adds New, Notifications and Account, with "You’re all caught up." in
the Notifications panel. Breadcrumbs names the trail of each page title, and
Content, Design and Manage label the menu sections. Then comes "No results
found" with the line under it, which `ListNoResults` shows. It also gives
the words of the tab title, the screen title then the app name as
`%1$s ‹ %2$s`, and of `RouteNotFound`, the not found screen `routerDefaults`
gives, "Route not found" with the line "The page you're looking for does not
exist". A dialog whose write ran past its time limit says WordPress's words, "Could not
get a valid response from the server.", or "Unable to connect. Please check
your Internet connection." while the browser is offline. `CopyButton` is
named "Copy". After a copy, a screen reader hears "Copied to clipboard", or
"Couldn't copy to clipboard." when the copy fails. `FileRow` shows
"Download" in the tooltip of its Download link and names the link
`Download “%s”`, with the file name in place of `%s`. It writes the size line
as `%1$s, %2$s`, the size then the type. GodMin translates them
in the WordPress `default` text domain, as `@wordpress/ui` translates its
own, so `@wordpress/i18n` is a required peer. Every app already has it,
since `@wordpress/ui` depends on it.

`defaultDomainCatalogFor` returns the catalogue GodMin ships for a language,
Spanish and French today. Both hold these words and the list dates, and the
Spanish one also holds the list chrome. Both also hold "(opens in a new tab)",
what a screen reader says for the arrow a `Link` from `@wordpress/ui` draws
with `openInNewTab`, so your own links speak it in the loaded language. Both
hold WordPress's words for the DataForm controls `SettingsForm` draws, such
as "Show password" on the eye button of a secret. Load the catalogue into
`DEFAULT_TEXT_DOMAIN`, the `default` domain:

```ts
import { setLocaleData } from '@wordpress/i18n'
import { DEFAULT_TEXT_DOMAIN, defaultDomainCatalogFor } from '@gopherium/godmin'

const catalogue = await defaultDomainCatalogFor('es-ES')
if (catalogue !== undefined) {
    setLocaleData(catalogue, DEFAULT_TEXT_DOMAIN)
}
```

## Before your first build

Duplicate packages break the application, and nothing points at the cause.
Two copies of React throw on the first hook. Two copies of `@wordpress/theme`
render unthemed components with no error. Spread `godminDedupe` into
`resolve.dedupe` and add the `godminSingleCopy()` plugin. The list holds
godmin itself, since a second copy splits the toaster.
[Build configuration](docs/build-and-versioning.md) covers both, and lists the
design system versions each release supports.

## Development

`pnpm run cover` runs the unit tests in jsdom with the coverage gate.
The stories in `stories/` show the components in Storybook, opened
with `pnpm run storybook:dev`. `pnpm run storybook:test` runs every
story in headless Chromium with its accessibility check, and
`pnpm run test:browser` runs the browser tests in `test/browser/`, the
frame's in Chromium, Firefox and WebKit. Both need Chromium once:
`pnpm exec playwright install --only-shell chromium`. The browser tests
need Firefox and WebKit too: `pnpm exec playwright install firefox webkit`.

## Status

Still 0.x, so minor releases may break. See the CHANGELOG for what each release
adds. `@wordpress/admin-ui` remains the thing to watch: GodMin does not wrap
it, because a kit that wraps an API still moving adds a release hop to every
upstream fix.

## License

Apache-2.0, see LICENSE.

The design system packages this kit expects you to install are
GPL-2.0-or-later. GodMin declares them as peer dependencies, so your
application resolves them and GodMin never redistributes them. Your built
bundle combines both, and is conveyed under the terms of the WordPress
packages. GodMin's own source stays reusable under plain Apache-2.0. NOTICE
carries the same statement for anyone reading only the published tarball.
