<script lang="ts">
	import { untrack } from 'svelte';
	import { ArrowsLeftRightIcon, CheckCircleIcon, LockIcon, ShieldCheckIcon } from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import type { PipelineDealRow, PipelineStageRow } from '../../shared/types.ts';

	let {
		open = $bindable(false),
		deal = null,
		stages,
		onMove
	}: {
		open?: boolean;
		deal: PipelineDealRow | null;
		stages: PipelineStageRow[];
		onMove: (dealId: number, targetStageId: number) => Promise<void>;
	} = $props();

	const sessionKey = $derived(open ? (deal?.id ?? null) : null);
	let selectedStageId = $derived<number | null>(
		sessionKey === null ? null : untrack(() => deal?.stageId ?? null)
	);
	let submitting = $state(false);

	const canSubmit = $derived(
		Boolean(deal) && selectedStageId !== null && selectedStageId !== deal?.stageId && !submitting
	);

	async function handleConfirm() {
		if (!deal || selectedStageId === null || selectedStageId === deal.stageId) return;
		submitting = true;
		try {
			await onMove(deal.id, selectedStageId);
			open = false;
		} finally {
			submitting = false;
		}
	}
</script>

<Dialog
	bind:open
	title="Pindah Tahap Deal"
	description={deal ? `Pilih tahap tujuan untuk "${deal.title}".` : undefined}
	maxWidth="md"
>
	{#if deal}
		<div class="space-y-2.5" role="radiogroup" aria-label="Pilih tahap pipeline tujuan">
			{#each stages as stage (stage.id)}
				{@const isCurrent = stage.id === deal.stageId}
				{@const isSelected = stage.id === selectedStageId}
				<button
					type="button"
					role="radio"
					aria-checked={isSelected}
					disabled={isCurrent || submitting}
					onclick={() => (selectedStageId = stage.id)}
					class={[
						'flex w-full items-start justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue',
						isCurrent
							? 'cursor-default border-slate-200 bg-slate-50 opacity-75'
							: isSelected
								? 'cursor-pointer border-brand-blue bg-blue-50/70 ring-1 ring-brand-blue/30'
								: 'cursor-pointer border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50'
					]}
				>
					<div class="min-w-0 space-y-1">
						<div class="flex flex-wrap items-center gap-2">
							<span class="text-sm font-bold text-brand-slate">{stage.name}</span>
							{#if isCurrent}
								<Badge tone="neutral">Saat ini</Badge>
							{/if}
							{#if stage.requiresQuote}
								<Badge tone="blue">
									<ShieldCheckIcon class="size-3" weight="fill" aria-hidden="true" />
									Wajib Penawaran
								</Badge>
							{/if}
							{#if stage.isClosedWon}
								<Badge tone="green">
									<LockIcon class="size-3" weight="fill" aria-hidden="true" />
									Terkunci Otomatis
								</Badge>
							{/if}
							{#if stage.isClosedLost}
								<Badge tone="neutral">Closed-Lost (0%)</Badge>
							{/if}
						</div>
						<p class="text-xs text-slate-500">
							Probabilitas bawaan: {stage.isClosedWon
								? '100%'
								: stage.isClosedLost
									? '0%'
									: `${stage.defaultProbability}%`}
						</p>
					</div>

					<span
						class={[
							'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border',
							isSelected
								? 'border-brand-blue bg-brand-blue text-white'
								: 'border-slate-300 bg-white'
						]}
						aria-hidden="true"
					>
						{#if isSelected}
							<CheckCircleIcon class="size-4" weight="fill" />
						{/if}
					</span>
				</button>
			{/each}
		</div>
	{/if}

	{#snippet footer()}
		<Button
			type="button"
			variant="outline"
			size="sm"
			disabled={submitting}
			onclick={() => (open = false)}
		>
			Batal
		</Button>
		<Button
			type="button"
			variant="blue"
			size="sm"
			loading={submitting}
			disabled={!canSubmit}
			onclick={handleConfirm}
		>
			{#if !submitting}
				<ArrowsLeftRightIcon class="size-4" weight="bold" aria-hidden="true" />
			{/if}
			<span>{submitting ? 'Memindahkan…' : 'Pindahkan Tahap'}</span>
		</Button>
	{/snippet}
</Dialog>
