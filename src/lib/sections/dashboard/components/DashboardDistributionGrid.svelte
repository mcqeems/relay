<script lang="ts">
	import { ArrowRightIcon } from 'phosphor-svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Progress, { type ProgressTone } from '#lib/components/ui/Progress.svelte';
	import { accountStatusValues, type AccountStatus, type HealthStatus } from '#lib/shared/enums.ts';
	import { formatIdrCompact } from '#lib/shared/format.ts';
	import { accountStatusMeta, healthStatusMeta } from '#lib/shared/labels.ts';
	import type { DashboardStageSummary } from '../types.ts';

	let {
		stageDistribution,
		accountStatusCounts,
		accountHealthCounts
	}: {
		stageDistribution: DashboardStageSummary[];
		accountStatusCounts: Record<AccountStatus, number>;
		accountHealthCounts: Record<HealthStatus, number>;
	} = $props();

	const statusProgressTone: Record<AccountStatus, ProgressTone> = {
		onboarding: 'relay',
		blocked_by_client: 'amber',
		active: 'teal',
		churned: 'rose'
	};

	const healthSegments: ReadonlyArray<{ key: HealthStatus; barClass: string }> = [
		{ key: 'green', barClass: 'bg-emerald-500' },
		{ key: 'yellow', barClass: 'bg-amber-400' },
		{ key: 'red', barClass: 'bg-rose-500' }
	];

	const totalStageDeals = $derived(stageDistribution.reduce((sum, stage) => sum + stage.count, 0));

	const totalAccounts = $derived(
		accountStatusValues.reduce((sum, status) => sum + accountStatusCounts[status], 0)
	);

	const totalActiveHealth = $derived(
		accountHealthCounts.green + accountHealthCounts.yellow + accountHealthCounts.red
	);

	function stageTone(stage: DashboardStageSummary): ProgressTone {
		if (stage.isClosedWon) return 'teal';
		if (stage.isClosedLost) return 'rose';
		return 'relay';
	}

	function percentWidth(part: number, total: number): string {
		if (total <= 0 || part <= 0) return '0%';
		return `${(part / total) * 100}%`;
	}
</script>

<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
	<Card class="p-6">
		<div class="flex items-center justify-between gap-3">
			<div>
				<h2 class="text-base font-extrabold text-brand-slate">Distribusi Pipeline</h2>
				<p class="mt-0.5 text-xs text-slate-500">Jumlah dan nilai deal per tahapan aktif</p>
			</div>
			<a
				href="/app/pipeline"
				class="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
			>
				Buka Pipeline
				<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
			</a>
		</div>

		{#if stageDistribution.length === 0}
			<p class="mt-6 text-sm text-slate-500">Belum ada tahapan pipeline yang dikonfigurasi.</p>
		{:else}
			<div class="mt-5 space-y-4">
				{#each stageDistribution as stage (stage.id)}
					<div class="space-y-1.5">
						<div class="flex items-baseline justify-between gap-2 text-sm">
							<span class="truncate font-semibold text-brand-slate">{stage.name}</span>
							<span class="shrink-0 text-xs text-slate-600 tabular-nums">
								<strong>{stage.count}</strong> deal · {formatIdrCompact(stage.valueIdr)}
							</span>
						</div>
						<Progress
							value={stage.count}
							max={Math.max(1, totalStageDeals)}
							tone={stageTone(stage)}
							aria-label={`Proporsi deal di tahapan ${stage.name}`}
						/>
					</div>
				{/each}
			</div>
		{/if}
	</Card>

	<Card class="p-6">
		<div class="flex items-center justify-between gap-3">
			<div>
				<h2 class="text-base font-extrabold text-brand-slate">Status &amp; Kesehatan Akun</h2>
				<p class="mt-0.5 text-xs text-slate-500">
					Monitoring onboarding SLA dan Account Health Radar
				</p>
			</div>
			<a
				href="/app/onboarding"
				class="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
			>
				Onboarding
				<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
			</a>
		</div>

		<div class="mt-5 space-y-3.5">
			{#each accountStatusValues as statusKey (statusKey)}
				{@const statusBadge = accountStatusMeta[statusKey]}
				{@const count = accountStatusCounts[statusKey]}
				<div class="space-y-1.5">
					<div class="flex items-center justify-between gap-2 text-sm">
						<span class="font-semibold text-brand-slate">{statusBadge.label}</span>
						<span class="text-xs font-semibold text-slate-600 tabular-nums">{count} akun</span>
					</div>
					<Progress
						value={count}
						max={Math.max(1, totalAccounts)}
						tone={statusProgressTone[statusKey]}
						aria-label={`Jumlah akun berstatus ${statusBadge.label}`}
					/>
				</div>
			{/each}
		</div>

		<div class="mt-6 border-t border-slate-200/80 pt-5">
			<div class="flex items-center justify-between text-xs font-semibold text-slate-500">
				<span>Account Health Radar</span>
				<span class="tabular-nums">{totalActiveHealth} akun aktif</span>
			</div>
			<div
				class="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-slate-200/80"
				role="img"
				aria-label={`Kesehatan akun: ${accountHealthCounts.green} sehat, ${accountHealthCounts.yellow} waspada, ${accountHealthCounts.red} risiko`}
			>
				{#each healthSegments as segment (segment.key)}
					{#if accountHealthCounts[segment.key] > 0}
						<div
							class={['h-full transition-all duration-300', segment.barClass]}
							style:width={percentWidth(accountHealthCounts[segment.key], totalActiveHealth)}
						></div>
					{/if}
				{/each}
			</div>
			<div class="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
				{#each healthSegments as segment (segment.key)}
					<span class="inline-flex items-center gap-1.5 text-slate-700">
						<span class={['size-2 rounded-full', segment.barClass]} aria-hidden="true"></span>
						{healthStatusMeta[segment.key].shortLabel}
						<strong class="tabular-nums">{accountHealthCounts[segment.key]}</strong>
					</span>
				{/each}
			</div>
		</div>
	</Card>
</div>
