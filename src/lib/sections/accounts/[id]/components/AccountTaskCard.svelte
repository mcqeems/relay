<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowSquareOutIcon,
		CalendarBlankIcon,
		CheckCircleIcon,
		CheckIcon,
		TrashIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button, { type ButtonVariant } from '#lib/components/ui/Button.svelte';
	import { formatDateId, safeExternalHref } from '#lib/shared/format.ts';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import { requirementTypeMeta, taskOwnerMeta, taskStatusMeta } from '#lib/shared/labels.ts';
	import type { TaskRow, TaskStatus } from '../types.ts';

	let {
		task,
		canEdit
	}: {
		task: TaskRow;
		canEdit: boolean;
	} = $props();

	let busy = $state(false);

	const safeHref = $derived(safeExternalHref(task.submittedUrl));
	const ownerMeta = $derived(taskOwnerMeta[task.ownerType]);
	const statusMeta = $derived(taskStatusMeta[task.status]);
</script>

{#snippet statusActionForm(
	nextStatus: TaskStatus,
	label: string,
	variant: ButtonVariant,
	extraClass = '',
	withCheckIcon = false
)}
	<form
		method="post"
		action="?/updateTaskStatus"
		use:enhance={enhanceWithToast({
			setPending: (pending) => (busy = pending),
			errorFallback: 'Gagal memperbarui status tugas.'
		})}
	>
		<input type="hidden" name="taskId" value={task.id} />
		<input type="hidden" name="status" value={nextStatus} />
		<Button
			type="submit"
			{variant}
			size="sm"
			disabled={busy}
			class={['min-h-8 text-xs', extraClass]}
		>
			{#if withCheckIcon}
				<CheckIcon class="size-3.5" weight="bold" aria-hidden="true" />
			{/if}
			<span>{label}</span>
		</Button>
	</form>
{/snippet}

<div
	class={[
		'rounded-xl border bg-white p-4 transition-colors',
		task.isOverdue ? 'border-rose-200 bg-rose-50/30' : 'border-slate-200/80'
	]}
>
	<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
		<div class="min-w-0 flex-1 space-y-2">
			<div class="flex flex-wrap items-center gap-2">
				<Badge tone={ownerMeta.tone}>{ownerMeta.label}</Badge>
				<Badge tone="neutral">{requirementTypeMeta[task.requirementType].label}</Badge>
				<Badge tone={statusMeta.tone} dot>{statusMeta.label}</Badge>
				{#if task.isOverdue}
					<Badge tone="red">Terlambat</Badge>
				{/if}
			</div>

			<h4
				class={[
					'text-sm font-bold text-brand-slate sm:text-base',
					task.status === 'approved' && 'text-slate-500 line-through'
				]}
			>
				{task.title}
			</h4>

			<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
				<span
					class={[
						'inline-flex items-center gap-1 tabular-nums',
						task.isOverdue && 'font-semibold text-rose-700'
					]}
				>
					<CalendarBlankIcon class="size-3.5" aria-hidden="true" />
					Tenggat: {formatDateId(task.dueAt)}
				</span>
				{#if task.completedAt}
					<span class="inline-flex items-center gap-1 text-emerald-700 tabular-nums">
						<CheckCircleIcon class="size-3.5" weight="fill" aria-hidden="true" />
						Selesai: {formatDateId(task.completedAt)}
					</span>
				{/if}
			</div>

			{#if safeHref || task.submittedText}
				<div class="rounded-lg border border-cyan-200/80 bg-cyan-50/50 p-3 text-xs">
					<p class="font-bold text-cyan-900">Bukti Pengiriman Klien</p>
					{#if safeHref}
						<a
							href={safeHref}
							target="_blank"
							rel="noopener noreferrer"
							class="mt-1 inline-flex max-w-full items-center gap-1 font-semibold text-brand-blue hover:underline"
						>
							<span class="truncate">{safeHref}</span>
							<ArrowSquareOutIcon class="size-3.5 shrink-0" aria-hidden="true" />
						</a>
					{/if}
					{#if task.submittedText}
						<p class="mt-1 whitespace-pre-line text-slate-700">{task.submittedText}</p>
					{/if}
				</div>
			{/if}
		</div>

		{#if canEdit}
			<div class="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
				{#if task.status === 'pending'}
					{@render statusActionForm('in_progress', 'Mulai', 'outline', 'px-3')}
				{/if}

				{#if task.status === 'submitted'}
					{@render statusActionForm(
						'in_progress',
						'Minta Revisi',
						'outline',
						'px-3 text-amber-800'
					)}
				{/if}

				{#if task.status !== 'approved'}
					{@render statusActionForm(
						'approved',
						task.status === 'submitted' ? 'Setujui' : 'Tandai Selesai',
						'teal',
						'px-3',
						true
					)}
				{:else}
					{@render statusActionForm('in_progress', 'Buka Lagi', 'ghost', 'px-2.5 text-slate-600')}
				{/if}

				<form
					method="post"
					action="?/deleteTask"
					use:enhance={enhanceWithToast({
						setPending: (pending) => (busy = pending),
						errorFallback: 'Gagal menghapus tugas.'
					})}
				>
					<input type="hidden" name="taskId" value={task.id} />
					<Button
						type="submit"
						variant="ghost"
						size="sm"
						disabled={busy}
						aria-label="Hapus tugas {task.title}"
						class="min-h-8 px-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
					>
						<TrashIcon class="size-4" aria-hidden="true" />
					</Button>
				</form>
			</div>
		{/if}
	</div>
</div>
