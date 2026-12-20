<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowSquareOutIcon,
		CalendarIcon,
		CheckCircleIcon,
		CircleNotchIcon,
		ClockIcon,
		FileTextIcon,
		HourglassIcon,
		LinkIcon,
		ListChecksIcon,
		LockIcon,
		PackageIcon,
		PaperPlaneTiltIcon,
		SealCheckIcon,
		ShieldCheckIcon,
		UserIcon,
		WarningCircleIcon,
		WarningIcon
	} from 'phosphor-svelte';
	import meshNetwork from '#lib/assets/images/mesh-network.webp';
	import Badge, { type BadgeTone } from '#lib/components/ui/Badge.svelte';
	import BrandLogo from '#lib/components/ui/BrandLogo.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Progress, { type ProgressTone } from '#lib/components/ui/Progress.svelte';
	import Separator from '#lib/components/ui/Separator.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { formatDateId, safeExternalHref } from '#lib/format.ts';

	type AccountStatus = 'onboarding' | 'blocked_by_client' | 'active';
	type TaskStatus = 'pending' | 'in_progress' | 'submitted' | 'approved';
	type RequirementType = 'link' | 'form' | 'approval' | 'none';

	type PortalTask = {
		id: number;
		title: string;
		ownerType: 'internal' | 'client';
		requirementType: RequirementType;
		status: TaskStatus;
		dueAt: string;
		submittedUrl: string | null;
		submittedText: string | null;
		position: number;
		isOverdue: boolean;
	};

	type PortalData = {
		account: {
			organizationName: string;
			packageName: string | null;
			accountManagerName: string | null;
			status: AccountStatus;
			slaTargetDays: number;
		};
		tasks: PortalTask[];
		activeBlockers: {
			count: number;
			titles: string[];
		};
		progress: {
			total: number;
			completed: number;
			submitted: number;
		};
	};

	type PortalFormState = {
		success: boolean;
		taskId: number | null;
		message: string;
		submittedUrl?: string;
		submittedText?: string;
	} | null;

	const accountStatusMeta: Record<AccountStatus, { label: string; tone: BadgeTone }> = {
		onboarding: { label: 'Sedang Berjalan', tone: 'blue' },
		blocked_by_client: { label: 'Menunggu Tindakan Anda', tone: 'red' },
		active: { label: 'Onboarding Selesai', tone: 'green' }
	};

	const requirementMeta: Record<RequirementType, { label: string; tone: BadgeTone }> = {
		link: { label: 'Tautan Eksternal', tone: 'cyan' },
		form: { label: 'Formulir', tone: 'indigo' },
		approval: { label: 'Persetujuan', tone: 'teal' },
		none: { label: 'Konfirmasi', tone: 'neutral' }
	};

	let { data, form }: { data: PortalData; form: PortalFormState } = $props();

	let submittingTaskId = $state<number | null>(null);
	let editingTaskIds = $state<Record<number, boolean>>({});

	const clientTasks = $derived(data.tasks.filter((task) => task.ownerType === 'client'));
	const internalTasks = $derived(data.tasks.filter((task) => task.ownerType === 'internal'));

	const clientActionCount = $derived(
		clientTasks.filter((task) => task.status !== 'submitted' && task.status !== 'approved').length
	);
	const internalCompletedCount = $derived(
		internalTasks.filter((task) => task.status === 'approved').length
	);

	const statusInfo = $derived(accountStatusMeta[data.account.status]);
	const progressTone = $derived<ProgressTone>(
		data.account.status === 'active'
			? 'teal'
			: data.account.status === 'blocked_by_client'
				? 'rose'
				: 'relay'
	);
	const progressPercent = $derived(
		data.progress.total > 0 ? Math.round((data.progress.completed / data.progress.total) * 100) : 0
	);

	function getTaskStatusMeta(task: PortalTask): { label: string; tone: BadgeTone } {
		if (task.status === 'approved') return { label: 'Selesai', tone: 'green' };
		if (task.status === 'submitted') return { label: 'Menunggu Verifikasi', tone: 'yellow' };
		if (task.isOverdue) return { label: 'Melewati Tenggat', tone: 'red' };
		if (task.status === 'in_progress') return { label: 'Dalam Proses', tone: 'blue' };
		return { label: 'Menunggu Anda', tone: 'neutral' };
	}

	function getInternalStatusMeta(task: PortalTask): { label: string; tone: BadgeTone } {
		if (task.status === 'approved') return { label: 'Selesai', tone: 'green' };
		if (task.status === 'in_progress' || task.status === 'submitted') {
			return { label: 'Dikerjakan', tone: 'blue' };
		}
		return { label: 'Terjadwal', tone: 'neutral' };
	}

	function isEditing(task: PortalTask): boolean {
		if (task.status === 'approved') return false;
		if (form && !form.success && form.taskId === task.id) return true;
		return Boolean(editingTaskIds[task.id]);
	}

	function showForm(task: PortalTask): boolean {
		return task.status === 'pending' || task.status === 'in_progress' || isEditing(task);
	}

	function setEditing(taskId: number, editing: boolean) {
		editingTaskIds = { ...editingTaskIds, [taskId]: editing };
	}

	function getInitialUrl(task: PortalTask): string {
		if (form && !form.success && form.taskId === task.id && typeof form.submittedUrl === 'string') {
			return form.submittedUrl;
		}
		return task.submittedUrl ?? '';
	}

	function getInitialText(task: PortalTask): string {
		if (
			form &&
			!form.success &&
			form.taskId === task.id &&
			typeof form.submittedText === 'string'
		) {
			return form.submittedText;
		}
		return task.submittedText ?? '';
	}
