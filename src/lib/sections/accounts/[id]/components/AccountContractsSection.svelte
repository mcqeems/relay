<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowRightIcon,
		CalendarBlankIcon,
		FileTextIcon,
		PlusIcon,
		RocketLaunchIcon,
		TrendUpIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { formatDateId, formatIdr } from '#lib/shared/format.ts';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import { contractStatusMeta, toSelectItems, type BadgeTone } from '#lib/shared/labels.ts';
	import CreateContractDialog from './CreateContractDialog.svelte';
	import CustomExpansionDialog from './CustomExpansionDialog.svelte';
	import type { ContractRow, ContractStatus } from '../types.ts';

	const statusActionItems: SelectItem[] = toSelectItems(contractStatusMeta);

	let {
		organizationId,
		organizationName,
		contracts,
		renewalWindowDays,
		canEdit
	}: {
		organizationId?: number;
		organizationName: string;
		contracts: ContractRow[];
		renewalWindowDays: number;
		canEdit: boolean;
	} = $props();

	const pipelineHref = $derived(
		organizationId ? `/app/pipeline/${organizationId}` : '/app/pipeline'
	);

	let contractDialogOpen = $state(false);
	let expansionDialogOpen = $state(false);
	let quickExpansionBusy = $state(false);
	let updatingContractId = $state<number | null>(null);
	let draftContractStatuses = $state.raw<Record<number, ContractStatus>>({});

	function expiryBadge(item: ContractRow): { label: string; tone: BadgeTone } {
		if (item.status === 'expired') return { label: 'Berakhir', tone: 'neutral' };
		if (item.daysUntilExpiry < 0) {
			return { label: `Lewat ${Math.abs(item.daysUntilExpiry)} hari`, tone: 'red' };
		}
		if (item.daysUntilExpiry === 0) return { label: 'Berakhir hari ini', tone: 'red' };
		if (item.daysUntilExpiry <= renewalWindowDays) {
			return { label: `H-${item.daysUntilExpiry} hari`, tone: 'yellow' };
		}
		return { label: `${item.daysUntilExpiry} hari tersisa`, tone: 'green' };
	}

	function clearContractDraft(contractId: number) {
		const next = { ...draftContractStatuses };
		delete next[contractId];
		draftContractStatuses = next;
	}
</script>

