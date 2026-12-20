<script lang="ts">
	import {
		ArrowRightIcon,
		CalendarBlankIcon,
		CheckCircleIcon,
		ClockIcon,
		EyeIcon,
		MagnifyingGlassIcon,
		PauseCircleIcon,
		PackageIcon,
		WarningCircleIcon,
		WarningIcon
	} from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import KpiCard from '#lib/components/ui/KpiCard.svelte';
	import Progress, { type ProgressTone } from '#lib/components/ui/Progress.svelte';
	import Tabs, { TabsContent, type TabItem } from '#lib/components/ui/Tabs.svelte';
	import { formatDateId, formatSlaRemaining } from '#lib/format.ts';
	import {
		accountStatusLabels,
		accountStatusTones,
		healthStatusLabels,
		healthStatusTones,
		type AccountStatus,
		type HealthStatus,
		type TouchpointSentiment
	} from '#lib/sections/accounts/types.ts';

	type QueueAccount = {
		id: number;
		organizationName: string;
		organizationSector: string | null;
		dealTitle: string;
		packageName: string;
		accountManagerName: string | null;
		status: AccountStatus;
		healthStatus: HealthStatus;
		healthReason: string;
		slaTargetDays: number;
		slaElapsedMs: number;
		slaPaused: boolean;
		onboardingCompletedAt: Date | null;
		portalEnabled: boolean;
		tasksTotal: number;
		tasksApproved: number;
		tasksSubmitted: number;
		tasksOverdue: number;
		activeBlockerCount: number;
		lastTouchpointAt: Date | null;
		lastTouchpointSentiment: TouchpointSentiment | null;
		nearestContractEnd: string | null;
	};

	type QueueCounts = {
		all: number;
		onboarding: number;
		blocked_by_client: number;
		active: number;
		red: number;
	};

	type AutomationDelta = {
		blockersOpened: number;
		blockersResolved: number;
		healthUpdated: number;
		renewalsCreated: number;
	};

	let {
		accounts,
		counts,
		canEdit,
		automations
	}: {
		accounts: QueueAccount[];
		counts: QueueCounts;
		canEdit: boolean;
		automations: AutomationDelta;
	} = $props();

	let activeTab = $state('all');
	let searchQuery = $state('');

	const tabItems = $derived<TabItem[]>([
		{ value: 'all', label: 'Semua', badge: counts.all },
		{ value: 'onboarding', label: 'Onboarding', badge: counts.onboarding },
		{ value: 'blocked_by_client', label: 'Terhambat Klien', badge: counts.blocked_by_client },
		{ value: 'active', label: 'Aktif', badge: counts.active },
		{ value: 'red', label: 'Risiko Merah', badge: counts.red }
	]);

	const hasAutomationUpdate = $derived(
		automations.blockersOpened > 0 ||
			automations.blockersResolved > 0 ||
			automations.healthUpdated > 0 ||
			automations.renewalsCreated > 0
	);

	function filterByTab(list: QueueAccount[], tab: string): QueueAccount[] {
		const q = searchQuery.trim().toLowerCase();
		return list.filter((acc) => {
			if (tab === 'onboarding' && acc.status !== 'onboarding') return false;
			if (tab === 'blocked_by_client' && acc.status !== 'blocked_by_client') return false;
			if (tab === 'active' && acc.status !== 'active') return false;
			if (tab === 'red' && acc.healthStatus !== 'red') return false;
			if (!q) return true;
			return (
				acc.organizationName.toLowerCase().includes(q) ||
				acc.dealTitle.toLowerCase().includes(q) ||
				acc.packageName.toLowerCase().includes(q) ||
				(acc.accountManagerName?.toLowerCase().includes(q) ?? false)
			);
		});
	}

	function progressToneFor(acc: QueueAccount): ProgressTone {
		if (acc.healthStatus === 'red') return 'rose';
		if (acc.status === 'blocked_by_client') return 'amber';
		if (acc.status === 'active' || (acc.tasksTotal > 0 && acc.tasksApproved === acc.tasksTotal)) {
			return 'teal';
		}
		return 'relay';
	}
</script>

