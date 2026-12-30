<script lang="ts">
	import { PlusIcon } from 'phosphor-svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import ConfirmDeleteDialog from '#lib/components/ui/ConfirmDeleteDialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import PackageFormDialog from './PackageFormDialog.svelte';
	import ServicePackageCard from './ServicePackageCard.svelte';
	import TaskTemplateFormDialog from './TaskTemplateFormDialog.svelte';
	import type { ServicePackageRow, TaskTemplateRow } from '../types.ts';

	let { packages }: { packages: ServicePackageRow[] } = $props();

	let packageFormOpen = $state(false);
	let packageFormMode = $state<'create' | 'edit'>('create');
	let editingPackage = $state.raw<ServicePackageRow | null>(null);

	let deletePackageOpen = $state(false);
	let deletingPackage = $state.raw<ServicePackageRow | null>(null);

	let templateFormOpen = $state(false);
	let templateFormMode = $state<'create' | 'edit'>('create');
	let templateTargetPackage = $state.raw<ServicePackageRow | null>(null);
	let editingTemplate = $state.raw<TaskTemplateRow | null>(null);

	let deleteTemplateOpen = $state(false);
	let deletingTemplate = $state.raw<TaskTemplateRow | null>(null);

	function openCreatePackage() {
		packageFormMode = 'create';
		editingPackage = null;
		packageFormOpen = true;
	}

	function openEditPackage(servicePackage: ServicePackageRow) {
		packageFormMode = 'edit';
		editingPackage = servicePackage;
		packageFormOpen = true;
	}

	function openDeletePackage(servicePackage: ServicePackageRow) {
		deletingPackage = servicePackage;
		deletePackageOpen = true;
	}

	function openCreateTemplate(servicePackage: ServicePackageRow) {
		templateFormMode = 'create';
		templateTargetPackage = servicePackage;
		editingTemplate = null;
		templateFormOpen = true;
	}

	function openEditTemplate(template: TaskTemplateRow) {
		templateFormMode = 'edit';
		templateTargetPackage = null;
		editingTemplate = template;
		templateFormOpen = true;
	}

	function openDeleteTemplate(template: TaskTemplateRow) {
		deletingTemplate = template;
		deleteTemplateOpen = true;
	}
</script>

<div class="space-y-5">
	<Card
		class="flex flex-col gap-3 px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
	>
		<div>
			<h2 class="text-lg font-extrabold text-brand-slate">Paket Layanan &amp; Template Tugas</h2>
			<p class="mt-0.5 text-sm text-slate-600">
				Setiap persetujuan Handoff Gate otomatis membuat tugas onboarding berdasarkan template
				paket.
			</p>
		</div>

		<Button type="button" variant="primaryBlue" size="sm" onclick={openCreatePackage}>
			<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
			<span>Tambah Paket</span>
		</Button>
	</Card>

	{#if packages.length === 0}
		<EmptyState
			title="Belum ada paket layanan"
			description="Tambahkan paket layanan agar checklist onboarding klien dapat dibuat otomatis."
		/>
	{:else}
		<div class="grid grid-cols-1 gap-5">
			{#each packages as servicePackage (servicePackage.id)}
				<ServicePackageCard
					{servicePackage}
					onEditPackage={openEditPackage}
					onDeletePackage={openDeletePackage}
					onCreateTemplate={openCreateTemplate}
					onEditTemplate={openEditTemplate}
					onDeleteTemplate={openDeleteTemplate}
				/>
			{/each}
		</div>
	{/if}
</div>

<PackageFormDialog
	bind:open={packageFormOpen}
	mode={packageFormMode}
	servicePackage={editingPackage}
/>

<TaskTemplateFormDialog
	bind:open={templateFormOpen}
	mode={templateFormMode}
	targetPackage={templateTargetPackage}
	template={editingTemplate}
/>

<ConfirmDeleteDialog
	bind:open={deletePackageOpen}
	title="Hapus Paket Layanan"
	description={deletingPackage
		? `Konfirmasi penghapusan paket "${deletingPackage.name}".`
		: undefined}
	action="?/deletePackage"
	confirmLabel="Hapus Paket"
	errorFallback="Gagal menghapus paket."
	onSuccess={() => {
		deletingPackage = null;
	}}
>
	{#if deletingPackage}
		<input type="hidden" name="id" value={deletingPackage.id} />
		<p class="text-sm leading-relaxed text-slate-600">
			Menghapus paket <strong class="text-brand-slate">{deletingPackage.name}</strong> juga akan
			menghapus <strong>{deletingPackage.templates.length} template tugas</strong> di dalamnya. Referensi
			paket pada deal, brief, atau akun yang sudah ada akan dilepas tanpa menghapus data tersebut.
		</p>
	{/if}
</ConfirmDeleteDialog>

<ConfirmDeleteDialog
	bind:open={deleteTemplateOpen}
	title="Hapus Template Tugas"
	description={deletingTemplate
		? `Konfirmasi penghapusan template "${deletingTemplate.title}".`
		: undefined}
	action="?/deleteTemplate"
	confirmLabel="Hapus Template"
	errorFallback="Gagal menghapus template."
	onSuccess={() => {
		deletingTemplate = null;
	}}
>
	{#if deletingTemplate}
		<input type="hidden" name="id" value={deletingTemplate.id} />
		<p class="text-sm leading-relaxed text-slate-600">
			Template <strong class="text-brand-slate">{deletingTemplate.title}</strong> akan dihapus. Tugas
			yang sudah dibuat pada akun klien aktif tidak ikut terhapus.
		</p>
	{/if}
</ConfirmDeleteDialog>
