<script lang="ts">
	import { LockSimpleIcon } from 'phosphor-svelte';
	import { formatDateId } from '#lib/shared/format.ts';
	import type { HandoffQueueItem } from '../types.ts';

	let { item }: { item: HandoffQueueItem } = $props();
</script>

{#snippet summaryField(label: string, value: string, highlighted?: boolean)}
	<div>
		<dt class="text-xs font-semibold tracking-[0.04em] text-slate-500 uppercase">{label}</dt>
		<dd
			class={[
				'mt-1 whitespace-pre-line text-slate-700',
				highlighted &&
					'rounded-xl border border-slate-100 bg-brand-surface/60 px-3.5 py-2.5 leading-relaxed'
			]}
		>
			{value}
		</dd>
	</div>
{/snippet}

<section
	aria-label="Isi handoff brief"
	class="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5"
>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<h3 class="text-sm font-extrabold text-brand-slate">Ringkasan Handoff Brief</h3>
		{#if item.status === 'approved'}
			<span class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
				<LockSimpleIcon class="size-3.5" weight="fill" aria-hidden="true" />
				Terkunci (Disetujui)
			</span>
		{:else if item.status === 'submitted'}
			<span class="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue">
				<LockSimpleIcon class="size-3.5" weight="fill" aria-hidden="true" />
				Sedang Ditinjau AM
			</span>
		{/if}
	</div>

	<dl class="space-y-3.5 text-sm">
		<div>
			<dt class="text-xs font-semibold tracking-[0.04em] text-slate-500 uppercase">
				Paket Layanan
			</dt>
			<dd class="mt-1 font-semibold text-brand-slate">
				{#if item.packageName}
					{item.packageName}
					{#if item.packageSlaDays !== null}
						<span class="font-normal text-slate-500">
							(Target SLA onboarding {item.packageSlaDays} hari)
						</span>
					{/if}
				{:else}
					<span class="text-slate-400">Belum dipilih</span>
				{/if}
			</dd>
		</div>

		{@render summaryField(
			'Deliverables yang Dijanjikan',
			item.promisedDeliverables || 'Belum diisi oleh tim Sales.',
			true
		)}

		<div class="grid gap-3.5 sm:grid-cols-2">
			{@render summaryField('Diskon & Ketentuan Khusus', item.specialDiscounts || '—')}
			{@render summaryField('Ringkasan Tenggat / Go-Live', item.deadlinesSummary || '—')}
		</div>

		{@render summaryField('Kendala & Catatan Teknis', item.constraintsNotes || '—')}
	</dl>

	{#if item.submittedByName || item.reviewedByName}
		<div
			class="flex flex-wrap gap-x-5 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500"
		>
			{#if item.submittedByName}
				<span>
					Diajukan oleh <strong class="text-slate-700">{item.submittedByName}</strong>
					{#if item.submittedAt}· {formatDateId(item.submittedAt)}{/if}
				</span>
			{/if}
			{#if item.reviewedByName}
				<span>
					Ditinjau oleh <strong class="text-slate-700">{item.reviewedByName}</strong>
					{#if item.reviewedAt}· {formatDateId(item.reviewedAt)}{/if}
				</span>
			{/if}
		</div>
	{/if}
</section>
