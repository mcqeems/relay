<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowRightIcon,
		CircleNotchIcon,
		LockIcon,
		TrashIcon,
		WarningCircleIcon
	} from 'phosphor-svelte';
	import Badge, { type BadgeTone } from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Checkbox from '#lib/components/ui/Checkbox.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { formatDateId, formatIdr } from '#lib/format.ts';
	import type {
		HandoffStatus,
		OrganizationRow,
		PipelineDealRow,
		PipelineStageRow,
		PipelineUserRow,
		ServicePackageRow
	} from './types.ts';

	const handoffMeta: Record<HandoffStatus, { label: string; tone: BadgeTone }> = {
		draft: { label: 'Draf Handoff', tone: 'yellow' },
		submitted: { label: 'Menunggu Review AM', tone: 'blue' },
		clarification_requested: { label: 'Perlu Klarifikasi', tone: 'red' },
		approved: { label: 'Handoff Disetujui', tone: 'green' }
	};

	let {
		open = $bindable(false),
		mode = 'create',
		deal = null,
		canEdit = false,
		currentUserId,
		stages,
		packages,
		orgs,
		users,
		lockedOrganization = null,
		onSaved
	}: {
		open?: boolean;
		mode: 'create' | 'edit';
		deal?: PipelineDealRow | null;
		canEdit: boolean;
		currentUserId: string;
		stages: PipelineStageRow[];
		packages: ServicePackageRow[];
		orgs: OrganizationRow[];
		users: PipelineUserRow[];
		lockedOrganization?: { id: number; name: string } | null;
		onSaved?: () => void;
	} = $props();

	let title = $state('');
	let organizationId = $state('');
	let packageId = $state('none');
	let stageId = $state('');
	let ownerId = $state('');
	let valueIdr = $state('0');
	let probability = $state('20');
	let expectedCloseDate = $state('');
	let isExpansion = $state(false);
	let submitting = $state(false);
	let deleting = $state(false);
	let confirmDelete = $state(false);
	let localError = $state<string | null>(null);

	const isLocked = $derived(mode === 'edit' && Boolean(deal?.isLocked));
	const isReadOnly = $derived(!canEdit || isLocked);
	const canDelete = $derived(
		mode === 'edit' && canEdit && Boolean(deal) && !deal?.isLocked && !deal?.hasClientAccount
	);

	const creatableStages = $derived(stages.filter((s) => !s.requiresQuote && !s.isClosedWon));

	const orgItems = $derived<SelectItem[]>(
		orgs.map((org) => ({ value: String(org.id), label: org.name }))
	);

	const packageItems = $derived<SelectItem[]>([
		{ value: 'none', label: 'Tanpa paket layanan' },
		...packages.map((pkg) => ({ value: String(pkg.id), label: pkg.name }))
	]);

	const stageItems = $derived<SelectItem[]>(
		creatableStages.map((stage) => ({
			value: String(stage.id),
			label: `${stage.name} (${stage.defaultProbability}%)`
		}))
	);

	const ownerItems = $derived<SelectItem[]>([
		{ value: 'none', label: 'Belum ditentukan' },
		...users.map((u) => ({ value: u.id, label: u.name }))
	]);

	const parsedValuePreview = $derived.by(() => {
		const trimmed = valueIdr.trim();
		if (!/^\d+$/.test(trimmed)) return null;
		const num = Number(trimmed);
		return Number.isSafeInteger(num) ? formatIdr(num) : null;
	});

	$effect(() => {
		if (!open) return;
		localError = null;
		confirmDelete = false;
		deleting = false;

		if (mode === 'edit' && deal) {
			title = deal.title;
			organizationId = String(deal.organizationId);
			packageId = deal.packageId !== null ? String(deal.packageId) : 'none';
			stageId = String(deal.stageId);
			ownerId = deal.ownerId ?? 'none';
			valueIdr = String(deal.valueIdr);
			probability = String(deal.probability);
			expectedCloseDate = deal.expectedCloseDate ?? '';
			isExpansion = deal.isExpansion;
		} else {
			const defaultStage =
				creatableStages.find((s) => !s.isClosedLost) ?? creatableStages[0] ?? stages[0];
			title = '';
			organizationId = lockedOrganization
				? String(lockedOrganization.id)
				: orgs[0]
					? String(orgs[0].id)
					: '';
			packageId = packages[0] ? String(packages[0].id) : 'none';
			stageId = defaultStage ? String(defaultStage.id) : '';
			ownerId = currentUserId;
			valueIdr = '0';
			probability = defaultStage ? String(defaultStage.defaultProbability) : '20';
			expectedCloseDate = '';
			isExpansion = false;
		}
	});

	function handleStageChange(nextId: string) {
		const found = stages.find((s) => String(s.id) === nextId);
		if (found) {
			probability = String(found.isClosedLost ? 0 : found.defaultProbability);
		}
	}
</script>

