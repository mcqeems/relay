import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
	parseBigIntIdr,
	parseBoolean,
	parseDueDateWib,
	parseIntId,
	parseIntInRange,
	parseIsoDateOnly,
	parseOccurredAt,
	parseOptionalId,
	parseOptionalUserId,
	parseSafeUrl,
	slugify
} from '#lib/server/forms.ts';
import { calculateExecutiveKpis, computeEffectiveSlaMs } from '#lib/server/domain/metrics.ts';
import {
	DAY_MS,
	daysUntilIsoDate,
	formatIdr,
	formatIdrCompact,
	formatIdrInputPreview,
	formatSlaRemaining,
	formatWibDateInput
} from '#lib/shared/format.ts';
import { formatAutomationSummary, leadStatusMeta, toSelectItems } from '#lib/shared/labels.ts';

describe('server form parsers', () => {
	test('parseIntId and parseIntInRange enforce bounds and strict integer format', () => {
		assert.equal(parseIntId('42'), 42);
		assert.equal(parseIntId('0'), null);
		assert.equal(parseIntId('-5'), null);
		assert.equal(parseIntId('12abc'), null);

		assert.equal(parseIntInRange('0', 0, 100), 0);
		assert.equal(parseIntInRange('100', 0, 100), 100);
		assert.equal(parseIntInRange('101', 0, 100), null);
		assert.equal(parseIntInRange('12.5', 0, 100), null);
	});

	test('parseBigIntIdr accepts non-negative integers only', () => {
		assert.equal(parseBigIntIdr('0'), 0);
		assert.equal(parseBigIntIdr('150000000'), 150_000_000);
		assert.equal(parseBigIntIdr('-10'), null);
		assert.equal(parseBigIntIdr('10.5'), null);
	});

	test('parseOptionalId and parseOptionalUserId normalize both none sentinels', () => {
		assert.equal(parseOptionalId('none'), null);
		assert.equal(parseOptionalId('__none__'), null);
		assert.equal(parseOptionalId('7'), 7);
		assert.equal(parseOptionalId('bad'), 'invalid');

		assert.equal(parseOptionalUserId('none'), null);
		assert.equal(parseOptionalUserId('__none__'), null);
		assert.equal(parseOptionalUserId('user-1'), 'user-1');
	});

	test('parseBoolean handles checkbox values', () => {
		const fd = new FormData();
		fd.set('a', 'true');
		fd.set('b', 'on');
		fd.set('c', '1');
		fd.set('d', 'false');
		assert.equal(parseBoolean(fd, 'a'), true);
		assert.equal(parseBoolean(fd, 'b'), true);
		assert.equal(parseBoolean(fd, 'c'), true);
		assert.equal(parseBoolean(fd, 'd'), false);
		assert.equal(parseBoolean(fd, 'missing'), false);
	});

	test('date parsers reject impossible calendar dates like Feb 31', () => {
		assert.equal(parseIsoDateOnly('2026-02-28'), '2026-02-28');
		assert.equal(parseIsoDateOnly('2026-02-31'), null);
		assert.equal(parseIsoDateOnly('2024-02-29'), '2024-02-29');

		assert.equal(parseDueDateWib('2026-02-31'), null);
		const validDue = parseDueDateWib('2026-05-10');
		assert.equal(validDue?.toISOString(), '2026-05-10T16:59:00.000Z');

		const localDateTime = parseOccurredAt('2026-05-10T14:30');
		assert.equal(localDateTime?.toISOString(), '2026-05-10T07:30:00.000Z');
		assert.equal(parseOccurredAt('2026-02-31T10:00'), null);
	});

	test('parseSafeUrl allows only http(s) URLs and slugify normalizes accents', () => {
		assert.equal(parseSafeUrl('https://relay.id/docs'), 'https://relay.id/docs');
		assert.equal(parseSafeUrl('javascript:alert(1)'), null);
		assert.equal(slugify('Negosiasi & Kontrak (Q1)!'), 'negosiasi-kontrak-q1');
		assert.equal(slugify('   '), '');
	});
});

