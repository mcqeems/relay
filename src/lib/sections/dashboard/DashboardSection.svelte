<script lang="ts">
	import { enhance } from '$app/forms';
	import { ArrowsClockwiseIcon } from 'phosphor-svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import type { UserRole } from '#lib/shared/enums.ts';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import { formatAutomationSummary, type AutomationDelta } from '#lib/shared/labels.ts';
	import DashboardDistributionGrid from './components/DashboardDistributionGrid.svelte';
	import DashboardFeedsGrid from './components/DashboardFeedsGrid.svelte';
	import DashboardKpiStrip from './components/DashboardKpiStrip.svelte';
	import type { DashboardData } from './types.ts';

	let { data }: { data: DashboardData } = $props();

	let evaluating = $state(false);
	const canEvaluate = $derived(data.user.role === 'admin' || data.user.role === 'am');

	const roleSubtitles: Record<UserRole, string> = {
		admin:
			'Ringkasan eksekutif lintas pipeline, Handoff Gate, onboarding SLA, dan retensi pendapatan.',
		am: 'Pantau antrean handoff, akun terhambat klien, sinyal kesehatan, dan perpanjangan kontrak.',
		sales:
			'Tindak lanjuti deal terbuka, pantau kecepatan pipeline, dan lengkapi brief Handoff Gate.'
	};
</script>

<div class="space-y-6">
	<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div class="space-y-1.5">
			<h1 class="text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
				Halo, {data.user.name}
			</h1>
			<p class="max-w-2xl text-sm leading-relaxed text-slate-600">
				{roleSubtitles[data.user.role]}
			</p>
		</div>

		{#if canEvaluate}
			<form
				method="post"
				action="?/runEvaluation"
				use:enhance={enhanceWithToast({
					setPending: (pending) => (evaluating = pending),
					successFallback: 'Evaluasi otomatis selesai dijalankan.',
					errorFallback: 'Gagal menjalankan evaluasi otomatis.',
					description: (actionData) => {
						const evaluation = actionData.evaluation as AutomationDelta | undefined;
						if (!evaluation) return undefined;
						return (
							formatAutomationSummary(evaluation, data.policy.renewalWindowDays) ??
							'Tidak ada perubahan baru pada blocker, kesehatan akun, maupun perpanjangan.'
						);
					}
				})}
				class="shrink-0"
			>
				<Button type="submit" variant="primaryBlue" size="sm" disabled={evaluating}>
					<ArrowsClockwiseIcon
						class={['size-4', evaluating && 'animate-spin']}
						weight="bold"
						aria-hidden="true"
					/>
					<span>{evaluating ? 'Mengevaluasi…' : 'Jalankan Evaluasi'}</span>
				</Button>
			</form>
		{/if}
	</div>

	<DashboardKpiStrip
		role={data.user.role}
		kpis={data.kpis}
		onboardingTargetDays={data.policy.onboardingTargetDays}
		inProgressHandoffCount={data.inProgressHandoffCount}
	/>

	<DashboardDistributionGrid
		stageDistribution={data.stageDistribution}
		accountStatusCounts={data.accountStatusCounts}
		accountHealthCounts={data.accountHealthCounts}
	/>

	<DashboardFeedsGrid
		renewalWindowDays={data.policy.renewalWindowDays}
		pendingHandoffs={data.pendingHandoffs}
		attentionAccounts={data.attentionAccounts}
		expiringContracts={data.expiringContracts}
		recentOpenDeals={data.recentOpenDeals}
	/>
</div>
