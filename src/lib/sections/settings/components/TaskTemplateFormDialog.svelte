<script lang="ts">
	import { untrack } from 'svelte';
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { requirementTypeValues, taskOwnerTypeValues } from '#lib/shared/enums.ts';
	import { requirementTypeMeta, taskOwnerMeta } from '#lib/shared/labels.ts';
	import type {
		RequirementType,
		ServicePackageRow,
		TaskOwnerType,
		TaskTemplateRow
	} from '../types.ts';

	const fieldPrefix = $props.id();

	const ownerOptions: SelectItem[] = taskOwnerTypeValues.map((value) => ({
		value,
		label: taskOwnerMeta[value].optionLabel
	}));

	const requirementOptions: SelectItem[] = requirementTypeValues.map((value) => ({
		value,
		label: requirementTypeMeta[value].optionLabel
	}));

	let {
		open = $bindable(false),
		mode = 'create',
		targetPackage = null,
		template = null
	}: {
		open?: boolean;
		mode?: 'create' | 'edit';
		targetPackage?: ServicePackageRow | null;
		template?: TaskTemplateRow | null;
	} = $props();

	const sessionKey = $derived(
		open ? `${mode}:${template?.id ?? targetPackage?.id ?? 'new'}` : null
	);

	let title = $derived(
		sessionKey === null ? '' : untrack(() => (mode === 'edit' && template ? template.title : ''))
	);
	let ownerType = $derived<TaskOwnerType>(
		sessionKey === null
			? 'client'
			: untrack(() => (mode === 'edit' && template ? template.ownerType : 'client'))
	);
	let requirementType = $derived<RequirementType>(
		sessionKey === null
			? 'link'
			: untrack(() => (mode === 'edit' && template ? template.requirementType : 'link'))
	);
	let dueOffsetDays = $derived(
		sessionKey === null
			? '3'
			: untrack(() => (mode === 'edit' && template ? String(template.dueOffsetDays) : '3'))
	);
	let position = $derived(
		sessionKey === null
			? '1'
			: untrack(() => {
					if (mode === 'edit' && template) return String(template.position);
					const existingTemplates = targetPackage?.templates ?? [];
					const nextPosition =
						existingTemplates.length > 0
							? Math.max(...existingTemplates.map((item) => item.position)) + 1
							: 1;
					return String(nextPosition);
				})
	);
</script>

<FormDialog
	bind:open
	title={mode === 'create' ? 'Tambah Template Tugas' : 'Ubah Template Tugas'}
	description={mode === 'create'
		? targetPackage
			? `Tambahkan template tugas onboarding untuk paket "${targetPackage.name}".`
			: undefined
		: template
			? `Perbarui template "${template.title}".`
			: undefined}
	action={mode === 'create' ? '?/createTemplate' : '?/updateTemplate'}
	submitLabel={mode === 'create' ? 'Simpan Template' : 'Simpan Perubahan'}
	submittingLabel="Menyimpan…"
	errorFallback={mode === 'create' ? 'Gagal menambahkan template.' : 'Gagal memperbarui template.'}
>
	{#if mode === 'create' && targetPackage}
		<input type="hidden" name="packageId" value={targetPackage.id} />
	{:else if mode === 'edit' && template}
		<input type="hidden" name="id" value={template.id} />
	{/if}

	<div class="space-y-1.5">
		<Label for={`${fieldPrefix}-title`}>Judul Tugas</Label>
		<Input
			id={`${fieldPrefix}-title`}
			name="title"
			bind:value={title}
			placeholder="Contoh: Kirim tautan akses GA4 / Brand Guide"
			maxlength={200}
			required
		/>
	</div>

	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
		<div class="space-y-1.5">
			<Label for={`${fieldPrefix}-owner`}>Penanggung Jawab</Label>
			<Select
				id={`${fieldPrefix}-owner`}
				name="ownerType"
				items={ownerOptions}
				bind:value={ownerType}
				required
			/>
		</div>
		<div class="space-y-1.5">
			<Label for={`${fieldPrefix}-req`}>Tipe Bukti</Label>
			<Select
				id={`${fieldPrefix}-req`}
				name="requirementType"
				items={requirementOptions}
				bind:value={requirementType}
				required
			/>
		</div>
	</div>

	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
		<div class="space-y-1.5">
			<Label for={`${fieldPrefix}-offset`}>Tenggat (H+hari)</Label>
			<Input
				id={`${fieldPrefix}-offset`}
				name="dueOffsetDays"
				type="number"
				min={0}
				max={365}
				bind:value={dueOffsetDays}
				required
			/>
		</div>
		<div class="space-y-1.5">
			<Label for={`${fieldPrefix}-pos`}>Urutan Posisi</Label>
			<Input
				id={`${fieldPrefix}-pos`}
				name="position"
				type="number"
				min={0}
				max={999}
				bind:value={position}
				required
			/>
		</div>
	</div>
</FormDialog>
