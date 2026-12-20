<script lang="ts">
	import {
		ArrowCounterClockwiseIcon,
		ArrowRightIcon,
		ArrowSquareOutIcon,
		BuildingsIcon,
		CheckCircleIcon,
		ClockCountdownIcon,
		FileTextIcon,
		MagnifyingGlassIcon,
		PackageIcon,
		UsersThreeIcon,
		WarningIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import KpiCard from '#lib/components/ui/KpiCard.svelte';
	import Tabs, { TabsContent, type TabItem } from '#lib/components/ui/Tabs.svelte';
	import { formatDateId, formatIdr } from '#lib/format.ts';
	import HandoffBriefDialog from './HandoffBriefDialog.svelte';
	import {
		handoffStatusMeta,
		type HandoffAccountManager,
		type HandoffActionFeedback,
		type HandoffPackage,
		type HandoffQueueItem,
		type HandoffStatus
	} from './types.ts';

	let {
		user,
		slaPolicy,
		items,
		packages,
		accountManagers,
		form
	}: {
		user: {
			id: string;
			name: string;
			role: 'sales' | 'am' | 'admin';
			canSubmit: boolean;
			canReview: boolean;
		};
		slaPolicy: {
			handoffReviewHours: number;
			onboardingTargetDays: number;
		};
		items: HandoffQueueItem[];
		packages: HandoffPackage[];
		accountManagers: HandoffAccountManager[];
		form: HandoffActionFeedback;
	} = $props();

	let activeTab = $state<'all' | HandoffStatus>('all');
	let searchQuery = $state('');
	let selectedDealId = $state<number | null>(null);
	let dialogOpen = $state(false);
	let activeFeedback = $state<HandoffActionFeedback>(null);

	$effect(() => {
		activeFeedback = form;
	});

	const counts = $derived({
		all: items.length,
		draft: items.filter((i) => i.status === 'draft').length,
		submitted: items.filter((i) => i.status === 'submitted').length,
		clarification_requested: items.filter((i) => i.status === 'clarification_requested').length,
		approved: items.filter((i) => i.status === 'approved').length
	});

	const tabItems = $derived<TabItem[]>([
		{ value: 'all', label: 'Semua', badge: counts.all },
		{ value: 'draft', label: 'Perlu Brief', badge: counts.draft },
		{ value: 'submitted', label: 'Menunggu Review', badge: counts.submitted },
		{
			value: 'clarification_requested',
			label: 'Klarifikasi',
			badge: counts.clarification_requested
		},
		{ value: 'approved', label: 'Disetujui', badge: counts.approved }
	]);

	const selectedItem = $derived(
		selectedDealId !== null ? (items.find((i) => i.dealId === selectedDealId) ?? null) : null
	);

	function filterByTab(tab: string): HandoffQueueItem[] {
		const q = searchQuery.trim().toLowerCase();
		return items.filter((item) => {
			if (tab !== 'all' && item.status !== tab) return false;
			if (!q) return true;
			return (
				item.dealTitle.toLowerCase().includes(q) ||
				item.organizationName.toLowerCase().includes(q) ||
				(item.packageName?.toLowerCase().includes(q) ?? false) ||
				(item.ownerName?.toLowerCase().includes(q) ?? false)
			);
		});
	}

	function openDeal(dealId: number) {
		if (selectedDealId !== dealId) {
			activeFeedback = null;
		}
		selectedDealId = dealId;
		dialogOpen = true;
	}

	function getActionLabel(item: HandoffQueueItem): string {
		if (item.status === 'draft' && user.canSubmit) return 'Lengkapi Brief';
		if (item.status === 'clarification_requested' && user.canSubmit) return 'Revisi Brief';
		if (item.status === 'submitted' && user.canReview) return 'Tinjau Brief';
		return 'Lihat Detail';
	}

	function getActionVariant(item: HandoffQueueItem): 'blue' | 'teal' | 'outline' {
		if (item.status === 'submitted' && user.canReview) return 'teal';
		if ((item.status === 'draft' || item.status === 'clarification_requested') && user.canSubmit) {
			return 'blue';
		}
		return 'outline';
	}

	function getReviewSlaHint(
		submittedAt: string | null
	): { label: string; overdue: boolean } | null {
		if (!submittedAt) return null;
		const elapsedHours = (Date.now() - new Date(submittedAt).getTime()) / 3_600_000;
		const remaining = slaPolicy.handoffReviewHours - elapsedHours;
		if (remaining < 0) {
			return {
				label: `Lewat SLA ${Math.max(1, Math.round(Math.abs(remaining)))} jam`,
				overdue: true
			};
		}
		return { label: `SLA sisa ${Math.max(1, Math.round(remaining))} jam`, overdue: false };
	}
</script>

{#snippet queueContent(tabValue: string)}
	{@const visibleItems = filterByTab(tabValue)}
	{#if visibleItems.length === 0}
		<EmptyState
			title={searchQuery.trim()
				? 'Tidak ada deal yang cocok dengan pencarian'
				: 'Belum ada deal di antrean ini'}
			description={searchQuery.trim()
				? 'Ubah kata kunci pencarian atau pilih tab status lain.'
				: 'Deal berstatus Closed-Won otomatis masuk ke gerbang handoff agar tim Sales dan Account Manager selaras.'}
		>
			{#snippet icon()}
				<FileTextIcon class="size-6" weight="duotone" aria-hidden="true" />
			{/snippet}
		</EmptyState>
	{:else}
		<div class="flex flex-col gap-3">
			{#each visibleItems as item (item.dealId)}
				{@const statusMeta = handoffStatusMeta[item.status]}
				{@const reviewSla = item.status === 'submitted' ? getReviewSlaHint(item.submittedAt) : null}
				<Card class="p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
					<div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
						<!-- Left: identity & status -->
						<div class="min-w-0 flex-1 space-y-2">
							<div class="flex flex-wrap items-center gap-2">
								<Badge tone={statusMeta.tone} dot>{statusMeta.label}</Badge>
								{#if item.isExpansion}
									<Badge tone="indigo">Ekspansi</Badge>
								{/if}
								{#if item.rejectionCount > 0}
									<Badge tone="yellow">
										<ArrowCounterClockwiseIcon class="size-3.5" weight="bold" aria-hidden="true" />
										<span>{item.rejectionCount}× dikembalikan</span>
									</Badge>
								{/if}
								{#if reviewSla}
									<Badge tone={reviewSla.overdue ? 'red' : 'cyan'}>
										<ClockCountdownIcon class="size-3.5" aria-hidden="true" />
										<span>{reviewSla.label}</span>
									</Badge>
								{/if}
							</div>

							<div>
								<h2 class="text-base font-extrabold tracking-tight text-brand-slate">
									{item.dealTitle}
								</h2>
								<div
									class="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600"
								>
									<span class="inline-flex items-center gap-1 font-medium">
										<BuildingsIcon class="size-3.5 text-slate-400" aria-hidden="true" />
										{item.organizationName}
									</span>
									<span class="inline-flex items-center gap-1">
										<PackageIcon class="size-3.5 text-slate-400" aria-hidden="true" />
										{item.packageName ?? 'Paket belum dipilih'}
									</span>
									<span class="inline-flex items-center gap-1 tabular-nums">
										<UsersThreeIcon class="size-3.5 text-slate-400" aria-hidden="true" />
										{item.stakeholders.length} stakeholder
									</span>
								</div>
							</div>

							{#if item.status === 'clarification_requested' && item.clarificationReason}
								<p
									class="flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900"
								>
									<WarningIcon
										class="mt-0.5 size-3.5 shrink-0 text-amber-600"
										weight="fill"
										aria-hidden="true"
									/>
									<span class="line-clamp-2">{item.clarificationReason}</span>
								</p>
							{/if}
						</div>

						<!-- Right: commercial value + actions -->
						<div
							class="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3 lg:shrink-0 lg:justify-end lg:border-t-0 lg:pt-0"
						>
							<div class="lg:text-right">
								<p class="font-display text-lg font-extrabold text-brand-slate tabular-nums">
									{formatIdr(item.valueIdr)}
								</p>
								<p class="text-xs text-slate-500">
									Closed-Won {formatDateId(item.closedWonAt)}
								</p>
							</div>

							<div class="flex flex-wrap items-center gap-2">
								{#if item.status === 'approved' && item.accountId !== null}
									<a
										href="/app/accounts/{item.accountId}"
										class="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
									>
										<span>Buka Akun</span>
										<ArrowSquareOutIcon class="size-4" aria-hidden="true" />
									</a>
								{/if}
								<Button
									type="button"
									size="sm"
									variant={getActionVariant(item)}
									onclick={() => openDeal(item.dealId)}
								>
									<span>{getActionLabel(item)}</span>
									<ArrowRightIcon class="size-4" weight="bold" aria-hidden="true" />
								</Button>
							</div>
						</div>
					</div>
				</Card>
			{/each}
		</div>
	{/if}
{/snippet}

<div class="space-y-6">
	<!-- Page header -->
	<header class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
		<div class="space-y-1">
			<p class="text-xs font-bold tracking-[0.08em] text-brand-blue uppercase">
				Domain 2 · Handoff Gate
			</p>
			<h1 class="font-display text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
				Jembatan Handoff Sales ke AM
			</h1>
			<p class="max-w-2xl text-sm leading-relaxed text-slate-600">
				Pastikan setiap deal Closed-Won memiliki brief lengkap dan stakeholder terpetakan sebelum
				akun klien diaktifkan.
			</p>
		</div>

		<div class="flex shrink-0 flex-wrap items-center gap-2">
			<Badge tone="blue" dot>
				<ClockCountdownIcon class="size-3.5" aria-hidden="true" />
				<span>SLA review {slaPolicy.handoffReviewHours} jam</span>
			</Badge>
			<Badge tone="teal">
				<CheckCircleIcon class="size-3.5" aria-hidden="true" />
				<span>Target onboarding {slaPolicy.onboardingTargetDays} hari</span>
			</Badge>
		</div>
	</header>

	<!-- Summary KPI strip -->
	<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
		<KpiCard label="Perlu Brief" value={counts.draft} hint="Menunggu kelengkapan Sales" />
		<KpiCard
			label="Menunggu Review"
			value={counts.submitted}
			hint="Antrean tinjauan Account Manager"
			accent={counts.submitted > 0}
		/>
		<KpiCard
			label="Klarifikasi"
			value={counts.clarification_requested}
			delta={counts.clarification_requested > 0 ? 'Perlu tindak lanjut' : undefined}
			deltaTone={counts.clarification_requested > 0 ? 'negative' : 'neutral'}
			hint="Dikembalikan oleh AM"
		/>
		<KpiCard
			label="Disetujui"
			value={counts.approved}
			delta={counts.all > 0 ? `${Math.round((counts.approved / counts.all) * 100)}%` : undefined}
			deltaTone="positive"
			hint="Akun klien & portal aktif"
		/>
	</div>

	<!-- Tabs + search toolbar -->
	<Tabs items={tabItems} bind:value={activeTab} class="space-y-4">
		<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
			<p class="text-xs font-medium text-slate-500">
				{#if user.canSubmit && user.canReview}
					Mode Admin Ops: dapat melengkapi brief sekaligus menyetujui handoff.
				{:else if user.canSubmit}
					Mode Sales: lengkapi brief, petakan stakeholder, lalu ajukan review ke AM.
				{:else}
					Mode Account Manager: tinjau brief masuk, minta klarifikasi, atau aktifkan akun klien.
				{/if}
			</p>
			<div class="relative w-full sm:w-72">
				<MagnifyingGlassIcon
					class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
					aria-hidden="true"
				/>
				<Input
					type="search"
					bind:value={searchQuery}
					placeholder="Cari deal, klien, atau paket..."
					aria-label="Cari deal di antrean handoff"
					class="min-h-10 pl-10 text-sm"
				/>
			</div>
		</div>

		{#each tabItems as tab (tab.value)}
			<TabsContent value={tab.value} class="focus:outline-none">
				{@render queueContent(tab.value)}
			</TabsContent>
		{/each}
	</Tabs>
</div>

<HandoffBriefDialog
	bind:open={dialogOpen}
	item={selectedItem}
	{packages}
	{accountManagers}
	currentUserId={user.id}
	canSubmit={user.canSubmit}
	canReview={user.canReview}
	handoffReviewHours={slaPolicy.handoffReviewHours}
	feedback={activeFeedback}
/>
