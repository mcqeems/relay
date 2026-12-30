<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { ArrowRightIcon, FileTextIcon, LockIcon, PlusIcon, TrashIcon } from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { formatDateId, formatIdr, formatIdrInputPreview } from '#lib/shared/format.ts';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import { quoteStatusMeta, toSelectItems } from '#lib/shared/labels.ts';
	import type { PipelineDealRow, PipelineStageRow, QuoteStatus } from '../../shared/types.ts';

	const quoteStatusItems: SelectItem[] = toSelectItems(quoteStatusMeta);

	let {
		open = $bindable(false),
		deal = null,
		currentStage = null,
		pendingTargetStage = null,
		canEdit = false,
		onClearPendingTarget
	}: {
		open?: boolean;
		deal: PipelineDealRow | null;
		currentStage?: PipelineStageRow | null;
		pendingTargetStage?: PipelineStageRow | null;
		canEdit: boolean;
		onClearPendingTarget?: () => void;
	} = $props();

	const activeDealKey = $derived(open ? (deal?.id ?? null) : null);

	let quoteTitle = $derived(
		activeDealKey === null ? '' : untrack(() => `Proposal — ${deal?.title ?? ''}`.slice(0, 200))
	);
	let amountIdr = $derived(
		activeDealKey === null ? '' : untrack(() => String(deal?.valueIdr ?? 0))
	);
	let termsSummary = $derived(activeDealKey === null ? '' : untrack(() => ''));
	let status = $derived<QuoteStatus>(activeDealKey === null ? 'draft' : untrack(() => 'draft'));
	let draftStatusByQuoteId = $state.raw<Record<number, QuoteStatus>>({});

	let adding = $state(false);
	let busyQuoteId = $state<number | null>(null);
	let movingToPending = $state(false);

	const isReadOnly = $derived(!canEdit || Boolean(deal?.isLocked));
	const isLastQuoteBlocked = $derived(
		Boolean(currentStage?.requiresQuote) && (deal?.quotes.length ?? 0) <= 1
	);
	const amountPreview = $derived(formatIdrInputPreview(amountIdr));

	function clearQuoteDraft(quoteId: number) {
		const next = { ...draftStatusByQuoteId };
		delete next[quoteId];
		draftStatusByQuoteId = next;
	}
</script>

<Dialog
	bind:open
	title="Proposal & Penawaran"
	description={deal ? `${deal.title} · ${deal.organizationName}` : undefined}
	maxWidth="xl"
