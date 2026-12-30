<script lang="ts">
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { formatIdrInputPreview, formatWibDateInput } from '#lib/shared/format.ts';
	import { contractStatusMeta, toSelectItems } from '#lib/shared/labels.ts';

	const newContractStatusItems: SelectItem[] = toSelectItems(contractStatusMeta, [
		'active',
		'renewed',
		'expired'
	]);

	let {
		open = $bindable(false),
		renewalWindowDays
	}: {
		open?: boolean;
		renewalWindowDays: number;
	} = $props();

	let valueIdr = $derived(open ? '' : '0');
	let startDate = $derived(open ? formatWibDateInput(new Date(), 0) : '');
	let endDate = $derived(open ? formatWibDateInput(new Date(), 180) : '');
	let status = $derived(open ? 'active' : '');

	const valuePreview = $derived(formatIdrInputPreview(valueIdr));
</script>

<FormDialog
	bind:open
	title="Tambah Kontrak Baru"
	description={`Kontrak aktif dengan masa berakhir ≤ H-${renewalWindowDays} akan memicu deal perpanjangan otomatis.`}
	action="?/createContract"
	submitVariant="blue"
	submitLabel="Simpan Kontrak"
	submittingLabel="Menyimpan…"
	resetOnSubmit={true}
	errorFallback="Gagal menambahkan kontrak."
>
	<div class="space-y-1.5">
		<Label for="contract-title">Judul Kontrak</Label>
		<Input
			id="contract-title"
			name="title"
			placeholder="Contoh: Kontrak Retainer Tahunan 2027"
			maxlength={200}
			required
		/>
	</div>

	<div class="space-y-1.5">
		<Label for="contract-value">Nilai Kontrak (Rp)</Label>
		<Input
			id="contract-value"
			name="valueIdr"
			type="text"
			inputmode="numeric"
			pattern="\d+"
			bind:value={valueIdr}
			placeholder="120000000"
			required
		/>
		<p class="text-xs text-slate-500">
			{valuePreview ?? 'Masukkan angka bulat penuh dalam Rupiah.'}
		</p>
	</div>

	<div class="grid gap-4 sm:grid-cols-2">
		<div class="space-y-1.5">
			<Label for="contract-start">Tanggal Mulai</Label>
			<Input id="contract-start" name="startDate" type="date" bind:value={startDate} required />
		</div>
		<div class="space-y-1.5">
			<Label for="contract-end">Tanggal Berakhir</Label>
			<Input id="contract-end" name="endDate" type="date" bind:value={endDate} required />
		</div>
	</div>

	<div class="space-y-1.5">
		<Label for="contract-status">Status Awal</Label>
		<Select
			id="contract-status"
			name="status"
			items={newContractStatusItems}
			bind:value={status}
			required
		/>
	</div>
</FormDialog>
