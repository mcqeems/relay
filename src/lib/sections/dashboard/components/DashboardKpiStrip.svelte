<script lang="ts">
	import KpiCard, { type KpiDeltaTone } from '#lib/components/ui/KpiCard.svelte';
	import type { UserRole } from '#lib/shared/enums.ts';
	import { formatDurationDays, formatIdrCompact, formatPercent } from '#lib/shared/format.ts';
	import type { DashboardData } from '../types.ts';

	type KpiItem = {
		label: string;
		value: string | number;
		delta?: string;
		deltaTone?: KpiDeltaTone;
		hint?: string;
	};

	let {
		role,
		kpis,
		onboardingTargetDays,
		inProgressHandoffCount
	}: {
		role: UserRole;
		kpis: DashboardData['kpis'];
		onboardingTargetDays: number;
		inProgressHandoffCount: number;
	} = $props();

	const sectionHeading = $derived(
		role === 'admin'
			? 'Metrik Eksekutif'
			: role === 'am'
				? 'Ringkasan Operasional Account Manager'
				: 'Ringkasan Operasional Sales'
	);

	const cards = $derived.by<KpiItem[]>(() => {
		if (role === 'admin') {
			const onboardStatus: { delta: string; deltaTone: KpiDeltaTone } =
				kpis.avgTimeToOnboardDays === null
					? { delta: 'Belum ada selesai', deltaTone: 'neutral' }
					: kpis.avgTimeToOnboardDays <= onboardingTargetDays
						? { delta: 'Sesuai target', deltaTone: 'positive' }
						: { delta: 'Melewati target', deltaTone: 'negative' };

			const rejectionStatus: { delta: string; deltaTone: KpiDeltaTone } =
				kpis.handoffRejectionRatePct <= 15
					? { delta: 'Sehat', deltaTone: 'positive' }
					: kpis.handoffRejectionRatePct <= 25
						? { delta: 'Waspada', deltaTone: 'neutral' }
						: { delta: 'Tinggi', deltaTone: 'negative' };

			const nrrStatus: { delta: string; deltaTone: KpiDeltaTone } =
				kpis.nrrPct >= 100
					? { delta: 'Ekspansi positif', deltaTone: 'positive' }
					: kpis.nrrPct > 0
						? { delta: 'Di bawah 100%', deltaTone: 'negative' }
						: { delta: 'Belum ada kontrak', deltaTone: 'neutral' };

			return [
				{
					label: 'Avg. Time-to-Onboard',
					value: formatDurationDays(kpis.avgTimeToOnboardDays),
					...onboardStatus,
					hint: `Target ${onboardingTargetDays} hari`
				},
				{
					label: 'Handoff Rejection Rate',
					value: formatPercent(kpis.handoffRejectionRatePct),
					...rejectionStatus,
					hint: `${kpis.counts.pendingHandoffs} antrean review`
				},
				{
					label: 'Pipeline Velocity',
					value: `${formatIdrCompact(kpis.pipelineVelocityIdrPerDay)}/hr`,
					delta: `${kpis.counts.openDeals} deal aktif`,
					deltaTone: 'neutral',
					hint: `${kpis.counts.closedWonDeals} closed-won`
				},
				{
					label: 'Net Revenue Retention',
					value: formatPercent(kpis.nrrPct),
					...nrrStatus,
					hint: `${kpis.counts.activeAccounts} akun aktif`
				}
			];
		}

		if (role === 'am') {
			return [
				{
					label: 'Brief Menunggu Review',
					value: kpis.counts.pendingHandoffs,
					delta: kpis.counts.pendingHandoffs > 0 ? 'Perlu tindakan' : 'Bersih',
					deltaTone: kpis.counts.pendingHandoffs > 0 ? 'neutral' : 'positive',
					hint: 'Antrean Handoff Gate'
				},
				{
					label: 'Akun Terhambat Klien',
					value: kpis.counts.blockedAccounts,
					delta: kpis.counts.blockedAccounts > 0 ? 'SLA terjeda' : 'Lancar',
					deltaTone: kpis.counts.blockedAccounts > 0 ? 'negative' : 'positive',
					hint: 'Tugas klien melewati tenggat'
				},
				{
					label: 'Akun Kesehatan Merah',
					value: kpis.counts.redHealthAccounts,
					delta: kpis.counts.redHealthAccounts > 0 ? 'Prioritas tinggi' : 'Aman',
					deltaTone: kpis.counts.redHealthAccounts > 0 ? 'negative' : 'positive',
					hint: `${kpis.counts.activeAccounts} akun aktif`
				},
				{
					label: 'Avg. Time-to-Onboard',
					value: formatDurationDays(kpis.avgTimeToOnboardDays),
					hint: `Target ${onboardingTargetDays} hari`
				}
			];
		}

		return [
			{
				label: 'Deal Terbuka',
				value: kpis.counts.openDeals,
				hint: `Dari ${kpis.counts.totalDeals} total deal`
			},
			{
				label: 'Deal Closed-Won',
				value: kpis.counts.closedWonDeals,
				hint: 'Siap masuk Handoff Gate'
			},
			{
				label: 'Handoff Dalam Proses',
				value: inProgressHandoffCount,
				hint: 'Status diajukan / klarifikasi'
			},
			{
				label: 'Pipeline Velocity',
				value: `${formatIdrCompact(kpis.pipelineVelocityIdrPerDay)}/hr`,
				hint: `Rejection rate ${formatPercent(kpis.handoffRejectionRatePct)}`
			}
		];
	});
</script>

<section aria-labelledby="dashboard-kpi-heading" class="space-y-3">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<h2
			id="dashboard-kpi-heading"
			class="text-xs font-bold tracking-[0.08em] text-slate-500 uppercase"
		>
			{sectionHeading}
		</h2>
		{#if role === 'admin'}
			<span class="text-xs text-slate-500">Dihitung otomatis dari data operasional terkini</span>
		{/if}
	</div>

	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
		{#each cards as card (card.label)}
			<KpiCard
				label={card.label}
				value={card.value}
				delta={card.delta}
				deltaTone={card.deltaTone}
				hint={card.hint}
			/>
		{/each}
	</div>
</section>
