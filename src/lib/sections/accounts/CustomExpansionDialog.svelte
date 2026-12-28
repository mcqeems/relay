<script lang="ts">
	import { untrack } from 'svelte';
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import { formatIdrInputPreview } from '#lib/shared/format.ts';

	let {
		open = $bindable(false),
		organizationName,
		pipelineHref
	}: {
		open?: boolean;
		organizationName: string;
		pipelineHref: string;
	} = $props();

	let title = $derived(open ? untrack(() => `Ekspansi / Upsell - ${organizationName}`) : '');
	let valueIdr = $derived(open ? '' : '0');

	const valuePreview = $derived(formatIdrInputPreview(valueIdr));
</script>

<FormDialog
	bind:open
	title="Buat Deal Ekspansi Kustom"
	description="Deal akan otomatis ditautkan ke akun ini dan menyalin daftar stakeholder dari deal awal."
	action="?/createExpansion"
	submitVariant="primaryTeal"
	submitLabel="Buat Deal di Pipeline"
	submittingLabel="Membuat…"
	resetOnSubmit={true}
	errorFallback="Gagal membuat deal ekspansi."
	toastAction={(data) =>
		data.expansionDealId ? { label: 'Lihat di Pipeline', href: pipelineHref } : null}
>
	<div class="space-y-1.5">
		<Label for="exp-title">Judul Deal Ekspansi (Opsional)</Label>
		<Input
			id="exp-title"
			name="title"
			bind:value={title}
			maxlength={200}
			placeholder="Perpanjangan / Ekspansi - {organizationName}"
		/>
	</div>

	<div class="space-y-1.5">
		<Label for="exp-value">Estimasi Nilai (Rp, Opsional)</Label>
		<Input
			id="exp-value"
			name="valueIdr"
			type="text"
			inputmode="numeric"
			pattern="\d*"
			bind:value={valueIdr}
			placeholder="Kosongkan untuk memakai nilai kontrak terakhir"
		/>
		{#if valuePreview}
			<p class="text-xs text-slate-500">{valuePreview}</p>
		{/if}
	</div>
</FormDialog>
