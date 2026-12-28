<script lang="ts">
	import {
		ArrowRightIcon,
		CalendarBlankIcon,
		CheckCircleIcon,
		ClockIcon,
		EyeIcon,
		MagnifyingGlassIcon,
		PackageIcon,
		PauseCircleIcon,
		WarningIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import KpiCard from '#lib/components/ui/KpiCard.svelte';
	import Progress, { type ProgressTone } from '#lib/components/ui/Progress.svelte';
	import Tabs, { TabsContent, type TabItem } from '#lib/components/ui/Tabs.svelte';
	import type { AccountStatus, HealthStatus } from '#lib/shared/enums.ts';
	import { formatDateId, formatSlaRemaining } from '#lib/shared/format.ts';
	import {
		accountStatusMeta,
		formatAutomationSummary,
		type AutomationDelta
	} from '#lib/shared/labels.ts';
	import { notify } from '#lib/shared/toast.ts';

	type QueueAccount = {
		id: number;
		organizationName: string;
		dealTitle: string;
		packageName: string;
		accountManagerName: string | null;
		status: AccountStatus;
		healthStatus: HealthStatus;
		slaTargetDays: number;
		slaElapsedMs: number;
		slaPaused: boolean;
		onboardingCompletedAt: Date | null;
		tasksTotal: number;
		tasksApproved: number;
		tasksSubmitted: number;
		activeBlockerCount: number;
		nearestContractEnd: string | null;
	};

	type OnboardingData = {
		canEdit: boolean;
		renewalWindowDays: number;
		automations: AutomationDelta;
		counts: {
			all: number;
			onboarding: number;
			blocked_by_client: number;
			active: number;
			red: number;
		};
		accounts: QueueAccount[];
	};

	let { data }: { data: OnboardingData } = $props();

	let activeTab = $state('all');
	let searchQuery = $state('');

	const tabItems = $derived<TabItem[]>([
		{ value: 'all', label: 'Semua', badge: data.counts.all },
		{ value: 'onboarding', label: 'Onboarding', badge: data.counts.onboarding },
		{ value: 'blocked_by_client', label: 'Terhambat Klien', badge: data.counts.blocked_by_client },
		{ value: 'active', label: 'Aktif', badge: data.counts.active },
		{ value: 'red', label: 'Risiko Merah', badge: data.counts.red }
	]);

	const automationSummary = $derived(
		formatAutomationSummary(data.automations, data.renewalWindowDays)
	);

	let lastNotifiedSummary: string | null = null;

	$effect(() => {
		if (!automationSummary || automationSummary === lastNotifiedSummary) return;
		lastNotifiedSummary = automationSummary;
		notify.info('Evaluasi otomatisasi selesai.', { description: automationSummary });
	});

	const filteredAccounts = $derived.by(() => {
		const query = searchQuery.trim().toLowerCase();
		return data.accounts.filter((account) => {
			if (
				activeTab === 'red'
					? account.healthStatus !== 'red'
					: activeTab !== 'all' && account.status !== activeTab
			) {
				return false;
			}
			if (!query) return true;
			return (
				account.organizationName.toLowerCase().includes(query) ||
				account.dealTitle.toLowerCase().includes(query) ||
				account.packageName.toLowerCase().includes(query) ||
				(account.accountManagerName?.toLowerCase().includes(query) ?? false)
			);
		});
	});

	function progressToneFor(account: QueueAccount): ProgressTone {
		if (account.healthStatus === 'red') return 'rose';
		if (account.status === 'blocked_by_client') return 'amber';
		if (
			account.status === 'active' ||
			(account.tasksTotal > 0 && account.tasksApproved === account.tasksTotal)
		) {
			return 'teal';
		}
		return 'relay';
	}
</script>

{#snippet accountCard(account: QueueAccount)}
	{@const sla = formatSlaRemaining(account.slaTargetDays, account.slaElapsedMs, account.slaPaused)}
	{@const statusBadge = accountStatusMeta[account.status]}
	{@const progressPercent =
		account.tasksTotal > 0 ? Math.round((account.tasksApproved / account.tasksTotal) * 100) : 0}
	<Card class="p-5 transition-all hover:bg-slate-100">
		<a href="/app/accounts/{account.id}" class="block rounded-xl focus-visible:outline-offset-4">
			<div class="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
				<div class="min-w-0 flex-1 space-y-3">
					<div class="flex flex-wrap items-center gap-2">
						<p class="text-lg font-extrabold tracking-tight text-brand-slate">
							{account.organizationName}
						</p>
						<Badge tone={statusBadge.tone} dot>{statusBadge.label}</Badge>

						{#if account.activeBlockerCount > 0}
							<Badge tone="red">
								<WarningIcon class="size-3.5" weight="fill" aria-hidden="true" />
								{account.activeBlockerCount} blocker aktif
							</Badge>
						{/if}
						{#if account.tasksSubmitted > 0}
							<Badge tone="cyan">{account.tasksSubmitted} menunggu tinjauan AM</Badge>
						{/if}
					</div>

					<div class="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600">
						<span class="inline-flex items-center gap-1.5 font-medium text-slate-700">
							<PackageIcon class="size-4 text-slate-400" aria-hidden="true" />
							{account.packageName}
						</span>

						{#if account.nearestContractEnd}
							<span class="inline-flex items-center gap-1.5">
								<CalendarBlankIcon class="size-4 text-slate-400" aria-hidden="true" />
								Kontrak s.d. {formatDateId(account.nearestContractEnd)}
							</span>
						{/if}

						<span>
							{#if account.accountManagerName}
								Account Manager: {account.accountManagerName}
							{:else}
								<span class="text-slate-400">AM belum ditugaskan</span>
							{/if}
						</span>
					</div>

					<p
						class={[
							'flex items-center gap-2 text-xs leading-relaxed',
							account.healthStatus === 'red'
								? 'text-rose-800'
								: account.healthStatus === 'yellow'
									? 'text-amber-900'
									: 'text-slate-600'
						]}
					>
						{#if sla.paused}
							<PauseCircleIcon class="size-3.5 shrink-0" weight="fill" aria-hidden="true" />
						{:else if account.status === 'active'}
							<CheckCircleIcon class="size-3.5 shrink-0" weight="fill" aria-hidden="true" />
						{:else}
							<ClockIcon class="size-3.5 shrink-0" weight="bold" aria-hidden="true" />
						{/if}
						{#if account.status === 'active' && account.onboardingCompletedAt}
							Selesai · Target {account.slaTargetDays} hari
						{:else}
							{sla.label}
						{/if}
					</p>
				</div>

				<div
					class="flex flex-col gap-3 border-t border-slate-100 pt-4 lg:w-72 lg:shrink-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5"
				>
					<div>
						<div class="mb-1.5 flex items-center justify-between text-xs font-semibold">
							<span class="text-slate-600">Progres Tugas</span>
							<span class="text-brand-slate tabular-nums">
								{account.tasksApproved}/{account.tasksTotal} disetujui ({progressPercent}%)
							</span>
						</div>
						<Progress
							value={account.tasksApproved}
							max={Math.max(1, account.tasksTotal)}
							tone={progressToneFor(account)}
							aria-label="Progres tugas {account.organizationName}"
						/>
					</div>
				</div>
			</div>
		</a>
	</Card>
{/snippet}

<div class="space-y-6">
	<div>
		<h1 class="mt-1 text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
			Antrean Onboarding &amp; Akun Klien
		</h1>
		<p class="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
			Pantau progres tugas, jeda SLA otomatis saat klien terlambat, hambatan aktif, dan radar
			kesehatan akun secara langsung.
		</p>
	</div>

	{#if !data.canEdit}
		<div
			role="status"
			class="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-sm text-blue-900"
		>
			<EyeIcon class="mt-0.5 size-4 shrink-0 text-brand-blue" weight="bold" aria-hidden="true" />
			<span>
				Mode <strong>hanya baca</strong>. Peran Sales dapat memantau progres onboarding klien, namun
				perubahan tugas, blocker, touchpoint, dan kontrak hanya dapat dilakukan oleh Account Manager
				atau Admin Ops.
			</span>
		</div>
	{/if}

	<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
		<KpiCard
			label="Total Akun"
			value={data.counts.all}
			hint="Semua akun klien aktif & onboarding"
		/>
		<KpiCard
			label="Terhambat Klien"
			value={data.counts.blocked_by_client}
			delta={data.counts.blocked_by_client > 0 ? 'SLA dijeda otomatis' : 'Lancar'}
			deltaTone={data.counts.blocked_by_client > 0 ? 'negative' : 'positive'}
		/>
		<KpiCard label="Akun Aktif" value={data.counts.active} hint="Onboarding selesai 100%" />
		<KpiCard
			label="Risiko Merah"
			value={data.counts.red}
			delta={data.counts.red > 0 ? 'Perlu intervensi AM' : 'Tidak ada risiko'}
			deltaTone={data.counts.red > 0 ? 'negative' : 'positive'}
		/>
	</div>

	<Tabs items={tabItems} bind:value={activeTab} class="space-y-4">
		<div class="relative w-full max-w-sm">
			<MagnifyingGlassIcon
				class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
				aria-hidden="true"
			/>
			<Input
				type="search"
				bind:value={searchQuery}
				placeholder="Cari klien, paket, atau AM..."
				aria-label="Cari akun klien"
				class="min-h-11 pl-10"
			/>
		</div>

		{#each tabItems as tab (tab.value)}
			<TabsContent value={tab.value} class="space-y-4 focus:outline-none">
				{#if activeTab === tab.value}
					{#if filteredAccounts.length === 0}
						<EmptyState
							title="Tidak ada akun pada filter ini"
							description={searchQuery.trim()
								? 'Coba ubah kata kunci pencarian atau pilih tab lain.'
								: 'Akun klien akan muncul otomatis setelah Handoff Brief disetujui.'}
						>
							{#snippet icon()}
								<PackageIcon class="size-6" aria-hidden="true" />
							{/snippet}
							{#snippet action()}
								<Button href="/app/handoff" variant="outline" size="sm">
									<span>Lihat Handoff Brief</span>
									<ArrowRightIcon class="size-4" weight="bold" aria-hidden="true" />
								</Button>
							{/snippet}
						</EmptyState>
					{:else}
						<div class="grid gap-4">
							{#each filteredAccounts as account (account.id)}
								{@render accountCard(account)}
							{/each}
						</div>
					{/if}
				{/if}
			</TabsContent>
		{/each}
	</Tabs>
</div>
