<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { ArrowRightIcon, LockIcon, TrashIcon, WarningCircleIcon } from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Checkbox from '#lib/components/ui/Checkbox.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { formatDateId, formatIdrInputPreview } from '#lib/shared/format.ts';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import { handoffStatusMeta } from '#lib/shared/labels.ts';
	import type {
		OrganizationOption,
		PipelineDealRow,
		PipelineStageRow,
		PipelineUserOption,
		ServicePackageOption
	} from './types.ts';

	let {
		open = $bindable(false),
		mode = 'create',
		deal = null,
		canEdit = false,
		currentUserId,
		stages,
		packages,
		organizations = [],
		users,
		lockedOrganization = null
	}: {
		open?: boolean;
		mode: 'create' | 'edit';
		deal?: PipelineDealRow | null;
		canEdit: boolean;
		currentUserId: string;
		stages: PipelineStageRow[];
		packages: ServicePackageOption[];
		organizations?: OrganizationOption[];
		users: PipelineUserOption[];
		lockedOrganization?: OrganizationOption | null;
	} = $props();

	const sessionKey = $derived(open ? `${mode}:${deal?.id ?? 'new'}` : null);
	const creatableStages = $derived(
		stages.filter((stage) => !stage.requiresQuote && !stage.isClosedWon)
	);
	const defaultStage = $derived(
		creatableStages.find((stage) => !stage.isClosedLost) ?? creatableStages[0] ?? stages[0] ?? null
	);

	let title = $derived(
		sessionKey === null ? '' : untrack(() => (mode === 'edit' && deal ? deal.title : ''))
	);
	let organizationId = $derived(
		sessionKey === null
			? ''
			: untrack(() => {
					if (mode === 'edit' && deal) return String(deal.organizationId);
					if (lockedOrganization) return String(lockedOrganization.id);
					return organizations[0] ? String(organizations[0].id) : '';
				})
	);
	let packageId = $derived(
		sessionKey === null
			? 'none'
			: untrack(() => {
					if (mode === 'edit' && deal) {
						return deal.packageId !== null ? String(deal.packageId) : 'none';
					}
					return packages[0] ? String(packages[0].id) : 'none';
				})
	);
	let stageId = $derived(
		sessionKey === null
			? ''
			: untrack(() => {
					if (mode === 'edit' && deal) return String(deal.stageId);
					return defaultStage ? String(defaultStage.id) : '';
				})
	);
	let ownerId = $derived(
		sessionKey === null
			? ''
			: untrack(() => (mode === 'edit' && deal ? (deal.ownerId ?? 'none') : currentUserId))
	);
	let valueIdr = $derived(
		sessionKey === null
			? '0'
			: untrack(() => (mode === 'edit' && deal ? String(deal.valueIdr) : '0'))
	);
	let probability = $derived(
		sessionKey === null
			? '20'
			: untrack(() => {
					if (mode === 'edit' && deal) return String(deal.probability);
					return defaultStage ? String(defaultStage.defaultProbability) : '20';
				})
	);
	let expectedCloseDate = $derived(
		sessionKey === null
			? ''
			: untrack(() => (mode === 'edit' && deal ? (deal.expectedCloseDate ?? '') : ''))
	);
	let isExpansion = $derived(
		sessionKey === null
			? false
			: untrack(() => (mode === 'edit' && deal ? deal.isExpansion : false))
	);
	let confirmDelete = $derived(sessionKey === null ? false : untrack(() => false));
	let submitting = $state(false);
	let deleting = $state(false);

	const isLocked = $derived(mode === 'edit' && Boolean(deal?.isLocked));
	const isReadOnly = $derived(!canEdit || isLocked);
	const hasClientAccount = $derived(
		deal?.clientAccountId !== null && deal?.clientAccountId !== undefined
	);
	const canDelete = $derived(
		mode === 'edit' && canEdit && Boolean(deal) && !deal?.isLocked && !hasClientAccount
	);
	const missingOrganizations = $derived(
		mode === 'create' && !lockedOrganization && organizations.length === 0
	);

	const organizationItems = $derived<SelectItem[]>(
		organizations.map((org) => ({ value: String(org.id), label: org.name }))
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
		...users.map((member) => ({ value: member.id, label: member.name }))
	]);

	const valuePreview = $derived(formatIdrInputPreview(valueIdr));

	function handleStageChange(nextId: string) {
		const found = stages.find((stage) => String(stage.id) === nextId);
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
		{@const handoff = deal.handoffStatus ? handoffStatusMeta[deal.handoffStatus] : null}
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

	{#if missingOrganizations}
		<div class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
			Belum ada organisasi terdaftar. Tambahkan organisasi terlebih dahulu sebelum membuat deal.
		</div>
	{:else}
		<form
			id="deal-form"
			method="post"
			action={mode === 'create' ? '?/createDeal' : '?/updateDeal'}
			class="space-y-4"
			use:enhance={enhanceWithToast({
				setPending: (pending) => (submitting = pending),
				errorFallback: 'Gagal menyimpan data deal.',
				action:
					mode === 'create' && !lockedOrganization
						? (data) =>
								typeof data.organizationId === 'number'
									? { label: 'Buka Pipeline', href: `/app/pipeline/${data.organizationId}` }
									: null
						: undefined,
				onSuccess: () => {
					open = false;
				}
			})}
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
							items={organizationItems}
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
					{#if valuePreview}
						<p class="text-xs font-medium text-slate-500">{valuePreview}</p>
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
							{#if hasClientAccount}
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
						use:enhance={enhanceWithToast({
							setPending: (pending) => (deleting = pending),
							errorFallback: 'Gagal menghapus deal.',
							onSuccess: () => {
								open = false;
							}
						})}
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
							<Button type="submit" variant="danger" size="sm" loading={deleting}>
								{#if !deleting}
									<TrashIcon class="size-4" aria-hidden="true" />
								{/if}
								<span>Konfirmasi Hapus</span>
							</Button>
						</div>
					</form>
				{/if}
			</div>
		{:else if mode === 'edit' && canEdit && hasClientAccount}
			<p class="mt-4 text-xs text-slate-500">
				Deal ini tidak dapat dihapus karena sudah terhubung dengan akun klien aktif.
			</p>
		{/if}
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (open = false)}>
			{isReadOnly ? 'Tutup' : 'Batal'}
		</Button>
		{#if !isReadOnly && !missingOrganizations}
			<Button type="submit" form="deal-form" variant="blue" size="sm" loading={submitting}>
				{submitting ? 'Menyimpan…' : mode === 'create' ? 'Simpan Deal' : 'Simpan Perubahan'}
			</Button>
		{/if}
	{/snippet}
</Dialog>
