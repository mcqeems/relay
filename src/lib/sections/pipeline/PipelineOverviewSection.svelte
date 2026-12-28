<script lang="ts">
	import { InfoIcon, PlusIcon } from 'phosphor-svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import KpiCard from '#lib/components/ui/KpiCard.svelte';
	import Tabs, { TabsContent, type TabItem } from '#lib/components/ui/Tabs.svelte';
	import { formatIdrCompact } from '#lib/shared/format.ts';
	import DealFormDialog from './DealFormDialog.svelte';
	import LeadsSection from './LeadsSection.svelte';
	import OrganizationFormDialog from './OrganizationFormDialog.svelte';
	import OrganizationPipelineTable from './OrganizationPipelineTable.svelte';
	import type {
		LeadRow,
		OrganizationOption,
		OrganizationSummaryRow,
		PipelineOverviewStats,
		PipelineStageRow,
		PipelineUserOption,
		ServicePackageOption
	} from './types.ts';

	let {
		currentUserId,
		canEdit,
		stages,
		packages,
		users,
		organizations,
		organizationSummaries,
		overviewStats,
		leads
	}: {
		currentUserId: string;
		canEdit: boolean;
		stages: PipelineStageRow[];
		packages: ServicePackageOption[];
		users: PipelineUserOption[];
		organizations: OrganizationOption[];
		organizationSummaries: OrganizationSummaryRow[];
		overviewStats: PipelineOverviewStats;
		leads: LeadRow[];
	} = $props();

	let activeTab = $state('orgs');
	let dealDialogOpen = $state(false);
	let organizationDialogOpen = $state(false);

	const tabItems = $derived<TabItem[]>([
		{ value: 'orgs', label: 'Organisasi', badge: organizationSummaries.length },
		{ value: 'leads', label: 'Prospek Masuk', badge: overviewStats.activeLeadCount }
	]);
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div class="min-w-0">
			<h1 class="mt-1 text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
				Pipeline &amp; Deal Engine
			</h1>
			<p class="mt-1 max-w-2xl text-sm text-slate-600">
				Pilih organisasi untuk mengelola deal, penawaran, dan perpindahan tahap secara terfokus.
			</p>
		</div>

		{#if canEdit && activeTab === 'orgs'}
			<div class="flex flex-wrap items-center gap-2.5">
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={organizations.length === 0}
					onclick={() => (dealDialogOpen = true)}
				>
					<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
					<span>Tambah Deal</span>
				</Button>
				<Button
					type="button"
					variant="blue"
					size="sm"
					onclick={() => (organizationDialogOpen = true)}
				>
					<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
					<span>Tambah Organisasi</span>
				</Button>
			</div>
		{/if}
	</div>

	{#if !canEdit}
		<div
			role="status"
			class="flex items-start gap-3 rounded-2xl border border-blue-200/80 bg-blue-50/80 px-4 py-3.5 text-sm text-blue-950"
		>
			<InfoIcon class="mt-0.5 size-5 shrink-0 text-brand-blue" weight="fill" aria-hidden="true" />
			<div>
				<p class="font-bold">Mode Hanya-Baca (Account Manager)</p>
				<p class="mt-0.5 text-xs leading-relaxed text-blue-900/90">
					Anda dapat memantau ringkasan pipeline setiap organisasi dan detail deal. Perubahan data
					hanya diizinkan untuk peran Sales dan Admin Ops.
				</p>
			</div>
		</div>
	{/if}

	<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
		<KpiCard
			label="Pipeline Terbuka"
			value={formatIdrCompact(overviewStats.openPipelineIdr)}
			hint={`${overviewStats.openDealCount} deal aktif`}
		/>
		<KpiCard
			label="Total Closed-Won"
			value={formatIdrCompact(overviewStats.wonTotalIdr)}
			hint={`${overviewStats.wonDealCount} deal selesai`}
		/>
		<KpiCard
			label="Organisasi Aktif"
			value={`${overviewStats.activeOrgCount} / ${overviewStats.totalOrgCount}`}
			hint="Memiliki deal terbuka"
		/>
		<KpiCard
			label="Prospek Masuk"
			value={overviewStats.activeLeadCount}
			hint="Menunggu tindak lanjut"
		/>
	</div>

	<Tabs items={tabItems} bind:value={activeTab} class="space-y-4">
		<TabsContent value="orgs" class="space-y-4 outline-none">
			<OrganizationPipelineTable
				organizations={organizationSummaries}
				{canEdit}
				onCreateOrganization={() => (organizationDialogOpen = true)}
			/>
		</TabsContent>

		<TabsContent value="leads" class="outline-none">
			<LeadsSection {leads} {organizations} {users} {packages} {currentUserId} {canEdit} />
		</TabsContent>
	</Tabs>
</div>

<DealFormDialog
	bind:open={dealDialogOpen}
	mode="create"
	deal={null}
	{canEdit}
	{currentUserId}
	{stages}
	{packages}
	{organizations}
	{users}
/>

<OrganizationFormDialog bind:open={organizationDialogOpen} mode="create" />
