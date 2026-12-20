<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowSquareOutIcon,
		CalendarBlankIcon,
		CheckCircleIcon,
		CheckIcon,
		PlusIcon,
		ProhibitIcon,
		ShieldCheckIcon,
		TrashIcon,
		UserIcon,
		UsersIcon,
		WarningCircleIcon,
		WarningIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { formatDateId, safeExternalHref } from '#lib/format.ts';
	import {
		requirementTypeLabels,
		taskOwnerLabels,
		taskStatusLabels,
		taskStatusTones,
		type ActionFeedback,
		type BlockerRow,
		type TaskRow
	} from './types.ts';

	let {
		tasks,
		blockers,
		canEdit,
		form
	}: {
		tasks: TaskRow[];
		blockers: BlockerRow[];
		canEdit: boolean;
		form: ActionFeedback;
	} = $props();

	let taskDialogOpen = $state(false);
	let taskTitle = $state('');
	let taskOwnerType = $state('internal');
	let taskReqType = $state('none');
	let taskDueAt = $state(new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10));
	let taskSubmitting = $state(false);

	let blockerDialogOpen = $state(false);
	let blockerReason = $state('');
	let blockerTaskId = $state('__none__');
	let blockerSubmitting = $state(false);

	let busyTaskId = $state<number | null>(null);
	let busyBlockerId = $state<number | null>(null);

	const taskFeedback = $derived(form?.scope === 'tasks' ? form : null);
	const internalTasks = $derived(tasks.filter((t) => t.ownerType === 'internal'));
	const clientTasks = $derived(tasks.filter((t) => t.ownerType === 'client'));
	const activeBlockers = $derived(blockers.filter((b) => b.isActive));
	const resolvedBlockers = $derived(blockers.filter((b) => !b.isActive));

	const ownerItems: SelectItem[] = [
		{ value: 'internal', label: 'Internal (Tim RELAY)' },
		{ value: 'client', label: 'Klien (Tampil di Portal)' }
	];

	const requirementItems: SelectItem[] = [
		{ value: 'none', label: 'Tanpa Bukti' },
		{ value: 'link', label: 'Tautan URL' },
		{ value: 'form', label: 'Isian Formulir / Teks' },
		{ value: 'approval', label: 'Persetujuan Klien' }
	];

	const blockerTaskItems = $derived<SelectItem[]>([
		{ value: '__none__', label: 'Tidak terikat ke tugas tertentu' },
		...tasks.map((t) => ({
			value: String(t.id),
			label: `${t.title} (${taskOwnerLabels[t.ownerType]})`
		}))
	]);

	function isOverdue(task: TaskRow): boolean {
		if (task.status === 'submitted' || task.status === 'approved') return false;
		return new Date(task.dueAt).getTime() < Date.now();
	}

	function resetTaskForm() {
		taskTitle = '';
		taskOwnerType = 'internal';
		taskReqType = 'none';
		taskDueAt = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
	}

	function resetBlockerForm() {
		blockerReason = '';
		blockerTaskId = '__none__';
	}
</script>

