<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowRightIcon,
		CircleNotchIcon,
		EnvelopeSimpleIcon,
		PlusIcon,
		SparkleIcon,
		UserPlusIcon,
		WarningCircleIcon
	} from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge, { type BadgeTone } from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Checkbox from '#lib/components/ui/Checkbox.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { formatDateId, formatIdr } from '#lib/format.ts';
	import type {
		LeadRow,
		LeadStatus,
		OrganizationRow,
		PipelineUserRow,
		ServicePackageRow
	} from './types.ts';

	const leadStatusMeta: Record<LeadStatus, { label: string; tone: BadgeTone }> = {
		new: { label: 'Baru', tone: 'blue' },
		qualified: { label: 'Terkualifikasi', tone: 'teal' },
		converted: { label: 'Terkonversi', tone: 'green' },
		disqualified: { label: 'Didiskualifikasi', tone: 'neutral' }
	};

	const editableLeadStatusItems: SelectItem[] = [
		{ value: 'new', label: 'Baru' },
		{ value: 'qualified', label: 'Terkualifikasi' },
		{ value: 'disqualified', label: 'Didiskualifikasi' }
	];

	const filterOptions: Array<{ value: 'all' | LeadStatus; label: string }> = [
		{ value: 'all', label: 'Semua' },
		{ value: 'new', label: 'Baru' },
		{ value: 'qualified', label: 'Terkualifikasi' },
		{ value: 'converted', label: 'Terkonversi' },
		{ value: 'disqualified', label: 'Didiskualifikasi' }
	];

	let {
		leads,
		orgs,
		users,
		packages,
		currentUserId,
		canEdit
	}: {
		leads: LeadRow[];
		orgs: OrganizationRow[];
		users: PipelineUserRow[];
		packages: ServicePackageRow[];
		currentUserId: string;
		canEdit: boolean;
	} = $props();

	let statusFilter = $state<'all' | LeadStatus>('all');
	let busyLeadId = $state<number | null>(null);

	// Create Lead dialog state
	let createOpen = $state(false);
	let companyName = $state('');
	let contactName = $state('');
	let contactEmail = $state('');
	let source = $state('');
	let organizationId = $state('none');
	let ownerId = $state('');
	let notes = $state('');
	let creating = $state(false);
	let createError = $state<string | null>(null);

	// Convert Lead dialog state
	let convertOpen = $state(false);
	let convertingLead = $state<LeadRow | null>(null);
	let createDeal = $state(true);
	let dealTitle = $state('');
	let valueIdr = $state('0');
	let packageId = $state('none');
	let converting = $state(false);
	let convertError = $state<string | null>(null);

	const filteredLeads = $derived(
		statusFilter === 'all' ? leads : leads.filter((l) => l.status === statusFilter)
	);

	const orgItems = $derived<SelectItem[]>([
		{ value: 'none', label: 'Belum tertaut ke organisasi' },
		...orgs.map((o) => ({ value: String(o.id), label: o.name }))
	]);

	const ownerItems = $derived<SelectItem[]>(users.map((u) => ({ value: u.id, label: u.name })));

	const packageItems = $derived<SelectItem[]>([
		{ value: 'none', label: 'Tanpa paket layanan' },
		...packages.map((p) => ({ value: String(p.id), label: p.name }))
	]);

	const convertValuePreview = $derived.by(() => {
		const trimmed = valueIdr.trim();
		if (!/^\d+$/.test(trimmed)) return null;
		const num = Number(trimmed);
		return Number.isSafeInteger(num) ? formatIdr(num) : null;
	});

	function openCreateDialog() {
		createError = null;
		companyName = '';
		contactName = '';
		contactEmail = '';
		source = '';
		organizationId = 'none';
		ownerId = currentUserId;
		notes = '';
		createOpen = true;
	}

	function openConvertDialog(lead: LeadRow) {
		convertingLead = lead;
		convertError = null;
		createDeal = true;
		dealTitle = `Deal — ${lead.companyName}`.slice(0, 200);
		valueIdr = '0';
		packageId = packages[0] ? String(packages[0].id) : 'none';
		convertOpen = true;
	}
</script>