<Dialog
	bind:open
	title={mode === 'create' ? 'Tambah Deal Baru' : isReadOnly ? 'Detail Deal' : 'Ubah Deal'}
	description={mode === 'create'
		? 'Catat peluang baru di tahap awal pipeline sebelum mengirim penawaran.'
		: isLocked
			? 'Deal ini telah Closed-Won dan dikunci untuk menjaga integritas nilai kontrak dan handoff.'
			: 'Perbarui informasi finansial, paket layanan, dan estimasi closing deal.'}
	maxWidth="lg"
>
	{#if isLocked && deal}
		{@const handoff = deal.handoffStatus ? handoffMeta[deal.handoffStatus] : null}
		<div
			role="status"
			class="mb-4 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-sm text-emerald-900"
		>
			<div class="flex items-start gap-2.5">
				<LockIcon
					class="mt-0.5 size-4 shrink-0 text-emerald-700"
					weight="fill"
					aria-hidden="true"
				/>
				<div class="space-y-1">
					<p class="font-semibold">Terkunci pada {formatDateId(deal.closedWonAt)}</p>
					<p class="text-xs leading-relaxed text-emerald-800/90">
						Judul, nilai rupiah, paket layanan, dan tahap pipeline tidak dapat diubah setelah
						Closed-Won.
					</p>
				</div>
			</div>
			<div class="flex flex-wrap items-center gap-2 pl-6">
				{#if handoff}
					<a
						href="/app/handoff"
						class="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-emerald-300/80 bg-white px-2.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100/60"
					>
						<Badge tone={handoff.tone} dot>{handoff.label}</Badge>
						<span>Buka Handoff Gate</span>
						<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
					</a>
				{/if}
				{#if deal.clientAccountId}
					<a
						href={`/app/accounts/${deal.clientAccountId}`}
						class="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
					>
						<span>Detail Akun Klien</span>
						<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
					</a>
				{/if}
			</div>
		</div>
	{:else if !canEdit}
		<div
			role="status"
			class="mb-4 flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/80 px-3.5 py-3 text-sm text-blue-900"
		>
			<WarningCircleIcon
				class="mt-0.5 size-4 shrink-0 text-brand-blue"
				weight="fill"
				aria-hidden="true"
			/>
			<span>Mode hanya-baca untuk peran Account Manager.</span>
		</div>
	{/if}

	{#if localError}
		<div
			role="alert"
			class="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
		>
			<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
			<span>{localError}</span>
		</div>
	{/if}

	{#if mode === 'create' && !lockedOrganization && orgs.length === 0}
		<div class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
			Belum ada organisasi terdaftar. Tambahkan organisasi terlebih dahulu sebelum membuat deal.
		</div>
	{:else}
		<form
			id="deal-form"
			method="post"
			action={mode === 'create' ? '?/createDeal' : '?/updateDeal'}
			class="space-y-4"
			use:enhance={() => {
				submitting = true;
				localError = null;
				return async ({ result, update }) => {
					await update({ reset: false });
					submitting = false;
					if (result.type === 'success') {
						open = false;
						onSaved?.();
					} else if (result.type === 'failure') {
						const data = result.data as { message?: string } | undefined;
						localError = data?.message ?? 'Gagal menyimpan data deal.';
					}
				};
			}}
		>
			{#if mode === 'edit' && deal}
				<input type="hidden" name="dealId" value={deal.id} />
			{/if}

			<div class="space-y-1.5">
				<Label for="deal-title">Judul Deal</Label>
				<Input
					id="deal-title"
					name="title"
					bind:value={title}
					placeholder="Contoh: Retainer Growth Q1 — PT Nusantara"
					maxlength={200}
					required
					disabled={isReadOnly}
				/>
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					{#if lockedOrganization}
						<span class="block text-sm font-semibold text-brand-slate">Organisasi</span>
						<input type="hidden" name="organizationId" value={lockedOrganization.id} />
						<div
							class="flex min-h-12 items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-brand-slate"
						>
							<span class="truncate">{lockedOrganization.name}</span>
						</div>
					{:else}
						<Label for="deal-org">Organisasi</Label>
						<Select
							id="deal-org"
							name="organizationId"
							items={orgItems}
							bind:value={organizationId}
							placeholder="Pilih organisasi"
							required
							disabled={isReadOnly}
						/>
					{/if}
				</div>

				<div class="space-y-1.5">
					<Label for="deal-package">Paket Layanan</Label>
					<Select
						id="deal-package"
						name="packageId"
						items={packageItems}
						bind:value={packageId}
						placeholder="Pilih paket"
						disabled={isReadOnly}
					/>
				</div>
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="deal-value">Nilai Deal (IDR)</Label>
					<Input
						id="deal-value"
						name="valueIdr"
						type="text"
						inputmode="numeric"
						pattern="\d+"
						bind:value={valueIdr}
						placeholder="150000000"
						required
						disabled={isReadOnly}
					/>
					{#if parsedValuePreview}
						<p class="text-xs font-medium text-slate-500">{parsedValuePreview}</p>
					{/if}
				</div>

				<div class="space-y-1.5">
					<Label for="deal-probability">Probabilitas (%)</Label>
					<Input
						id="deal-probability"
						name="probability"
						type="number"
						min={0}
						max={100}
						step={1}
						bind:value={probability}
						required
						disabled={isReadOnly}
					/>
				</div>
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				{#if mode === 'create'}
					<div class="space-y-1.5">
						<Label for="deal-stage">Tahap Awal</Label>
						<Select
							id="deal-stage"
							name="stageId"
							items={stageItems}
							bind:value={stageId}
							onValueChange={handleStageChange}
							placeholder="Pilih tahap awal"
							required
							disabled={isReadOnly || stageItems.length === 0}
						/>
						<p class="text-xs text-slate-500">
							Tahap wajib penawaran dan Closed-Won diakses lewat kontrol Pindah Tahap.
						</p>
					</div>
				{:else if deal}
					<div class="space-y-1.5">
						<span class="block text-sm font-semibold text-brand-slate">Tahap Saat Ini</span>
						<div
							class="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5"
						>
							<Badge tone={deal.isLocked ? 'green' : 'blue'} dot>{deal.stageName}</Badge>
							{#if deal.hasClientAccount}
								<Badge tone="teal">Akun Klien Aktif</Badge>
							{/if}
						</div>
					</div>
				{/if}

				<div class="space-y-1.5">
					<Label for="deal-owner">Pemilik Deal</Label>
					<Select
						id="deal-owner"
						name="ownerId"
						items={ownerItems}
						bind:value={ownerId}
						placeholder="Pilih pemilik"
						disabled={isReadOnly}
					/>
				</div>
			</div>

			<div class="grid gap-4 sm:grid-cols-2 sm:items-end">
				<div class="space-y-1.5">
					<Label for="deal-close-date">Target Tanggal Closing</Label>
					<Input
						id="deal-close-date"
						name="expectedCloseDate"
						type="date"
						bind:value={expectedCloseDate}
						disabled={isReadOnly}
					/>
				</div>

				<div
					class="flex min-h-12 items-center rounded-xl border border-slate-200/80 bg-brand-surface/60 px-3.5"
				>
					<Checkbox
						id="deal-expansion"
						name="isExpansion"
						value="true"
						bind:checked={isExpansion}
						disabled={isReadOnly}
						label="Tandai sebagai deal Ekspansi / Perpanjangan"
					/>
				</div>
			</div>
		</form>

		{#if canDelete && deal}
			<div class="mt-5 rounded-xl border border-rose-200/80 bg-rose-50/50 p-4">
				{#if !confirmDelete}
					<div class="flex flex-wrap items-center justify-between gap-3">
						<div>
							<p class="text-sm font-semibold text-rose-900">Hapus Deal</p>
							<p class="text-xs text-rose-700/90">
								Tindakan ini menghapus deal beserta seluruh penawaran terkait secara permanen.
							</p>
						</div>
						<Button
							type="button"
							variant="outline"
							size="sm"
							class="border-rose-300 text-rose-700 hover:bg-rose-100"
							onclick={() => (confirmDelete = true)}
						>
							<TrashIcon class="size-4" aria-hidden="true" />
							<span>Hapus</span>
						</Button>
					</div>
				{:else}
					<form
						method="post"
						action="?/deleteDeal"
						class="flex flex-wrap items-center justify-between gap-3"
						use:enhance={() => {
							deleting = true;
							localError = null;
							return async ({ result, update }) => {
								await update({ reset: false });
								deleting = false;
								if (result.type === 'success') {
									open = false;
									onSaved?.();
								} else if (result.type === 'failure') {
									const data = result.data as { message?: string } | undefined;
									localError = data?.message ?? 'Gagal menghapus deal.';
								}
							};
						}}
					>
						<input type="hidden" name="dealId" value={deal.id} />
						<p class="text-sm font-semibold text-rose-900">
							Yakin ingin menghapus <strong>{deal.title}</strong>?
						</p>
						<div class="flex items-center gap-2">
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onclick={() => (confirmDelete = false)}
							>
								Batal
							</Button>
							<Button
								type="submit"
								size="sm"
								disabled={deleting}
								class="bg-rose-600 text-white hover:bg-rose-700"
							>
								{#if deleting}
									<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
								{:else}
									<TrashIcon class="size-4" aria-hidden="true" />
								{/if}
								<span>Konfirmasi Hapus</span>
							</Button>
						</div>
					</form>
				{/if}
			</div>
		{:else if mode === 'edit' && canEdit && deal?.hasClientAccount}
			<p class="mt-4 text-xs text-slate-500">
				Deal ini tidak dapat dihapus karena sudah terhubung dengan akun klien aktif.
			</p>
		{/if}
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (open = false)}>
			{isReadOnly ? 'Tutup' : 'Batal'}
		</Button>
		{#if !isReadOnly && !(mode === 'create' && !lockedOrganization && orgs.length === 0)}
			<Button type="submit" form="deal-form" variant="blue" size="sm" disabled={submitting}>
				{#if submitting}
					<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
					<span>Menyimpan...</span>
				{:else}
					<span>{mode === 'create' ? 'Simpan Deal' : 'Simpan Perubahan'}</span>
				{/if}
			</Button>
		{/if}
	{/snippet}
</Dialog>
