<script lang="ts">
	import {
		ArrowCounterClockwiseIcon,
		ArrowRightIcon,
		ArrowSquareOutIcon,
		BuildingsIcon,
		ClockCountdownIcon,
		FileTextIcon,
		MagnifyingGlassIcon,
		PackageIcon,
		UsersThreeIcon,
		WarningIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button, { type ButtonVariant } from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import KpiCard from '#lib/components/ui/KpiCard.svelte';
	import Tabs, { TabsContent, type TabItem } from '#lib/components/ui/Tabs.svelte';
	import type { HandoffStatus } from '#lib/shared/enums.ts';
	import { formatDateId, formatIdr, formatReviewSlaHint } from '#lib/shared/format.ts';
	import { handoffStatusMeta } from '#lib/shared/labels.ts';
	import HandoffBriefDialog from './components/HandoffBriefDialog.svelte';
	import type { HandoffPageData, HandoffQueueItem } from './types.ts';

	let { data }: { data: HandoffPageData } = $props();

	let activeTab = $state<'all' | HandoffStatus>('all');
	let searchQuery = $state('');
	let selectedDealId = $state<number | null>(null);
	let dialogOpen = $state(false);

	const counts = $derived.by(() => {
		const totals = {
			all: data.items.length,
			draft: 0,
			submitted: 0,
			clarification_requested: 0,
			approved: 0
		};
		for (const item of data.items) {
			totals[item.status]++;
		}
		return totals;
	});

	const tabItems = $derived<TabItem[]>([
		{ value: 'all', label: 'Semua', badge: counts.all },
		{ value: 'draft', label: handoffStatusMeta.draft.label, badge: counts.draft },
		{ value: 'submitted', label: handoffStatusMeta.submitted.label, badge: counts.submitted },
		{
			value: 'clarification_requested',
			label: handoffStatusMeta.clarification_requested.label,
			badge: counts.clarification_requested
		},
		{ value: 'approved', label: handoffStatusMeta.approved.label, badge: counts.approved }
	]);

	const selectedItem = $derived(
		selectedDealId !== null
			? (data.items.find((item) => item.dealId === selectedDealId) ?? null)
			: null
	);

	const visibleItems = $derived.by(() => {
		const query = searchQuery.trim().toLowerCase();
		return data.items.filter((item) => {
			if (activeTab !== 'all' && item.status !== activeTab) return false;
			if (!query) return true;
			return (
				item.dealTitle.toLowerCase().includes(query) ||
				item.organizationName.toLowerCase().includes(query) ||
				(item.packageName?.toLowerCase().includes(query) ?? false) ||
				(item.ownerName?.toLowerCase().includes(query) ?? false)
			);
		});
	});

	function openDeal(dealId: number) {
		selectedDealId = dealId;
		dialogOpen = true;
	}

	function getActionConfig(item: HandoffQueueItem): { label: string; variant: ButtonVariant } {
		if (item.status === 'draft' && data.permissions.canSubmit) {
			return { label: 'Lengkapi Brief', variant: 'blue' };
		}
		if (item.status === 'clarification_requested' && data.permissions.canSubmit) {
			return { label: 'Revisi Brief', variant: 'blue' };
		}
		if (item.status === 'submitted' && data.permissions.canReview) {
			return { label: 'Tinjau Brief', variant: 'teal' };
		}
		return { label: 'Lihat Detail', variant: 'outline' };
	}
</script>

<div class="space-y-6">
	<header class="space-y-1">
		<h1 class="font-display text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
			Jembatan Handoff Sales ke AM
		</h1>
		<p class="max-w-2xl text-sm leading-relaxed text-slate-600">
			Pastikan setiap deal Closed-Won memiliki brief lengkap dan stakeholder terpetakan sebelum akun
			klien diaktifkan.
		</p>
	</header>

	<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
		<KpiCard label="Perlu Brief" value={counts.draft} hint="Menunggu kelengkapan Sales" />
		<KpiCard
			label="Menunggu Review"
			value={counts.submitted}
			hint="Antrean tinjauan Account Manager"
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

	<Tabs items={tabItems} bind:value={activeTab} class="space-y-4">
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

		{#each tabItems as tab (tab.value)}
			<TabsContent value={tab.value} class="focus:outline-none">
				{#if activeTab === tab.value}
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
								{@const statusBadge = handoffStatusMeta[item.status]}
								{@const action = getActionConfig(item)}
								{@const reviewSla =
									item.status === 'submitted' && item.reviewElapsedMs !== null
										? formatReviewSlaHint(data.handoffReviewHours, item.reviewElapsedMs)
										: null}
								<Card class="p-4 transition-colors hover:bg-slate-100 sm:p-5">
									<div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
										<div class="min-w-0 flex-1 space-y-2">
											<div class="flex flex-wrap items-center gap-2">
												<Badge tone={statusBadge.tone} dot>{statusBadge.label}</Badge>
												{#if item.isExpansion}
													<Badge tone="indigo">Ekspansi</Badge>
												{/if}
												{#if item.rejectionCount > 0}
													<Badge tone="yellow">
														<ArrowCounterClockwiseIcon
															class="size-3.5"
															weight="bold"
															aria-hidden="true"
														/>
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
												<div class="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
													<span
														class="font-display text-sm font-bold text-brand-slate tabular-nums"
													>
														{formatIdr(item.valueIdr)}
													</span>
													<span class="text-xs text-slate-500">
														· Closed-Won {formatDateId(item.closedWonAt)}
													</span>
												</div>
												<div
													class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600"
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
												<p class="flex items-start gap-1.5 text-xs text-amber-900">
													<WarningIcon
														class="mt-0.5 size-3.5 shrink-0 text-amber-600"
														weight="fill"
														aria-hidden="true"
													/>
													<span class="line-clamp-2">{item.clarificationReason}</span>
												</p>
											{/if}
										</div>

										<div
											class="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 lg:shrink-0 lg:justify-end lg:border-t-0 lg:pt-0"
										>
											{#if item.status === 'approved' && item.accountId !== null}
												<Button
													href="/app/accounts/{item.accountId}"
													variant="outline"
													size="sm"
													class="border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
												>
													<span>Buka Akun</span>
													<ArrowSquareOutIcon class="size-4" aria-hidden="true" />
												</Button>
											{/if}
											<Button
												type="button"
												size="sm"
												variant={action.variant}
												onclick={() => openDeal(item.dealId)}
											>
												<span>{action.label}</span>
												<ArrowRightIcon class="size-4" weight="bold" aria-hidden="true" />
											</Button>
										</div>
									</div>
								</Card>
							{/each}
						</div>
					{/if}
				{/if}
			</TabsContent>
		{/each}
	</Tabs>
</div>

<HandoffBriefDialog
	bind:open={dialogOpen}
	item={selectedItem}
	packages={data.packages}
	accountManagers={data.accountManagers}
	currentUserId={data.user.id}
	canSubmit={data.permissions.canSubmit}
	canReview={data.permissions.canReview}
	handoffReviewHours={data.handoffReviewHours}
/>
