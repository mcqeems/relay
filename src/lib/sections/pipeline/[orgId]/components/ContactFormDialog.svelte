<script lang="ts">
	import Checkbox from '#lib/components/ui/Checkbox.svelte';
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';

	let {
		open = $bindable(false),
		organizationName
	}: {
		open?: boolean;
		organizationName: string;
	} = $props();

	let isDecisionMaker = $state(false);
</script>

<FormDialog
	bind:open
	onOpenChange={(isOpen) => {
		if (!isOpen) isDecisionMaker = false;
	}}
	title="Tambah Kontak"
	description={`Tambahkan kontak baru untuk ${organizationName}.`}
	action="?/createContact"
	submitVariant="blue"
	submitLabel="Simpan Kontak"
	submittingLabel="Menyimpan…"
	resetOnSubmit={true}
	errorFallback="Gagal menambahkan kontak."
>
	<div class="grid gap-4 sm:grid-cols-2">
		<div class="space-y-1.5">
			<Label for="org-contact-name">Nama Lengkap</Label>
			<Input id="org-contact-name" name="name" placeholder="Sari Wijaya" maxlength={160} required />
		</div>
		<div class="space-y-1.5">
			<Label for="org-contact-title">Jabatan</Label>
			<Input id="org-contact-title" name="title" placeholder="VP Marketing" maxlength={120} />
		</div>
	</div>

	<div class="grid gap-4 sm:grid-cols-2">
		<div class="space-y-1.5">
			<Label for="org-contact-email">Email</Label>
			<Input
				id="org-contact-email"
				name="email"
				type="email"
				placeholder="sari@perusahaan.co.id"
				maxlength={255}
			/>
		</div>
		<div class="space-y-1.5">
			<Label for="org-contact-phone">Nomor Telepon</Label>
			<Input
				id="org-contact-phone"
				name="phone"
				type="tel"
				placeholder="+62 812 3456 7890"
				maxlength={40}
			/>
		</div>
	</div>

	<div class="rounded-xl border border-slate-200/80 bg-brand-surface/60 px-3.5 py-3">
		<Checkbox
			id="org-contact-dm"
			name="isDecisionMaker"
			value="true"
			bind:checked={isDecisionMaker}
			label="Tandai sebagai pengambil keputusan (Decision Maker)"
		/>
	</div>
</FormDialog>
