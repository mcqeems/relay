<script lang="ts">
	import {
		CalendarBlankIcon,
		CaretDownIcon,
		FileTextIcon,
		LockIcon,
		SparkleIcon
	} from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { formatDateId, formatIdr, formatIdrCompact } from '#lib/shared/format.ts';
	import { handoffStatusMeta, type BadgeTone } from '#lib/shared/labels.ts';
	import DealActionMenu from './DealActionMenu.svelte';
	import type { PipelineDealRow, PipelineStageRow } from '../../shared/types.ts';

	let {
		deals,
		stageById,
		canEdit,
		forceOpenCompleted = false,
		onEditDeal,
		onMoveDialog,
		onOpenQuotes
	}: {
		deals: PipelineDealRow[];
		stageById: Map<number, PipelineStageRow>;
		canEdit: boolean;
		forceOpenCompleted?: boolean;
		onEditDeal: (dealId: number) => void;
		onMoveDialog: (dealId: number) => void;
		onOpenQuotes: (dealId: number) => void;
	} = $props();

	const activeDeals = $derived(
		deals.filter((item) => {
			const stage = stageById.get(item.stageId);
			return !stage?.isClosedWon && !stage?.isClosedLost;
		})
	);

	const completedDeals = $derived(
		deals.filter((item) => {
			const stage = stageById.get(item.stageId);
			return Boolean(stage?.isClosedWon || stage?.isClosedLost);
		})
	);

	const completedWonSum = $derived(
		completedDeals
			.filter((item) => stageById.get(item.stageId)?.isClosedWon)
			.reduce((sum, item) => sum + item.valueIdr, 0)
	);

	const shouldOpenCompletedByDefault = $derived(activeDeals.length === 0 || forceOpenCompleted);

	function stageBadgeTone(stage: PipelineStageRow | undefined): BadgeTone {
		if (!stage) return 'neutral';
		if (stage.isClosedWon) return 'green';
		if (stage.isClosedLost) return 'neutral';
		if (stage.requiresQuote) return 'blue';
		return 'teal';
	}
</script>

{#snippet dealRow(item: PipelineDealRow, completed: boolean)}
	{@const stage = stageById.get(item.stageId)}
	{@const handoff = completed && item.handoffStatus ? handoffStatusMeta[item.handoffStatus] : null}
	<tr class={['transition-colors', completed ? 'hover:bg-slate-50/60' : 'hover:bg-slate-50/70']}>
		<td class="px-5 py-3.5">
			<h3 class="text-sm font-normal text-brand-slate select-text">{item.title}</h3>
			<div class="mt-1 flex flex-wrap items-center gap-1.5">
				{#if item.packageName}
					<Badge tone="indigo">{item.packageName}</Badge>
				{/if}
				{#if item.isExpansion}
					<Badge tone="teal">
						{#if !completed}
							<SparkleIcon class="size-3" weight="fill" aria-hidden="true" />
						{/if}
						Ekspansi
					</Badge>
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
				{#if completed && item.isLocked}
					<LockIcon class="size-3" weight="fill" aria-hidden="true" />
				{/if}
				{item.stageName}
			</Badge>
		</td>
		<td class="px-4 py-3.5 text-right tabular-nums">
			<p class="font-normal whitespace-nowrap text-brand-slate" title={formatIdr(item.valueIdr)}>
				{formatIdrCompact(item.valueIdr)}
			</p>
			<p class="text-xs text-slate-500">
				{completed && item.closedWonAt ? formatDateId(item.closedWonAt) : `${item.probability}%`}
			</p>
		</td>
		<td class="px-4 py-3.5">
			<button
				type="button"
				onclick={() => onOpenQuotes(item.id)}
				class={[
					'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors',
					!completed && item.quoteCount > 0
						? 'bg-blue-50 text-brand-blue hover:bg-blue-100'
						: 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
				]}
			>
				<FileTextIcon class="size-3.5" aria-hidden="true" />
				<span class="tabular-nums">{item.quoteCount} penawaran</span>
			</button>
		</td>
		{#if !completed}
			<td class="hidden px-4 py-3.5 lg:table-cell">
				<div class="space-y-1 text-xs text-slate-600">
					{#if item.expectedCloseDate}
						<p class="flex items-center gap-1.5 whitespace-nowrap">
							<CalendarBlankIcon class="size-3.5 text-slate-400" aria-hidden="true" />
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
		{/if}
		<td class={['px-4 py-3.5 text-right', completed && 'w-12']}>
			<DealActionMenu deal={item} {canEdit} onEdit={onEditDeal} onMove={onMoveDialog} />
		</td>
	</tr>
{/snippet}

{#if activeDeals.length === 0 && completedDeals.length === 0}
	<EmptyState
		title="Tidak ada deal yang cocok"
		description="Ubah filter tahap atau kata kunci pencarian Anda."
	/>
{:else}
	{#if activeDeals.length > 0}
		<Card class="overflow-hidden shadow-sm">
			<div class="border-b border-slate-100 bg-white px-5 py-3">
				<h2 class="text-xs font-bold tracking-wide text-slate-500 uppercase">
					Deal Aktif ({activeDeals.length})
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
						{#each activeDeals as item (item.id)}
							{@render dealRow(item, false)}
						{/each}
					</tbody>
				</table>
			</div>
		</Card>
	{/if}

	{#if completedDeals.length > 0}
		<details
			open={shouldOpenCompletedByDefault}
			class="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
		>
			<summary
				class="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/70 [&::-webkit-details-marker]:hidden"
			>
				<div class="flex flex-wrap items-center gap-2.5">
					<span class="text-xs font-bold tracking-wide text-slate-600 uppercase">
						Riwayat Selesai ({completedDeals.length})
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

			<div class="overflow-x-auto">
				<table class="w-full border-collapse text-left text-sm">
					<tbody class="divide-y divide-slate-100">
						{#each completedDeals as item (item.id)}
							{@render dealRow(item, true)}
						{/each}
					</tbody>
				</table>
			</div>
		</details>
	{/if}
{/if}
