// SPDX-License-Identifier: Apache-2.0

import { expect, expectTypeOf, test } from 'vitest'

import { wpdsNoticeIntent } from '../src/notice.js'
import type { ConditionNotice, ConditionNoticeSeverity, NotificationSeverity } from '../src/notice.js'

test.each([
	{ severity: 'alert', intent: 'error' },
	{ severity: 'warning', intent: 'warning' },
	{ severity: 'info', intent: 'info' },
	{ severity: null, intent: 'neutral' },
] as const)('answers the WPDS intent $intent for the severity $severity', ({ severity, intent }) => {
	expect(wpdsNoticeIntent(severity)).toBe(intent)
})

test('takes alert, warning and info as the severity of a condition notice and rejects success, by type', () => {
	expectTypeOf<ConditionNoticeSeverity>().toEqualTypeOf<'alert' | 'warning' | 'info'>()
	expectTypeOf<ConditionNotice['severity']>().toEqualTypeOf<ConditionNoticeSeverity | null>()
	expectTypeOf<NotificationSeverity>().toEqualTypeOf<ConditionNoticeSeverity | 'success'>()
	expectTypeOf<'success'>().not.toExtend<ConditionNoticeSeverity>()
	expectTypeOf<'success'>().toExtend<NotificationSeverity>()
})
