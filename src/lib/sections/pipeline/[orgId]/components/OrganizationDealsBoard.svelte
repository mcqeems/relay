<script lang="ts">
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { crossfade } from 'svelte/transition';
	import { DotsSixVerticalIcon, FileTextIcon, LockIcon, ShieldCheckIcon } from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import { formatIdr, formatIdrCompact } from '#lib/shared/format.ts';
	import { handoffStatusMeta } from '#lib/shared/labels.ts';
	import DealActionMenu from './DealActionMenu.svelte';
	import type { PipelineDealRow, PipelineStageRow } from '../../shared/types.ts';

	const CLOSED_COLUMN_LIMIT = 3;

	function prefersReducedMotion(): boolean {
		return (
			typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
		);
	}

	const [sendCard, receiveCard] = crossfade({
		duration: () => (prefersReducedMotion() ? 0 : 190),
		easing: cubicOut,
		fallback() {
			return {
				duration: prefersReducedMotion() ? 0 : 140,
				easing: cubicOut,
				css: (t) => `opacity: ${t}; transform: scale(${0.96 + 0.04 * t})`
			};
		}
	});

	let {
		stages,
		deals,
		canEdit,
		movingDealId = null,
		onEditDeal,
		onMoveDialog,
		onMoveDeal,
		onOpenQuotes
	}: {
		stages: PipelineStageRow[];
		deals: PipelineDealRow[];
		canEdit: boolean;
		movingDealId: number | null;
		onEditDeal: (dealId: number) => void;
		onMoveDialog: (dealId: number) => void;
		onMoveDeal: (dealId: number, targetStageId: number) => void;
		onOpenQuotes: (dealId: number) => void;
	} = $props();

	let expandedClosedColumns = $state.raw<Record<number, boolean>>({});
	let draggingDealId = $state<number | null>(null);
	let dragOverStageId = $state<number | null>(null);

	const dealsByStage = $derived(Map.groupBy(deals, (item) => item.stageId));

	const boardGridStyle = $derived(
		stages.length === 4 ? '' : 'grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));'
	);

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
		onMoveDeal(dealId, stageId);
	}
</script>

<div
	class={[
		'grid items-start gap-3.5',
		stages.length === 4 ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4' : 'grid-cols-1'
	]}
	style={boardGridStyle}
>
	{#each stages as stage (stage.id)}
		{@const stageDeals = dealsByStage.get(stage.id) ?? []}
		{@const columnValue = stageDeals.reduce((sum, item) => sum + item.valueIdr, 0)}
		{@const isClosedColumn = stage.isClosedWon || stage.isClosedLost}
		{@const isExpanded = Boolean(expandedClosedColumns[stage.id])}
		{@const shownDeals =
			isClosedColumn && !isExpanded ? stageDeals.slice(0, CLOSED_COLUMN_LIMIT) : stageDeals}
		{@const hiddenCount = Math.max(0, stageDeals.length - shownDeals.length)}
		{@const isDropTarget = dragOverStageId === stage.id && draggingDealId !== null}
		<section
			aria-label={`Tahap ${stage.name}`}
			ondragover={(event) => handleColumnDragOver(event, stage.id)}
			ondragleave={(event) => handleColumnDragLeave(event, stage.id)}
			ondrop={(event) => handleColumnDrop(event, stage.id)}
			class={[
				'flex flex-col rounded-2xl border transition-all duration-150',
				isDropTarget
					? 'border-brand-blue bg-blue-50/50 ring-2 ring-brand-blue/35'
					: 'border-slate-200/80 bg-slate-100/70'
			]}
		>
			<header class="rounded-t-2xl border-b border-slate-200/80 bg-white/85 px-3.5 py-3">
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
						{@const handoff = item.handoffStatus ? handoffStatusMeta[item.handoffStatus] : null}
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
								ondragstart={(event) => handleDragStart(event, item)}
								ondragend={handleDragEnd}
								class={[
									'rounded-xl border bg-white p-3 shadow-xs transition-all duration-150',
									canDrag && 'cursor-grab active:cursor-grabbing',
									draggingDealId === item.id
										? 'scale-[0.98] border-brand-blue/50 opacity-45 ring-2 ring-brand-blue/25'
										: 'border-slate-200/90',
									movingDealId === item.id && 'opacity-70'
								]}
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
									<DealActionMenu deal={item} {canEdit} onEdit={onEditDeal} onMove={onMoveDialog} />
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
											onpointerdown={(event) => event.stopPropagation()}
											onclick={() => onOpenQuotes(item.id)}
											class={[
												'inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors',
												item.quoteCount > 0
													? 'bg-blue-50 text-brand-blue hover:bg-blue-100'
													: 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
											]}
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
												onpointerdown={(event) => event.stopPropagation()}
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

					{#if isClosedColumn && (hiddenCount > 0 || isExpanded)}
						<button
							type="button"
							onclick={() =>
								(expandedClosedColumns = {
									...expandedClosedColumns,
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
