<script lang="ts">
	import { deserialize, enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { crossfade } from 'svelte/transition';
	import {
		ArrowLeftIcon,
		ArrowRightIcon,
		ArrowSquareOutIcon,
		ArrowsLeftRightIcon,
		BriefcaseIcon,
		CalendarBlankIcon,
		CaretDownIcon,
		CheckCircleIcon,
		CircleNotchIcon,
		CrownSimpleIcon,
		DotsSixVerticalIcon,
		DotsThreeVerticalIcon,
		EnvelopeSimpleIcon,
		EyeIcon,
		FileTextIcon,
		GlobeIcon,
		InfoIcon,
		KanbanIcon,
		ListBulletsIcon,
		LockIcon,
		MagnifyingGlassIcon,
		PencilSimpleIcon,
		PhoneIcon,
		PlusIcon,
		ShieldCheckIcon,
		SparkleIcon,
		TrashIcon,
		UserPlusIcon,
		WarningCircleIcon,
		XIcon
	} from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge, { type BadgeTone } from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Checkbox from '#lib/components/ui/Checkbox.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import DropdownMenu, {
		DropdownMenuItem,
		menuItemClass
	} from '#lib/components/ui/DropdownMenu.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import KpiCard from '#lib/components/ui/KpiCard.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Tabs, { TabsContent, type TabItem } from '#lib/components/ui/Tabs.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { formatDateId, formatIdr, formatIdrCompact, safeExternalHref } from '#lib/format.ts';
	import DealFormDialog from './DealFormDialog.svelte';
	import MoveStageDialog from './MoveStageDialog.svelte';
	import QuotesDialog from './QuotesDialog.svelte';
	import type {
		ContactRow,
		HandoffStatus,
		OrganizationRow,
		OrgPipelineStats,
		PipelineActionData,
		PipelineDealRow,
		PipelineStageRow,
		PipelineUserRow,
		ServicePackageRow
	} from './types.ts';

	type ViewMode = 'list' | 'board';
	type DealFilter = 'all' | 'active' | 'won' | 'lost';

	const CLOSED_COL_LIMIT = 3;

	const handoffMeta: Record<HandoffStatus, { label: string; tone: BadgeTone }> = {
		draft: { label: 'Draf Handoff', tone: 'yellow' },
		submitted: { label: 'Menunggu Review AM', tone: 'blue' },
		clarification_requested: { label: 'Perlu Klarifikasi', tone: 'red' },
		approved: { label: 'Handoff Disetujui', tone: 'green' }
	};

	const dealFilterOptions: Array<{ value: DealFilter; label: string }> = [
		{ value: 'all', label: 'Semua' },
		{ value: 'active', label: 'Aktif' },
		{ value: 'won', label: 'Closed-Won' },
		{ value: 'lost', label: 'Closed-Lost' }
	];

	function prefersReducedMotion(): boolean {
		return (
			typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
		);
	}

	const [sendCard, receiveCard] = crossfade({
		duration: () => (prefersReducedMotion() ? 0 : 190),
		easing: cubicOut,
		fallback(node) {
			return {
				duration: prefersReducedMotion() ? 0 : 140,
				easing: cubicOut,
				css: (t) => `opacity: ${t}; transform: scale(${0.96 + 0.04 * t})`
			};
		}
	});

	let {
		currentUserId,
		canEdit,
		org,
		orgStats,
		stages,
		packages,
		users,
		contacts,
		deals,
		form
	}: {
		currentUserId: string;
		canEdit: boolean;
		org: OrganizationRow;
		orgStats: OrgPipelineStats;
		stages: PipelineStageRow[];
		packages: ServicePackageRow[];
		users: PipelineUserRow[];
		contacts: ContactRow[];
		deals: PipelineDealRow[];
		form: PipelineActionData | null;
	} = $props();

	let activeTab = $state('deals');
	let viewMode = $state<ViewMode>('board');
	let dealFilter = $state<DealFilter>('all');
	let dealSearch = $state('');
	let expandedClosedCols = $state<Record<number, boolean>>({});

	// Feedback banner
	let banner = $state<{ kind: 'success' | 'error'; message: string; locked?: boolean } | null>(
		null
	);
	let lastHandledForm: PipelineActionData | null = null;

	// Drag-and-drop & optimistic stage state
	let optimisticStageByDeal = $state<Record<number, number>>({});
	let draggingDealId = $state<number | null>(null);
	let dragOverStageId = $state<number | null>(null);
	let movingDealId = $state<number | null>(null);

	// Dialog states
	let dealDialogOpen = $state(false);
	let dealDialogMode = $state<'create' | 'edit'>('create');
	let selectedDealId = $state<number | null>(null);

	let moveDialogOpen = $state(false);
	let moveDialogDealId = $state<number | null>(null);

	let quotesDialogOpen = $state(false);
	let quotesDealId = $state<number | null>(null);
	let pendingTargetStageId = $state<number | null>(null);

	let gateDialogOpen = $state(false);
	let gateBlockedInfo = $state<{
		dealId: number;
		targetStageId: number;
		dealTitle: string;
		targetStageName: string;
		message: string;
	} | null>(null);

	// Edit Org dialog
	let editOrgOpen = $state(false);
	let orgName = $state('');
	let orgSector = $state('');
	let orgWebsite = $state('');
	let orgNotes = $state('');
	let savingOrg = $state(false);
	let orgError = $state<string | null>(null);

	// Add Contact dialog
	let contactOpen = $state(false);
	let contactName = $state('');
	let contactTitle = $state('');
	let contactEmail = $state('');
	let contactPhone = $state('');
	let isDecisionMaker = $state(false);
	let creatingContact = $state(false);
	let contactError = $state<string | null>(null);

	// Delete Contact dialog
	let deleteContactTarget = $state<ContactRow | null>(null);
	let deleteContactOpen = $state(false);
	let deletingContact = $state(false);
	let deleteContactError = $state<string | null>(null);

	const stageById = $derived(new Map(stages.map((s) => [s.id, s])));
	const orgAsList = $derived<OrganizationRow[]>([org]);
	const lockedOrganization = $derived({ id: org.id, name: org.name });
	const websiteHref = $derived(safeExternalHref(org.website));

	// Deals with optimistic stage overrides applied for smooth Kanban transitions
	const effectiveDeals = $derived(
		deals.map((d) => {
			const override = optimisticStageByDeal[d.id];
			if (override === undefined || override === d.stageId) return d;
			const targetStage = stageById.get(override);
			return {
				...d,
				stageId: override,
				stageName: targetStage?.name ?? d.stageName,
				probability: targetStage
					? targetStage.isClosedWon
						? 100
						: targetStage.isClosedLost
							? 0
							: targetStage.defaultProbability
					: d.probability
			};
		})
	);

	const selectedDeal = $derived(
		selectedDealId !== null ? (deals.find((d) => d.id === selectedDealId) ?? null) : null
	);
	const moveDialogDeal = $derived(
		moveDialogDealId !== null ? (deals.find((d) => d.id === moveDialogDealId) ?? null) : null
	);
	const quotesDeal = $derived(
		quotesDealId !== null ? (deals.find((d) => d.id === quotesDealId) ?? null) : null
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
		const q = dealSearch.trim().toLowerCase();
		return effectiveDeals.filter((d) => {
			const stage = stageById.get(d.stageId);
			if (dealFilter === 'active' && (stage?.isClosedWon || stage?.isClosedLost)) return false;
			if (dealFilter === 'won' && !stage?.isClosedWon) return false;
			if (dealFilter === 'lost' && !stage?.isClosedLost) return false;
			if (!q) return true;
			return (
				d.title.toLowerCase().includes(q) ||
				(d.packageName?.toLowerCase().includes(q) ?? false) ||
				(d.ownerName?.toLowerCase().includes(q) ?? false)
			);
		});
	});

	const activeListDeals = $derived(
		filteredListDeals.filter((d) => {
			const stage = stageById.get(d.stageId);
			return !stage?.isClosedWon && !stage?.isClosedLost;
		})
	);

	const completedListDeals = $derived(
		filteredListDeals.filter((d) => {
			const stage = stageById.get(d.stageId);
			return Boolean(stage?.isClosedWon || stage?.isClosedLost);
		})
	);

	const completedWonSum = $derived(
		completedListDeals
			.filter((d) => stageById.get(d.stageId)?.isClosedWon)
			.reduce((sum, d) => sum + d.valueIdr, 0)
	);

	const dealsByStage = $derived.by(() => {
		const map = new Map<number, PipelineDealRow[]>();
		for (const stage of stages) map.set(stage.id, []);
		for (const item of effectiveDeals) {
			const list = map.get(item.stageId);
			if (list) list.push(item);
			else map.set(item.stageId, [item]);
		}
		return map;
	});

	const boardGridStyle = $derived(
		stages.length === 4 ? '' : `grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));`
	);

	const shouldOpenCompletedByDefault = $derived(
		activeListDeals.length === 0 || dealFilter === 'won' || dealFilter === 'lost'
	);

	$effect(() => {
		if (!form || form === lastHandledForm) return;
		lastHandledForm = form;

		if (form.gateBlocked && form.dealId && form.targetStageId) {
			openGateDialog(
				form.dealId,
				form.targetStageId,
				form.dealTitle,
				form.targetStageName,
				form.message
			);
			return;
		}

		if (form.message) {
			banner = {
				kind: form.ok === false ? 'error' : 'success',
				message: form.message,
				locked: form.locked
			};
		}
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

	function openGateDialog(
		dealId: number,
		targetStageId: number,
		dealTitle?: string,
		targetStageName?: string,
		message?: string
	) {
		const matchedDeal = deals.find((d) => d.id === dealId);
		const matchedStage = stageById.get(targetStageId);
		gateBlockedInfo = {
			dealId,
			targetStageId,
			dealTitle: dealTitle ?? matchedDeal?.title ?? 'Deal',
			targetStageName: targetStageName ?? matchedStage?.name ?? 'tahap tujuan',
			message: message ?? 'Deal belum memiliki proposal/penawaran sehingga belum dapat dipindahkan.'
		};
		gateDialogOpen = true;
		banner = null;
	}

	function proceedFromGateToQuotes() {
		if (!gateBlockedInfo) return;
		const { dealId, targetStageId } = gateBlockedInfo;
		gateDialogOpen = false;
		openQuotes(dealId, targetStageId);
	}

	function clearOptimisticStage(dealId: number) {
		const next = { ...optimisticStageByDeal };
		delete next[dealId];
		optimisticStageByDeal = next;
	}

	async function moveDealToStage(dealId: number, targetStageId: number) {
		const existing = deals.find((d) => d.id === dealId);
		if (!existing || !canEdit || existing.isLocked || existing.stageId === targetStageId) return;

		optimisticStageByDeal = { ...optimisticStageByDeal, [dealId]: targetStageId };
		movingDealId = dealId;
		banner = null;

		try {
			const fd = new FormData();
			fd.set('dealId', String(dealId));
			fd.set('targetStageId', String(targetStageId));

			const res = await fetch('?/moveDeal', {
				method: 'POST',
				body: fd,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await res.text());
			const actionData =
				'data' in result ? (result.data as PipelineActionData | undefined) : undefined;

			if (result.type === 'success') {
				await invalidateAll();
				clearOptimisticStage(dealId);
				if (actionData?.message) {
					banner = { kind: 'success', message: actionData.message, locked: actionData.locked };
				}
			} else if (result.type === 'failure') {
				clearOptimisticStage(dealId);
				if (actionData?.gateBlocked && actionData.dealId && actionData.targetStageId) {
					openGateDialog(
						actionData.dealId,
						actionData.targetStageId,
						actionData.dealTitle,
						actionData.targetStageName,
						actionData.message
					);
				} else {
					banner = {
						kind: 'error',
						message: actionData?.message ?? 'Gagal memindahkan tahap deal.'
					};
				}
			} else {
				clearOptimisticStage(dealId);
				banner = { kind: 'error', message: 'Terjadi kendala saat memindahkan tahap deal.' };
			}
		} catch {
			clearOptimisticStage(dealId);
			banner = { kind: 'error', message: 'Koneksi gagal. Silakan coba lagi.' };
		} finally {
			movingDealId = null;
		}
	}

	function handleDragStart(event: DragEvent, item: PipelineDealRow) {
		const target = event.target as HTMLElement | null;
		if (!canEdit || item.isLocked || target?.closest('button, a')) {
			event.preventDefault();
			return;
		}
		draggingDealId = item.id;
		if (event.dataTransfer) {
			event.dataTransfer.setData('text/plain', String(item.id));
			event.dataTransfer.effectAllowed = 'move';
		}
	}

	function handleDragEnd() {
		draggingDealId = null;
		dragOverStageId = null;
	}

	function handleColumnDragOver(event: DragEvent, stageId: number) {
		if (draggingDealId === null) return;
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
		if (dragOverStageId !== stageId) dragOverStageId = stageId;
	}

	function handleColumnDragLeave(event: DragEvent, stageId: number) {
		const container = event.currentTarget as HTMLElement | null;
		const related = event.relatedTarget as Node | null;
		if (container && related && container.contains(related)) return;
		if (dragOverStageId === stageId) dragOverStageId = null;
	}

	function handleColumnDrop(event: DragEvent, stageId: number) {
		event.preventDefault();
		const rawId = event.dataTransfer?.getData('text/plain');
		const dealId = rawId ? Number(rawId) : draggingDealId;
		draggingDealId = null;
		dragOverStageId = null;
		if (!dealId || !Number.isInteger(dealId)) return;
		void moveDealToStage(dealId, stageId);
	}

	function openEditOrgDialog() {
		orgError = null;
		orgName = org.name;
		orgSector = org.sector ?? '';
		orgWebsite = org.website ?? '';
		orgNotes = org.notes ?? '';
		editOrgOpen = true;
	}

	function openContactDialog() {
		contactError = null;
		contactName = '';
		contactTitle = '';
		contactEmail = '';
		contactPhone = '';
		isDecisionMaker = false;
		contactOpen = true;
	}

	function openDeleteContactDialog(person: ContactRow) {
		deleteContactError = null;
		deleteContactTarget = person;
		deleteContactOpen = true;
	}

	function getStageAccentClass(stage: PipelineStageRow): string {
		if (stage.isClosedWon) return 'border-t-4 border-t-emerald-500';
		if (stage.isClosedLost) return 'border-t-4 border-t-slate-400';
		if (stage.requiresQuote) return 'border-t-4 border-t-brand-blue';
		return 'border-t-4 border-t-brand-teal';
	}

	function stageBadgeTone(stage: PipelineStageRow | undefined): BadgeTone {
		if (!stage) return 'neutral';
		if (stage.isClosedWon) return 'green';
		if (stage.isClosedLost) return 'neutral';
		if (stage.requiresQuote) return 'blue';
		return 'teal';
	}
</script>

{#snippet dealActionMenu(item: PipelineDealRow)}
	<DropdownMenu
		align="end"
		ariaLabel={`Menu aksi deal ${item.title}`}
		contentClass="min-w-44 shadow-lg"
		triggerClass="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-slate"
	>
		{#snippet trigger()}
			<DotsThreeVerticalIcon class="size-4" weight="bold" aria-hidden="true" />
		{/snippet}

		{#if canEdit && !item.isLocked}
			<DropdownMenuItem class={menuItemClass} onSelect={() => openEditDeal(item.id)}>
				<PencilSimpleIcon class="size-4 text-slate-500" aria-hidden="true" />
				<span>Ubah Deal</span>
			</DropdownMenuItem>
			<DropdownMenuItem class={menuItemClass} onSelect={() => openMoveDialog(item.id)}>
				<ArrowsLeftRightIcon class="size-4 text-slate-500" aria-hidden="true" />
				<span>Pindah Tahap</span>
			</DropdownMenuItem>
		{:else}
			<DropdownMenuItem class={menuItemClass} onSelect={() => openEditDeal(item.id)}>
				<EyeIcon class="size-4 text-slate-500" aria-hidden="true" />
				<span>Lihat Detail</span>
			</DropdownMenuItem>
		{/if}
	</DropdownMenu>
{/snippet}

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
			<span class="truncate text-brand-slate">{org.name}</span>
		</nav>

		<div class="flex flex-wrap items-end justify-between gap-4">
			<div class="min-w-0 space-y-1">
				<div class="flex flex-wrap items-center gap-2.5">
					<h1 class="text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
						{org.name}
					</h1>
					{#if org.sector}
						<Badge tone="cyan">{org.sector}</Badge>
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
						<span class="truncate">{org.website}</span>
						<ArrowSquareOutIcon class="size-3 shrink-0" aria-hidden="true" />
					</a>
				{/if}
			</div>

			<div class="flex flex-wrap items-center gap-2.5">
				{#if orgStats.primaryAccountId}
					<a
						href={`/app/accounts/${orgStats.primaryAccountId}`}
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
				Mode hanya-baca (Account Manager). Anda dapat melihat seluruh deal, penawaran, dan kontak
				organisasi ini.
			</span>
		</div>
	{/if}

	{#if banner}
		<div
			role={banner.kind === 'error' ? 'alert' : 'status'}
			class={[
				'flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm',
				banner.kind === 'error'
					? 'border-rose-200 bg-rose-50 text-rose-800'
					: 'border-emerald-200 bg-emerald-50 text-emerald-900'
			].join(' ')}
		>
			<div class="flex items-start gap-2.5">
				{#if banner.kind === 'error'}
					<WarningCircleIcon
						class="mt-0.5 size-4 shrink-0 text-rose-600"
						weight="fill"
						aria-hidden="true"
					/>
				{:else}
					<CheckCircleIcon
						class="mt-0.5 size-4 shrink-0 text-emerald-600"
						weight="fill"
						aria-hidden="true"
					/>
				{/if}
				<span>{banner.message}</span>
			</div>

			<div class="flex items-center gap-2">
				{#if banner.kind === 'success' && banner.locked}
					<a
						href="/app/handoff"
						class="inline-flex min-h-8 items-center gap-1 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
					>
						<span>Buka Handoff Gate</span>
						<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
					</a>
				{/if}
				<button
					type="button"
					onclick={() => (banner = null)}
					aria-label="Tutup pemberitahuan"
					class="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-current opacity-70 hover:opacity-100"
				>
					<XIcon class="size-3.5" weight="bold" aria-hidden="true" />
				</button>
			</div>
		</div>
	{/if}

	<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
		<KpiCard
			accent
			label="Pipeline Terbuka"
			value={formatIdrCompact(orgStats.openValueIdr)}
			hint={`${orgStats.openCount} deal aktif`}
		/>
		<KpiCard
			label="Total Closed-Won"
			value={formatIdrCompact(orgStats.wonValueIdr)}
			hint={`${orgStats.wonCount} deal won`}
		/>
		<KpiCard
			label="Win Rate"
			value={orgStats.winRatePct !== null ? `${orgStats.winRatePct}%` : '-'}
			hint={`${orgStats.wonCount} won · ${orgStats.lostCount} lost`}
		/>
		<KpiCard label="Kontak" value={orgStats.contactCount} hint="Pemangku kepentingan" />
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
						].join(' ')}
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
						].join(' ')}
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
							{#each dealFilterOptions as opt (opt.value)}
								<button
									type="button"
									onclick={() => (dealFilter = opt.value)}
									class={[
										'cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
										dealFilter === opt.value
											? 'border-brand-blue bg-brand-blue text-white'
											: 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-brand-slate'
									].join(' ')}
								>
									{opt.label}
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
				{#if activeListDeals.length === 0 && completedListDeals.length === 0}
					<EmptyState
						title="Tidak ada deal yang cocok"
						description="Ubah filter tahap atau kata kunci pencarian Anda."
					/>
				{:else}
					{#if activeListDeals.length > 0}
						<Card class="overflow-hidden shadow-sm">
							<div class="border-b border-slate-100 bg-white px-5 py-3">
								<h2 class="text-xs font-bold tracking-wide text-slate-500 uppercase">
									Deal Aktif ({activeListDeals.length})
								</h2>
							</div>
							<div class="overflow-x-auto">
								<table class="w-full border-collapse text-left text-sm">
									<thead>
										<tr
											class="border-b border-slate-200/80 bg-brand-surface/70 text-xs font-semibold tracking-wide text-slate-500 uppercase"
										>
											<th class="px-5 py-3">Deal &amp; Paket</th>
											<th class="px-4 py-3">Tahap</th>
											<th class="px-4 py-3 text-right">Nilai &amp; Prob.</th>
											<th class="px-4 py-3">Penawaran</th>
											<th class="hidden px-4 py-3 lg:table-cell">Target &amp; Pemilik</th>
											<th class="w-12 px-4 py-3 text-right">
												<span class="sr-only">Menu aksi</span>
											</th>
										</tr>
									</thead>
									<tbody class="divide-y divide-slate-100">
										{#each activeListDeals as item (item.id)}
											{@const stage = stageById.get(item.stageId)}
											<tr class="transition-colors hover:bg-slate-50/70">
												<td class="px-5 py-3.5">
													<h3 class="text-sm font-normal text-brand-slate select-text">
														{item.title}
													</h3>
													<div class="mt-1 flex flex-wrap items-center gap-1.5">
														{#if item.packageName}
															<Badge tone="indigo">{item.packageName}</Badge>
														{/if}
														{#if item.isExpansion}
															<Badge tone="teal">
																<SparkleIcon class="size-3" weight="fill" aria-hidden="true" />
																Ekspansi
															</Badge>
														{/if}
													</div>
												</td>
												<td class="px-4 py-3.5">
													<Badge tone={stageBadgeTone(stage)} dot>{item.stageName}</Badge>
												</td>
												<td class="px-4 py-3.5 text-right tabular-nums">
													<p
														class="font-normal whitespace-nowrap text-brand-slate"
														title={formatIdr(item.valueIdr)}
													>
														{formatIdrCompact(item.valueIdr)}
													</p>
													<p class="text-xs text-slate-500">{item.probability}%</p>
												</td>
												<td class="px-4 py-3.5">
													<button
														type="button"
														onclick={() => openQuotes(item.id)}
														class={[
															'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors',
															item.quoteCount > 0
																? 'bg-blue-50 text-brand-blue hover:bg-blue-100'
																: 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
														].join(' ')}
													>
														<FileTextIcon class="size-3.5" aria-hidden="true" />
														<span class="tabular-nums">{item.quoteCount} penawaran</span>
													</button>
												</td>
												<td class="hidden px-4 py-3.5 lg:table-cell">
													<div class="space-y-1 text-xs text-slate-600">
														{#if item.expectedCloseDate}
															<p class="flex items-center gap-1.5 whitespace-nowrap">
																<CalendarBlankIcon
																	class="size-3.5 text-slate-400"
																	aria-hidden="true"
																/>
																<span>{formatDateId(item.expectedCloseDate)}</span>
															</p>
														{/if}
														{#if item.ownerName}
															<div class="flex items-center gap-1.5">
																<Avatar name={item.ownerName} size="sm" class="size-5 text-[9px]" />
																<span class="truncate">{item.ownerName}</span>
															</div>
														{/if}
													</div>
												</td>
												<td class="px-4 py-3.5 text-right">
													{@render dealActionMenu(item)}
												</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						</Card>
					{/if}

					{#if completedListDeals.length > 0}
						<details
							open={shouldOpenCompletedByDefault}
							class="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
						>
							<summary
								class="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/70 [&::-webkit-details-marker]:hidden"
							>
								<div class="flex flex-wrap items-center gap-2.5">
									<span class="text-xs font-bold tracking-wide text-slate-600 uppercase">
										Riwayat Selesai ({completedListDeals.length})
									</span>
									{#if completedWonSum > 0}
										<Badge tone="green">Won {formatIdrCompact(completedWonSum)}</Badge>
									{/if}
								</div>
								<CaretDownIcon
									class="size-4 text-slate-500 transition-transform group-open:rotate-180"
									weight="bold"
									aria-hidden="true"
								/>
							</summary>

							<div class="overflow-x-auto border-t border-slate-100">
								<table class="w-full border-collapse text-left text-sm">
									<tbody class="divide-y divide-slate-100">
										{#each completedListDeals as item (item.id)}
											{@const stage = stageById.get(item.stageId)}
											{@const handoff = item.handoffStatus ? handoffMeta[item.handoffStatus] : null}
											<tr class="transition-colors hover:bg-slate-50/60">
												<td class="px-5 py-3.5">
													<h3 class="text-sm font-normal text-brand-slate select-text">
														{item.title}
													</h3>
													<div class="mt-1 flex flex-wrap items-center gap-1.5">
														{#if item.packageName}
															<Badge tone="indigo">{item.packageName}</Badge>
														{/if}
														{#if item.isExpansion}
															<Badge tone="teal">Ekspansi</Badge>
														{/if}
														{#if handoff}
															<a href="/app/handoff" class="rounded-full">
																<Badge tone={handoff.tone} dot>{handoff.label}</Badge>
															</a>
														{/if}
													</div>
												</td>
												<td class="px-4 py-3.5">
													<Badge tone={stageBadgeTone(stage)} dot>
														{#if item.isLocked}
															<LockIcon class="size-3" weight="fill" aria-hidden="true" />
														{/if}
														{item.stageName}
													</Badge>
												</td>
												<td class="px-4 py-3.5 text-right tabular-nums">
													<p
														class="font-normal whitespace-nowrap text-brand-slate"
														title={formatIdr(item.valueIdr)}
													>
														{formatIdrCompact(item.valueIdr)}
													</p>
													<p class="text-xs text-slate-500">
														{item.closedWonAt
															? formatDateId(item.closedWonAt)
															: `${item.probability}%`}
													</p>
												</td>
												<td class="px-4 py-3.5">
													<button
														type="button"
														onclick={() => openQuotes(item.id)}
														class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-slate-600 hover:bg-slate-200/80"
													>
														<FileTextIcon class="size-3.5" aria-hidden="true" />
														<span class="tabular-nums">{item.quoteCount} penawaran</span>
													</button>
												</td>
												<td class="w-12 px-4 py-3.5 text-right">
													{@render dealActionMenu(item)}
												</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						</details>
					{/if}
				{/if}
			{:else}
				<div
					class={[
						'grid items-start gap-3.5',
						stages.length === 4 ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4' : 'grid-cols-1'
					].join(' ')}
					style={boardGridStyle}
				>
					{#each stages as stage (stage.id)}
						{@const stageDeals = dealsByStage.get(stage.id) ?? []}
						{@const columnValue = stageDeals.reduce((sum, d) => sum + d.valueIdr, 0)}
						{@const isClosedCol = stage.isClosedWon || stage.isClosedLost}
						{@const isExpanded = Boolean(expandedClosedCols[stage.id])}
						{@const shownDeals =
							isClosedCol && !isExpanded ? stageDeals.slice(0, CLOSED_COL_LIMIT) : stageDeals}
						{@const hiddenCount = Math.max(0, stageDeals.length - shownDeals.length)}
						{@const isDropTarget = dragOverStageId === stage.id && draggingDealId !== null}
						<section
							aria-label={`Tahap ${stage.name}`}
							ondragover={(e) => handleColumnDragOver(e, stage.id)}
							ondragleave={(e) => handleColumnDragLeave(e, stage.id)}
							ondrop={(e) => handleColumnDrop(e, stage.id)}
							class={[
								'flex flex-col rounded-2xl border transition-all duration-150',
								isDropTarget
									? 'border-brand-blue bg-blue-50/50 ring-2 ring-brand-blue/35'
									: 'border-slate-200/80 bg-slate-100/70',
								getStageAccentClass(stage)
							].join(' ')}
						>
							<header class="border-b border-slate-200/80 bg-white/85 px-3.5 py-3">
								<div class="flex items-start justify-between gap-2">
									<div class="min-w-0">
										<h2 class="truncate text-sm font-extrabold text-brand-slate">{stage.name}</h2>
										<p
											class="mt-0.5 text-xs font-bold text-slate-600 tabular-nums"
											title={formatIdr(columnValue)}
										>
											{formatIdrCompact(columnValue)}
										</p>
									</div>
									<Badge tone="neutral" class="tabular-nums">{stageDeals.length}</Badge>
								</div>

								{#if stage.requiresQuote || stage.isClosedWon || stage.isClosedLost}
									<div class="mt-2 flex flex-wrap gap-1.5">
										{#if stage.requiresQuote}
											<Badge tone="blue">
												<ShieldCheckIcon class="size-3" weight="fill" aria-hidden="true" />
												Wajib Penawaran
											</Badge>
										{:else if stage.isClosedWon}
											<Badge tone="green">
												<LockIcon class="size-3" weight="fill" aria-hidden="true" />
												Terkunci Otomatis
											</Badge>
										{:else if stage.isClosedLost}
											<Badge tone="neutral">Closed-Lost (0%)</Badge>
										{/if}
									</div>
								{/if}
							</header>

							<div class="flex flex-col gap-2.5 p-2.5">
								{#if isDropTarget}
									<div
										class="rounded-xl border border-dashed border-brand-blue/70 bg-blue-50/80 px-3 py-2 text-center text-xs font-semibold text-brand-blue"
									>
										Lepas di {stage.name}
									</div>
								{/if}

								{#if stageDeals.length === 0 && !isDropTarget}
									<div
										class="rounded-xl border border-dashed border-slate-300/90 bg-white/50 px-3 py-6 text-center text-xs font-medium text-slate-400"
									>
										Belum ada deal
									</div>
								{:else}
									{#each shownDeals as item (item.id)}
										{@const handoff = item.handoffStatus ? handoffMeta[item.handoffStatus] : null}
										{@const canDrag = canEdit && !item.isLocked}
										<div
											animate:flip={{
												duration: prefersReducedMotion() ? 0 : 170,
												easing: cubicOut
											}}
											in:receiveCard={{ key: item.id }}
											out:sendCard={{ key: item.id }}
										>
											<article
												draggable={canDrag}
												ondragstart={(e) => handleDragStart(e, item)}
												ondragend={handleDragEnd}
												class={[
													'rounded-xl border bg-white p-3 shadow-xs transition-all duration-150',
													canDrag ? 'cursor-grab active:cursor-grabbing' : '',
													draggingDealId === item.id
														? 'scale-[0.98] border-brand-blue/50 opacity-45 ring-2 ring-brand-blue/25'
														: 'border-slate-200/90',
													movingDealId === item.id ? 'opacity-70' : ''
												]
													.filter(Boolean)
													.join(' ')}
											>
												<div class="flex items-start justify-between gap-1.5">
													<div class="flex min-w-0 flex-1 items-start gap-1">
														{#if canDrag}
															<DotsSixVerticalIcon
																class="mt-0.5 size-3.5 shrink-0 text-slate-500"
																weight="bold"
																aria-hidden="true"
															/>
														{:else if item.isLocked}
															<LockIcon
																class="mt-0.5 size-3.5 shrink-0 text-emerald-600"
																weight="fill"
																aria-hidden="true"
															/>
														{/if}
														<h3
															class="min-w-0 flex-1 text-sm leading-snug font-normal text-brand-slate select-text"
														>
															{item.title}
														</h3>
													</div>
													{@render dealActionMenu(item)}
												</div>

												<div class="mt-2 flex items-baseline justify-between gap-2">
													<span
														class="text-sm font-normal whitespace-nowrap text-brand-slate tabular-nums"
														title={formatIdr(item.valueIdr)}
													>
														{formatIdrCompact(item.valueIdr)}
													</span>
													<span class="text-xs font-bold text-slate-500 tabular-nums">
														{item.probability}%
													</span>
												</div>

												<div class="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
													<div class="flex min-w-0 flex-wrap items-center gap-1">
														<button
															type="button"
															draggable="false"
															onpointerdown={(e) => e.stopPropagation()}
															onclick={() => openQuotes(item.id)}
															class={[
																'inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors',
																item.quoteCount > 0
																	? 'bg-blue-50 text-brand-blue hover:bg-blue-100'
																	: 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
															].join(' ')}
														>
															<FileTextIcon class="size-3" aria-hidden="true" />
															<span class="tabular-nums">{item.quoteCount}</span>
														</button>
														{#if item.isExpansion}
															<Badge tone="teal" class="px-2 py-0 text-[10px]">Ekspansi</Badge>
														{:else if item.packageName}
															<span
																class="max-w-28 truncate rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-800"
																title={item.packageName}
															>
																{item.packageName}
															</span>
														{/if}
														{#if handoff}
															<a
																href="/app/handoff"
																draggable="false"
																onpointerdown={(e) => e.stopPropagation()}
																class="rounded-full"
															>
																<Badge tone={handoff.tone} dot class="px-2 py-0 text-[10px]">
																	{handoff.label}
																</Badge>
															</a>
														{/if}
													</div>

													{#if item.ownerName}
														<span title={item.ownerName} class="shrink-0">
															<Avatar name={item.ownerName} size="sm" class="size-5 text-[9px]" />
														</span>
													{/if}
												</div>
											</article>
										</div>
									{/each}

									{#if isClosedCol && (hiddenCount > 0 || isExpanded)}
										<button
											type="button"
											onclick={() =>
												(expandedClosedCols = {
													...expandedClosedCols,
													[stage.id]: !isExpanded
												})}
											class="cursor-pointer rounded-lg border border-slate-200/80 bg-white/80 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-white hover:text-brand-slate"
										>
											{isExpanded ? 'Ringkas daftar' : `Tampilkan ${hiddenCount} deal lainnya`}
										</button>
									{/if}
								{/if}
							</div>
						</section>
					{/each}
				</div>
			{/if}
		</TabsContent>

		<TabsContent value="profile" class="space-y-5 outline-none">
			<Card class="p-5 shadow-sm">
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div class="min-w-0 space-y-2">
						<div class="flex flex-wrap items-center gap-2">
							<h2 class="text-base font-extrabold text-brand-slate">Profil Organisasi</h2>
							{#if org.sector}
								<Badge tone="cyan">{org.sector}</Badge>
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
								<span>{org.website}</span>
								<ArrowSquareOutIcon class="size-3 shrink-0" aria-hidden="true" />
							</a>
						{/if}
						<p class="max-w-2xl text-sm leading-relaxed text-slate-600">
							{org.notes || 'Belum ada catatan profil untuk organisasi ini.'}
						</p>
					</div>

					{#if canEdit}
						<Button type="button" variant="outline" size="sm" onclick={openEditOrgDialog}>
							<PencilSimpleIcon class="size-4" aria-hidden="true" />
							<span>Ubah Profil</span>
						</Button>
					{/if}
				</div>
			</Card>

			<Card class="p-5 shadow-sm">
				<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
					<div>
						<h2 class="text-base font-extrabold text-brand-slate">
							Kontak &amp; Pemangku Kepentingan
						</h2>
						<p class="text-xs text-slate-500">Daftar kontak resmi untuk proses deal dan handoff.</p>
					</div>
					{#if canEdit}
						<Button type="button" variant="blue" size="sm" onclick={openContactDialog}>
							<UserPlusIcon class="size-4" aria-hidden="true" />
							<span>Tambah Kontak</span>
						</Button>
					{/if}
				</div>

				{#if contacts.length === 0}
					<EmptyState
						title="Belum ada kontak terdaftar"
						description="Tambahkan pengambil keputusan atau PIC operasional organisasi ini."
						class="py-8"
					>
						{#snippet icon()}
							<UserPlusIcon class="size-5" aria-hidden="true" />
						{/snippet}
					</EmptyState>
				{:else}
					<ul class="grid gap-3 md:grid-cols-2">
						{#each contacts as person (person.id)}
							<li
								class="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-brand-surface/60 px-4 py-3"
							>
								<div class="min-w-0 flex-1 space-y-1">
									<div class="flex flex-wrap items-center gap-2">
										<span class="text-sm font-bold text-brand-slate">{person.name}</span>
										{#if person.isDecisionMaker}
											<Badge tone="yellow">
												<CrownSimpleIcon class="size-3" weight="fill" aria-hidden="true" />
												Decision Maker
											</Badge>
										{/if}
									</div>
									{#if person.title}
										<p class="text-xs text-slate-600">{person.title}</p>
									{/if}
									<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
										{#if person.email}
											<span class="inline-flex items-center gap-1">
												<EnvelopeSimpleIcon class="size-3.5 shrink-0" aria-hidden="true" />
												{person.email}
											</span>
										{/if}
										{#if person.phone}
											<span class="inline-flex items-center gap-1">
												<PhoneIcon class="size-3.5 shrink-0" aria-hidden="true" />
												{person.phone}
											</span>
										{/if}
									</div>
								</div>

								{#if canEdit}
									<button
										type="button"
										onclick={() => openDeleteContactDialog(person)}
										aria-label={`Hapus kontak ${person.name}`}
										class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
									>
										<TrashIcon class="size-4" aria-hidden="true" />
									</button>
								{/if}
							</li>
						{/each}
					</ul>
				{/if}
			</Card>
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
	orgs={orgAsList}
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

<Dialog
	bind:open={gateDialogOpen}
	title="Gerbang Tahap: Penawaran Wajib"
	description={gateBlockedInfo
		? `Deal "${gateBlockedInfo.dealTitle}" belum dapat masuk ke tahap "${gateBlockedInfo.targetStageName}".`
		: undefined}
	maxWidth="md"
>
	{#if gateBlockedInfo}
		<div class="space-y-4">
			<div
				role="alert"
				class="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-950"
			>
				<ShieldCheckIcon
					class="mt-0.5 size-5 shrink-0 text-amber-600"
					weight="fill"
					aria-hidden="true"
				/>
				<div class="space-y-1">
					<p class="font-bold">Aturan Validasi Tahap</p>
					<p class="leading-relaxed text-amber-900">{gateBlockedInfo.message}</p>
				</div>
			</div>

			<p class="text-xs leading-relaxed text-slate-600">
				Tambahkan minimal satu proposal atau penawaran melalui dialog Penawaran. Setelah tersimpan,
				Anda dapat langsung memindahkan deal ke tahap <strong>
					{gateBlockedInfo.targetStageName}
				</strong>.
			</p>
		</div>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (gateDialogOpen = false)}>
			Tutup
		</Button>
		<Button type="button" variant="blue" size="sm" onclick={proceedFromGateToQuotes}>
			<FileTextIcon class="size-4" aria-hidden="true" />
			<span>Tambah Penawaran</span>
			<ArrowRightIcon class="size-4" weight="bold" aria-hidden="true" />
		</Button>
	{/snippet}
</Dialog>

<Dialog
	bind:open={editOrgOpen}
	title="Ubah Profil Organisasi"
	description="Perbarui informasi dasar organisasi ini."
	maxWidth="md"
>
	{#if orgError}
		<div
			role="alert"
			class="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
		>
			<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
			<span>{orgError}</span>
		</div>
	{/if}

	<form
		id="edit-org-form"
		method="post"
		action="?/updateOrg"
		class="space-y-4"
		use:enhance={() => {
			savingOrg = true;
			orgError = null;
			return async ({ result, update }) => {
				await update({ reset: false });
				savingOrg = false;
				if (result.type === 'success') {
					editOrgOpen = false;
				} else if (result.type === 'failure') {
					const data = result.data as { message?: string } | undefined;
					orgError = data?.message ?? 'Gagal memperbarui organisasi.';
				}
			};
		}}
	>
		<div class="space-y-1.5">
			<Label for="edit-org-name">Nama Organisasi</Label>
			<Input id="edit-org-name" name="name" bind:value={orgName} maxlength={200} required />
		</div>

		<div class="grid gap-4 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="edit-org-sector">Sektor Industri</Label>
				<Input id="edit-org-sector" name="sector" bind:value={orgSector} maxlength={120} />
			</div>
			<div class="space-y-1.5">
				<Label for="edit-org-website">Website</Label>
				<Input
					id="edit-org-website"
					name="website"
					type="url"
					bind:value={orgWebsite}
					placeholder="https://perusahaan.co.id"
					maxlength={255}
				/>
			</div>
		</div>

		<div class="space-y-1.5">
			<Label for="edit-org-notes">Catatan</Label>
			<Textarea id="edit-org-notes" name="notes" bind:value={orgNotes} rows={3} maxlength={2000} />
		</div>
	</form>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (editOrgOpen = false)}>
			Batal
		</Button>
		<Button type="submit" form="edit-org-form" variant="blue" size="sm" disabled={savingOrg}>
			{#if savingOrg}
				<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
				<span>Menyimpan...</span>
			{:else}
				<span>Simpan Perubahan</span>
			{/if}
		</Button>
	{/snippet}
</Dialog>

<Dialog
	bind:open={contactOpen}
	title="Tambah Kontak"
	description={`Tambahkan kontak baru untuk ${org.name}.`}
	maxWidth="md"
>
	{#if contactError}
		<div
			role="alert"
			class="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
		>
			<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
			<span>{contactError}</span>
		</div>
	{/if}

	<form
		id="org-contact-form"
		method="post"
		action="?/createContact"
		class="space-y-4"
		use:enhance={() => {
			creatingContact = true;
			contactError = null;
			return async ({ result, update }) => {
				await update({ reset: false });
				creatingContact = false;
				if (result.type === 'success') {
					contactOpen = false;
				} else if (result.type === 'failure') {
					const data = result.data as { message?: string } | undefined;
					contactError = data?.message ?? 'Gagal menambahkan kontak.';
				}
			};
		}}
	>
		<div class="grid gap-4 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="org-contact-name">Nama Lengkap</Label>
				<Input
					id="org-contact-name"
					name="name"
					bind:value={contactName}
					placeholder="Sari Wijaya"
					maxlength={160}
					required
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="org-contact-title">Jabatan</Label>
				<Input
					id="org-contact-title"
					name="title"
					bind:value={contactTitle}
					placeholder="VP Marketing"
					maxlength={120}
				/>
			</div>
		</div>

		<div class="grid gap-4 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="org-contact-email">Email</Label>
				<Input
					id="org-contact-email"
					name="email"
					type="email"
					bind:value={contactEmail}
					placeholder="sari@perusahaan.co.id"
					maxlength={255}
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="org-contact-phone">Nomor Telepon</Label>
				<Input
					id="org-contact-phone"
					name="phone"
					type="tel"
					bind:value={contactPhone}
					placeholder="+62 812 3456 7890"
					maxlength={40}
				/>
			</div>
		</div>

		<div class="rounded-xl border border-slate-200/80 bg-brand-surface/60 px-3.5 py-3">
			<Checkbox
				id="org-contact-dm"
				name="isDecisionMaker"
				value="true"
				bind:checked={isDecisionMaker}
				label="Tandai sebagai pengambil keputusan (Decision Maker)"
			/>
		</div>
	</form>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (contactOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="org-contact-form"
			variant="blue"
			size="sm"
			disabled={creatingContact}
		>
			{#if creatingContact}
				<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
				<span>Menyimpan...</span>
			{:else}
				<span>Simpan Kontak</span>
			{/if}
		</Button>
	{/snippet}
</Dialog>

<Dialog
	bind:open={deleteContactOpen}
	title="Hapus Kontak"
	description="Kontak yang dihapus juga akan dilepas dari daftar pemangku kepentingan deal."
	maxWidth="sm"
>
	{#if deleteContactTarget}
		{#if deleteContactError}
			<div
				role="alert"
				class="mb-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
			>
				<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
				<span>{deleteContactError}</span>
			</div>
		{/if}
		<p class="text-sm text-slate-700">
			Yakin ingin menghapus kontak <strong>{deleteContactTarget.name}</strong>?
		</p>
		<form
			id="org-delete-contact-form"
			method="post"
			action="?/deleteContact"
			use:enhance={() => {
				deletingContact = true;
				deleteContactError = null;
				return async ({ result, update }) => {
					await update({ reset: false });
					deletingContact = false;
					if (result.type === 'success') {
						deleteContactOpen = false;
						deleteContactTarget = null;
					} else if (result.type === 'failure') {
						const data = result.data as { message?: string } | undefined;
						deleteContactError = data?.message ?? 'Gagal menghapus kontak.';
					}
				};
			}}
		>
			<input type="hidden" name="contactId" value={deleteContactTarget.id} />
		</form>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (deleteContactOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="org-delete-contact-form"
			size="sm"
			disabled={deletingContact}
			class="bg-rose-600 text-white hover:bg-rose-700"
		>
			{#if deletingContact}
				<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
			{:else}
				<TrashIcon class="size-4" aria-hidden="true" />
			{/if}
			<span>Hapus Kontak</span>
		</Button>
	{/snippet}
</Dialog>
