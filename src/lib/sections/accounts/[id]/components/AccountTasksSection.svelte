<script lang="ts">
	import { PlusIcon, UserIcon, UsersIcon } from 'phosphor-svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import AccountBlockersPanel from './AccountBlockersPanel.svelte';
	import AccountTaskCard from './AccountTaskCard.svelte';
	import AddBlockerDialog from './AddBlockerDialog.svelte';
	import CreateTaskDialog from './CreateTaskDialog.svelte';
	import type { BlockerRow, TaskRow } from '../types.ts';

	let {
		tasks,
		blockers,
		canEdit
	}: {
		tasks: TaskRow[];
		blockers: BlockerRow[];
		canEdit: boolean;
	} = $props();

	let taskDialogOpen = $state(false);
	let blockerDialogOpen = $state(false);

	const internalTasks = $derived(tasks.filter((task) => task.ownerType === 'internal'));
	const clientTasks = $derived(tasks.filter((task) => task.ownerType === 'client'));
</script>

<div class="grid gap-5 lg:grid-cols-3">
	<div class="space-y-5 lg:col-span-2">
		<Card class="p-5">
			<div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
				<div>
					<h2 class="text-lg font-extrabold text-brand-slate">Daftar Tugas Onboarding</h2>
					<p class="text-xs text-slate-500">
						Pisah tugas internal dan klien. Tugas klien yang lewat tenggat otomatis menjeda SLA.
					</p>
				</div>
				{#if canEdit}
					<Button type="button" variant="blue" size="sm" onclick={() => (taskDialogOpen = true)}>
						<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
						<span>Tambah Tugas</span>
					</Button>
				{/if}
			</div>

			{#if tasks.length === 0}
				<div class="mt-4">
					<EmptyState
						title="Belum ada tugas onboarding"
						description="Tambahkan tugas internal atau permintaan dokumen klien untuk memulai pelacakan SLA."
					/>
				</div>
			{:else}
				<div class="mt-5 space-y-6">
					<div class="space-y-3">
						<div class="flex items-center gap-2">
							<UsersIcon class="size-4 text-brand-teal" weight="bold" aria-hidden="true" />
							<h3 class="text-sm font-extrabold tracking-wide text-slate-700 uppercase">
								Tugas Klien ({clientTasks.length})
							</h3>
						</div>
						{#if clientTasks.length === 0}
							<p class="text-xs text-slate-500">Belum ada tugas yang ditugaskan ke klien.</p>
						{:else}
							<div class="space-y-2.5">
								{#each clientTasks as task (task.id)}
									<AccountTaskCard {task} {canEdit} />
								{/each}
							</div>
						{/if}
					</div>

					<div class="space-y-3 border-t border-slate-100 pt-5">
						<div class="flex items-center gap-2">
							<UserIcon class="size-4 text-brand-indigo" weight="bold" aria-hidden="true" />
							<h3 class="text-sm font-extrabold tracking-wide text-slate-700 uppercase">
								Tugas Internal ({internalTasks.length})
							</h3>
						</div>
						{#if internalTasks.length === 0}
							<p class="text-xs text-slate-500">Belum ada tugas internal.</p>
						{:else}
							<div class="space-y-2.5">
								{#each internalTasks as task (task.id)}
									<AccountTaskCard {task} {canEdit} />
								{/each}
							</div>
						{/if}
					</div>
				</div>
			{/if}
		</Card>
	</div>

	<div class="space-y-5">
		<AccountBlockersPanel {blockers} {canEdit} onAddBlocker={() => (blockerDialogOpen = true)} />
	</div>
</div>

<CreateTaskDialog bind:open={taskDialogOpen} />
<AddBlockerDialog bind:open={blockerDialogOpen} {tasks} />
