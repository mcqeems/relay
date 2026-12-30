<script lang="ts">
	import { untrack } from 'svelte';
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import type { ServicePackageRow } from '../types.ts';

	const fieldPrefix = $props.id();

	let {
		open = $bindable(false),
		mode = 'create',
		servicePackage = null
	}: {
		open?: boolean;
		mode?: 'create' | 'edit';
		servicePackage?: ServicePackageRow | null;
	} = $props();

	const sessionKey = $derived(open ? `${mode}:${servicePackage?.id ?? 'new'}` : null);

	let name = $derived(
		sessionKey === null
			? ''
			: untrack(() => (mode === 'edit' && servicePackage ? servicePackage.name : ''))
	);
	let defaultSlaDays = $derived(
		sessionKey === null
			? '14'
			: untrack(() =>
					mode === 'edit' && servicePackage ? String(servicePackage.defaultSlaDays) : '14'
				)
	);
	let description = $derived(
		sessionKey === null
			? ''
			: untrack(() => (mode === 'edit' && servicePackage ? servicePackage.description : ''))
	);
</script>

<FormDialog
	bind:open
	title={mode === 'create' ? 'Tambah Paket Layanan' : 'Ubah Paket Layanan'}
	description={mode === 'create'
		? 'Buat paket baru lengkap dengan target SLA default onboarding.'
		: servicePackage
			? `Perbarui detail paket "${servicePackage.name}".`
			: undefined}
	action={mode === 'create' ? '?/createPackage' : '?/updatePackage'}
	submitLabel={mode === 'create' ? 'Simpan Paket' : 'Simpan Perubahan'}
	submittingLabel="Menyimpan…"
	errorFallback={mode === 'create' ? 'Gagal menambahkan paket.' : 'Gagal memperbarui paket.'}
>
	{#if mode === 'edit' && servicePackage}
		<input type="hidden" name="id" value={servicePackage.id} />
	{/if}

	<div class="space-y-1.5">
		<Label for={`${fieldPrefix}-name`}>Nama Paket</Label>
		<Input
			id={`${fieldPrefix}-name`}
			name="name"
			bind:value={name}
			placeholder="Contoh: Enterprise Retainer"
			maxlength={120}
			required
		/>
	</div>

	<div class="space-y-1.5">
		<Label for={`${fieldPrefix}-sla`}>Target SLA Default (hari)</Label>
		<Input
			id={`${fieldPrefix}-sla`}
			name="defaultSlaDays"
			type="number"
			min={1}
			max={365}
			bind:value={defaultSlaDays}
			required
		/>
	</div>

	<div class="space-y-1.5">
		<Label for={`${fieldPrefix}-desc`}>Deskripsi Paket</Label>
		<Textarea
			id={`${fieldPrefix}-desc`}
			name="description"
			bind:value={description}
			placeholder="Ringkasan ruang lingkup layanan dan ekspektasi onboarding"
			maxlength={1000}
		/>
	</div>
</FormDialog>
