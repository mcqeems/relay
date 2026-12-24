<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowRightIcon,
		CalendarBlankIcon,
		CheckCircleIcon,
		FileTextIcon,
		PlusIcon,
		RocketLaunchIcon,
		TrendUpIcon,
		WarningCircleIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { formatDateId, formatIdr } from '#lib/format.ts';
	import {
		contractStatusLabels,
		contractStatusTones,
		type ActionFeedback,
		type ContractRow
	} from './types.ts';

	let {
		organizationId,
		organizationName,
		contracts,
		renewalWindowDays,
		canEdit,
		form
	}: {
		organizationId?: number;
		organizationName: string;
		contracts: ContractRow[];
		renewalWindowDays: number;
		canEdit: boolean;
		form: ActionFeedback;
	} = $props();

	const pipelineHref = $derived(
		organizationId ? `/app/pipeline/${organizationId}` : '/app/pipeline'
	);

	let contractDialogOpen = $state(false);
	let contractTitle = $state('');
	let contractValue = $state('');
	let contractStart = $state(new Date().toISOString().slice(0, 10));
	let contractEnd = $state(new Date(Date.now() + 180 * 86_400_000).toISOString().slice(0, 10));
	let contractStatus = $state('active');
	let contractSubmitting = $state(false);

	let expansionDialogOpen = $state(false);
	let expansionTitle = $state('');
	let expansionValue = $state('');
	let quickExpansionBusy = $state(false);
	let customExpansionBusy = $state(false);

	let updatingContractId = $state<number | null>(null);
	let draftContractStatuses = $state<Record<number, string>>({});

	const contractsFeedback = $derived(form?.scope === 'contracts' ? form : null);

	const newContractStatusItems: SelectItem[] = [
		{ value: 'active', label: 'Aktif' },
		{ value: 'renewed', label: 'Diperpanjang' },
		{ value: 'expired', label: 'Berakhir' }
	];

	const statusActionItems: SelectItem[] = [
		{ value: 'active', label: 'Aktif' },
		{ value: 'renewal_created', label: 'Renewal Dibuat' },
		{ value: 'renewed', label: 'Diperpanjang' },
		{ value: 'expired', label: 'Berakhir' }
	];

	function expiryBadge(c: ContractRow): {
		label: string;
		tone: 'red' | 'yellow' | 'green' | 'neutral';
	} {
		if (c.status === 'expired') return { label: 'Berakhir', tone: 'neutral' };
		if (c.daysUntilExpiry < 0) {
			return { label: `Lewat ${Math.abs(c.daysUntilExpiry)} hari`, tone: 'red' };
		}
		if (c.daysUntilExpiry === 0) {
			return { label: 'Berakhir hari ini', tone: 'red' };
		}
		if (c.daysUntilExpiry <= renewalWindowDays) {
			return { label: `H-${c.daysUntilExpiry} hari`, tone: 'yellow' };
		}
		return { label: `${c.daysUntilExpiry} hari tersisa`, tone: 'green' };
	}

	function resetContractForm() {
		contractTitle = '';
		contractValue = '';
		contractStart = new Date().toISOString().slice(0, 10);
		contractEnd = new Date(Date.now() + 180 * 86_400_000).toISOString().slice(0, 10);
		contractStatus = 'active';
	}
</script>

