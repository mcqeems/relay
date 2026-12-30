<script lang="ts">
	import { untrack } from 'svelte';
	import Checkbox from '#lib/components/ui/Checkbox.svelte';
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import type { StageRow } from '../types.ts';

	const fieldPrefix = $props.id();

	let {
		open = $bindable(false),
		mode = 'create',
		stage = null,
		nextPosition = 0
	}: {
		open?: boolean;
		mode?: 'create' | 'edit';
		stage?: StageRow | null;
		nextPosition?: number;
	} = $props();

	const sessionKey = $derived(open ? `${mode}:${stage?.id ?? 'new'}` : null);

	let name = $derived(
		sessionKey === null ? '' : untrack(() => (mode === 'edit' && stage ? stage.name : ''))
	);
	let slug = $derived(
		sessionKey === null ? '' : untrack(() => (mode === 'edit' && stage ? stage.slug : ''))
	);
	let position = $derived(
		sessionKey === null
			? '0'
			: untrack(() => (mode === 'edit' && stage ? String(stage.position) : String(nextPosition)))
	);
	let defaultProbability = $derived(
		sessionKey === null
			? '20'
			: untrack(() => (mode === 'edit' && stage ? String(stage.defaultProbability) : '20'))
	);
	let requiresQuote = $derived(
		sessionKey === null
			? false
			: untrack(() => (mode === 'edit' && stage ? stage.requiresQuote : false))
	);
	let isClosedWon = $derived(
		sessionKey === null
			? false
			: untrack(() => (mode === 'edit' && stage ? stage.isClosedWon : false))
	);
	let isClosedLost = $derived(
		sessionKey === null
			? false
			: untrack(() => (mode === 'edit' && stage ? stage.isClosedLost : false))
	);

	function handleWonChange(checked: boolean) {
		if (checked) isClosedLost = false;
	}

	function handleLostChange(checked: boolean) {
		if (checked) isClosedWon = false;
	}
</script>

<FormDialog
	bind:open
	title={mode === 'create' ? 'Tambah Tahapan Pipeline' : 'Ubah Tahapan Pipeline'}
	description={mode === 'create'
		? 'Definisikan kolom baru pada pipeline penjualan RELAY.'
		: stage
			? `Perbarui pengaturan untuk "${stage.name}".`
			: undefined}
	action={mode === 'create' ? '?/createStage' : '?/updateStage'}
	submitLabel={mode === 'create' ? 'Simpan Tahapan' : 'Simpan Perubahan'}
	submittingLabel="Menyimpan…"
	errorFallback={mode === 'create' ? 'Gagal menambahkan tahapan.' : 'Gagal memperbarui tahapan.'}
>
	{#if mode === 'edit' && stage}
		<input type="hidden" name="id" value={stage.id} />
	{/if}

	<div class="space-y-1.5">
		<Label for={`${fieldPrefix}-name`}>Nama Tahapan</Label>
		<Input
			id={`${fieldPrefix}-name`}
			name="name"
			bind:value={name}
			placeholder="Contoh: Negosiasi Legal"
			maxlength={100}
			required
		/>
	</div>

	<div class="space-y-1.5">
		<Label for={`${fieldPrefix}-slug`}>Slug Unik</Label>
		<Input
			id={`${fieldPrefix}-slug`}
			name="slug"
			bind:value={slug}
			placeholder={mode === 'create' ? 'Otomatis dari nama jika dikosongkan' : undefined}
			pattern="[a-z0-9]+(-[a-z0-9]+)*"
			maxlength={64}
			required={mode === 'edit'}
		/>
		{#if mode === 'create'}
			<p class="text-xs text-slate-500">Hanya huruf kecil, angka, dan tanda hubung.</p>
		{/if}
	</div>

	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
		<div class="space-y-1.5">
			<Label for={`${fieldPrefix}-position`}>Urutan Posisi</Label>
			<Input
				id={`${fieldPrefix}-position`}
				name="position"
				type="number"
				min={0}
				max={999}
				bind:value={position}
				required
			/>
		</div>
		<div class="space-y-1.5">
			<Label for={`${fieldPrefix}-prob`}>Probabilitas Default (%)</Label>
			<Input
				id={`${fieldPrefix}-prob`}
				name="defaultProbability"
				type="number"
				min={0}
				max={100}
				bind:value={defaultProbability}
				required
			/>
		</div>
	</div>

	<div class="space-y-2.5 rounded-xl border border-slate-200/80 bg-brand-surface/70 p-4">
		<Checkbox
			name="requiresQuote"
			value="true"
			bind:checked={requiresQuote}
			label="Wajib memiliki Proposal/Quote sebelum masuk tahapan ini"
		/>
		<Checkbox
			name="isClosedWon"
			value="true"
			bind:checked={isClosedWon}
			onCheckedChange={handleWonChange}
			label="Tandai sebagai Closed-Won (memicu Handoff Gate)"
		/>
		<Checkbox
			name="isClosedLost"
			value="true"
			bind:checked={isClosedLost}
			onCheckedChange={handleLostChange}
			label="Tandai sebagai Closed-Lost"
		/>
	</div>
</FormDialog>
