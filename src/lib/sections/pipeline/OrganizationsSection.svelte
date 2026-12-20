<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowSquareOutIcon,
		BuildingsIcon,
		CircleNotchIcon,
		CrownSimpleIcon,
		EnvelopeSimpleIcon,
		GlobeIcon,
		MagnifyingGlassIcon,
		PhoneIcon,
		PlusIcon,
		TrashIcon,
		UserPlusIcon,
		WarningCircleIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Checkbox from '#lib/components/ui/Checkbox.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { safeExternalHref } from '#lib/format.ts';
	import type { ContactRow, OrganizationRow, PipelineDealRow } from './types.ts';

	let {
		orgs,
		contacts,
		deals,
		canEdit
	}: {
		orgs: OrganizationRow[];
		contacts: ContactRow[];
		deals: PipelineDealRow[];
		canEdit: boolean;
	} = $props();

	let search = $state('');

	// Create Org dialog
	let orgDialogOpen = $state(false);
	let orgName = $state('');
	let orgSector = $state('');
	let orgWebsite = $state('');
	let orgNotes = $state('');
	let creatingOrg = $state(false);
	let orgError = $state<string | null>(null);

	// Create Contact dialog
	let contactDialogOpen = $state(false);
	let contactOrgId = $state('');
	let contactName = $state('');
	let contactTitle = $state('');
	let contactEmail = $state('');
	let contactPhone = $state('');
	let isDecisionMaker = $state(false);
	let creatingContact = $state(false);
	let contactError = $state<string | null>(null);

	// Delete Contact confirmation dialog
	let deleteContactTarget = $state<ContactRow | null>(null);
	let deleteDialogOpen = $state(false);
	let deletingContact = $state(false);
	let deleteError = $state<string | null>(null);

	const contactsByOrg = $derived.by(() => {
		const map = new Map<number, ContactRow[]>();
		for (const c of contacts) {
			const list = map.get(c.organizationId);
			if (list) list.push(c);
			else map.set(c.organizationId, [c]);
		}
		return map;
	});

	const dealCountByOrg = $derived.by(() => {
		const map = new Map<number, number>();
		for (const d of deals) {
			map.set(d.organizationId, (map.get(d.organizationId) ?? 0) + 1);
		}
		return map;
	});

	const filteredOrgs = $derived.by(() => {
		const q = search.trim().toLowerCase();
		if (!q) return orgs;
		return orgs.filter((org) => {
			if (org.name.toLowerCase().includes(q)) return true;
			if (org.sector?.toLowerCase().includes(q)) return true;
			const orgContacts = contactsByOrg.get(org.id) ?? [];
			return orgContacts.some(
				(c) =>
					c.name.toLowerCase().includes(q) ||
					c.email?.toLowerCase().includes(q) ||
					c.title?.toLowerCase().includes(q)
			);
		});
	});

	const orgItems = $derived<SelectItem[]>(
		orgs.map((o) => ({ value: String(o.id), label: o.name }))
	);

	function openOrgDialog() {
		orgError = null;
		orgName = '';
		orgSector = '';
		orgWebsite = '';
		orgNotes = '';
		orgDialogOpen = true;
	}

	function openContactDialog(defaultOrgId?: number) {
		contactError = null;
		contactOrgId = defaultOrgId ? String(defaultOrgId) : orgs[0] ? String(orgs[0].id) : '';
		contactName = '';
		contactTitle = '';
		contactEmail = '';
		contactPhone = '';
		isDecisionMaker = false;
		contactDialogOpen = true;
	}

	function openDeleteContact(item: ContactRow) {
		deleteError = null;
		deleteContactTarget = item;
		deleteDialogOpen = true;
	}
</script>

