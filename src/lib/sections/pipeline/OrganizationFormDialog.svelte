<script lang="ts">
	import { untrack } from 'svelte';
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import type { OrganizationRow } from './types.ts';

	const fieldPrefix = $props.id();

	let {
		open = $bindable(false),
		mode = 'create',
		organization = null
	}: {
		open?: boolean;
		mode?: 'create' | 'edit';
		organization?: OrganizationRow | null;
	} = $props();

	const sessionKey = $derived(open ? `${mode}:${organization?.id ?? 'new'}` : null);

	let name = $derived(
		sessionKey === null ? '' : untrack(() => (mode === 'edit' ? (organization?.name ?? '') : ''))
	);
	let sector = $derived(
		sessionKey === null ? '' : untrack(() => (mode === 'edit' ? (organization?.sector ?? '') : ''))
	);
	let website = $derived(
		sessionKey === null ? '' : untrack(() => (mode === 'edit' ? (organization?.website ?? '') : ''))
	);
	let notes = $derived(
		sessionKey === null ? '' : untrack(() => (mode === 'edit' ? (organization?.notes ?? '') : ''))
	);
</script>

<FormDialog
	bind:open
	title={mode === 'create' ? 'Tambah Organisasi' : 'Ubah Profil Organisasi'}
	description={mode === 'create'
		? 'Tambahkan perusahaan baru ke direktori klien dan pipeline.'
		: 'Perbarui informasi dasar organisasi ini.'}
	action={mode === 'create' ? '?/createOrg' : '?/updateOrg'}
	submitVariant="blue"
	submitLabel={mode === 'create' ? 'Simpan Organisasi' : 'Simpan Perubahan'}
	submittingLabel="Menyimpan…"
	errorFallback={mode === 'create'
		? 'Gagal menambahkan organisasi.'
		: 'Gagal memperbarui organisasi.'}
	toastAction={mode === 'create'
		? (data) =>
				typeof data.organizationId === 'number'
					? { label: 'Buka Pipeline', href: `/app/pipeline/${data.organizationId}` }
					: null
		: undefined}
>
	<div class="space-y-1.5">
		<Label for={`${fieldPrefix}-name`}>Nama Organisasi</Label>
		<Input
			id={`${fieldPrefix}-name`}
			name="name"
			bind:value={name}
			placeholder="PT Nusantara Digital"
			maxlength={200}
			required
		/>
	</div>

	<div class="grid gap-4 sm:grid-cols-2">
		<div class="space-y-1.5">
			<Label for={`${fieldPrefix}-sector`}>Sektor Industri</Label>
			<Input
				id={`${fieldPrefix}-sector`}
				name="sector"
				bind:value={sector}
				placeholder="Fintech, SaaS, FMCG..."
				maxlength={120}
			/>
		</div>
		<div class="space-y-1.5">
			<Label for={`${fieldPrefix}-website`}>Website</Label>
			<Input
				id={`${fieldPrefix}-website`}
				name="website"
				type="url"
				bind:value={website}
				placeholder="https://perusahaan.co.id"
				maxlength={255}
			/>
		</div>
	</div>

	<div class="space-y-1.5">
		<Label for={`${fieldPrefix}-notes`}>Catatan</Label>
		<Textarea
			id={`${fieldPrefix}-notes`}
			name="notes"
			bind:value={notes}
			rows={3}
			placeholder="Profil singkat, kebutuhan utama, atau catatan relasi..."
			maxlength={2000}
		/>
	</div>
</FormDialog>
