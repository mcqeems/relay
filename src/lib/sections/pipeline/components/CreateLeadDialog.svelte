<script lang="ts">
	import { untrack } from 'svelte';
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import type { OrganizationOption, PipelineUserOption } from '../shared/types.ts';

	let {
		open = $bindable(false),
		organizations,
		users,
		currentUserId
	}: {
		open?: boolean;
		organizations: OrganizationOption[];
		users: PipelineUserOption[];
		currentUserId: string;
	} = $props();

	let organizationId = $derived(open ? 'none' : '');
	let ownerId = $derived(open ? untrack(() => currentUserId) : '');

	const organizationItems = $derived<SelectItem[]>([
		{ value: 'none', label: 'Belum tertaut ke organisasi' },
		...organizations.map((org) => ({ value: String(org.id), label: org.name }))
	]);

	const ownerItems = $derived<SelectItem[]>(
		users.map((member) => ({ value: member.id, label: member.name }))
	);
</script>

<FormDialog
	bind:open
	title="Tambah Prospek Baru"
	description="Catat calon klien potensial sebelum dikualifikasi atau dikonversi menjadi deal."
	action="?/createLead"
	submitVariant="blue"
	submitLabel="Simpan Prospek"
	submittingLabel="Menyimpan…"
	resetOnSubmit={true}
	errorFallback="Gagal menambahkan prospek."
>
	<div class="space-y-1.5">
		<Label for="lead-company">Nama Perusahaan</Label>
		<Input
			id="lead-company"
			name="companyName"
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
		<Select
			id="lead-org"
			name="organizationId"
			items={organizationItems}
			bind:value={organizationId}
		/>
	</div>

	<div class="space-y-1.5">
		<Label for="lead-notes">Catatan</Label>
		<Textarea
			id="lead-notes"
			name="notes"
			rows={3}
			placeholder="Kebutuhan awal, estimasi timeline, atau konteks pertemuan..."
			maxlength={2000}
		/>
	</div>
</FormDialog>
