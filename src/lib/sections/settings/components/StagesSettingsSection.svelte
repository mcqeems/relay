<script lang="ts">
	import { PencilSimpleIcon, PlusIcon, TrashIcon } from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import ConfirmDeleteDialog from '#lib/components/ui/ConfirmDeleteDialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import StageFormDialog from './StageFormDialog.svelte';
	import type { StageRow } from '../types.ts';

	let { stages }: { stages: StageRow[] } = $props();

	let formOpen = $state(false);
	let formMode = $state<'create' | 'edit'>('create');
	let editingStage = $state.raw<StageRow | null>(null);

	let deleteOpen = $state(false);
	let deletingStage = $state.raw<StageRow | null>(null);

	const nextPosition = $derived(
		stages.length > 0 ? Math.max(...stages.map((stage) => stage.position)) + 1 : 0
	);

	function openCreate() {
		formMode = 'create';
		editingStage = null;
		formOpen = true;
	}

	function openEdit(stage: StageRow) {
		formMode = 'edit';
		editingStage = stage;
		formOpen = true;
	}

	function openDelete(stage: StageRow) {
		deletingStage = stage;
		deleteOpen = true;
	}
</script>

<Card class="overflow-hidden shadow-sm">
	<div
		class="flex flex-col gap-3 border-b border-slate-200/80 px-6 py-5 sm:flex-row sm:items-center sm:justify-between"
	>
		<div>
			<h2 class="text-lg font-extrabold text-brand-slate">Tahapan Pipeline</h2>
			<p class="mt-0.5 text-sm text-slate-600">
				Atur urutan kolom Kanban, kewajiban proposal/quote, serta penanda Closed-Won dan
				Closed-Lost.
			</p>
		</div>

		<Button type="button" variant="primaryBlue" size="sm" onclick={openCreate}>
			<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
			<span>Tambah Tahapan</span>
		</Button>
	</div>

	{#if stages.length === 0}
		<div class="p-6">
			<EmptyState
				title="Belum ada tahapan pipeline"
				description="Tambahkan tahapan pertama agar tim Sales dapat mengelola deal di Kanban."
			/>
		</div>
	{:else}
		<div class="overflow-x-auto">
			<table class="w-full min-w-[700px] border-collapse text-left text-sm">
				<thead
					class="border-b border-slate-200/80 bg-brand-surface/80 text-xs font-bold tracking-[0.05em] text-slate-500 uppercase"
				>
					<tr>
						<th class="px-6 py-3.5">Posisi</th>
						<th class="px-4 py-3.5">Tahapan</th>
						<th class="px-4 py-3.5">Probabilitas</th>
						<th class="px-4 py-3.5">Aturan &amp; Status</th>
						<th class="px-4 py-3.5">Deal Aktif</th>
						<th class="px-6 py-3.5 text-right">Aksi</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-200/70">
					{#each stages as stage (stage.id)}
						<tr class="transition-colors hover:bg-slate-50/80">
							<td class="px-6 py-4 font-bold text-slate-600 tabular-nums">{stage.position}</td>
							<td class="px-4 py-4">
								<p class="font-bold text-brand-slate">{stage.name}</p>
								<p class="mt-0.5 font-mono text-xs text-slate-500">{stage.slug}</p>
							</td>
							<td class="px-4 py-4 font-semibold text-brand-slate tabular-nums">
								{stage.defaultProbability}%
							</td>
							<td class="px-4 py-4">
								<div class="flex flex-wrap gap-1.5">
									{#if stage.requiresQuote}
										<Badge tone="cyan">Wajib Quote</Badge>
									{/if}
									{#if stage.isClosedWon}
										<Badge tone="green" dot>Closed-Won</Badge>
									{:else if stage.isClosedLost}
										<Badge tone="red" dot>Closed-Lost</Badge>
									{:else}
										<Badge tone="neutral">Terbuka</Badge>
									{/if}
								</div>
							</td>
							<td class="px-4 py-4">
								<Badge tone={stage.dealCount > 0 ? 'blue' : 'neutral'}>
									{stage.dealCount} deal
								</Badge>
							</td>
							<td class="px-6 py-4">
								<div class="flex items-center justify-end gap-2">
									<Button
										type="button"
										variant="outline"
										size="sm"
										class="min-h-9 px-3"
										onclick={() => openEdit(stage)}
									>
										<PencilSimpleIcon class="size-4" aria-hidden="true" />
										<span>Ubah</span>
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="sm"
										class="min-h-9 px-3 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
										onclick={() => openDelete(stage)}
									>
										<TrashIcon class="size-4" aria-hidden="true" />
										<span>Hapus</span>
									</Button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</Card>

<StageFormDialog bind:open={formOpen} mode={formMode} stage={editingStage} {nextPosition} />

<ConfirmDeleteDialog
	bind:open={deleteOpen}
	title="Hapus Tahapan Pipeline"
	description={deletingStage
		? `Konfirmasi penghapusan tahapan "${deletingStage.name}".`
		: undefined}
	action="?/deleteStage"
	confirmLabel="Hapus Tahapan"
	errorFallback="Tahapan tidak dapat dihapus."
	onSuccess={() => {
		deletingStage = null;
	}}
>
	{#if deletingStage}
		<input type="hidden" name="id" value={deletingStage.id} />

		{#if deletingStage.dealCount > 0}
			<div class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
				Tahapan ini masih digunakan oleh <strong>{deletingStage.dealCount} deal</strong>. Sistem
				akan menolak penghapusan sampai semua deal dipindahkan ke tahapan lain.
			</div>
		{:else}
			<p class="text-sm leading-relaxed text-slate-600">
				Tahapan <strong class="text-brand-slate">{deletingStage.name}</strong> tidak memiliki deal terkait
				dan akan dihapus secara permanen.
			</p>
		{/if}
	{/if}
</ConfirmDeleteDialog>
