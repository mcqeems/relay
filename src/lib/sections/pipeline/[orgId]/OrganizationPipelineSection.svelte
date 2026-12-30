<script lang="ts">
	import { deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import {
		ArrowLeftIcon,
		ArrowRightIcon,
		ArrowSquareOutIcon,
		BriefcaseIcon,
		GlobeIcon,
		InfoIcon,
		KanbanIcon,
		ListBulletsIcon,
		MagnifyingGlassIcon,
		PlusIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import ConfirmDeleteDialog from '#lib/components/ui/ConfirmDeleteDialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import KpiCard from '#lib/components/ui/KpiCard.svelte';
	import Tabs, { TabsContent, type TabItem } from '#lib/components/ui/Tabs.svelte';
	import { formatIdrCompact, safeExternalHref } from '#lib/shared/format.ts';
	import { notify, toastActionResult } from '#lib/shared/toast.ts';
	import DealFormDialog from '../shared/DealFormDialog.svelte';
	import OrganizationFormDialog from '../shared/OrganizationFormDialog.svelte';
	import ContactFormDialog from './components/ContactFormDialog.svelte';
	import MoveStageDialog from './components/MoveStageDialog.svelte';
	import OrganizationDealsBoard from './components/OrganizationDealsBoard.svelte';
	import OrganizationDealsList from './components/OrganizationDealsList.svelte';
	import OrganizationProfileTab from './components/OrganizationProfileTab.svelte';
	import QuotesDialog from './components/QuotesDialog.svelte';
	import type {
		ContactRow,
		OrganizationPipelineStats,
		OrganizationRow,
		PipelineActionData,
		PipelineDealRow,
		PipelineStageRow,
		PipelineUserOption,
		ServicePackageOption
	} from '../shared/types.ts';

	type ViewMode = 'list' | 'board';
	type DealFilter = 'all' | 'active' | 'won' | 'lost';

	const dealFilterOptions: Array<{ value: DealFilter; label: string }> = [
		{ value: 'all', label: 'Semua' },
		{ value: 'active', label: 'Aktif' },
		{ value: 'won', label: 'Closed-Won' },
		{ value: 'lost', label: 'Closed-Lost' }
	];

	let {
		currentUserId,
		canEdit,
		organization,
		stats,
		stages,
		packages,
		users,
		contacts,
		deals
	}: {
		currentUserId: string;
		canEdit: boolean;
		organization: OrganizationRow;
		stats: OrganizationPipelineStats;
		stages: PipelineStageRow[];
		packages: ServicePackageOption[];
		users: PipelineUserOption[];
		contacts: ContactRow[];
		deals: PipelineDealRow[];
	} = $props();

	let activeTab = $state('deals');
	let viewMode = $state<ViewMode>('board');
	let dealFilter = $state<DealFilter>('all');
	let dealSearch = $state('');

	let optimisticStageByDeal = $state.raw<Record<number, number>>({});
	let movingDealId = $state<number | null>(null);

	let dealDialogOpen = $state(false);
	let dealDialogMode = $state<'create' | 'edit'>('create');
	let selectedDealId = $state<number | null>(null);

	let moveDialogOpen = $state(false);
	let moveDialogDealId = $state<number | null>(null);

	let quotesDialogOpen = $state(false);
	let quotesDealId = $state<number | null>(null);
	let pendingTargetStageId = $state<number | null>(null);

	let editOrganizationOpen = $state(false);
	let contactDialogOpen = $state(false);
	let deleteContactOpen = $state(false);
	let deleteContactTarget = $state.raw<ContactRow | null>(null);

	const stageById = $derived(new Map(stages.map((stage) => [stage.id, stage])));
	const lockedOrganization = $derived({ id: organization.id, name: organization.name });
	const websiteHref = $derived(safeExternalHref(organization.website));

	const effectiveDeals = $derived(
		deals.map((item) => {
			const overrideStageId = optimisticStageByDeal[item.id];
			if (overrideStageId === undefined || overrideStageId === item.stageId) return item;
			const targetStage = stageById.get(overrideStageId);
			return {
				...item,
				stageId: overrideStageId,
				stageName: targetStage?.name ?? item.stageName,
				probability: targetStage
					? targetStage.isClosedWon
						? 100
						: targetStage.isClosedLost
							? 0
							: targetStage.defaultProbability
					: item.probability
			};
		})
	);

	const selectedDeal = $derived(
		selectedDealId !== null ? (deals.find((item) => item.id === selectedDealId) ?? null) : null
	);
	const moveDialogDeal = $derived(
		moveDialogDealId !== null ? (deals.find((item) => item.id === moveDialogDealId) ?? null) : null
	);
	const quotesDeal = $derived(
		quotesDealId !== null ? (deals.find((item) => item.id === quotesDealId) ?? null) : null
	);
	const quotesDealStage = $derived(quotesDeal ? (stageById.get(quotesDeal.stageId) ?? null) : null);
	const pendingTargetStage = $derived(
		pendingTargetStageId !== null ? (stageById.get(pendingTargetStageId) ?? null) : null
	);

	const tabItems = $derived<TabItem[]>([
		{ value: 'deals', label: 'Deal', badge: deals.length },
		{ value: 'profile', label: 'Profil & Kontak', badge: contacts.length }
	]);

	const filteredListDeals = $derived.by(() => {
		const query = dealSearch.trim().toLowerCase();
		return effectiveDeals.filter((item) => {
			const stage = stageById.get(item.stageId);
			if (dealFilter === 'active' && (stage?.isClosedWon || stage?.isClosedLost)) return false;
			if (dealFilter === 'won' && !stage?.isClosedWon) return false;
			if (dealFilter === 'lost' && !stage?.isClosedLost) return false;
			if (!query) return true;
			return (
				item.title.toLowerCase().includes(query) ||
				(item.packageName?.toLowerCase().includes(query) ?? false) ||
				(item.ownerName?.toLowerCase().includes(query) ?? false)
			);
		});
	});

	function openCreateDeal() {
		dealDialogMode = 'create';
		selectedDealId = null;
		dealDialogOpen = true;
	}

	function openEditDeal(dealId: number) {
		dealDialogMode = 'edit';
		selectedDealId = dealId;
		dealDialogOpen = true;
	}

	function openMoveDialog(dealId: number) {
		moveDialogDealId = dealId;
		moveDialogOpen = true;
	}

	function openQuotes(dealId: number, targetStageId: number | null = null) {
		quotesDealId = dealId;
		pendingTargetStageId = targetStageId;
		quotesDialogOpen = true;
	}

	function openDeleteContactDialog(person: ContactRow) {
		deleteContactTarget = person;
		deleteContactOpen = true;
	}

	function clearOptimisticStage(dealId: number) {
		const next = { ...optimisticStageByDeal };
		delete next[dealId];
		optimisticStageByDeal = next;
	}

	async function moveDealToStage(dealId: number, targetStageId: number) {
		const existing = deals.find((item) => item.id === dealId);
		if (!existing || !canEdit || existing.isLocked || existing.stageId === targetStageId) return;

		optimisticStageByDeal = { ...optimisticStageByDeal, [dealId]: targetStageId };
		movingDealId = dealId;

		try {
			const formData = new FormData();
			formData.set('dealId', String(dealId));
			formData.set('targetStageId', String(targetStageId));

			const response = await fetch('?/moveDeal', {
				method: 'POST',
				body: formData,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());
			const actionData =
				'data' in result ? (result.data as PipelineActionData | undefined) : undefined;

			if (result.type === 'success') {
				await refreshAll();
				clearOptimisticStage(dealId);
				toastActionResult(result, {
					successFallback: 'Tahap deal berhasil diperbarui.',
					action: (data) =>
						data.locked ? { label: 'Buka Handoff Gate', href: '/app/handoff' } : null
				});
			} else if (result.type === 'failure') {
				clearOptimisticStage(dealId);
				if (actionData?.gateBlocked && actionData.dealId && actionData.targetStageId) {
					const blockedDealId = actionData.dealId;
					const blockedTargetStageId = actionData.targetStageId;
					notify.warning(
						actionData.message ??
							'Deal belum memiliki proposal/penawaran sehingga belum dapat dipindahkan.',
						{
							actionLabel: 'Tambah Penawaran',
							onAction: () => openQuotes(blockedDealId, blockedTargetStageId)
						}
					);
				} else {
					toastActionResult(result, { errorFallback: 'Gagal memindahkan tahap deal.' });
				}
			} else {
				clearOptimisticStage(dealId);
				notify.error('Terjadi kendala saat memindahkan tahap deal.');
			}
		} catch {
			clearOptimisticStage(dealId);
			notify.error('Koneksi gagal. Silakan coba lagi.');
		} finally {
			movingDealId = null;
		}
	}
</script>

<div class="space-y-6">
	<div class="space-y-3">
		<nav
			aria-label="Breadcrumb"
			class="flex items-center gap-2 text-xs font-semibold text-slate-500"
		>
			<a
				href="/app/pipeline"
				class="inline-flex items-center gap-1 rounded-md transition-colors hover:text-brand-blue"
			>
				<ArrowLeftIcon class="size-3.5" weight="bold" aria-hidden="true" />
				<span>Pipeline</span>
			</a>
			<span aria-hidden="true">/</span>
			<span class="truncate text-brand-slate">{organization.name}</span>
		</nav>

		<div class="flex flex-wrap items-end justify-between gap-4">
			<div class="min-w-0 space-y-1">
				<div class="flex flex-wrap items-center gap-2.5">
					<h1 class="text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
						{organization.name}
					</h1>
					{#if organization.sector}
						<Badge tone="cyan">{organization.sector}</Badge>
					{/if}
				</div>
				{#if websiteHref}
					<a
						href={websiteHref}
						target="_blank"
						rel="noopener noreferrer"
						class="inline-flex items-center gap-1 text-xs font-medium text-brand-blue underline-offset-4 hover:underline"
					>
						<GlobeIcon class="size-3.5 shrink-0" aria-hidden="true" />
						<span class="truncate">{organization.website}</span>
						<ArrowSquareOutIcon class="size-3 shrink-0" aria-hidden="true" />
					</a>
				{/if}
			</div>

			<div class="flex flex-wrap items-center gap-2.5">
				{#if stats.primaryAccountId}
					<a
						href={`/app/accounts/${stats.primaryAccountId}`}
						class="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-brand-slate transition-colors hover:border-brand-blue/40 hover:bg-blue-50/40 hover:text-brand-blue"
					>
						<span>Akun Onboarding</span>
						<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
					</a>
				{/if}
				{#if canEdit}
					<Button type="button" variant="blue" size="sm" onclick={openCreateDeal}>
						<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
						<span>Tambah Deal</span>
					</Button>
				{/if}
			</div>
		</div>
	</div>

	{#if !canEdit}
		<div
			role="status"
			class="flex items-start gap-3 rounded-2xl border border-blue-200/80 bg-blue-50/80 px-4 py-3 text-sm text-blue-950"
		>
			<InfoIcon class="mt-0.5 size-5 shrink-0 text-brand-blue" weight="fill" aria-hidden="true" />
			<span>
				Mode Read-Only. Anda dapat melihat seluruh deal, penawaran, dan kontak organisasi ini.
			</span>
		</div>
	{/if}

	<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
		<KpiCard
			label="Pipeline Terbuka"
			value={formatIdrCompact(stats.openValueIdr)}
			hint={`${stats.openCount} deal aktif`}
		/>
		<KpiCard
			label="Total Closed-Won"
			value={formatIdrCompact(stats.wonValueIdr)}
			hint={`${stats.wonCount} deal won`}
		/>
		<KpiCard
			label="Win Rate"
			value={stats.winRatePct !== null ? `${stats.winRatePct}%` : '-'}
			hint={`${stats.wonCount} won · ${stats.lostCount} lost`}
		/>
		<KpiCard label="Kontak" value={stats.contactCount} hint="Pemangku kepentingan" />
	</div>

	<Tabs items={tabItems} bind:value={activeTab} class="space-y-4">
		<TabsContent value="deals" class="space-y-4 outline-none">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div
					class="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/90 p-1"
					role="group"
					aria-label="Tampilan deal organisasi"
				>
					<button
						type="button"
						aria-pressed={viewMode === 'board'}
						onclick={() => (viewMode = 'board')}
						class={[
							'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
							viewMode === 'board'
								? 'bg-white text-brand-slate shadow-xs'
								: 'text-slate-600 hover:text-brand-slate'
						]}
					>
						<KanbanIcon class="size-4" weight="bold" aria-hidden="true" />
						<span>Papan</span>
					</button>
					<button
						type="button"
						aria-pressed={viewMode === 'list'}
						onclick={() => (viewMode = 'list')}
						class={[
							'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
							viewMode === 'list'
								? 'bg-white text-brand-slate shadow-xs'
								: 'text-slate-600 hover:text-brand-slate'
						]}
					>
						<ListBulletsIcon class="size-4" weight="bold" aria-hidden="true" />
						<span>Daftar</span>
					</button>
				</div>

				{#if viewMode === 'list'}
					<div class="flex flex-wrap items-center gap-2">
						{#if deals.length > 5}
							<div class="relative w-56">
								<MagnifyingGlassIcon
									class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
									aria-hidden="true"
								/>
								<Input
									bind:value={dealSearch}
									type="search"
									placeholder="Cari deal..."
									aria-label="Cari deal"
									class="min-h-9 pl-9 text-xs"
								/>
							</div>
						{/if}

						<div
							class="flex flex-wrap items-center gap-1.5"
							role="group"
							aria-label="Filter tahap deal"
						>
							{#each dealFilterOptions as option (option.value)}
								<button
									type="button"
									onclick={() => (dealFilter = option.value)}
									class={[
										'cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
										dealFilter === option.value
											? 'border-brand-blue bg-brand-blue text-white'
											: 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-brand-slate'
									]}
								>
									{option.label}
								</button>
							{/each}
						</div>
					</div>
				{:else if canEdit}
					<p class="text-xs font-medium text-slate-500">
						Seret kartu ke kolom tahap untuk memindahkan, atau gunakan menu titik tiga.
					</p>
				{/if}
			</div>

			{#if deals.length === 0}
				<EmptyState
					title="Belum ada deal untuk organisasi ini"
					description="Buat deal pertama untuk mulai melacak nilai peluang, penawaran, dan progres tahap."
				>
					{#snippet icon()}
						<BriefcaseIcon class="size-5" aria-hidden="true" />
					{/snippet}
					{#snippet action()}
						{#if canEdit}
							<Button type="button" variant="blue" size="sm" onclick={openCreateDeal}>
								<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
								<span>Tambah Deal</span>
							</Button>
						{/if}
					{/snippet}
				</EmptyState>
			{:else if viewMode === 'list'}
				<OrganizationDealsList
					deals={filteredListDeals}
					{stageById}
					{canEdit}
					forceOpenCompleted={dealFilter === 'won' || dealFilter === 'lost'}
					onEditDeal={openEditDeal}
					onMoveDialog={openMoveDialog}
					onOpenQuotes={(dealId) => openQuotes(dealId)}
				/>
			{:else}
				<OrganizationDealsBoard
					{stages}
					deals={effectiveDeals}
					{canEdit}
					{movingDealId}
					onEditDeal={openEditDeal}
					onMoveDialog={openMoveDialog}
					onMoveDeal={(dealId, stageId) => void moveDealToStage(dealId, stageId)}
					onOpenQuotes={(dealId) => openQuotes(dealId)}
				/>
			{/if}
		</TabsContent>

		<TabsContent value="profile" class="space-y-5 outline-none">
			<OrganizationProfileTab
				{organization}
				{contacts}
				{canEdit}
				onEditOrganization={() => (editOrganizationOpen = true)}
				onAddContact={() => (contactDialogOpen = true)}
				onDeleteContact={openDeleteContactDialog}
			/>
		</TabsContent>
	</Tabs>
</div>

<DealFormDialog
	bind:open={dealDialogOpen}
	mode={dealDialogMode}
	deal={selectedDeal}
	{canEdit}
	{currentUserId}
	{stages}
	{packages}
	{users}
	{lockedOrganization}
/>

<MoveStageDialog
	bind:open={moveDialogOpen}
	deal={moveDialogDeal}
	{stages}
	onMove={moveDealToStage}
/>

<QuotesDialog
	bind:open={quotesDialogOpen}
	deal={quotesDeal}
	currentStage={quotesDealStage}
	{pendingTargetStage}
	{canEdit}
	onClearPendingTarget={() => (pendingTargetStageId = null)}
/>

<OrganizationFormDialog bind:open={editOrganizationOpen} mode="edit" {organization} />

<ContactFormDialog bind:open={contactDialogOpen} organizationName={organization.name} />

<ConfirmDeleteDialog
	bind:open={deleteContactOpen}
	title="Hapus Kontak"
	description="Kontak yang dihapus juga akan dilepas dari daftar pemangku kepentingan deal."
	action="?/deleteContact"
	confirmLabel="Hapus Kontak"
	errorFallback="Gagal menghapus kontak."
	onSuccess={() => {
		deleteContactTarget = null;
	}}
>
	{#if deleteContactTarget}
		<p class="text-sm text-slate-700">
			Yakin ingin menghapus kontak <strong>{deleteContactTarget.name}</strong>?
		</p>
		<input type="hidden" name="contactId" value={deleteContactTarget.id} />
	{/if}
</ConfirmDeleteDialog>