</script>

<div class="relative flex min-h-dvh flex-col overflow-x-clip bg-brand-surface">
	<img
		src={meshNetwork}
		alt=""
		aria-hidden="true"
		loading="eager"
		class="pointer-events-none fixed top-0 left-1/2 w-[960px] max-w-none -translate-x-1/2 -translate-y-1/4 opacity-[0.14]"
	/>

	<div
		class="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-7 sm:px-6 sm:py-10"
	>
		<header class="mb-7 flex flex-wrap items-center justify-between gap-4">
			<a href="/" aria-label="RELAY Beranda" class="rounded-md">
				<BrandLogo />
			</a>
			<Badge tone="neutral" class="px-3 py-1">
				<ShieldCheckIcon class="size-3.5 text-brand-teal" weight="fill" aria-hidden="true" />
				<span>Portal Klien</span>
			</Badge>
		</header>

		<Card accent class="p-6 pt-8 sm:p-8 sm:pt-10">
			<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<div class="min-w-0">
					<span
						class="accent-skew-banner inline-block bg-relay px-3.5 py-1 text-[10px] font-bold tracking-[0.12em] text-white uppercase"
					>
						Onboarding Klien
					</span>
					<h1 class="mt-3 text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
						{data.account.organizationName}
					</h1>
					<p class="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600">
						Pantau progres implementasi dan kirimkan dokumen yang diperlukan agar tim kami dapat
						menjaga jadwal peluncuran Anda tepat waktu.
					</p>
				</div>

				<Badge tone={statusInfo.tone} dot class="shrink-0 self-start px-3 py-1 text-xs">
					{statusInfo.label}
				</Badge>
			</div>

			<div class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
				<div
					class="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5"
				>
					<div
						class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-blue shadow-2xs ring-1 ring-slate-200/80"
					>
						<PackageIcon class="size-4" weight="duotone" aria-hidden="true" />
					</div>
					<div class="min-w-0">
						<p class="text-[11px] font-semibold tracking-[0.04em] text-slate-500 uppercase">
							Paket Layanan
						</p>
						<p class="truncate text-sm font-bold text-brand-slate">
							{data.account.packageName ?? 'Paket Kustom'}
						</p>
					</div>
				</div>

				<div
					class="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5"
				>
					<div
						class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-teal shadow-2xs ring-1 ring-slate-200/80"
					>
						<UserIcon class="size-4" weight="duotone" aria-hidden="true" />
					</div>
					<div class="min-w-0">
						<p class="text-[11px] font-semibold tracking-[0.04em] text-slate-500 uppercase">
							Account Manager
						</p>
						<p class="truncate text-sm font-bold text-brand-slate">
							{data.account.accountManagerName ?? 'Tim RELAY'}
						</p>
					</div>
				</div>

				<div
					class="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5"
				>
					<div
						class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-indigo shadow-2xs ring-1 ring-slate-200/80"
					>
						<ClockIcon class="size-4" weight="duotone" aria-hidden="true" />
					</div>
					<div class="min-w-0">
						<p class="text-[11px] font-semibold tracking-[0.04em] text-slate-500 uppercase">
							Target Onboarding
						</p>
						<p class="truncate text-sm font-bold text-brand-slate tabular-nums">
							{data.account.slaTargetDays} hari
						</p>
					</div>
				</div>
			</div>

			<Separator decorative class="my-6" />

			<div class="space-y-2.5">
				<div class="flex flex-wrap items-baseline justify-between gap-2">
					<div class="flex items-center gap-2">
						<span class="text-sm font-bold text-brand-slate">Progres Keseluruhan</span>
						<span class="text-xs font-semibold text-slate-500 tabular-nums">
							{progressPercent}%
						</span>
					</div>
					<p class="text-sm font-semibold text-slate-700 tabular-nums">
						{data.progress.completed} dari {data.progress.total} langkah selesai
						{#if data.progress.submitted > 0}
							<span class="font-medium text-amber-700">
								· {data.progress.submitted} menunggu verifikasi
							</span>
						{/if}
					</p>
				</div>
				<Progress
					value={data.progress.completed}
					max={Math.max(1, data.progress.total)}
					tone={progressTone}
					aria-label="Progres onboarding"
					class="h-2.5"
				/>
			</div>
		</Card>

		{#if data.account.status === 'blocked_by_client'}
			<div
				role="alert"
				class="mt-6 flex items-start gap-3.5 rounded-2xl border border-rose-200 bg-rose-50/95 p-4 text-rose-900 shadow-sm sm:p-5"
			>
				<div
					class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 ring-1 ring-amber-200/80"
				>
					<WarningIcon class="size-5" weight="fill" aria-hidden="true" />
				</div>
				<div class="min-w-0 flex-1">
					<h2 class="text-sm font-bold text-rose-900 sm:text-base">
						Jadwal onboarding sementara terjeda — menunggu tindakan Anda
					</h2>
					<p class="mt-1 text-sm leading-relaxed text-rose-800/90">
						{#if data.activeBlockers.count > 0}
							Terdapat {data.activeBlockers.count} kebutuhan yang melewati tenggat waktu. Kirimkan data
							berikut agar tim RELAY dapat langsung melanjutkan jadwal Anda:
						{:else}
							Terdapat kebutuhan yang melewati tenggat waktu. Lengkapi tugas yang ditandai di bawah
							agar jadwal onboarding dapat dilanjutkan secara otomatis.
						{/if}
					</p>
					{#if data.activeBlockers.titles.length > 0}
						<ul class="mt-2.5 list-disc space-y-1 pl-5 text-sm font-semibold text-rose-900">
							{#each data.activeBlockers.titles as title (title)}
								<li>{title}</li>
							{/each}
						</ul>
					{/if}
				</div>
			</div>
		{/if}

		{#if form && !form.success && form.taskId === null && form.message}
			<div
				role="alert"
				class="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
			>
				<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
				<span>{form.message}</span>
			</div>
		{/if}

		<section aria-labelledby="client-tasks-heading" class="mt-8">
			<div class="mb-4 flex flex-wrap items-center justify-between gap-2">
				<div class="flex items-center gap-2.5">
					<div
						class="flex size-8 items-center justify-center rounded-lg bg-brand-blue/10 text-brand-blue"
					>
						<ListChecksIcon class="size-4" weight="bold" aria-hidden="true" />
					</div>
					<h2 id="client-tasks-heading" class="text-lg font-extrabold text-brand-slate">
						Tugas Anda
					</h2>
				</div>
				{#if clientTasks.length > 0}
					<Badge tone={clientActionCount > 0 ? 'blue' : 'green'}>
						{clientActionCount > 0 ? `${clientActionCount} perlu tindakan` : 'Semua telah dikirim'}
					</Badge>
				{/if}
			</div>

			{#if clientTasks.length === 0}
				<EmptyState
					title="Belum ada tugas klien"
					description="Saat ini tidak ada tautan, formulir, atau persetujuan yang perlu Anda kirimkan."
				>
					{#snippet icon()}
						<CheckCircleIcon class="size-6 text-brand-teal" weight="duotone" aria-hidden="true" />
					{/snippet}
				</EmptyState>
			{:else}
				<div class="space-y-4">
					{#each clientTasks as task, index (task.id)}
						{@const taskStatus = getTaskStatusMeta(task)}
						{@const reqMeta = requirementMeta[task.requirementType]}
						{@const safeHref = safeExternalHref(task.submittedUrl)}
						{@const taskError =
							form && !form.success && form.taskId === task.id ? form.message : null}
						{@const taskSuccess =
							form && form.success && form.taskId === task.id ? form.message : null}
						{@const isSubmitting = submittingTaskId === task.id}

						<Card
							class={[
								'p-5 transition-colors sm:p-6',
								task.isOverdue && 'border-rose-300 ring-1 ring-rose-200/80'
							]
								.filter(Boolean)
								.join(' ')}
						>
							<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
								<div class="flex min-w-0 items-start gap-3">
									<div
										class={[
											'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums',
											task.status === 'approved'
												? 'bg-emerald-100 text-emerald-700'
												: task.status === 'submitted'
													? 'bg-amber-100 text-amber-700'
													: task.isOverdue
														? 'bg-rose-100 text-rose-700'
														: 'bg-slate-100 text-slate-700'
										].join(' ')}
										aria-hidden="true"
									>
										{#if task.status === 'approved'}
											<CheckCircleIcon class="size-5" weight="fill" />
										{:else if task.status === 'submitted'}
											<HourglassIcon class="size-4" weight="fill" />
										{:else if task.isOverdue}
											<WarningCircleIcon class="size-5" weight="fill" />
										{:else}
											{index + 1}
										{/if}
									</div>

									<div class="min-w-0">
										<h3 class="text-base font-bold text-brand-slate">{task.title}</h3>
										<div class="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
											<Badge tone={reqMeta.tone}>
												{#if task.requirementType === 'link'}
													<LinkIcon class="size-3" weight="bold" aria-hidden="true" />
												{:else if task.requirementType === 'form'}
													<FileTextIcon class="size-3" weight="bold" aria-hidden="true" />
												{:else if task.requirementType === 'approval'}
													<SealCheckIcon class="size-3" weight="bold" aria-hidden="true" />
												{/if}
												<span>{reqMeta.label}</span>
											</Badge>
											<span
												class={[
													'inline-flex items-center gap-1 font-medium',
													task.isOverdue ? 'text-rose-700' : 'text-slate-600'
												].join(' ')}
											>
												<CalendarIcon class="size-3.5" aria-hidden="true" />
												<span>Tenggat: {formatDateId(task.dueAt)}</span>
											</span>
										</div>
									</div>
								</div>

								<Badge tone={taskStatus.tone} dot class="shrink-0 self-start">
									{taskStatus.label}
								</Badge>
							</div>

							{#if taskSuccess}
								<div
									role="status"
									class="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
								>
									<CheckCircleIcon
										class="mt-0.5 size-4 shrink-0"
										weight="fill"
										aria-hidden="true"
									/>
									<span>{taskSuccess}</span>
								</div>
							{/if}

							{#if task.status === 'approved'}
								<div
									class="mt-4 space-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 text-sm text-emerald-900"
								>
									<p class="font-semibold">Tahap ini telah disetujui dan selesai.</p>
									{#if safeHref}
										<a
											href={safeHref}
											target="_blank"
											rel="noopener noreferrer"
											class="inline-flex max-w-full items-center gap-1.5 font-semibold break-all text-brand-blue underline-offset-4 hover:underline"
										>
											<span>{safeHref}</span>
											<ArrowSquareOutIcon class="size-3.5 shrink-0" aria-hidden="true" />
										</a>
									{/if}
									{#if task.submittedText}
										<p class="leading-relaxed break-words whitespace-pre-line text-emerald-900/90">
											{task.submittedText}
										</p>
									{/if}
								</div>
							{:else if !showForm(task)}
								<div
									class="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 sm:flex-row sm:items-start sm:justify-between"
								>
									<div class="min-w-0 space-y-1.5 text-sm text-amber-950">
										<p class="font-semibold">Kiriman diterima — menunggu verifikasi tim RELAY.</p>
										{#if safeHref}
											<a
												href={safeHref}
												target="_blank"
												rel="noopener noreferrer"
												class="inline-flex max-w-full items-center gap-1.5 font-semibold break-all text-brand-blue underline-offset-4 hover:underline"
											>
												<span>{safeHref}</span>
												<ArrowSquareOutIcon class="size-3.5 shrink-0" aria-hidden="true" />
											</a>
										{/if}
										{#if task.submittedText}
											<p class="leading-relaxed break-words whitespace-pre-line text-amber-900/90">
												{task.submittedText}
											</p>
										{/if}
									</div>

									<Button
										type="button"
										variant="outline"
										size="sm"
										class="shrink-0 self-start"
										onclick={() => setEditing(task.id, true)}
									>
										Perbarui
									</Button>
								</div>
							{:else}
								<form
									method="post"
									action="?/submitRequirement"
									class="mt-4 space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4"
									use:enhance={() => {
										submittingTaskId = task.id;
										return async ({ result, update }) => {
											await update({ reset: result.type === 'success' });
											if (result.type === 'success') {
												setEditing(task.id, false);
											}
											submittingTaskId = null;
										};
									}}
								>
									<input type="hidden" name="taskId" value={task.id} />

									{#if taskError}
										<div
											id="task-error-{task.id}"
											role="alert"
											class="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
										>
											<WarningCircleIcon
												class="mt-0.5 size-4 shrink-0"
												weight="fill"
												aria-hidden="true"
											/>
											<span>{taskError}</span>
										</div>
									{/if}

									{#if task.requirementType === 'link'}
										<div class="space-y-1.5">
											<Label for="url-{task.id}">Tautan Dokumen atau Aset</Label>
											<Input
												id="url-{task.id}"
												name="submittedUrl"
												type="url"
												value={getInitialUrl(task)}
												placeholder="https://drive.google.com/... atau Figma / Notion"
												maxlength={2048}
												spellcheck="false"
												autocorrect="off"
												autocapitalize="none"
												required
												aria-invalid={taskError ? 'true' : undefined}
												aria-describedby={taskError
													? `task-error-${task.id}`
													: `url-hint-${task.id}`}
											/>
											<p id="url-hint-{task.id}" class="text-xs leading-relaxed text-slate-500">
												Gunakan tautan Google Drive, Figma, Notion, atau sumber web lain dengan
												awalan https:// atau http://. Pastikan akses lihat aktif untuk tim RELAY.
											</p>
										</div>

										<div class="space-y-1.5">
											<Label for="note-{task.id}">
												Catatan Tambahan
												<span class="font-normal text-slate-500">(opsional)</span>
											</Label>
											<Textarea
												id="note-{task.id}"
												name="submittedText"
												rows={2}
												maxlength={4000}
												value={getInitialText(task)}
												placeholder="Tambahkan konteks atau panduan mengakses berkas jika diperlukan."
											/>
										</div>
									{:else if task.requirementType === 'form'}
										<div class="space-y-1.5">
											<Label for="text-{task.id}">Jawaban / Informasi yang Diminta</Label>
											<Textarea
												id="text-{task.id}"
												name="submittedText"
												rows={4}
												maxlength={4000}
												value={getInitialText(task)}
												placeholder="Tuliskan detail yang diperlukan oleh tim RELAY di sini..."
												required
												aria-invalid={taskError ? 'true' : undefined}
												aria-describedby={taskError
													? `task-error-${task.id}`
													: `form-hint-${task.id}`}
											/>
											<p id="form-hint-{task.id}" class="text-xs text-slate-500">
												Maksimal 4.000 karakter. Hindari menuliskan kata sandi pribadi secara
												langsung jika tidak diminta.
											</p>
										</div>
									{:else if task.requirementType === 'approval'}
										<div
											class="rounded-xl border border-teal-200/80 bg-teal-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-teal-900"
										>
											Dengan menyetujui tahap ini, Anda mengonfirmasi bahwa deliverable atau rencana
											yang dibagikan tim RELAY sudah sesuai untuk dilanjutkan.
										</div>
										<div class="space-y-1.5">
											<Label for="approve-note-{task.id}">
												Nama / Catatan Penyetuju
												<span class="font-normal text-slate-500">(opsional)</span>
											</Label>
											<Input
												id="approve-note-{task.id}"
												name="submittedText"
												type="text"
												maxlength={4000}
												value={getInitialText(task)}
												placeholder="Contoh: Disetujui oleh Budi Santoso"
											/>
										</div>
									{:else}
										<div class="space-y-1.5">
											<Label for="confirm-note-{task.id}">
												Catatan Konfirmasi
												<span class="font-normal text-slate-500">(opsional)</span>
											</Label>
											<Textarea
												id="confirm-note-{task.id}"
												name="submittedText"
												rows={2}
												maxlength={4000}
												value={getInitialText(task)}
												placeholder="Tambahkan catatan singkat jika diperlukan."
											/>
										</div>
									{/if}

									<div class="flex flex-wrap items-center gap-2.5 pt-1">
										{#if task.requirementType === 'approval'}
											<Button type="submit" variant="teal" size="sm" disabled={isSubmitting}>
												{#if isSubmitting}
													<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
													<span>Menyetujui...</span>
												{:else}
													<SealCheckIcon class="size-4" weight="bold" aria-hidden="true" />
													<span>Setujui Tahap Ini</span>
												{/if}
											</Button>
										{:else}
											<Button type="submit" variant="primaryBlue" size="sm" disabled={isSubmitting}>
												{#if isSubmitting}
													<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
													<span>Mengirim...</span>
												{:else}
													<PaperPlaneTiltIcon class="size-4" weight="bold" aria-hidden="true" />
													<span>
														{#if task.requirementType === 'link'}
															Kirim Tautan
														{:else if task.requirementType === 'form'}
															Kirim Jawaban
														{:else}
															Konfirmasi Selesai
														{/if}
													</span>
												{/if}
											</Button>
										{/if}

										{#if task.status === 'submitted'}
											<Button
												type="button"
												variant="ghost"
												size="sm"
												disabled={isSubmitting}
												onclick={() => setEditing(task.id, false)}
											>
												Batal
											</Button>
										{/if}
									</div>
								</form>
							{/if}
						</Card>
					{/each}
				</div>
			{/if}
		</section>

		<section aria-labelledby="relay-tasks-heading" class="mt-9">
			<div class="mb-4 flex flex-wrap items-center justify-between gap-2">
				<div class="flex items-center gap-2.5">
					<div
						class="flex size-8 items-center justify-center rounded-lg bg-brand-teal/15 text-teal-700"
					>
						<ShieldCheckIcon class="size-4" weight="bold" aria-hidden="true" />
					</div>
					<h2 id="relay-tasks-heading" class="text-lg font-extrabold text-brand-slate">
						Progres Tim RELAY
					</h2>
				</div>
				{#if internalTasks.length > 0}
					<span class="text-xs font-semibold text-slate-600 tabular-nums">
						{internalCompletedCount} dari {internalTasks.length} selesai
					</span>
				{/if}
			</div>

			{#if internalTasks.length === 0}
				<EmptyState
					title="Belum ada agenda internal"
					description="Tahapan pekerjaan dari tim RELAY akan muncul di sini setelah onboarding dimulai."
				/>
			{:else}
				<Card class="overflow-hidden">
					<ul class="divide-y divide-slate-200/80">
						{#each internalTasks as task (task.id)}
							{@const internalStatus = getInternalStatusMeta(task)}
							<li
								class="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
							>
								<div class="flex min-w-0 items-start gap-3">
									<div class="mt-0.5 shrink-0" aria-hidden="true">
										{#if task.status === 'approved'}
											<CheckCircleIcon class="size-5 text-emerald-500" weight="fill" />
										{:else if task.status === 'in_progress' || task.status === 'submitted'}
											<ClockIcon class="size-5 text-brand-blue" weight="fill" />
										{:else}
											<span class="block size-5 rounded-full border-2 border-slate-300 bg-white"
											></span>
										{/if}
									</div>
									<div class="min-w-0">
										<p class="text-sm font-semibold text-brand-slate">{task.title}</p>
										<p class="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
											<CalendarIcon class="size-3.5" aria-hidden="true" />
											<span>Target: {formatDateId(task.dueAt)}</span>
										</p>
									</div>
								</div>

								<Badge tone={internalStatus.tone} dot class="shrink-0 self-start sm:self-center">
									{internalStatus.label}
								</Badge>
							</li>
						{/each}
					</ul>
				</Card>
			{/if}
		</section>

		<footer class="mt-auto pt-10 pb-2 text-center">
			<Separator decorative class="mb-6" />
			<p class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
				<LockIcon class="size-3.5 text-slate-400" weight="bold" aria-hidden="true" />
				<span>Portal Klien RELAY — Akses aman tanpa kata sandi.</span>
			</p>
		</footer>
	</div>
</div>
