<script lang="ts">
	import {
		ArrowSquareOutIcon,
		CalendarIcon,
		CheckCircleIcon,
		FileTextIcon,
		HourglassIcon,
		LinkIcon,
		SealCheckIcon,
		WarningCircleIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import { formatDateId, safeExternalHref } from '#lib/shared/format.ts';
	import type { BadgeTone } from '#lib/shared/labels.ts';
	import PortalRequirementForm from './PortalRequirementForm.svelte';
	import type { PortalTask, RequirementType } from '../types.ts';

	const requirementBadgeMeta: Record<RequirementType, { label: string; tone: BadgeTone }> = {
		link: { label: 'Tautan Eksternal', tone: 'cyan' },
		form: { label: 'Formulir', tone: 'indigo' },
		approval: { label: 'Persetujuan', tone: 'teal' },
		none: { label: 'Konfirmasi', tone: 'neutral' }
	};

	let {
		task,
		stepNumber
	}: {
		task: PortalTask;
		stepNumber: number;
	} = $props();

	let editing = $state(false);

	const safeHref = $derived(safeExternalHref(task.submittedUrl));
	const requirementMeta = $derived(requirementBadgeMeta[task.requirementType]);

	const statusMeta = $derived.by<{ label: string; tone: BadgeTone }>(() => {
		if (task.status === 'approved') return { label: 'Selesai', tone: 'green' };
		if (task.status === 'submitted') return { label: 'Menunggu Verifikasi', tone: 'yellow' };
		if (task.isOverdue) return { label: 'Melewati Tenggat', tone: 'red' };
		if (task.status === 'in_progress') return { label: 'Dalam Proses', tone: 'blue' };
		return { label: 'Menunggu Anda', tone: 'neutral' };
	});

	const showForm = $derived(
		task.status === 'pending' ||
			task.status === 'in_progress' ||
			(task.status === 'submitted' && editing)
	);
</script>

{#snippet submittedEvidence(textToneClass: string)}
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
		<p class={['leading-relaxed break-words whitespace-pre-line', textToneClass]}>
			{task.submittedText}
		</p>
	{/if}
{/snippet}

<Card
	class={[
		'p-5 transition-colors sm:p-6',
		task.isOverdue && 'border-rose-300 ring-1 ring-rose-200/80'
	]}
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
				]}
				aria-hidden="true"
			>
				{#if task.status === 'approved'}
					<CheckCircleIcon class="size-5" weight="fill" />
				{:else if task.status === 'submitted'}
					<HourglassIcon class="size-4" weight="fill" />
				{:else if task.isOverdue}
					<WarningCircleIcon class="size-5" weight="fill" />
				{:else}
					{stepNumber}
				{/if}
			</div>

			<div class="min-w-0">
				<h3 class="text-base font-bold text-brand-slate">{task.title}</h3>
				<div class="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
					<Badge tone={requirementMeta.tone}>
						{#if task.requirementType === 'link'}
							<LinkIcon class="size-3" weight="bold" aria-hidden="true" />
						{:else if task.requirementType === 'form'}
							<FileTextIcon class="size-3" weight="bold" aria-hidden="true" />
						{:else if task.requirementType === 'approval'}
							<SealCheckIcon class="size-3" weight="bold" aria-hidden="true" />
						{/if}
						<span>{requirementMeta.label}</span>
					</Badge>
					<span
						class={[
							'inline-flex items-center gap-1 font-medium',
							task.isOverdue ? 'text-rose-700' : 'text-slate-600'
						]}
					>
						<CalendarIcon class="size-3.5" aria-hidden="true" />
						<span>Tenggat: {formatDateId(task.dueAt)}</span>
					</span>
				</div>
			</div>
		</div>

		<Badge tone={statusMeta.tone} dot class="shrink-0 self-start">{statusMeta.label}</Badge>
	</div>

	{#if task.status === 'approved'}
		<div
			class="mt-4 space-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 text-sm text-emerald-900"
		>
			<p class="font-semibold">Tahap ini telah disetujui dan selesai.</p>
			{@render submittedEvidence('text-emerald-900/90')}
		</div>
	{:else if !showForm}
		<div
			class="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 sm:flex-row sm:items-start sm:justify-between"
		>
			<div class="min-w-0 space-y-1.5 text-sm text-amber-950">
				<p class="font-semibold">Kiriman diterima — menunggu verifikasi tim RELAY.</p>
				{@render submittedEvidence('text-amber-900/90')}
			</div>

			<Button
				type="button"
				variant="outline"
				size="sm"
				class="shrink-0 self-start"
				onclick={() => (editing = true)}
			>
				Perbarui
			</Button>
		</div>
	{:else}
		<PortalRequirementForm
			{task}
			onSubmitted={() => (editing = false)}
			onCancel={task.status === 'submitted' ? () => (editing = false) : undefined}
		/>
	{/if}
</Card>
