<script lang="ts">
	import { enhance } from '$app/forms';
	import { CheckIcon, PlusIcon, ProhibitIcon, ShieldCheckIcon } from 'phosphor-svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import { formatDateId } from '#lib/shared/format.ts';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import type { BlockerRow } from '../types.ts';

	let {
		blockers,
		canEdit,
		onAddBlocker
	}: {
		blockers: BlockerRow[];
		canEdit: boolean;
		onAddBlocker: () => void;
	} = $props();

	let busyBlockerId = $state<number | null>(null);

	const activeBlockers = $derived(blockers.filter((blocker) => blocker.isActive));
	const resolvedBlockers = $derived(blockers.filter((blocker) => !blocker.isActive));
</script>

<Card class="p-5">
	<div class="flex items-start justify-between gap-2 border-b border-slate-100 pb-4">
		<div>
			<h2 class="text-lg font-extrabold text-brand-slate">Hambatan (Blocker)</h2>
			<p class="text-xs text-slate-500">Blocker &gt; 3 hari memicu status Kesehatan Merah.</p>
		</div>
		{#if canEdit}
			<Button
				type="button"
				variant="outline"
				size="sm"
				onclick={onAddBlocker}
				class="shrink-0 px-3"
			>
				<PlusIcon class="size-3.5" weight="bold" aria-hidden="true" />
				<span>Catat</span>
			</Button>
		{/if}
	</div>

	<div class="mt-4 space-y-4">
		<div>
			<p class="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
				Blocker Aktif ({activeBlockers.length})
			</p>
			{#if activeBlockers.length === 0}
				<div
					class="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs font-medium text-emerald-900"
				>
					<ShieldCheckIcon
						class="size-4 shrink-0 text-emerald-600"
						weight="fill"
						aria-hidden="true"
					/>
					<span>Tidak ada hambatan aktif saat ini.</span>
				</div>
			{:else}
				<ul class="space-y-2.5">
					{#each activeBlockers as blocker (blocker.id)}
						<li class="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
							<div class="flex items-start gap-2">
								<ProhibitIcon
									class="mt-0.5 size-4 shrink-0 text-rose-600"
									weight="fill"
									aria-hidden="true"
								/>
								<div class="min-w-0 flex-1 space-y-1">
									<p class="text-xs leading-relaxed font-semibold text-rose-950">
										{blocker.reason}
									</p>
									{#if blocker.taskTitle}
										<p class="text-[11px] text-rose-800">
											Terkait tugas: <strong>{blocker.taskTitle}</strong>
										</p>
									{/if}
									<p class="text-[11px] text-rose-700 tabular-nums">
										Dibuka: {formatDateId(blocker.openedAt)}
									</p>
								</div>
							</div>
							{#if canEdit}
								<form
									method="post"
									action="?/resolveBlocker"
									class="mt-3"
									use:enhance={enhanceWithToast({
										setPending: (pending) => (busyBlockerId = pending ? blocker.id : null),
										errorFallback: 'Gagal menyelesaikan hambatan.'
									})}
								>
									<input type="hidden" name="blockerId" value={blocker.id} />
									<Button
										type="submit"
										variant="outline"
										size="sm"
										fullWidth
										loading={busyBlockerId === blocker.id}
										class="min-h-8 border-rose-200 bg-white text-xs text-rose-800 hover:bg-rose-50"
									>
										{#if busyBlockerId !== blocker.id}
											<CheckIcon class="size-3.5" weight="bold" aria-hidden="true" />
										{/if}
										<span>Selesaikan Blocker</span>
									</Button>
								</form>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		{#if resolvedBlockers.length > 0}
			<div class="border-t border-slate-100 pt-4">
				<p class="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
					Riwayat Terselesaikan ({resolvedBlockers.length})
				</p>
				<ul class="space-y-2">
					{#each resolvedBlockers as blocker (blocker.id)}
						<li
							class="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs text-slate-600"
						>
							<p class="font-medium text-slate-700 line-through">{blocker.reason}</p>
							<p class="mt-1 text-[11px] text-slate-500 tabular-nums">
								Dibuka {formatDateId(blocker.openedAt)}
								{#if blocker.resolvedAt}
									· Selesai {formatDateId(blocker.resolvedAt)}
								{/if}
							</p>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
</Card>