<div class="space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="relative w-full max-w-sm">
			<MagnifyingGlassIcon
				class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
				aria-hidden="true"
			/>
			<Input
				bind:value={search}
				type="search"
				placeholder="Cari organisasi, sektor, atau kontak..."
				aria-label="Cari organisasi atau kontak"
				class="min-h-10 pl-10 text-sm"
			/>
		</div>

		{#if canEdit}
			<div class="flex flex-wrap items-center gap-2">
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={orgs.length === 0}
					onclick={() => openContactDialog()}
				>
					<UserPlusIcon class="size-4" aria-hidden="true" />
					<span>Tambah Kontak</span>
				</Button>
				<Button type="button" variant="blue" size="sm" onclick={openOrgDialog}>
					<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
					<span>Tambah Organisasi</span>
				</Button>
			</div>
		{/if}
	</div>

	{#if filteredOrgs.length === 0}
		<EmptyState
			title={orgs.length === 0 ? 'Belum ada organisasi' : 'Tidak ada hasil yang cocok'}
			description={orgs.length === 0
				? 'Tambahkan perusahaan klien atau konversi prospek untuk mulai mengelola kontak dan deal.'
				: 'Coba ubah kata kunci pencarian Anda.'}
		>
			{#snippet icon()}
				<BuildingsIcon class="size-5" aria-hidden="true" />
			{/snippet}
			{#snippet action()}
				{#if canEdit && orgs.length === 0}
					<Button type="button" variant="blue" size="sm" onclick={openOrgDialog}>
						<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
						<span>Tambah Organisasi</span>
					</Button>
				{/if}
			{/snippet}
		</EmptyState>
	{:else}
		<div class="grid gap-4 lg:grid-cols-2">
			{#each filteredOrgs as org (org.id)}
				{@const orgContacts = contactsByOrg.get(org.id) ?? []}
				{@const dealCount = dealCountByOrg.get(org.id) ?? 0}
				{@const websiteHref = safeExternalHref(org.website)}
				<Card class="flex flex-col overflow-hidden p-5 shadow-md">
					<div class="flex flex-wrap items-start justify-between gap-3">
						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-center gap-2">
								<h3 class="text-base font-extrabold tracking-tight text-brand-slate">
									{org.name}
								</h3>
								{#if org.sector}
									<Badge tone="cyan">{org.sector}</Badge>
								{/if}
							</div>
							{#if websiteHref}
								<a
									href={websiteHref}
									target="_blank"
									rel="noopener noreferrer"
									class="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand-blue underline-offset-4 hover:underline"
								>
									<GlobeIcon class="size-3.5 shrink-0" aria-hidden="true" />
									<span class="truncate">{org.website}</span>
									<ArrowSquareOutIcon class="size-3 shrink-0" aria-hidden="true" />
								</a>
							{/if}
							{#if org.notes}
								<p class="mt-2 text-xs leading-relaxed text-slate-600">{org.notes}</p>
							{/if}
						</div>

						<div class="flex items-center gap-2">
							<Badge tone="neutral">{dealCount} deal</Badge>
							{#if canEdit}
								<Button
									type="button"
									variant="outline"
									size="sm"
									class="min-h-8 px-2.5 text-xs"
									onclick={() => openContactDialog(org.id)}
								>
									<PlusIcon class="size-3.5" weight="bold" aria-hidden="true" />
									<span>Kontak</span>
								</Button>
							{/if}
						</div>
					</div>

					<div class="mt-4 border-t border-slate-100 pt-4">
						<p class="mb-2.5 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
							Kontak ({orgContacts.length})
						</p>

						{#if orgContacts.length === 0}
							<p class="text-xs text-slate-400">Belum ada kontak terdaftar untuk organisasi ini.</p>
						{:else}
							<ul class="space-y-2">
								{#each orgContacts as person (person.id)}
									<li
										class="flex items-start justify-between gap-3 rounded-xl border border-slate-200/70 bg-brand-surface/60 px-3.5 py-2.5"
									>
										<div class="min-w-0 flex-1 space-y-0.5">
											<div class="flex flex-wrap items-center gap-2">
												<span class="text-sm font-bold text-brand-slate">{person.name}</span>
												{#if person.isDecisionMaker}
													<Badge tone="yellow">
														<CrownSimpleIcon class="size-3" weight="fill" aria-hidden="true" />
														Decision Maker
													</Badge>
												{/if}
											</div>
											{#if person.title}
												<p class="text-xs text-slate-600">{person.title}</p>
											{/if}
											<div
												class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500"
											>
												{#if person.email}
													<span class="inline-flex items-center gap-1">
														<EnvelopeSimpleIcon class="size-3.5 shrink-0" aria-hidden="true" />
														{person.email}
													</span>
												{/if}
												{#if person.phone}
													<span class="inline-flex items-center gap-1">
														<PhoneIcon class="size-3.5 shrink-0" aria-hidden="true" />
														{person.phone}
													</span>
												{/if}
											</div>
										</div>

										{#if canEdit}
											<button
												type="button"
												onclick={() => openDeleteContact(person)}
												aria-label={`Hapus kontak ${person.name}`}
												class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
											>
												<TrashIcon class="size-4" aria-hidden="true" />
											</button>
										{/if}
									</li>
								{/each}
							</ul>
						{/if}
					</div>
				</Card>
			{/each}
		</div>
	{/if}
</div>

<Dialog
	bind:open={orgDialogOpen}
	title="Tambah Organisasi"
	description="Tambahkan perusahaan baru ke direktori klien dan prospek."
	maxWidth="md"
>
	{#if orgError}
		<div
			role="alert"
			class="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
		>
			<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
			<span>{orgError}</span>
		</div>
	{/if}

	<form
		id="create-org-form"
		method="post"
		action="?/createOrg"
		class="space-y-4"
		use:enhance={() => {
			creatingOrg = true;
			orgError = null;
			return async ({ result, update }) => {
				await update({ reset: false });
				creatingOrg = false;
				if (result.type === 'success') {
					orgDialogOpen = false;
				} else if (result.type === 'failure') {
					const data = result.data as { message?: string } | undefined;
					orgError = data?.message ?? 'Gagal menambahkan organisasi.';
				}
			};
		}}
	>
		<div class="space-y-1.5">
			<Label for="org-name">Nama Organisasi</Label>
			<Input
				id="org-name"
				name="name"
				bind:value={orgName}
				placeholder="PT Nusantara Digital"
				maxlength={200}
				required
			/>
		</div>

		<div class="grid gap-4 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="org-sector">Sektor Industri</Label>
				<Input
					id="org-sector"
					name="sector"
					bind:value={orgSector}
					placeholder="Fintech, SaaS, FMCG..."
					maxlength={120}
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="org-website">Website</Label>
				<Input
					id="org-website"
					name="website"
					type="url"
					bind:value={orgWebsite}
					placeholder="https://perusahaan.co.id"
					maxlength={255}
				/>
			</div>
		</div>

		<div class="space-y-1.5">
			<Label for="org-notes">Catatan</Label>
			<Textarea
				id="org-notes"
				name="notes"
				bind:value={orgNotes}
				rows={3}
				placeholder="Profil singkat, kebutuhan utama, atau catatan relasi..."
				maxlength={2000}
			/>
		</div>
	</form>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (orgDialogOpen = false)}>
			Batal
		</Button>
		<Button type="submit" form="create-org-form" variant="blue" size="sm" disabled={creatingOrg}>
			{#if creatingOrg}
				<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
				<span>Menyimpan...</span>
			{:else}
				<span>Simpan Organisasi</span>
			{/if}
		</Button>
	{/snippet}
</Dialog>

<Dialog
	bind:open={contactDialogOpen}
	title="Tambah Kontak"
	description="Simpan pemangku kepentingan utama agar siap digunakan saat handoff."
	maxWidth="md"
>
	{#if contactError}
		<div
			role="alert"
			class="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
		>
			<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
			<span>{contactError}</span>
		</div>
	{/if}

	<form
		id="create-contact-form"
		method="post"
		action="?/createContact"
		class="space-y-4"
		use:enhance={() => {
			creatingContact = true;
			contactError = null;
			return async ({ result, update }) => {
				await update({ reset: false });
				creatingContact = false;
				if (result.type === 'success') {
					contactDialogOpen = false;
				} else if (result.type === 'failure') {
					const data = result.data as { message?: string } | undefined;
					contactError = data?.message ?? 'Gagal menambahkan kontak.';
				}
			};
		}}
	>
		<div class="space-y-1.5">
			<Label for="contact-org">Organisasi</Label>
			<Select
				id="contact-org"
				name="organizationId"
				items={orgItems}
				bind:value={contactOrgId}
				required
			/>
		</div>

		<div class="grid gap-4 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="contact-name">Nama Lengkap</Label>
				<Input
					id="contact-name"
					name="name"
					bind:value={contactName}
					placeholder="Sari Wijaya"
					maxlength={160}
					required
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="contact-title">Jabatan</Label>
				<Input
					id="contact-title"
					name="title"
					bind:value={contactTitle}
					placeholder="VP Marketing"
					maxlength={120}
				/>
			</div>
		</div>

		<div class="grid gap-4 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="contact-email">Email</Label>
				<Input
					id="contact-email"
					name="email"
					type="email"
					bind:value={contactEmail}
					placeholder="sari@perusahaan.co.id"
					maxlength={255}
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="contact-phone">Nomor Telepon</Label>
				<Input
					id="contact-phone"
					name="phone"
					type="tel"
					bind:value={contactPhone}
					placeholder="+62 812 3456 7890"
					maxlength={40}
				/>
			</div>
		</div>

		<div class="rounded-xl border border-slate-200/80 bg-brand-surface/60 px-3.5 py-3">
			<Checkbox
				id="contact-dm"
				name="isDecisionMaker"
				value="true"
				bind:checked={isDecisionMaker}
				label="Tandai sebagai pengambil keputusan (Decision Maker)"
			/>
		</div>
	</form>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (contactDialogOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="create-contact-form"
			variant="blue"
			size="sm"
			disabled={creatingContact}
		>
			{#if creatingContact}
				<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
				<span>Menyimpan...</span>
			{:else}
				<span>Simpan Kontak</span>
			{/if}
		</Button>
	{/snippet}
</Dialog>

<Dialog
	bind:open={deleteDialogOpen}
	title="Hapus Kontak"
	description="Kontak yang dihapus juga akan dilepas dari daftar pemangku kepentingan deal."
	maxWidth="sm"
>
	{#if deleteContactTarget}
		{#if deleteError}
			<div
				role="alert"
				class="mb-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
			>
				<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
				<span>{deleteError}</span>
			</div>
		{/if}
		<p class="text-sm text-slate-700">
			Yakin ingin menghapus kontak <strong>{deleteContactTarget.name}</strong>?
		</p>
		<form
			id="delete-contact-form"
			method="post"
			action="?/deleteContact"
			use:enhance={() => {
				deletingContact = true;
				deleteError = null;
				return async ({ result, update }) => {
					await update({ reset: false });
					deletingContact = false;
					if (result.type === 'success') {
						deleteDialogOpen = false;
						deleteContactTarget = null;
					} else if (result.type === 'failure') {
						const data = result.data as { message?: string } | undefined;
						deleteError = data?.message ?? 'Gagal menghapus kontak.';
					}
				};
			}}
		>
			<input type="hidden" name="contactId" value={deleteContactTarget.id} />
		</form>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (deleteDialogOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="delete-contact-form"
			size="sm"
			disabled={deletingContact}
			class="bg-rose-600 text-white hover:bg-rose-700"
		>
			{#if deletingContact}
				<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
			{:else}
				<TrashIcon class="size-4" aria-hidden="true" />
			{/if}
			<span>Hapus Kontak</span>
		</Button>
	{/snippet}
</Dialog>
