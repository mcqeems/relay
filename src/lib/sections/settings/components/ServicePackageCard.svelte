<script lang="ts">
	import {
		CaretDownIcon,
		ListChecksIcon,
		PencilSimpleIcon,
		PlusIcon,
		TrashIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import { requirementTypeMeta, taskOwnerMeta } from '#lib/shared/labels.ts';
	import type { ServicePackageRow, TaskTemplateRow } from '../types.ts';

	let {
		servicePackage,
		onEditPackage,
		onDeletePackage,
		onCreateTemplate,
		onEditTemplate,
		onDeleteTemplate
	}: {
		servicePackage: ServicePackageRow;
		onEditPackage: (pkg: ServicePackageRow) => void;
		onDeletePackage: (pkg: ServicePackageRow) => void;
		onCreateTemplate: (pkg: ServicePackageRow) => void;
		onEditTemplate: (template: TaskTemplateRow) => void;
		onDeleteTemplate: (template: TaskTemplateRow) => void;
	} = $props();
</script>

<Card class="overflow-hidden shadow-sm">
	<div
		class="flex flex-col gap-4 border-b border-slate-200/80 bg-brand-surface/50 px-6 py-5 sm:flex-row sm:items-start sm:justify-between"
	>
		<div class="min-w-0 space-y-1.5">
			<div class="flex flex-wrap items-center gap-2">
				<h3 class="text-base font-extrabold text-brand-slate">{servicePackage.name}</h3>
				<Badge tone="teal">SLA {servicePackage.defaultSlaDays} hari</Badge>
				<Badge tone="neutral">{servicePackage.templates.length} template</Badge>
			</div>
			{#if servicePackage.description}
				<p class="max-w-2xl text-sm leading-relaxed text-slate-600">
					{servicePackage.description}
				</p>
			{/if}
			<p class="text-xs text-slate-500 tabular-nums">
				Digunakan oleh {servicePackage.dealCount} deal · {servicePackage.briefCount} brief ·
				{servicePackage.accountCount} akun
			</p>
		</div>

		<div class="flex shrink-0 flex-wrap items-center gap-2">
			<Button
				type="button"
				variant="outline"
				size="sm"
				class="min-h-9 px-3"
				onclick={() => onEditPackage(servicePackage)}
			>
				<PencilSimpleIcon class="size-4" aria-hidden="true" />
				<span>Ubah Paket</span>
			</Button>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				class="min-h-9 px-3 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
				onclick={() => onDeletePackage(servicePackage)}
			>
				<TrashIcon class="size-4" aria-hidden="true" />
				<span>Hapus</span>
			</Button>
		</div>
	</div>

	<details class="group template-disclosure">
		<summary
			class="group/summary flex cursor-pointer list-none items-center justify-between gap-3 px-6 py-3.5 text-slate-500 transition-colors select-none hover:bg-slate-100/80 hover:text-brand-slate focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-blue [&::-webkit-details-marker]:hidden"
		>
			<span class="flex items-center gap-2 text-xs font-bold tracking-[0.06em] uppercase">
				<ListChecksIcon class="size-4 shrink-0" aria-hidden="true" />
				<span>Template Tugas Onboarding</span>
				<span class="font-semibold text-slate-400 tabular-nums group-hover/summary:text-slate-500">
					({servicePackage.templates.length})
				</span>
			</span>
			<CaretDownIcon
				class="size-4 shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-180 group-hover/summary:text-brand-slate motion-reduce:transition-none"
				weight="bold"
				aria-hidden="true"
			/>
		</summary>

		<div class="border-t border-slate-200/70 px-6 py-4">
			<div class="mb-3 flex justify-end">
				<Button
					type="button"
					variant="outline"
					size="sm"
					class="min-h-8 px-3 text-xs"
					onclick={() => onCreateTemplate(servicePackage)}
				>
					<PlusIcon class="size-3.5" weight="bold" aria-hidden="true" />
					<span>Tambah Template</span>
				</Button>
			</div>

			{#if servicePackage.templates.length === 0}
				<p
					class="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center text-sm text-slate-500"
				>
					Belum ada template tugas untuk paket ini.
				</p>
			{:else}
				<div class="overflow-x-auto rounded-xl border border-slate-200/80">
					<table class="w-full min-w-[600px] border-collapse text-left text-sm">
						<thead
							class="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold tracking-[0.05em] text-slate-500 uppercase"
						>
							<tr>
								<th class="px-4 py-2.5">Urut</th>
								<th class="px-4 py-2.5">Judul Tugas</th>
								<th class="px-4 py-2.5">Pemilik</th>
								<th class="px-4 py-2.5">Bukti</th>
								<th class="px-4 py-2.5">Tenggat</th>
								<th class="px-4 py-2.5 text-right">Aksi</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-slate-200/60">
							{#each servicePackage.templates as template (template.id)}
								{@const ownerMeta = taskOwnerMeta[template.ownerType]}
								<tr class="hover:bg-slate-50/70">
									<td class="px-4 py-3 font-semibold text-slate-500 tabular-nums">
										{template.position}
									</td>
									<td class="px-4 py-3 font-semibold text-brand-slate">{template.title}</td>
									<td class="px-4 py-3">
										<Badge tone={ownerMeta.tone}>{ownerMeta.label}</Badge>
									</td>
									<td class="px-4 py-3 text-slate-600">
										{requirementTypeMeta[template.requirementType].label}
									</td>
									<td class="px-4 py-3 font-medium text-slate-700 tabular-nums">
										H+{template.dueOffsetDays}
									</td>
									<td class="px-4 py-3">
										<div class="flex items-center justify-end gap-1.5">
											<Button
												type="button"
												variant="ghost"
												size="sm"
												class="min-h-8 px-2.5 text-xs"
												onclick={() => onEditTemplate(template)}
											>
												<PencilSimpleIcon class="size-3.5" aria-hidden="true" />
												<span>Ubah</span>
											</Button>
											<Button
												type="button"
												variant="ghost"
												size="sm"
												class="min-h-8 px-2.5 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
												onclick={() => onDeleteTemplate(template)}
											>
												<TrashIcon class="size-3.5" aria-hidden="true" />
												<span>Hapus</span>
											</Button>
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</div>
	</details>
</Card>

<style>
	.template-disclosure::details-content {
		interpolate-size: allow-keywords;
		overflow: clip;
		contain: layout;
	}

	.template-disclosure:not([open])::details-content {
		block-size: 0;
	}

	@media (prefers-reduced-motion: no-preference) {
		.template-disclosure::details-content {
			transition: block-size, content-visibility, display;
			transition-duration: 0.25s;
			transition-timing-function: ease-in-out;
			transition-behavior: allow-discrete;
		}
	}
</style>
