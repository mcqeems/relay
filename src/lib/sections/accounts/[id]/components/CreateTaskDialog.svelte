<script lang="ts">
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { formatWibDateInput } from '#lib/shared/format.ts';
	import { requirementTypeMeta, taskOwnerMeta } from '#lib/shared/labels.ts';
	import { requirementTypeValues, taskOwnerTypeValues } from '#lib/shared/enums.ts';

	const ownerItems: SelectItem[] = taskOwnerTypeValues.map((value) => ({
		value,
		label: taskOwnerMeta[value].optionLabel
	}));

	const requirementItems: SelectItem[] = requirementTypeValues.map((value) => ({
		value,
		label: requirementTypeMeta[value].optionLabel
	}));

	let {
		open = $bindable(false)
	}: {
		open?: boolean;
	} = $props();

	let ownerType = $derived(open ? 'internal' : '');
	let requirementType = $derived(open ? 'none' : '');
	let dueAt = $derived(open ? formatWibDateInput(new Date(), 3) : '');
</script>

<FormDialog
	bind:open
	title="Tambah Tugas Onboarding"
	description="Tugas milik klien akan otomatis tampil di Client Portal magic link."
	action="?/createTask"
	submitVariant="blue"
	submitLabel="Simpan Tugas"
	submittingLabel="Menyimpan…"
	resetOnSubmit={true}
	errorFallback="Gagal menambahkan tugas."
>
	<div class="space-y-1.5">
		<Label for="task-title">Judul Tugas</Label>
		<Input
			id="task-title"
			name="title"
			placeholder="Contoh: Kirim akses akun Meta Ads"
			maxlength={200}
			required
		/>
	</div>

	<div class="grid gap-4 sm:grid-cols-2">
		<div class="space-y-1.5">
			<Label for="task-owner">Pemilik Tugas</Label>
			<Select id="task-owner" name="ownerType" items={ownerItems} bind:value={ownerType} required />
		</div>
		<div class="space-y-1.5">
			<Label for="task-req">Kebutuhan Bukti</Label>
			<Select
				id="task-req"
				name="requirementType"
				items={requirementItems}
				bind:value={requirementType}
				required
			/>
		</div>
	</div>

	<div class="space-y-1.5">
		<Label for="task-due">Tenggat Waktu</Label>
		<Input id="task-due" name="dueAt" type="date" bind:value={dueAt} required />
	</div>
</FormDialog>