>
	{#if deal}
		<div class="space-y-5 pb-3">
			<div
				class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-brand-surface/70 px-4 py-3"
			>
				<div class="min-w-0">
					<p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Nilai Deal</p>
					<p class="text-base font-extrabold text-brand-slate tabular-nums">
						{formatIdr(deal.valueIdr)}
					</p>
				</div>
				<div class="flex flex-wrap items-center gap-2">
					<Badge tone={deal.isLocked ? 'green' : 'blue'} dot>{deal.stageName}</Badge>
					<Badge tone="neutral">{deal.quoteCount} penawaran</Badge>
					{#if deal.isLocked}
						<Badge tone="green">
							<LockIcon class="size-3" weight="fill" aria-hidden="true" />
							Terkunci
						</Badge>
					{/if}
				</div>
			</div>

			{#if pendingTargetStage && canEdit && !deal.isLocked}
				<div
					role="status"
					class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
				>
					<div class="min-w-0 flex-1">
						<p class="font-semibold">
							{#if deal.quoteCount > 0}
								Syarat penawaran sudah terpenuhi!
							{:else}
								Tambahkan minimal 1 penawaran untuk pindah ke tahap {pendingTargetStage.name}.
							{/if}
						</p>
						<p class="mt-0.5 text-xs text-amber-800">
							Tahap "{pendingTargetStage.name}" menerapkan validasi wajib penawaran.
						</p>
					</div>
					{#if deal.quoteCount > 0}
						<form
							method="post"
							action="?/moveDeal"
							use:enhance={enhanceWithToast({
								setPending: (pending) => (movingToPending = pending),
								errorFallback: 'Gagal memindahkan deal.',
								action: (data) =>
									data.locked ? { label: 'Buka Handoff Gate', href: '/app/handoff' } : null,
								onSuccess: () => {
									onClearPendingTarget?.();
									open = false;
								}
							})}
						>
							<input type="hidden" name="dealId" value={deal.id} />
							<input type="hidden" name="targetStageId" value={pendingTargetStage.id} />
							<Button type="submit" variant="blue" size="sm" loading={movingToPending}>
								{#if !movingToPending}
									<ArrowRightIcon class="size-4" weight="bold" aria-hidden="true" />
								{/if}
								<span>Pindahkan ke {pendingTargetStage.name}</span>
							</Button>
						</form>
					{/if}
				</div>
			{/if}

			<div class="space-y-3">
				<h3 class="text-sm font-bold text-brand-slate">Daftar Penawaran</h3>

				{#if deal.quotes.length === 0}
					<EmptyState
						title="Belum ada penawaran"
						description="Tambahkan proposal atau penawaran pertama untuk membuka tahap negosiasi."
						class="py-8"
					>
						{#snippet icon()}
							<FileTextIcon class="size-5" aria-hidden="true" />
						{/snippet}
					</EmptyState>
				{:else}
					<ul class="space-y-3">
						{#each deal.quotes as quote (quote.id)}
							{@const meta = quoteStatusMeta[quote.status]}
							{@const selectedStatus = draftStatusByQuoteId[quote.id] ?? quote.status}
							<li class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs">
								<div class="flex flex-wrap items-start justify-between gap-3">
									<div class="min-w-0 flex-1 space-y-1">
										<div class="flex flex-wrap items-center gap-2">
											<p class="font-bold text-brand-slate">{quote.title}</p>
											<Badge tone={meta.tone} dot>{meta.label}</Badge>
										</div>
										<p class="text-sm font-semibold text-brand-blue tabular-nums">
											{formatIdr(quote.amountIdr)}
										</p>
										{#if quote.termsSummary}
											<p class="text-xs leading-relaxed text-slate-600">{quote.termsSummary}</p>
										{/if}
										<p class="text-[11px] text-slate-400">
											Dibuat {formatDateId(quote.createdAt)}
										</p>
									</div>

									{#if !isReadOnly}
										<div class="flex flex-wrap items-center gap-2">
											<form
												method="post"
												action="?/updateQuoteStatus"
												class="flex items-center gap-1.5"
												use:enhance={enhanceWithToast({
													setPending: (pending) => (busyQuoteId = pending ? quote.id : null),
													errorFallback: 'Gagal memperbarui status penawaran.',
													onSuccess: () => clearQuoteDraft(quote.id)
												})}
											>
												<input type="hidden" name="quoteId" value={quote.id} />
												<div class="w-32">
													<Select
														name="status"
														items={quoteStatusItems}
														value={selectedStatus}
														onValueChange={(nextStatus) => {
															draftStatusByQuoteId = {
																...draftStatusByQuoteId,
																[quote.id]: nextStatus as QuoteStatus
															};
														}}
														class="min-h-9 rounded-lg px-2.5 text-xs"
													/>
												</div>
												<Button
													type="submit"
													variant="outline"
													size="sm"
													disabled={busyQuoteId === quote.id || selectedStatus === quote.status}
													class="min-h-9 px-3 text-xs"
												>
													Simpan
												</Button>
											</form>

											<form
												method="post"
												action="?/deleteQuote"
												use:enhance={enhanceWithToast({
													setPending: (pending) => (busyQuoteId = pending ? quote.id : null),
													errorFallback: 'Gagal menghapus penawaran.',
													onSuccess: () => clearQuoteDraft(quote.id)
												})}
											>
												<input type="hidden" name="quoteId" value={quote.id} />
												<Button
													type="submit"
													variant="ghost"
													size="sm"
													disabled={busyQuoteId === quote.id || isLastQuoteBlocked}
													title={isLastQuoteBlocked
														? 'Penawaran terakhir dibutuhkan selama deal berada di tahap wajib penawaran'
														: 'Hapus penawaran'}
													aria-label={`Hapus penawaran ${quote.title}`}
													class="min-h-9 px-2.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
												>
													<TrashIcon class="size-4" aria-hidden="true" />
												</Button>
											</form>
										</div>
									{/if}
								</div>
							</li>
						{/each}
					</ul>
				{/if}
			</div>

			{#if !isReadOnly}
				<div class="rounded-xl border border-slate-200/80 bg-brand-surface/50 p-4">
					<h3 class="mb-3 flex items-center gap-2 text-sm font-bold text-brand-slate">
						<PlusIcon class="size-4 text-brand-blue" weight="bold" aria-hidden="true" />
						<span>Tambah Penawaran Baru</span>
					</h3>
					<form
						method="post"
						action="?/createQuote"
						class="space-y-3"
						use:enhance={enhanceWithToast({
							setPending: (pending) => (adding = pending),
							errorFallback: 'Gagal menambahkan penawaran.',
							onSuccess: () => {
								quoteTitle = '';
								termsSummary = '';
								status = 'draft';
							}
						})}
					>
						<input type="hidden" name="dealId" value={deal.id} />

						<div class="space-y-1.5">
							<Label for="quote-title">Judul Penawaran</Label>
							<Input
								id="quote-title"
								name="title"
								bind:value={quoteTitle}
								placeholder="Contoh: Proposal Tahunan v1.0"
								maxlength={200}
								required
							/>
						</div>

						<div class="grid gap-3 sm:grid-cols-2">
							<div class="space-y-1.5">
								<Label for="quote-amount">Nominal (IDR)</Label>
								<Input
									id="quote-amount"
									name="amountIdr"
									type="text"
									inputmode="numeric"
									pattern="\d+"
									bind:value={amountIdr}
									placeholder="150000000"
									required
								/>
								{#if amountPreview}
									<p class="text-xs text-slate-500">{amountPreview}</p>
								{/if}
							</div>

							<div class="space-y-1.5">
								<Label for="quote-status">Status</Label>
								<Select
									id="quote-status"
									name="status"
									items={quoteStatusItems}
									bind:value={status}
								/>
							</div>
						</div>

						<div class="space-y-1.5">
							<Label for="quote-terms">Ringkasan Syarat &amp; Ketentuan</Label>
							<Textarea
								id="quote-terms"
								name="termsSummary"
								bind:value={termsSummary}
								rows={2}
								placeholder="Pembayaran termin 50/50, masa berlaku penawaran 14 hari..."
								maxlength={2000}
							/>
						</div>

						<div class="flex justify-end">
							<Button type="submit" variant="blue" size="sm" loading={adding}>
								{#if !adding}
									<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
								{/if}
								<span>{adding ? 'Menyimpan…' : 'Tambahkan Penawaran'}</span>
							</Button>
						</div>
					</form>
				</div>
			{:else if deal.isLocked}
				<p class="text-xs text-slate-500">
					Deal ini telah terkunci (Closed-Won), sehingga daftar penawaran hanya dapat dilihat.
				</p>
			{/if}
		</div>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (open = false)}>Tutup</Button>
	{/snippet}
</Dialog>
