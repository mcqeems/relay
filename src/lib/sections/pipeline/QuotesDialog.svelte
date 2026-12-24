<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowRightIcon,
		CircleNotchIcon,
		FileTextIcon,
		LockIcon,
		PlusIcon,
		TrashIcon,
		WarningCircleIcon
	} from 'phosphor-svelte';
	import Badge, { type BadgeTone } from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { formatDateId, formatIdr } from '#lib/format.ts';
	import type { PipelineDealRow, PipelineStageRow, QuoteStatus } from './types.ts';

	const quoteStatusMeta: Record<QuoteStatus, { label: string; tone: BadgeTone }> = {
		draft: { label: 'Draf', tone: 'neutral' },
		sent: { label: 'Terkirim', tone: 'blue' },
		accepted: { label: 'Diterima', tone: 'green' }
	};

	const quoteStatusItems: SelectItem[] = [
		{ value: 'draft', label: 'Draf' },
		{ value: 'sent', label: 'Terkirim' },
		{ value: 'accepted', label: 'Diterima' }
	];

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

	let quoteTitle = $state('');
	let amountIdr = $state('');
	let termsSummary = $state('');
	let status = $state<QuoteStatus>('draft');
	let adding = $state(false);
	let busyQuoteId = $state<number | null>(null);
	let movingToPending = $state(false);
	let localError = $state<string | null>(null);

	const isReadOnly = $derived(!canEdit || Boolean(deal?.isLocked));
	const isLastQuoteBlocked = $derived(
		Boolean(currentStage?.requiresQuote) && (deal?.quotes.length ?? 0) <= 1
	);

	const amountPreview = $derived.by(() => {
		const trimmed = amountIdr.trim();
		if (!/^\d+$/.test(trimmed)) return null;
		const num = Number(trimmed);
		return Number.isSafeInteger(num) ? formatIdr(num) : null;
	});

	$effect(() => {
		if (!open || !deal) return;
		localError = null;
		quoteTitle = `Proposal — ${deal.title}`.slice(0, 200);
		amountIdr = String(deal.valueIdr);
		termsSummary = '';
		status = 'draft';
	});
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
							use:enhance={() => {
								movingToPending = true;
								localError = null;
								return async ({ result, update }) => {
									await update({ reset: false });
									movingToPending = false;
									if (result.type === 'success') {
										onClearPendingTarget?.();
										open = false;
									} else if (result.type === 'failure') {
										const data = result.data as { message?: string } | undefined;
										localError = data?.message ?? 'Gagal memindahkan deal.';
									}
								};
							}}
						>
							<input type="hidden" name="dealId" value={deal.id} />
							<input type="hidden" name="targetStageId" value={pendingTargetStage.id} />
							<Button type="submit" variant="blue" size="sm" disabled={movingToPending}>
								{#if movingToPending}
									<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
								{:else}
									<ArrowRightIcon class="size-4" weight="bold" aria-hidden="true" />
								{/if}
								<span>Pindahkan ke {pendingTargetStage.name}</span>
							</Button>
						</form>
					{/if}
				</div>
			{/if}

			{#if localError}
				<div
					role="alert"
					class="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
				>
					<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
					<span>{localError}</span>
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
												use:enhance={() => {
													busyQuoteId = quote.id;
													localError = null;
													return async ({ result, update }) => {
														await update({ reset: false });
														busyQuoteId = null;
														if (result.type === 'failure') {
															const data = result.data as { message?: string } | undefined;
															localError = data?.message ?? 'Gagal memperbarui status penawaran.';
														}
													};
												}}
											>
												<input type="hidden" name="quoteId" value={quote.id} />
												<div class="w-32">
													<Select
														name="status"
														items={quoteStatusItems}
														value={quote.status}
														class="min-h-9 rounded-lg px-2.5 text-xs"
													/>
												</div>
												<Button
													type="submit"
													variant="outline"
													size="sm"
													disabled={busyQuoteId === quote.id}
													class="min-h-9 px-3 text-xs"
												>
													Simpan
												</Button>
											</form>

											<form
												method="post"
												action="?/deleteQuote"
												use:enhance={() => {
													busyQuoteId = quote.id;
													localError = null;
													return async ({ result, update }) => {
														await update({ reset: false });
														busyQuoteId = null;
														if (result.type === 'failure') {
															const data = result.data as { message?: string } | undefined;
															localError = data?.message ?? 'Gagal menghapus penawaran.';
														}
													};
												}}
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
						use:enhance={() => {
							adding = true;
							localError = null;
							return async ({ result, update }) => {
								await update({ reset: false });
								adding = false;
								if (result.type === 'success') {
									quoteTitle = '';
									termsSummary = '';
									status = 'draft';
								} else if (result.type === 'failure') {
									const data = result.data as { message?: string } | undefined;
									localError = data?.message ?? 'Gagal menambahkan penawaran.';
								}
							};
						}}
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
							<Button type="submit" variant="blue" size="sm" disabled={adding}>
								{#if adding}
									<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
									<span>Menyimpan...</span>
								{:else}
									<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
									<span>Tambahkan Penawaran</span>
								{/if}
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
