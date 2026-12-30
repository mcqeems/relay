<script lang="ts">
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { taskOwnerMeta } from '#lib/shared/labels.ts';
	import type { TaskRow } from '../types.ts';

	let {
		open = $bindable(false),
		tasks
	}: {
		open?: boolean;
		tasks: TaskRow[];
	} = $props();

	let taskId = $derived(open ? 'none' : '');

	const blockerTaskItems = $derived<SelectItem[]>([
		{ value: 'none', label: 'Tidak terikat ke tugas tertentu' },
		...tasks.map((task) => ({
			value: String(task.id),
			label: `${task.title} (${taskOwnerMeta[task.ownerType].label})`
		}))
	]);
</script>

<FormDialog
	bind:open
	title="Catat Hambatan (Blocker) Manual"
	description="Tambahkan kendala operasional atau menunggu respons dari pihak klien."
	action="?/addBlocker"
	submitVariant="dark"
	submitLabel="Tambahkan Blocker"
	submittingLabel="Menyimpan…"
	resetOnSubmit={true}
	errorFallback="Gagal menambahkan hambatan."
>
	<div class="space-y-1.5">
		<Label for="blocker-reason">Alasan Hambatan</Label>
		<Textarea
			id="blocker-reason"
			name="reason"
			placeholder="Jelaskan hambatan yang sedang dialami..."
			maxlength={1000}
			required
		/>
	</div>

	<div class="space-y-1.5">
		<Label for="blocker-task">Terkait Tugas (Opsional)</Label>
		<Select id="blocker-task" name="taskId" items={blockerTaskItems} bind:value={taskId} />
	</div>
</FormDialog>