{#snippet taskCard(task: TaskRow)}
	{@const overdue = isOverdue(task)}
	{@const safeHref = safeExternalHref(task.submittedUrl)}
	<div
		class={[
			'rounded-xl border bg-white p-4 transition-colors',
			overdue ? 'border-rose-200 bg-rose-50/30' : 'border-slate-200/80'
		].join(' ')}
	>
		<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
			<div class="min-w-0 flex-1 space-y-2">
				<div class="flex flex-wrap items-center gap-2">
					<Badge tone={task.ownerType === 'client' ? 'teal' : 'indigo'}>
						{taskOwnerLabels[task.ownerType]}
					</Badge>
					<Badge tone="neutral">{requirementTypeLabels[task.requirementType]}</Badge>
					<Badge tone={taskStatusTones[task.status]} dot>
						{taskStatusLabels[task.status]}
					</Badge>
					{#if overdue}
						<Badge tone="red">Terlambat</Badge>
					{/if}
				</div>

				<h4
					class={[
						'text-sm font-bold text-brand-slate sm:text-base',
						task.status === 'approved' && 'text-slate-500 line-through'
					]
						.filter(Boolean)
						.join(' ')}
				>
					{task.title}
				</h4>

				<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
					<span
						class={[
							'inline-flex items-center gap-1 tabular-nums',
							overdue && 'font-semibold text-rose-700'
						]
							.filter(Boolean)
							.join(' ')}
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
						<form
							method="post"
							action="?/updateTaskStatus"
							use:enhance={() => {
								busyTaskId = task.id;
								return async ({ update }) => {
									await update();
									busyTaskId = null;
								};
							}}
						>
							<input type="hidden" name="taskId" value={task.id} />
							<input type="hidden" name="status" value="in_progress" />
							<Button
								type="submit"
								variant="outline"
								size="sm"
								disabled={busyTaskId === task.id}
								class="min-h-8 px-3 text-xs"
							>
								Mulai
							</Button>
						</form>
					{/if}

					{#if task.status === 'submitted'}
						<form
							method="post"
							action="?/updateTaskStatus"
							use:enhance={() => {
								busyTaskId = task.id;
								return async ({ update }) => {
									await update();
									busyTaskId = null;
								};
							}}
						>
							<input type="hidden" name="taskId" value={task.id} />
							<input type="hidden" name="status" value="in_progress" />
							<Button
								type="submit"
								variant="outline"
								size="sm"
								disabled={busyTaskId === task.id}
								class="min-h-8 px-3 text-xs text-amber-800"
							>
								Minta Revisi
							</Button>
						</form>
					{/if}

					{#if task.status !== 'approved'}
						<form
							method="post"
							action="?/updateTaskStatus"
							use:enhance={() => {
								busyTaskId = task.id;
								return async ({ update }) => {
									await update();
									busyTaskId = null;
								};
							}}
						>
							<input type="hidden" name="taskId" value={task.id} />
							<input type="hidden" name="status" value="approved" />
							<Button
								type="submit"
								variant="teal"
								size="sm"
								disabled={busyTaskId === task.id}
								class="min-h-8 px-3 text-xs"
							>
								<CheckIcon class="size-3.5" weight="bold" aria-hidden="true" />
								<span>{task.status === 'submitted' ? 'Setujui' : 'Tandai Selesai'}</span>
							</Button>
						</form>
					{:else}
						<form
							method="post"
							action="?/updateTaskStatus"
							use:enhance={() => {
								busyTaskId = task.id;
								return async ({ update }) => {
									await update();
									busyTaskId = null;
								};
							}}
						>
							<input type="hidden" name="taskId" value={task.id} />
							<input type="hidden" name="status" value="in_progress" />
							<Button
								type="submit"
								variant="ghost"
								size="sm"
								disabled={busyTaskId === task.id}
								class="min-h-8 px-2.5 text-xs text-slate-600"
							>
								Buka Lagi
							</Button>
						</form>
					{/if}

					<form
						method="post"
						action="?/deleteTask"
						use:enhance={() => {
							busyTaskId = task.id;
							return async ({ update }) => {
								await update();
								busyTaskId = null;
							};
						}}
					>
						<input type="hidden" name="taskId" value={task.id} />
						<Button
							type="submit"
							variant="ghost"
							size="sm"
							disabled={busyTaskId === task.id}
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
{/snippet}

<div class="space-y-5">
	{#if taskFeedback?.message}
		<div
			role={taskFeedback.ok ? 'status' : 'alert'}
			class={[
				'flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm',
				taskFeedback.ok
					? taskFeedback.warning
						? 'border-amber-200 bg-amber-50 text-amber-900'
						: 'border-emerald-200 bg-emerald-50 text-emerald-900'
					: 'border-rose-200 bg-rose-50 text-rose-800'
			].join(' ')}
		>
			{#if taskFeedback.ok && !taskFeedback.warning}
				<CheckCircleIcon
					class="mt-0.5 size-4 shrink-0 text-emerald-600"
					weight="fill"
					aria-hidden="true"
				/>
			{:else if taskFeedback.warning}
				<WarningIcon
					class="mt-0.5 size-4 shrink-0 text-amber-600"
					weight="fill"
					aria-hidden="true"
				/>
			{:else}
				<WarningCircleIcon
					class="mt-0.5 size-4 shrink-0 text-rose-600"
					weight="fill"
					aria-hidden="true"
				/>
			{/if}
			<div class="space-y-0.5">
				<p class="font-medium">{taskFeedback.message}</p>
				{#if taskFeedback.warning}
					<p class="text-xs leading-relaxed">{taskFeedback.warning}</p>
				{/if}
			</div>
		</div>
	{/if}

	<div class="grid gap-5 lg:grid-cols-3">
		<!-- Tasks Column -->
		<div class="space-y-5 lg:col-span-2">
			<Card class="p-5">
				<div
					class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4"
				>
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
										{@render taskCard(task)}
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
										{@render taskCard(task)}
									{/each}
								</div>
							{/if}
						</div>
					</div>
				{/if}
			</Card>
		</div>

		<!-- Blockers Column -->
		<div class="space-y-5">
			<Card class="p-5">
				<div class="flex items-start justify-between gap-2 border-b border-slate-100 pb-4">
					<div>
						<h2 class="text-lg font-extrabold text-brand-slate">Hambatan (Blocker)</h2>
						<p class="text-xs text-slate-500">Blocker &gt; 3 hari memicu status Kesehatan Merah.</p>
					</div>
					{#if canEdit}
						<Button
							type="button"
							variant="outline"
							size="sm"
							onclick={() => (blockerDialogOpen = true)}
							class="shrink-0 px-3"
						>
							<PlusIcon class="size-3.5" weight="bold" aria-hidden="true" />
							<span>Catat</span>
						</Button>
					{/if}
				</div>

				<div class="mt-4 space-y-4">
					<div>
						<p class="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
							Blocker Aktif ({activeBlockers.length})
						</p>
						{#if activeBlockers.length === 0}
							<div
								class="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs font-medium text-emerald-900"
							>
								<ShieldCheckIcon
									class="size-4 shrink-0 text-emerald-600"
									weight="fill"
									aria-hidden="true"
								/>
								<span>Tidak ada hambatan aktif saat ini.</span>
							</div>
						{:else}
							<ul class="space-y-2.5">
								{#each activeBlockers as blocker (blocker.id)}
									<li class="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
										<div class="flex items-start gap-2">
											<ProhibitIcon
												class="mt-0.5 size-4 shrink-0 text-rose-600"
												weight="fill"
												aria-hidden="true"
											/>
											<div class="min-w-0 flex-1 space-y-1">
												<p class="text-xs leading-relaxed font-semibold text-rose-950">
													{blocker.reason}
												</p>
												{#if blocker.taskTitle}
													<p class="text-[11px] text-rose-800">
														Terkait tugas: <strong>{blocker.taskTitle}</strong>
													</p>
												{/if}
												<p class="text-[11px] text-rose-700 tabular-nums">
													Dibuka: {formatDateId(blocker.openedAt)}
												</p>
											</div>
										</div>
										{#if canEdit}
											<form
												method="post"
												action="?/resolveBlocker"
												class="mt-3"
												use:enhance={() => {
													busyBlockerId = blocker.id;
													return async ({ update }) => {
														await update();
														busyBlockerId = null;
													};
												}}
											>
												<input type="hidden" name="blockerId" value={blocker.id} />
												<Button
													type="submit"
													variant="outline"
													size="sm"
													fullWidth
													disabled={busyBlockerId === blocker.id}
													class="min-h-8 border-rose-200 bg-white text-xs text-rose-800 hover:bg-rose-50"
												>
													<CheckIcon class="size-3.5" weight="bold" aria-hidden="true" />
													<span>Selesaikan Blocker</span>
												</Button>
											</form>
										{/if}
									</li>
								{/each}
							</ul>
						{/if}
					</div>

					{#if resolvedBlockers.length > 0}
						<div class="border-t border-slate-100 pt-4">
							<p class="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
								Riwayat Terselesaikan ({resolvedBlockers.length})
							</p>
							<ul class="space-y-2">
								{#each resolvedBlockers as blocker (blocker.id)}
									<li
										class="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs text-slate-600"
									>
										<p class="font-medium text-slate-700 line-through">{blocker.reason}</p>
										<p class="mt-1 text-[11px] text-slate-500 tabular-nums">
											Dibuka {formatDateId(blocker.openedAt)}
											{#if blocker.resolvedAt}
												· Selesai {formatDateId(blocker.resolvedAt)}
											{/if}
										</p>
									</li>
								{/each}
							</ul>
						</div>
					{/if}
				</div>
			</Card>
		</div>
	</div>
</div>

<!-- Dialog: Create Task -->
<Dialog
	bind:open={taskDialogOpen}
	title="Tambah Tugas Onboarding"
	description="Tugas milik klien akan otomatis tampil di Client Portal magic link."
>
	<form
		id="create-task-form"
		method="post"
		action="?/createTask"
		class="space-y-4"
		use:enhance={() => {
			taskSubmitting = true;
			return async ({ result, update }) => {
				await update({ reset: result.type === 'success' });
				taskSubmitting = false;
				if (result.type === 'success') {
					resetTaskForm();
					taskDialogOpen = false;
				}
			};
		}}
	>
		<div class="space-y-1.5">
			<Label for="task-title">Judul Tugas</Label>
			<Input
				id="task-title"
				name="title"
				bind:value={taskTitle}
				placeholder="Contoh: Kirim akses akun Meta Ads"
				maxlength={200}
				required
			/>
		</div>

		<div class="grid gap-4 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="task-owner">Pemilik Tugas</Label>
				<Select
					id="task-owner"
					name="ownerType"
					items={ownerItems}
					bind:value={taskOwnerType}
					required
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="task-req">Kebutuhan Bukti</Label>
				<Select
					id="task-req"
					name="requirementType"
					items={requirementItems}
					bind:value={taskReqType}
					required
				/>
			</div>
		</div>

		<div class="space-y-1.5">
			<Label for="task-due">Tenggat Waktu</Label>
			<Input id="task-due" name="dueAt" type="date" bind:value={taskDueAt} required />
		</div>
	</form>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (taskDialogOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="create-task-form"
			variant="blue"
			size="sm"
			disabled={taskSubmitting}
		>
			{taskSubmitting ? 'Menyimpan...' : 'Simpan Tugas'}
		</Button>
	{/snippet}
</Dialog>

<!-- Dialog: Add Manual Blocker -->
<Dialog
	bind:open={blockerDialogOpen}
	title="Catat Hambatan (Blocker) Manual"
	description="Tambahkan kendala operasional atau menunggu respons dari pihak klien."
>
	<form
		id="add-blocker-form"
		method="post"
		action="?/addBlocker"
		class="space-y-4"
		use:enhance={() => {
			blockerSubmitting = true;
			return async ({ result, update }) => {
				await update({ reset: result.type === 'success' });
				blockerSubmitting = false;
				if (result.type === 'success') {
					resetBlockerForm();
					blockerDialogOpen = false;
				}
			};
		}}
	>
		<div class="space-y-1.5">
			<Label for="blocker-reason">Alasan Hambatan</Label>
			<Textarea
				id="blocker-reason"
				name="reason"
				bind:value={blockerReason}
				placeholder="Jelaskan hambatan yang sedang dialami..."
				maxlength={1000}
				required
			/>
		</div>

		<div class="space-y-1.5">
			<Label for="blocker-task">Terkait Tugas (Opsional)</Label>
			<Select id="blocker-task" name="taskId" items={blockerTaskItems} bind:value={blockerTaskId} />
		</div>
	</form>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (blockerDialogOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="add-blocker-form"
			variant="dark"
			size="sm"
			disabled={blockerSubmitting}
		>
			{blockerSubmitting ? 'Menyimpan...' : 'Tambahkan Blocker'}
		</Button>
	{/snippet}
</Dialog>