<div class="space-y-5">
	{#if contractsFeedback?.message}
		<div
			role={contractsFeedback.ok ? 'status' : 'alert'}
			class={[
				'flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm',
				contractsFeedback.ok
					? 'border-emerald-200 bg-emerald-50 text-emerald-900'
					: 'border-rose-200 bg-rose-50 text-rose-800'
			].join(' ')}
		>
			<div class="flex items-start gap-2.5">
				{#if contractsFeedback.ok}
					<CheckCircleIcon
						class="mt-0.5 size-4 shrink-0 text-emerald-600"
						weight="fill"
						aria-hidden="true"
					/>
				{:else}
					<WarningCircleIcon
						class="mt-0.5 size-4 shrink-0 text-rose-600"
						weight="fill"
						aria-hidden="true"
					/>
				{/if}
				<span class="font-medium">{contractsFeedback.message}</span>
			</div>

			{#if contractsFeedback.expansionDealId}
				<a
					href={pipelineHref}
					class="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
				>
					<span>Lihat di Pipeline</span>
					<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
				</a>
			{/if}
		</div>
	{/if}

	<!-- Closed-Loop Expansion CTA Card -->
	<Card
		class="overflow-hidden border-blue-200/80 bg-linear-to-r from-brand-slate via-slate-900 to-brand-ink p-5 text-white"
	>
		<div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
			<div class="space-y-1.5">
				<div class="flex items-center gap-2 text-brand-teal">
					<TrendUpIcon class="size-5" weight="bold" aria-hidden="true" />
					<span class="text-xs font-bold tracking-[0.1em] uppercase">Closed-Loop Expansion</span>
				</div>
				<h2 class="text-xl font-extrabold tracking-tight">
					Dorong Perpanjangan atau Upsell {organizationName}
				</h2>
				<p class="max-w-2xl text-sm text-slate-300">
					Sistem otomatis membuat deal perpanjangan pada H-{renewalWindowDays} sebelum kontrak berakhir.
					Anda juga dapat memicu deal ekspansi ke pipeline kapan saja dengan satu klik.
				</p>
			</div>

			{#if canEdit}
				<div class="flex shrink-0 flex-wrap items-center gap-2.5">
					<form
						method="post"
						action="?/createExpansion"
						use:enhance={() => {
							quickExpansionBusy = true;
							return async ({ update }) => {
								await update();
								quickExpansionBusy = false;
							};
						}}
					>
						<Button type="submit" variant="primaryTeal" disabled={quickExpansionBusy}>
							<RocketLaunchIcon class="size-4" weight="bold" aria-hidden="true" />
							<span>{quickExpansionBusy ? 'Membuat Deal...' : 'Buat Deal Ekspansi'}</span>
						</Button>
					</form>
					<Button
						type="button"
						variant="surface"
						size="md"
						onclick={() => {
							expansionTitle = `Ekspansi / Upsell - ${organizationName}`;
							expansionValue = '';
							expansionDialogOpen = true;
						}}
					>
						<span>Kustomisasi...</span>
					</Button>
				</div>
			{/if}
		</div>
	</Card>

	<!-- Contracts List -->
	<Card class="p-5">
		<div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
			<div>
				<h3 class="text-lg font-extrabold text-brand-slate">Daftar Kontrak</h3>
				<p class="text-xs text-slate-500">
					Pantau nilai kontrak, masa berlaku, dan status perpanjangan otomatis H-{renewalWindowDays}.
				</p>
			</div>

			{#if canEdit}
				<Button type="button" variant="blue" size="sm" onclick={() => (contractDialogOpen = true)}>
					<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
					<span>Tambah Kontrak</span>
				</Button>
			{/if}
		</div>

		{#if contracts.length === 0}
			<div class="mt-4">
				<EmptyState
					title="Belum ada kontrak tercatat"
					description="Kontrak dibuat otomatis saat Handoff Brief disetujui, atau dapat ditambahkan secara manual."
				>
					{#snippet icon()}
						<FileTextIcon class="size-6" aria-hidden="true" />
					{/snippet}
				</EmptyState>
			</div>
		{:else}
			<div class="mt-4 space-y-3">
				{#each contracts as c (c.id)}
					{@const expiry = expiryBadge(c)}
					<div class="rounded-xl border border-slate-200/80 bg-brand-surface/50 p-4">
						<div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
							<div class="min-w-0 space-y-2">
								<div class="flex flex-wrap items-center gap-2">
									<h4 class="text-base font-extrabold text-brand-slate">{c.title}</h4>
									<Badge tone={contractStatusTones[c.status]} dot>
										{contractStatusLabels[c.status]}
									</Badge>
									<Badge tone={expiry.tone}>{expiry.label}</Badge>
								</div>

								<div class="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-600">
									<span class="font-bold text-brand-slate tabular-nums">
										{formatIdr(c.valueIdr)}
									</span>
									<span class="inline-flex items-center gap-1.5 tabular-nums">
										<CalendarBlankIcon class="size-4 text-slate-400" aria-hidden="true" />
										{formatDateId(c.startDate)} – {formatDateId(c.endDate)}
									</span>
									{#if c.status === 'renewal_created' || c.renewalDealId}
										<a
											href={pipelineHref}
											class="inline-flex items-center gap-1 text-xs font-semibold text-brand-indigo hover:underline"
										>
											<span>Buka Deal Renewal di Pipeline</span>
											<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
										</a>
									{/if}
								</div>
							</div>

							{#if canEdit}
								<form
									method="post"
									action="?/updateContractStatus"
									class="flex shrink-0 items-center gap-2"
									use:enhance={() => {
										updatingContractId = c.id;
										return async ({ result, update }) => {
											await update({ reset: false });
											updatingContractId = null;
											if (result.type === 'success') {
												delete draftContractStatuses[c.id];
											}
										};
									}}
								>
									<input type="hidden" name="contractId" value={c.id} />
									<Label for="contract-status-{c.id}" class="sr-only">
										Ubah status kontrak {c.title}
									</Label>
									<div class="w-44">
										<Select
											id="contract-status-{c.id}"
											name="status"
											items={statusActionItems}
											value={draftContractStatuses[c.id] ?? c.status}
											onValueChange={(v) => (draftContractStatuses[c.id] = v)}
											class="min-h-9 text-xs"
										/>
									</div>
									<Button
										type="submit"
										variant="outline"
										size="sm"
										disabled={updatingContractId === c.id}
										class="min-h-9 px-3 text-xs"
									>
										{updatingContractId === c.id ? '...' : 'Simpan'}
									</Button>
								</form>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</Card>
</div>

<!-- Dialog: Create Contract -->
<Dialog
	bind:open={contractDialogOpen}
	title="Tambah Kontrak Baru"
	description="Kontrak aktif dengan masa berakhir ≤ H-{renewalWindowDays} akan memicu deal perpanjangan otomatis."
>
	<form
		id="create-contract-form"
		method="post"
		action="?/createContract"
		class="space-y-4"
		use:enhance={() => {
			contractSubmitting = true;
			return async ({ result, update }) => {
				await update({ reset: result.type === 'success' });
				contractSubmitting = false;
				if (result.type === 'success') {
					resetContractForm();
					contractDialogOpen = false;
				}
			};
		}}
	>
		<div class="space-y-1.5">
			<Label for="contract-title">Judul Kontrak</Label>
			<Input
				id="contract-title"
				name="title"
				bind:value={contractTitle}
				placeholder="Contoh: Kontrak Retainer Tahunan 2027"
				maxlength={200}
				required
			/>
		</div>

		<div class="space-y-1.5">
			<Label for="contract-value">Nilai Kontrak (Rp)</Label>
			<Input
				id="contract-value"
				name="valueIdr"
				type="number"
				min="0"
				step="1"
				bind:value={contractValue}
				placeholder="120000000"
				required
			/>
			<p class="text-xs text-slate-500">Masukkan angka bulat penuh dalam Rupiah.</p>
		</div>

		<div class="grid gap-4 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="contract-start">Tanggal Mulai</Label>
				<Input
					id="contract-start"
					name="startDate"
					type="date"
					bind:value={contractStart}
					required
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="contract-end">Tanggal Berakhir</Label>
				<Input id="contract-end" name="endDate" type="date" bind:value={contractEnd} required />
			</div>
		</div>

		<div class="space-y-1.5">
			<Label for="contract-status">Status Awal</Label>
			<Select
				id="contract-status"
				name="status"
				items={newContractStatusItems}
				bind:value={contractStatus}
				required
			/>
		</div>
	</form>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (contractDialogOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="create-contract-form"
			variant="blue"
			size="sm"
			disabled={contractSubmitting}
		>
			{contractSubmitting ? 'Menyimpan...' : 'Simpan Kontrak'}
		</Button>
	{/snippet}
</Dialog>

<!-- Dialog: Custom Expansion Deal -->
<Dialog
	bind:open={expansionDialogOpen}
	title="Buat Deal Ekspansi Kustom"
	description="Deal akan otomatis ditautkan ke akun ini dan menyalin daftar stakeholder dari deal awal."
>
	<form
		id="custom-expansion-form"
		method="post"
		action="?/createExpansion"
		class="space-y-4"
		use:enhance={() => {
			customExpansionBusy = true;
			return async ({ result, update }) => {
				await update({ reset: result.type === 'success' });
				customExpansionBusy = false;
				if (result.type === 'success') {
					expansionDialogOpen = false;
				}
			};
		}}
	>
		<div class="space-y-1.5">
			<Label for="exp-title">Judul Deal Ekspansi (Opsional)</Label>
			<Input
				id="exp-title"
				name="title"
				bind:value={expansionTitle}
				maxlength={200}
				placeholder="Perpanjangan / Ekspansi - {organizationName}"
			/>
		</div>

		<div class="space-y-1.5">
			<Label for="exp-value">Estimasi Nilai (Rp, Opsional)</Label>
			<Input
				id="exp-value"
				name="valueIdr"
				type="number"
				min="0"
				step="1"
				bind:value={expansionValue}
				placeholder="Kosongkan untuk memakai nilai kontrak terakhir"
			/>
		</div>
	</form>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (expansionDialogOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="custom-expansion-form"
			variant="primaryTeal"
			size="sm"
			disabled={customExpansionBusy}
		>
			<RocketLaunchIcon class="size-4" weight="bold" aria-hidden="true" />
			<span>{customExpansionBusy ? 'Membuat...' : 'Buat Deal di Pipeline'}</span>
		</Button>
	{/snippet}
</Dialog>