<div class="space-y-6">
	<div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-xs font-bold tracking-[0.12em] text-brand-blue uppercase">
				Domain 3 &amp; 4 · Onboarding &amp; Akun
			</p>
			<h1 class="mt-1 text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
				Antrian Onboarding &amp; Akun Klien
			</h1>
			<p class="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
				Pantau progres tugas, jeda SLA otomatis saat klien terlambat, hambatan aktif, dan radar
				kesehatan akun secara langsung.
			</p>
		</div>
	</div>

	{#if !canEdit}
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

	{#if hasAutomationUpdate}
		<div
			role="status"
			class="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-sm text-teal-900"
		>
			<span class="font-bold">Evaluasi otomatisasi selesai:</span>
			{#if automations.blockersOpened > 0}
				<span>{automations.blockersOpened} blocker baru dibuka</span>
			{/if}
			{#if automations.blockersResolved > 0}
				<span>{automations.blockersResolved} blocker diselesaikan</span>
			{/if}
			{#if automations.healthUpdated > 0}
				<span>{automations.healthUpdated} status kesehatan diperbarui</span>
			{/if}
			{#if automations.renewalsCreated > 0}
				<span>{automations.renewalsCreated} deal perpanjangan H-60 dibuat</span>
			{/if}
		</div>
	{/if}

	<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
		<KpiCard
			label="Total Akun"
			value={counts.all}
			hint="Semua akun klien aktif & onboarding"
			accent
		/>
		<KpiCard
			label="Terhambat Klien"
			value={counts.blocked_by_client}
			delta={counts.blocked_by_client > 0 ? 'SLA dijeda otomatis' : 'Lancar'}
			deltaTone={counts.blocked_by_client > 0 ? 'negative' : 'positive'}
		/>
		<KpiCard
			label="Akun Aktif"
			value={counts.active}
			hint="Onboarding selesai 100%"
			deltaTone="positive"
		/>
		<KpiCard
			label="Risiko Merah"
			value={counts.red}
			delta={counts.red > 0 ? 'Perlu intervensi AM' : 'Tidak ada risiko'}
			deltaTone={counts.red > 0 ? 'negative' : 'positive'}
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
			{@const filtered = filterByTab(accounts, tab.value)}
			<TabsContent value={tab.value} class="space-y-4 focus:outline-none">
				{#if filtered.length === 0}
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
							<a
								href="/app/handoff"
								class="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-brand-slate transition-colors hover:bg-slate-50"
							>
								<span>Lihat Handoff Brief</span>
								<ArrowRightIcon class="size-4" weight="bold" aria-hidden="true" />
							</a>
						{/snippet}
					</EmptyState>
				{:else}
					<div class="grid gap-4">
						{#each filtered as acc (acc.id)}
							{@const sla = formatSlaRemaining(acc.slaTargetDays, acc.slaElapsedMs, acc.slaPaused)}
							{@const pct =
								acc.tasksTotal > 0 ? Math.round((acc.tasksApproved / acc.tasksTotal) * 100) : 0}
							<Card
								class={[
									'p-5 transition-all hover:border-slate-300 hover:shadow-2xl',
									acc.healthStatus === 'red' && 'border-l-4 border-l-rose-500',
									acc.healthStatus === 'yellow' && 'border-l-4 border-l-amber-400',
									acc.healthStatus === 'green' && 'border-l-4 border-l-emerald-500'
								]
									.filter(Boolean)
									.join(' ')}
							>
								<div class="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
									<div class="min-w-0 flex-1 space-y-3">
										<div class="flex flex-wrap items-center gap-2">
											<a
												href="/app/accounts/{acc.id}"
												class="text-lg font-extrabold tracking-tight text-brand-slate transition-colors hover:text-brand-blue"
											>
												{acc.organizationName}
											</a>
											<Badge tone={accountStatusTones[acc.status]} dot>
												{accountStatusLabels[acc.status]}
											</Badge>
											<Badge tone={healthStatusTones[acc.healthStatus]} dot>
												{healthStatusLabels[acc.healthStatus]}
											</Badge>
											{#if acc.activeBlockerCount > 0}
												<Badge tone="red">
													<WarningIcon class="size-3.5" weight="fill" aria-hidden="true" />
													{acc.activeBlockerCount} blocker aktif
												</Badge>
											{/if}
											{#if acc.tasksSubmitted > 0}
												<Badge tone="cyan">{acc.tasksSubmitted} menunggu tinjauan AM</Badge>
											{/if}
										</div>

										<div
											class="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600"
										>
											<span class="inline-flex items-center gap-1.5 font-medium text-slate-700">
												<PackageIcon class="size-4 text-slate-400" aria-hidden="true" />
												{acc.packageName}
											</span>
											<span class="inline-flex items-center gap-2">
												{#if acc.accountManagerName}
													<Avatar
														name={acc.accountManagerName}
														size="sm"
														class="size-6 text-[10px]"
													/>
													<span>
														AM: <strong class="text-brand-slate">{acc.accountManagerName}</strong>
													</span>
												{:else}
													<span class="text-slate-400">AM belum ditugaskan</span>
												{/if}
											</span>
											{#if acc.nearestContractEnd}
												<span class="inline-flex items-center gap-1.5">
													<CalendarBlankIcon class="size-4 text-slate-400" aria-hidden="true" />
													Kontrak s.d. {formatDateId(acc.nearestContractEnd)}
												</span>
											{/if}
										</div>

										<p
											class={[
												'flex items-start gap-2 rounded-lg px-3 py-2 text-xs leading-relaxed',
												acc.healthStatus === 'red'
													? 'bg-rose-50 text-rose-800'
													: acc.healthStatus === 'yellow'
														? 'bg-amber-50 text-amber-900'
														: 'bg-slate-50 text-slate-600'
											].join(' ')}
										>
											{#if acc.healthStatus === 'red'}
												<WarningCircleIcon
													class="mt-0.5 size-3.5 shrink-0 text-rose-600"
													weight="fill"
													aria-hidden="true"
												/>
											{:else if acc.healthStatus === 'yellow'}
												<WarningIcon
													class="mt-0.5 size-3.5 shrink-0 text-amber-600"
													weight="fill"
													aria-hidden="true"
												/>
											{:else}
												<CheckCircleIcon
													class="mt-0.5 size-3.5 shrink-0 text-emerald-600"
													weight="fill"
													aria-hidden="true"
												/>
											{/if}
											<span>{acc.healthReason}</span>
										</p>
									</div>

									<div
										class="flex flex-col gap-3 border-t border-slate-100 pt-4 lg:w-72 lg:shrink-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5"
									>
										<div>
											<div class="mb-1.5 flex items-center justify-between text-xs font-semibold">
												<span class="text-slate-600">Progres Tugas</span>
												<span class="text-brand-slate tabular-nums">
													{acc.tasksApproved}/{acc.tasksTotal} disetujui ({pct}%)
												</span>
											</div>
											<Progress
												value={acc.tasksApproved}
												max={Math.max(1, acc.tasksTotal)}
												tone={progressToneFor(acc)}
												aria-label="Progres tugas {acc.organizationName}"
											/>
										</div>

										<div class="flex flex-wrap items-center justify-between gap-2">
											<span
												class={[
													'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums',
													sla.paused
														? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 ring-inset'
														: sla.overdue
															? 'bg-rose-50 text-rose-800 ring-1 ring-rose-200 ring-inset'
															: acc.status === 'active'
																? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 ring-inset'
																: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200 ring-inset'
												].join(' ')}
											>
												{#if sla.paused}
													<PauseCircleIcon
														class="size-3.5 shrink-0"
														weight="fill"
														aria-hidden="true"
													/>
												{:else if acc.status === 'active'}
													<CheckCircleIcon
														class="size-3.5 shrink-0"
														weight="fill"
														aria-hidden="true"
													/>
												{:else}
													<ClockIcon class="size-3.5 shrink-0" weight="bold" aria-hidden="true" />
												{/if}
												{#if acc.status === 'active' && acc.onboardingCompletedAt}
													Selesai · Target {acc.slaTargetDays} hari
												{:else}
													{sla.label}
												{/if}
											</span>

											<a
												href="/app/accounts/{acc.id}"
												class="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-brand-slate px-3.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
											>
												<span>Buka Akun</span>
												<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
											</a>
										</div>
									</div>
								</div>
							</Card>
						{/each}
					</div>
				{/if}
			</TabsContent>
		{/each}
	</Tabs>
</div>