<div class="space-y-5">
	<Card
		class="overflow-hidden border-blue-200/80 bg-linear-to-r from-brand-slate via-slate-900 to-brand-ink p-5 text-white"
	>
		<div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
			<div class="space-y-1.5">
				<div class="flex items-center gap-2 text-brand-teal">
					<TrendUpIcon class="size-5" weight="bold" aria-hidden="true" />
					<span class="text-xs font-bold tracking-[0.1em] uppercase">Closed-Loop Expansion</span>
				</div>
				<h2 class="text-xl font-extrabold tracking-tight">
					Dorong Perpanjangan atau Upsell {organizationName}
				</h2>
				<p class="max-w-2xl text-sm text-slate-300">
					Sistem otomatis membuat deal perpanjangan pada H-{renewalWindowDays} sebelum kontrak berakhir.
					Anda juga dapat memicu deal ekspansi ke pipeline kapan saja dengan satu klik.
				</p>
			</div>

			{#if canEdit}
				<div class="flex shrink-0 flex-wrap items-center gap-2.5">
					<form
						method="post"
						action="?/createExpansion"
						use:enhance={enhanceWithToast({
							setPending: (pending) => (quickExpansionBusy = pending),
							errorFallback: 'Gagal membuat deal ekspansi.',
							action: (data) =>
								data.expansionDealId ? { label: 'Lihat di Pipeline', href: pipelineHref } : null
						})}
					>
						<Button type="submit" variant="primaryTeal" loading={quickExpansionBusy}>
							{#if !quickExpansionBusy}
								<RocketLaunchIcon class="size-4" weight="bold" aria-hidden="true" />
							{/if}
							<span>{quickExpansionBusy ? 'Membuat Deal…' : 'Buat Deal Ekspansi'}</span>
						</Button>
					</form>
					<Button
						type="button"
						variant="surface"
						size="md"
						onclick={() => (expansionDialogOpen = true)}
					>
						<span>Kustomisasi...</span>
					</Button>
				</div>
			{/if}
		</div>
	</Card>

	<Card class="p-5">
		<div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
			<div>
				<h3 class="text-lg font-extrabold text-brand-slate">Daftar Kontrak</h3>
				<p class="text-xs text-slate-500">
					Pantau nilai kontrak, masa berlaku, dan status perpanjangan otomatis H-{renewalWindowDays}.
				</p>
			</div>

			{#if canEdit}
				<Button type="button" variant="blue" size="sm" onclick={() => (contractDialogOpen = true)}>
					<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
					<span>Tambah Kontrak</span>
				</Button>
			{/if}
		</div>

		{#if contracts.length === 0}
			<div class="mt-4">
				<EmptyState
					title="Belum ada kontrak tercatat"
					description="Kontrak dibuat otomatis saat Handoff Brief disetujui, atau dapat ditambahkan secara manual."
				>
					{#snippet icon()}
						<FileTextIcon class="size-6" aria-hidden="true" />
					{/snippet}
				</EmptyState>
			</div>
		{:else}
			<div class="mt-4 space-y-3">
				{#each contracts as item (item.id)}
					{@const expiry = expiryBadge(item)}
					{@const statusMeta = contractStatusMeta[item.status]}
					{@const selectedStatus = draftContractStatuses[item.id] ?? item.status}
					<div class="rounded-xl border border-slate-200/80 bg-brand-surface/50 p-4">
						<div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
							<div class="min-w-0 space-y-2">
								<div class="flex flex-wrap items-center gap-2">
									<h4 class="text-base font-extrabold text-brand-slate">{item.title}</h4>
									<Badge tone={statusMeta.tone} dot>{statusMeta.label}</Badge>
									<Badge tone={expiry.tone}>{expiry.label}</Badge>
								</div>

								<div class="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-600">
									<span class="font-bold text-brand-slate tabular-nums">
										{formatIdr(item.valueIdr)}
									</span>
									<span class="inline-flex items-center gap-1.5 tabular-nums">
										<CalendarBlankIcon class="size-4 text-slate-400" aria-hidden="true" />
										{formatDateId(item.startDate)} – {formatDateId(item.endDate)}
									</span>
									{#if item.status === 'renewal_created' || item.renewalDealId}
										<a
											href={pipelineHref}
											class="inline-flex items-center gap-1 text-xs font-semibold text-brand-indigo hover:underline"
										>
											<span>Buka Deal Renewal di Pipeline</span>
											<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
										</a>
									{/if}
								</div>
							</div>

							{#if canEdit}
								<form
									method="post"
									action="?/updateContractStatus"
									class="flex shrink-0 items-center gap-2"
									use:enhance={enhanceWithToast({
										setPending: (pending) => (updatingContractId = pending ? item.id : null),
										errorFallback: 'Gagal memperbarui status kontrak.',
										onSuccess: () => clearContractDraft(item.id)
									})}
								>
									<input type="hidden" name="contractId" value={item.id} />
									<Label for="contract-status-{item.id}" class="sr-only">
										Ubah status kontrak {item.title}
									</Label>
									<div class="w-44">
										<Select
											id="contract-status-{item.id}"
											name="status"
											items={statusActionItems}
											value={selectedStatus}
											onValueChange={(nextStatus) => {
												draftContractStatuses = {
													...draftContractStatuses,
													[item.id]: nextStatus as ContractStatus
												};
											}}
											class="min-h-9 text-xs"
										/>
									</div>
									<Button
										type="submit"
										variant="outline"
										size="sm"
										disabled={updatingContractId === item.id || selectedStatus === item.status}
										class="min-h-9 px-3 text-xs"
									>
										{updatingContractId === item.id ? '…' : 'Simpan'}
									</Button>
								</form>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</Card>
</div>

<CreateContractDialog bind:open={contractDialogOpen} {renewalWindowDays} />
<CustomExpansionDialog bind:open={expansionDialogOpen} {organizationName} {pipelineHref} />
