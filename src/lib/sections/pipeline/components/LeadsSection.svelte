<script lang="ts">
	import { deserialize } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import {
		ArrowRightIcon,
		EnvelopeSimpleIcon,
		PlusIcon,
		SparkleIcon,
		UserPlusIcon
	} from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { formatDateId } from '#lib/shared/format.ts';
	import { leadStatusMeta, toSelectItems } from '#lib/shared/labels.ts';
	import { notify, toastActionResult } from '#lib/shared/toast.ts';
	import ConvertLeadDialog from './ConvertLeadDialog.svelte';
	import CreateLeadDialog from './CreateLeadDialog.svelte';
	import type {
		LeadRow,
		LeadStatus,
		OrganizationOption,
		PipelineUserOption,
		ServicePackageOption
	} from '../shared/types.ts';

	const editableLeadStatusItems: SelectItem[] = toSelectItems(leadStatusMeta, [
		'new',
		'qualified',
		'disqualified'
	]);

	const filterOptions: Array<{ value: 'all' | LeadStatus; label: string }> = [
		{ value: 'all', label: 'Semua' },
		{ value: 'new', label: leadStatusMeta.new.label },
		{ value: 'qualified', label: leadStatusMeta.qualified.label },
		{ value: 'converted', label: leadStatusMeta.converted.label },
		{ value: 'disqualified', label: leadStatusMeta.disqualified.label }
	];

	let {
		leads,
		organizations,
		users,
		packages,
		currentUserId,
		canEdit
	}: {
		leads: LeadRow[];
		organizations: OrganizationOption[];
		users: PipelineUserOption[];
		packages: ServicePackageOption[];
		currentUserId: string;
		canEdit: boolean;
	} = $props();

	let statusFilter = $state<'all' | LeadStatus>('all');
	let busyLeadId = $state<number | null>(null);
	let createOpen = $state(false);
	let convertOpen = $state(false);
	let convertingLead = $state.raw<LeadRow | null>(null);

	const statusCounts = $derived.by(() => {
		const counts: Record<'all' | LeadStatus, number> = {
			all: leads.length,
			new: 0,
			qualified: 0,
			converted: 0,
			disqualified: 0
		};
		for (const item of leads) {
			counts[item.status] += 1;
		}
		return counts;
	});

	const filteredLeads = $derived(
		statusFilter === 'all' ? leads : leads.filter((item) => item.status === statusFilter)
	);

	function openConvertDialog(item: LeadRow) {
		convertingLead = item;
		convertOpen = true;
	}

	async function updateLeadStatus(leadId: number, currentStatus: LeadStatus, nextStatus: string) {
		if (nextStatus === currentStatus || busyLeadId === leadId) return;
		busyLeadId = leadId;
		try {
			const formData = new FormData();
			formData.set('leadId', String(leadId));
			formData.set('status', nextStatus);

			const response = await fetch('?/updateLeadStatus', {
				method: 'POST',
				body: formData,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());
			await invalidateAll();
			toastActionResult(result, { errorFallback: 'Gagal memperbarui status prospek.' });
		} catch {
			notify.error('Koneksi gagal saat memperbarui status prospek.');
		} finally {
			busyLeadId = null;
		}
	}
</script>

<div class="space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div
			class="flex flex-wrap items-center gap-1.5"
			role="group"
			aria-label="Filter status prospek"
		>
			{#each filterOptions as option (option.value)}
				<button
					type="button"
					onclick={() => (statusFilter = option.value)}
					class={[
						'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
						statusFilter === option.value
							? 'border-brand-blue bg-brand-blue text-white'
							: 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-brand-slate'
					]}
				>
					<span>{option.label}</span>
					<span
						class={[
							'rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold tabular-nums',
							statusFilter === option.value
								? 'bg-white/20 text-white'
								: 'bg-slate-100 text-slate-600'
						]}
					>
						{statusCounts[option.value]}
					</span>
				</button>
			{/each}
		</div>

		{#if canEdit}
			<Button type="button" variant="blue" size="sm" onclick={() => (createOpen = true)}>
				<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
				<span>Tambah Prospek</span>
			</Button>
		{/if}
	</div>

	{#if filteredLeads.length === 0}
		<EmptyState
			title={statusFilter === 'all' ? 'Belum ada prospek' : 'Tidak ada prospek pada filter ini'}
			description={statusFilter === 'all'
				? 'Mulai catat prospek baru untuk dikonversi menjadi organisasi, kontak, dan deal terbuka.'
				: 'Coba pilih filter status lain atau tambahkan prospek baru.'}
		>
			{#snippet icon()}
				<UserPlusIcon class="size-5" aria-hidden="true" />
			{/snippet}
			{#snippet action()}
				{#if canEdit && statusFilter === 'all'}
					<Button type="button" variant="blue" size="sm" onclick={() => (createOpen = true)}>
						<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
						<span>Tambah Prospek</span>
					</Button>
				{/if}
			{/snippet}
		</EmptyState>
	{:else}
		<Card class="overflow-hidden shadow-sm">
			<div class="overflow-x-auto">
				<table class="w-full border-collapse text-left text-sm">
					<thead>
						<tr
							class="border-b border-slate-200/80 bg-brand-surface/80 text-xs font-semibold tracking-wide text-slate-500 uppercase"
						>
							<th class="px-4 py-3">Perusahaan &amp; Kontak</th>
							<th class="px-3 py-3">Sumber</th>
							<th class="hidden px-3 py-3 lg:table-cell">Pemilik</th>
							<th class="px-3 py-3">Status</th>
							<th class="hidden px-3 py-3 xl:table-cell">Dibuat</th>
							<th class="px-4 py-3 text-right">Aksi</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-100">
						{#each filteredLeads as item (item.id)}
							{@const meta = leadStatusMeta[item.status]}
							<tr class="transition-colors hover:bg-slate-50/70">
								<td class="px-4 py-3.5 align-top">
									<div class="font-bold text-brand-slate">{item.companyName}</div>
									<div class="mt-0.5 text-xs font-medium text-slate-700">{item.contactName}</div>
									{#if item.contactEmail}
										<div class="mt-1 flex items-center gap-1 text-xs text-slate-500">
											<EnvelopeSimpleIcon class="size-3.5 shrink-0" aria-hidden="true" />
											<span class="truncate">{item.contactEmail}</span>
										</div>
									{/if}
									{#if item.notes}
										<p class="mt-1 line-clamp-1 max-w-xs text-xs text-slate-500">{item.notes}</p>
									{/if}
								</td>
								<td class="px-3 py-3.5 align-top text-xs whitespace-nowrap text-slate-600">
									{item.source ?? '-'}
								</td>
								<td class="hidden px-3 py-3.5 align-top lg:table-cell">
									{#if item.ownerName}
										<div class="flex items-center gap-2">
											<Avatar name={item.ownerName} size="sm" class="size-6 text-[10px]" />
											<span class="max-w-28 truncate text-xs font-medium text-slate-700">
												{item.ownerName}
											</span>
										</div>
									{:else}
										<span class="text-xs text-slate-400">-</span>
									{/if}
								</td>
								<td class="px-3 py-3.5 align-top">
									{#if canEdit && item.status !== 'converted'}
										<div class="w-36">
											<Select
												items={editableLeadStatusItems}
												value={item.status}
												disabled={busyLeadId === item.id}
												onValueChange={(nextStatus) =>
													updateLeadStatus(item.id, item.status, nextStatus)}
												class="min-h-9 rounded-lg px-2.5 text-xs"
											/>
										</div>
									{:else}
										<Badge tone={meta.tone} dot>{meta.label}</Badge>
									{/if}
								</td>
								<td
									class="hidden px-3 py-3.5 align-top text-xs whitespace-nowrap text-slate-500 xl:table-cell"
								>
									{formatDateId(item.createdAt)}
								</td>
								<td class="px-4 py-3.5 text-right align-top">
									{#if canEdit && item.status !== 'converted' && item.status !== 'disqualified'}
										<Button
											type="button"
											variant="teal"
											size="sm"
											class="min-h-9 px-3 text-xs whitespace-nowrap"
											onclick={() => openConvertDialog(item)}
										>
											<SparkleIcon class="size-3.5" weight="fill" aria-hidden="true" />
											<span>Konversi</span>
										</Button>
									{:else if item.status === 'converted'}
										{#if item.organizationId}
											<a
												href={`/app/pipeline/${item.organizationId}`}
												class="inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap text-emerald-700 hover:text-emerald-800 hover:underline"
											>
												<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
												<span>{item.organizationName ?? 'Buka Organisasi'}</span>
											</a>
										{:else}
											<span class="text-xs font-medium text-emerald-700">Sudah dikonversi</span>
										{/if}
									{:else if item.status === 'disqualified'}
										<span class="text-xs text-slate-400">Nonaktif</span>
									{:else}
										<span class="text-xs text-slate-400">Hanya-baca</span>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</Card>
	{/if}
</div>

<CreateLeadDialog bind:open={createOpen} {organizations} {users} {currentUserId} />
<ConvertLeadDialog bind:open={convertOpen} lead={convertingLead} {packages} />
