<script lang="ts">
	import { CalendarIcon, CheckCircleIcon, ClockIcon, ShieldCheckIcon } from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { formatDateId } from '#lib/shared/format.ts';
	import type { BadgeTone } from '#lib/shared/labels.ts';
	import type { PortalTask } from '../types.ts';

	let { tasks }: { tasks: PortalTask[] } = $props();

	const completedCount = $derived(tasks.filter((task) => task.status === 'approved').length);

	function getInternalStatusMeta(task: PortalTask): { label: string; tone: BadgeTone } {
		if (task.status === 'approved') return { label: 'Selesai', tone: 'green' };
		if (task.status === 'in_progress' || task.status === 'submitted') {
			return { label: 'Dikerjakan', tone: 'blue' };
		}
		return { label: 'Terjadwal', tone: 'neutral' };
	}
</script>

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
		{#if tasks.length > 0}
			<span class="text-xs font-semibold text-slate-600 tabular-nums">
				{completedCount} dari {tasks.length} selesai
			</span>
		{/if}
	</div>

	{#if tasks.length === 0}
		<EmptyState
			title="Belum ada agenda internal"
			description="Tahapan pekerjaan dari tim RELAY akan muncul di sini setelah onboarding dimulai."
		/>
	{:else}
		<Card class="overflow-hidden">
			<ul class="divide-y divide-slate-200/80">
				{#each tasks as task (task.id)}
					{@const statusMeta = getInternalStatusMeta(task)}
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
									<span class="block size-5 rounded-full border-2 border-slate-300 bg-white"></span>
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

						<Badge tone={statusMeta.tone} dot class="shrink-0 self-start sm:self-center">
							{statusMeta.label}
						</Badge>
					</li>
				{/each}
			</ul>
		</Card>
	{/if}
</section>