describe('shared formatters and labels', () => {
	test('IDR formatters format exact, compact, and live preview inputs', () => {
		assert.equal(formatIdr(150_000_000), 'Rp 150.000.000');
		assert.equal(formatIdrCompact(240_000_000), 'Rp 240jt');
		assert.equal(formatIdrCompact(1_500_000_000), 'Rp 1,5M');
		assert.equal(formatIdrInputPreview('75000000'), 'Rp 75.000.000');
		assert.equal(formatIdrInputPreview('abc'), null);
	});

	test('WIB date input handles UTC midnight vs Jakarta morning cleanly', () => {
		const utcLateNight = new Date('2026-05-10T18:30:00.000Z'); // 01:30 WIB on May 11
		assert.equal(formatWibDateInput(utcLateNight, 0), '2026-05-11');
		assert.equal(formatWibDateInput(utcLateNight, 3), '2026-05-14');
		assert.equal(daysUntilIsoDate('2026-05-15', new Date('2026-05-10T05:00:00.000Z')), 5);
	});

	test('formatSlaRemaining handles running, paused, and overdue states', () => {
		const remaining = formatSlaRemaining(14, 4 * DAY_MS, false);
		assert.equal(remaining.overdue, false);
		assert.equal(remaining.label, 'Sisa 10 hari');

		const paused = formatSlaRemaining(14, 16 * DAY_MS, true);
		assert.equal(paused.overdue, true);
		assert.equal(paused.paused, true);
		assert.equal(paused.label, 'Terjeda (lewat 2 hari)');
	});

	test('toSelectItems and formatAutomationSummary build predictable UI text', () => {
		const items = toSelectItems(leadStatusMeta, ['new', 'qualified']);
		assert.deepEqual(items, [
			{ value: 'new', label: 'Baru' },
			{ value: 'qualified', label: 'Terkualifikasi' }
		]);
		assert.equal(
			formatAutomationSummary({
				blockersOpened: 0,
				blockersResolved: 0,
				healthUpdated: 0,
				renewalsCreated: 0
			}),
			null
		);
		assert.equal(
			formatAutomationSummary(
				{ blockersOpened: 2, blockersResolved: 0, healthUpdated: 1, renewalsCreated: 1 },
				45
			),
			'2 blocker baru dibuka · 1 status kesehatan diperbarui · 1 deal perpanjangan H-45 dibuat'
		);
	});
});

describe('SLA and executive KPI math', () => {
	test('computeEffectiveSlaMs subtracts historical and active client pauses', () => {
		const started = new Date('2026-05-01T00:00:00.000Z');
		const pausedAt = new Date('2026-05-08T00:00:00.000Z');
		const now = new Date('2026-05-11T00:00:00.000Z');
		const elapsed = computeEffectiveSlaMs(
			{
				slaStartedAt: started,
				slaPausedAt: pausedAt,
				slaPausedTotalMs: 2 * DAY_MS,
				onboardingCompletedAt: null
			},
			now
		);
		assert.equal(elapsed, 5 * DAY_MS);
	});

	test('calculateExecutiveKpis computes onboard time, rejection rate, velocity, and NRR', () => {
		const now = new Date('2026-05-21T00:00:00.000Z');
		const result = calculateExecutiveKpis(
			{
				stages: [
					{ id: 1, isClosedWon: false, isClosedLost: false },
					{ id: 2, isClosedWon: true, isClosedLost: false },
					{ id: 3, isClosedWon: false, isClosedLost: true }
				],
				deals: [
					{
						stageId: 1,
						valueIdr: 100_000_000,
						isExpansion: false,
						closedWonAt: null,
						createdAt: new Date('2026-05-01T00:00:00.000Z'),
						updatedAt: now
					},
					{
						stageId: 2,
						valueIdr: 50_000_000,
						isExpansion: true,
						closedWonAt: new Date('2026-05-11T00:00:00.000Z'),
						createdAt: new Date('2026-05-01T00:00:00.000Z'),
						updatedAt: now
					},
					{
						stageId: 3,
						valueIdr: 40_000_000,
						isExpansion: false,
						closedWonAt: null,
						createdAt: new Date('2026-05-01T00:00:00.000Z'),
						updatedAt: now
					}
				],
				briefs: [
					{ status: 'submitted', submittedAt: now, rejectionCount: 1 },
					{ status: 'approved', submittedAt: now, rejectionCount: 0 }
				],
				accounts: [
					{
						status: 'active',
						healthStatus: 'green',
						slaStartedAt: new Date('2026-05-01T00:00:00.000Z'),
						slaPausedAt: null,
						slaPausedTotalMs: 2 * DAY_MS,
						onboardingCompletedAt: new Date('2026-05-11T00:00:00.000Z')
					},
					{
						status: 'blocked_by_client',
						healthStatus: 'red',
						slaStartedAt: new Date('2026-05-10T00:00:00.000Z'),
						slaPausedAt: new Date('2026-05-15T00:00:00.000Z'),
						slaPausedTotalMs: 0,
						onboardingCompletedAt: null
					}
				],
				contracts: [
					{ status: 'active', valueIdr: 100_000_000 },
					{ status: 'expired', valueIdr: 100_000_000 }
				]
			},
			now
		);

		assert.equal(result.avgTimeToOnboardDays, 8);
		assert.equal(result.handoffRejectionRatePct, 50);
		assert.equal(result.pipelineVelocityIdrPerDay, 5_000_000);
		assert.equal(result.nrrPct, 75);
		assert.deepEqual(result.counts, {
			totalDeals: 3,
			openDeals: 1,
			closedWonDeals: 1,
			pendingHandoffs: 1,
			activeAccounts: 1,
			blockedAccounts: 1,
			redHealthAccounts: 1
		});
	});
});