<div class="space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div
			class="flex flex-wrap items-center gap-1.5"
			role="group"
			aria-label="Filter status prospek"
		>
			{#each filterOptions as opt (opt.value)}
				{@const count =
					opt.value === 'all' ? leads.length : leads.filter((l) => l.status === opt.value).length}
				<button
					type="button"
					onclick={() => (statusFilter = opt.value)}
					class={[
						'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
						statusFilter === opt.value
							? 'border-brand-blue bg-brand-blue text-white'
							: 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-brand-slate'
					].join(' ')}
				>
					<span>{opt.label}</span>
					<span
						class={[
							'rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold tabular-nums',
							statusFilter === opt.value ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
						].join(' ')}
					>
						{count}
					</span>
				</button>
			{/each}
		</div>

		{#if canEdit}
			<Button type="button" variant="blue" size="sm" onclick={openCreateDialog}>
				<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
				<span>Tambah Prospek</span>
			</Button>
		{/if}
	</div>

	{#if filteredLeads.length === 0}
		<EmptyState
			title={statusFilter === 'all' ? 'Belum ada prospek' : 'Tidak ada prospek pada filter ini'}
			description={statusFilter === 'all'
				? 'Mulai catat prospek baru untuk dikonversi menjadi organisasi, kontak, dan deal terbuka.'
				: 'Coba pilih filter status lain atau tambahkan prospek baru.'}
		>
			{#snippet icon()}
				<UserPlusIcon class="size-5" aria-hidden="true" />
			{/snippet}
			{#snippet action()}
				{#if canEdit && statusFilter === 'all'}
					<Button type="button" variant="blue" size="sm" onclick={openCreateDialog}>
						<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
						<span>Tambah Prospek</span>
					</Button>
				{/if}
			{/snippet}
		</EmptyState>
	{:else}
		<Card class="overflow-hidden shadow-sm">
			<div class="overflow-x-auto">
				<table class="w-full border-collapse text-left text-sm">
					<thead>
						<tr
							class="border-b border-slate-200/80 bg-brand-surface/80 text-xs font-semibold tracking-wide text-slate-500 uppercase"
						>
							<th class="px-4 py-3">Perusahaan &amp; Kontak</th>
							<th class="px-3 py-3">Sumber</th>
							<th class="hidden px-3 py-3 lg:table-cell">Pemilik</th>
							<th class="px-3 py-3">Status</th>
							<th class="hidden px-3 py-3 xl:table-cell">Dibuat</th>
							<th class="px-4 py-3 text-right">Aksi</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-100">
						{#each filteredLeads as item (item.id)}
							{@const meta = leadStatusMeta[item.status]}
							<tr class="transition-colors hover:bg-slate-50/70">
								<td class="px-4 py-3.5 align-top">
									<div class="font-bold text-brand-slate">{item.companyName}</div>
									<div class="mt-0.5 text-xs font-medium text-slate-700">{item.contactName}</div>
									{#if item.contactEmail}
										<div class="mt-1 flex items-center gap-1 text-xs text-slate-500">
											<EnvelopeSimpleIcon class="size-3.5 shrink-0" aria-hidden="true" />
											<span class="truncate">{item.contactEmail}</span>
										</div>
									{/if}
									{#if item.notes}
										<p class="mt-1 line-clamp-1 max-w-xs text-xs text-slate-500">
											{item.notes}
										</p>
									{/if}
								</td>
								<td class="px-3 py-3.5 align-top text-xs whitespace-nowrap text-slate-600">
									{item.source ?? '-'}
								</td>
								<td class="hidden px-3 py-3.5 align-top lg:table-cell">
									{#if item.ownerName}
										<div class="flex items-center gap-2">
											<Avatar name={item.ownerName} size="sm" class="size-6 text-[10px]" />
											<span class="max-w-28 truncate text-xs font-medium text-slate-700">
												{item.ownerName}
											</span>
										</div>
									{:else}
										<span class="text-xs text-slate-400">-</span>
									{/if}
								</td>
								<td class="px-3 py-3.5 align-top">
									{#if canEdit && item.status !== 'converted'}
										<form
											method="post"
											action="?/updateLeadStatus"
											class="inline-flex items-center"
											use:enhance={() => {
												busyLeadId = item.id;
												return async ({ update }) => {
													await update({ reset: false });
													busyLeadId = null;
												};
											}}
										>
											<input type="hidden" name="leadId" value={item.id} />
											<input type="hidden" name="status" value={item.status} />
											<div class="w-36">
												<Select
													items={editableLeadStatusItems}
													value={item.status}
													disabled={busyLeadId === item.id}
													onValueChange={(nextStatus) => {
														if (nextStatus === item.status) return;
														const formEl = document.getElementById(
															`lead-status-submit-${item.id}`
														) as HTMLButtonElement | null;
														const hiddenInput = formEl?.form?.elements.namedItem(
															'status'
														) as HTMLInputElement | null;
														if (hiddenInput) {
															hiddenInput.value = nextStatus;
															formEl?.form?.requestSubmit();
														}
													}}
													class="min-h-9 rounded-lg px-2.5 text-xs"
												/>
											</div>
											<button
												id={`lead-status-submit-${item.id}`}
												type="submit"
												class="sr-only"
												tabindex="-1"
											>
												Simpan status
											</button>
										</form>
									{:else}
										<Badge tone={meta.tone} dot>{meta.label}</Badge>
									{/if}
								</td>
								<td
									class="hidden px-3 py-3.5 align-top text-xs whitespace-nowrap text-slate-500 xl:table-cell"
								>
									{formatDateId(item.createdAt)}
								</td>
								<td class="px-4 py-3.5 text-right align-top">
									{#if canEdit && item.status !== 'converted' && item.status !== 'disqualified'}
										<Button
											type="button"
											variant="teal"
											size="sm"
											class="min-h-9 px-3 text-xs whitespace-nowrap"
											onclick={() => openConvertDialog(item)}
										>
											<SparkleIcon class="size-3.5" weight="fill" aria-hidden="true" />
											<span>Konversi</span>
										</Button>
									{:else if item.status === 'converted'}
										{#if item.organizationId}
											<a
												href={`/app/pipeline/${item.organizationId}`}
												class="inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap text-emerald-700 hover:text-emerald-800 hover:underline"
											>
												<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
												<span>{item.organizationName ?? 'Buka Organisasi'}</span>
											</a>
										{:else}
											<span class="text-xs font-medium text-emerald-700">Sudah dikonversi</span>
										{/if}
									{:else if item.status === 'disqualified'}
										<span class="text-xs text-slate-400">Nonaktif</span>
									{:else}
										<span class="text-xs text-slate-400">Hanya-baca</span>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</Card>
	{/if}
</div>

<Dialog
	bind:open={createOpen}
	title="Tambah Prospek Baru"
	description="Catat calon klien potensial sebelum dikualifikasi atau dikonversi menjadi deal."
	maxWidth="md"
>
	{#if createError}
		<div
			role="alert"
			class="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
		>
			<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
			<span>{createError}</span>
		</div>
	{/if}

	<form
		id="create-lead-form"
		method="post"
		action="?/createLead"
		class="space-y-4"
		use:enhance={() => {
			creating = true;
			createError = null;
			return async ({ result, update }) => {
				await update({ reset: false });
				creating = false;
				if (result.type === 'success') {
					createOpen = false;
				} else if (result.type === 'failure') {
					const data = result.data as { message?: string } | undefined;
					createError = data?.message ?? 'Gagal menambahkan prospek.';
				}
			};
		}}
	>
		<div class="space-y-1.5">
			<Label for="lead-company">Nama Perusahaan</Label>
			<Input
				id="lead-company"
				name="companyName"
				bind:value={companyName}
				placeholder="PT Maju Bersama"
				maxlength={200}
				required
			/>
		</div>

		<div class="grid gap-4 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="lead-contact">Nama Kontak</Label>
				<Input
					id="lead-contact"
					name="contactName"
					bind:value={contactName}
					placeholder="Budi Santoso"
					maxlength={160}
					required
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="lead-email">Email Kontak</Label>
				<Input
					id="lead-email"
					name="contactEmail"
					type="email"
					bind:value={contactEmail}
					placeholder="budi@perusahaan.co.id"
					maxlength={255}
				/>
			</div>
		</div>

		<div class="grid gap-4 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="lead-source">Sumber Prospek</Label>
				<Input
					id="lead-source"
					name="source"
					bind:value={source}
					placeholder="Referral, LinkedIn, Webinar..."
					maxlength={100}
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="lead-owner">Pemilik</Label>
				<Select id="lead-owner" name="ownerId" items={ownerItems} bind:value={ownerId} />
			</div>
		</div>

		<div class="space-y-1.5">
			<Label for="lead-org">Tautkan Organisasi (Opsional)</Label>
			<Select id="lead-org" name="organizationId" items={orgItems} bind:value={organizationId} />
		</div>

		<div class="space-y-1.5">
			<Label for="lead-notes">Catatan</Label>
			<Textarea
				id="lead-notes"
				name="notes"
				bind:value={notes}
				rows={3}
				placeholder="Kebutuhan awal, estimasi timeline, atau konteks pertemuan..."
				maxlength={2000}
			/>
		</div>
	</form>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (createOpen = false)}>
			Batal
		</Button>
		<Button type="submit" form="create-lead-form" variant="blue" size="sm" disabled={creating}>
			{#if creating}
				<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
				<span>Menyimpan...</span>
			{:else}
				<span>Simpan Prospek</span>
			{/if}
		</Button>
	{/snippet}
</Dialog>

<Dialog
	bind:open={convertOpen}
	title="Konversi Prospek"
	description={convertingLead
		? `Ubah ${convertingLead.companyName} menjadi organisasi dan kontak resmi.`
		: undefined}
	maxWidth="md"
>
	{#if convertingLead}
		{#if convertError}
			<div
				role="alert"
				class="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
			>
				<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
				<span>{convertError}</span>
			</div>
		{/if}

		<div
			class="mb-4 rounded-xl border border-slate-200/80 bg-brand-surface/70 px-4 py-3 text-xs leading-relaxed text-slate-700"
		>
			Sistem akan menggunakan ulang atau membuat <strong>Organisasi</strong>
			({convertingLead.companyName}) serta <strong>Kontak</strong> ({convertingLead.contactName})
			dan menandai prospek sebagai
			<strong>Terkonversi</strong>.
		</div>

		<form
			id="convert-lead-form"
			method="post"
			action="?/convertLead"
			class="space-y-4"
			use:enhance={() => {
				converting = true;
				convertError = null;
				return async ({ result, update }) => {
					await update({ reset: false });
					converting = false;
					if (result.type === 'success') {
						convertOpen = false;
					} else if (result.type === 'failure') {
						const data = result.data as { message?: string } | undefined;
						convertError = data?.message ?? 'Gagal mengonversi prospek.';
					}
				};
			}}
		>
			<input type="hidden" name="leadId" value={convertingLead.id} />

			<div class="rounded-xl border border-slate-200/80 bg-white p-3.5">
				<Checkbox
					id="convert-create-deal"
					name="createDeal"
					value="true"
					bind:checked={createDeal}
					label="Sekaligus buat deal terbuka di tahap awal pipeline"
				/>
			</div>

			{#if createDeal}
				<div class="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
					<div class="space-y-1.5">
						<Label for="convert-deal-title">Judul Deal</Label>
						<Input
							id="convert-deal-title"
							name="dealTitle"
							bind:value={dealTitle}
							maxlength={200}
							required
						/>
					</div>

					<div class="grid gap-3 sm:grid-cols-2">
						<div class="space-y-1.5">
							<Label for="convert-deal-value">Estimasi Nilai (IDR)</Label>
							<Input
								id="convert-deal-value"
								name="valueIdr"
								type="text"
								inputmode="numeric"
								pattern="\d+"
								bind:value={valueIdr}
								required
							/>
							{#if convertValuePreview}
								<p class="text-xs text-slate-500">{convertValuePreview}</p>
							{/if}
						</div>

						<div class="space-y-1.5">
							<Label for="convert-deal-package">Paket Layanan</Label>
							<Select
								id="convert-deal-package"
								name="packageId"
								items={packageItems}
								bind:value={packageId}
							/>
						</div>
					</div>
				</div>
			{/if}
		</form>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (convertOpen = false)}>
			Batal
		</Button>
		<Button type="submit" form="convert-lead-form" variant="teal" size="sm" disabled={converting}>
			{#if converting}
				<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
				<span>Mengonversi...</span>
			{:else}
				<ArrowRightIcon class="size-4" weight="bold" aria-hidden="true" />
				<span>Konversi Sekarang</span>
			{/if}
		</Button>
	{/snippet}
</Dialog>
