<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowRightIcon,
		BuildingsIcon,
		CalendarBlankIcon,
		CaretDownIcon,
		CaretUpDownIcon,
		CaretUpIcon,
		CircleNotchIcon,
		InfoIcon,
		MagnifyingGlassIcon,
		PlusIcon
	} from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import KpiCard from '#lib/components/ui/KpiCard.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Tabs, { TabsContent, type TabItem } from '#lib/components/ui/Tabs.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { formatDateId, formatIdr, formatIdrCompact } from '#lib/format.ts';
	import { toastActionResult } from '#lib/toast.ts';
	import DealFormDialog from './DealFormDialog.svelte';
	import LeadsSection from './LeadsSection.svelte';
	import type {
		LeadRow,
		OrganizationRow,
		OrganizationSummaryRow,
		PipelineOverviewStats,
		PipelineStageRow,
		PipelineUserRow,
		ServicePackageRow
	} from './types.ts';

	type OrgFilter = 'all' | 'active' | 'needs_quote' | 'won' | 'empty';
	type SortKey = 'name' | 'openValue' | 'wonValue' | 'targetDate' | 'activityDate';
	type SortDir = 'asc' | 'desc';

	const PAGE_SIZE = 20;
	const collator = new Intl.Collator('id-ID', { numeric: true, sensitivity: 'base' });

	const filterOptions: Array<{ value: OrgFilter; label: string }> = [
		{ value: 'all', label: 'Semua' },
		{ value: 'active', label: 'Deal Aktif' },
		{ value: 'needs_quote', label: 'Perlu Penawaran' },
		{ value: 'won', label: 'Sudah Won' },
		{ value: 'empty', label: 'Belum Ada Deal' }
	];

	let {
		currentUserId,
		canEdit,
		stages,
		packages,
		users,
		orgs,
		orgSummaries,
		overviewStats,
		leads
	}: {
		currentUserId: string;
		canEdit: boolean;
		stages: PipelineStageRow[];
		packages: ServicePackageRow[];
		users: PipelineUserRow[];
		orgs: OrganizationRow[];
		orgSummaries: OrganizationSummaryRow[];
		overviewStats: PipelineOverviewStats;
		leads: LeadRow[];
	} = $props();

	let activeTab = $state('orgs');
	let search = $state('');
	let orgFilter = $state<OrgFilter>('all');
	let sortKey = $state<SortKey>('openValue');
	let sortDir = $state<SortDir>('desc');
	let visibleCount = $state(PAGE_SIZE);

	// Create Deal dialog
	let dealDialogOpen = $state(false);

	// Create Org dialog
	let orgDialogOpen = $state(false);
	let orgName = $state('');
	let orgSector = $state('');
	let orgWebsite = $state('');
	let orgNotes = $state('');
	let creatingOrg = $state(false);

	const tabItems = $derived<TabItem[]>([
		{ value: 'orgs', label: 'Organisasi', badge: orgSummaries.length },
		{ value: 'leads', label: 'Prospek Masuk', badge: overviewStats.activeLeadCount }
	]);

	function matchesFilter(org: OrganizationSummaryRow, filter: OrgFilter): boolean {
		if (filter === 'active') return org.openDealCount > 0;
		if (filter === 'needs_quote') return org.needsQuoteCount > 0;
		if (filter === 'won') return org.wonDealCount > 0;
		if (filter === 'empty') return org.totalDealCount === 0;
		return true;
	}

	const filterCounts = $derived.by(() => {
		const counts: Record<OrgFilter, number> = {
			all: orgSummaries.length,
			active: 0,
			needs_quote: 0,
			won: 0,
			empty: 0
		};
		for (const org of orgSummaries) {
			if (org.openDealCount > 0) counts.active += 1;
			if (org.needsQuoteCount > 0) counts.needs_quote += 1;
			if (org.wonDealCount > 0) counts.won += 1;
			if (org.totalDealCount === 0) counts.empty += 1;
		}
		return counts;
	});

	function toDateValue(raw: string | Date | null): number {
		if (!raw) return 0;
		const time = new Date(raw).getTime();
		return Number.isNaN(time) ? 0 : time;
	}

	const filteredOrgs = $derived.by(() => {
		const q = search.trim().toLowerCase();
		const matched = orgSummaries.filter((org) => {
			if (!matchesFilter(org, orgFilter)) return false;
			if (!q) return true;
			if (org.name.toLowerCase().includes(q)) return true;
			if (org.sector?.toLowerCase().includes(q)) return true;
			if (org.decisionMakerName?.toLowerCase().includes(q)) return true;
			return org.ownerNames.some((n) => n.toLowerCase().includes(q));
		});

		const factor = sortDir === 'asc' ? 1 : -1;
		return [...matched].sort((a, b) => {
			if (sortKey === 'name') return factor * collator.compare(a.name, b.name);
			if (sortKey === 'openValue') {
				if (a.openValueIdr !== b.openValueIdr) return factor * (a.openValueIdr - b.openValueIdr);
				return collator.compare(a.name, b.name);
			}
			if (sortKey === 'wonValue') {
				if (a.wonValueIdr !== b.wonValueIdr) return factor * (a.wonValueIdr - b.wonValueIdr);
				return collator.compare(a.name, b.name);
			}
			if (sortKey === 'targetDate') {
				const diff = toDateValue(a.nearestCloseDate) - toDateValue(b.nearestCloseDate);
				return diff !== 0 ? factor * diff : collator.compare(a.name, b.name);
			}
			const diff = toDateValue(a.lastActivityAt) - toDateValue(b.lastActivityAt);
			return diff !== 0 ? factor * diff : collator.compare(a.name, b.name);
		});
	});

	const visibleOrgs = $derived(filteredOrgs.slice(0, visibleCount));
	const remainingOrgs = $derived(Math.max(0, filteredOrgs.length - visibleOrgs.length));

	function toggleSort(key: SortKey) {
		if (sortKey === key) {
			sortDir = sortDir === 'asc' ? 'desc' : 'asc';
		} else {
			sortKey = key;
			sortDir = key === 'name' ? 'asc' : 'desc';
		}
		visibleCount = PAGE_SIZE;
	}

	function setFilter(next: OrgFilter) {
		orgFilter = next;
		visibleCount = PAGE_SIZE;
	}

	function openOrgDialog() {
		orgName = '';
		orgSector = '';
		orgWebsite = '';
		orgNotes = '';
		orgDialogOpen = true;
	}

	function statusBadge(org: OrganizationSummaryRow): {
		label: string;
		tone: 'teal' | 'blue' | 'green' | 'neutral';
	} {
		if (org.pipelineStatus === 'active' && org.highestOpenStageName) {
			return {
				label: org.highestOpenStageName,
				tone: org.highestOpenStageRequiresQuote ? 'blue' : 'teal'
			};
		}
		if (org.pipelineStatus === 'won') {
			return { label: 'Closed-Won', tone: 'green' };
		}
		if (org.pipelineStatus === 'lost') {
			return { label: 'Closed-Lost', tone: 'neutral' };
		}
		return { label: 'Belum Ada Deal', tone: 'neutral' };
	}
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
					disabled={orgs.length === 0}
					onclick={() => (dealDialogOpen = true)}
				>
					<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
					<span>Tambah Deal</span>
				</Button>
				<Button type="button" variant="blue" size="sm" onclick={openOrgDialog}>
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
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="relative w-full sm:max-w-xs">
					<MagnifyingGlassIcon
						class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
						aria-hidden="true"
					/>
					<Input
						bind:value={search}
						oninput={() => (visibleCount = PAGE_SIZE)}
						type="search"
						placeholder="Cari organisasi, sektor, atau kontak..."
						aria-label="Cari organisasi, sektor, atau kontak"
						class="min-h-10 pl-10 text-sm"
					/>
				</div>

				<div
					class="flex flex-wrap items-center gap-1.5"
					role="group"
					aria-label="Filter status pipeline organisasi"
				>
					{#each filterOptions as opt (opt.value)}
						<button
							type="button"
							onclick={() => setFilter(opt.value)}
							class={[
								'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
								orgFilter === opt.value
									? 'border-brand-blue bg-brand-blue text-white'
									: 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-brand-slate'
							].join(' ')}
						>
							<span>{opt.label}</span>
							<span
								class={[
									'rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold tabular-nums',
									orgFilter === opt.value ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
								].join(' ')}
							>
								{filterCounts[opt.value]}
							</span>
						</button>
					{/each}
				</div>
			</div>

			{#if filteredOrgs.length === 0}
				<EmptyState
					title={orgSummaries.length === 0
						? 'Belum ada organisasi'
						: 'Tidak ada organisasi yang cocok'}
					description={orgSummaries.length === 0
						? 'Tambahkan perusahaan klien atau konversi prospek masuk untuk mulai membangun pipeline.'
						: 'Coba ubah filter status atau kata kunci pencarian Anda.'}
				>
					{#snippet icon()}
						<BuildingsIcon class="size-5" aria-hidden="true" />
					{/snippet}
					{#snippet action()}
						{#if canEdit && orgSummaries.length === 0}
							<Button type="button" variant="blue" size="sm" onclick={openOrgDialog}>
								<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
								<span>Tambah Organisasi</span>
							</Button>
						{/if}
					{/snippet}
				</EmptyState>
			{:else}
				<Card class="hidden overflow-hidden shadow-sm md:block">
					<div role="region" aria-labelledby="org-pipeline-caption" class="overflow-x-auto">
						<table class="w-full border-collapse text-left text-sm">
							<caption id="org-pipeline-caption" class="sr-only">
								Ringkasan pipeline deal per organisasi
							</caption>
							<thead>
								<tr
									class="border-b border-slate-200/80 bg-brand-surface/80 text-xs font-semibold tracking-wide text-slate-500 uppercase"
								>
									<th
										scope="col"
										aria-sort={sortKey === 'name'
											? sortDir === 'asc'
												? 'ascending'
												: 'descending'
											: undefined}
										class="p-0"
									>
										<button
											type="button"
											onclick={() => toggleSort('name')}
											class="flex w-full cursor-pointer items-center gap-1.5 px-5 py-3.5 text-left uppercase transition-colors hover:text-brand-slate focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-blue"
										>
											<span>Organisasi</span>
											{#if sortKey === 'name'}
												{#if sortDir === 'asc'}
													<CaretUpIcon
														class="size-3.5 text-brand-blue"
														weight="bold"
														aria-hidden="true"
													/>
												{:else}
													<CaretDownIcon
														class="size-3.5 text-brand-blue"
														weight="bold"
														aria-hidden="true"
													/>
												{/if}
											{:else}
												<CaretUpDownIcon class="size-3.5 opacity-50" aria-hidden="true" />
											{/if}
										</button>
									</th>
									<th scope="col" class="px-4 py-3.5">Status</th>
									<th
										scope="col"
										aria-sort={sortKey === 'openValue'
											? sortDir === 'asc'
												? 'ascending'
												: 'descending'
											: undefined}
										class="p-0 text-right"
									>
										<button
											type="button"
											onclick={() => toggleSort('openValue')}
											class="ml-auto flex w-full cursor-pointer items-center justify-end gap-1.5 px-4 py-3.5 uppercase transition-colors hover:text-brand-slate focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-blue"
										>
											<span>Pipeline Terbuka</span>
											{#if sortKey === 'openValue'}
												{#if sortDir === 'asc'}
													<CaretUpIcon
														class="size-3.5 text-brand-blue"
														weight="bold"
														aria-hidden="true"
													/>
												{:else}
													<CaretDownIcon
														class="size-3.5 text-brand-blue"
														weight="bold"
														aria-hidden="true"
													/>
												{/if}
											{:else}
												<CaretUpDownIcon class="size-3.5 opacity-50" aria-hidden="true" />
											{/if}
										</button>
									</th>
									<th
										scope="col"
										aria-sort={sortKey === 'wonValue'
											? sortDir === 'asc'
												? 'ascending'
												: 'descending'
											: undefined}
										class="p-0 text-right"
									>
										<button
											type="button"
											onclick={() => toggleSort('wonValue')}
											class="ml-auto flex w-full cursor-pointer items-center justify-end gap-1.5 px-4 py-3.5 uppercase transition-colors hover:text-brand-slate focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-blue"
										>
											<span>Total Won</span>
											{#if sortKey === 'wonValue'}
												{#if sortDir === 'asc'}
													<CaretUpIcon
														class="size-3.5 text-brand-blue"
														weight="bold"
														aria-hidden="true"
													/>
												{:else}
													<CaretDownIcon
														class="size-3.5 text-brand-blue"
														weight="bold"
														aria-hidden="true"
													/>
												{/if}
											{:else}
												<CaretUpDownIcon class="size-3.5 opacity-50" aria-hidden="true" />
											{/if}
										</button>
									</th>
									<th
										scope="col"
										aria-sort={sortKey === 'targetDate'
											? sortDir === 'asc'
												? 'ascending'
												: 'descending'
											: undefined}
										class="p-0"
									>
										<button
											type="button"
											onclick={() => toggleSort('targetDate')}
											class="flex w-full cursor-pointer items-center gap-1.5 px-4 py-3.5 text-left uppercase transition-colors hover:text-brand-slate focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-blue"
										>
											<span>Target Closing</span>
											{#if sortKey === 'targetDate'}
												{#if sortDir === 'asc'}
													<CaretUpIcon
														class="size-3.5 text-brand-blue"
														weight="bold"
														aria-hidden="true"
													/>
												{:else}
													<CaretDownIcon
														class="size-3.5 text-brand-blue"
														weight="bold"
														aria-hidden="true"
													/>
												{/if}
											{:else}
												<CaretUpDownIcon class="size-3.5 opacity-50" aria-hidden="true" />
											{/if}
										</button>
									</th>
									<th
										scope="col"
										aria-sort={sortKey === 'activityDate'
											? sortDir === 'asc'
												? 'ascending'
												: 'descending'
											: undefined}
										class="p-0"
									>
										<button
											type="button"
											onclick={() => toggleSort('activityDate')}
											class="flex w-full cursor-pointer items-center gap-1.5 px-4 py-3.5 text-left uppercase transition-colors hover:text-brand-slate focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-blue"
										>
											<span>Aktivitas Terakhir</span>
											{#if sortKey === 'activityDate'}
												{#if sortDir === 'asc'}
													<CaretUpIcon
														class="size-3.5 text-brand-blue"
														weight="bold"
														aria-hidden="true"
													/>
												{:else}
													<CaretDownIcon
														class="size-3.5 text-brand-blue"
														weight="bold"
														aria-hidden="true"
													/>
												{/if}
											{:else}
												<CaretUpDownIcon class="size-3.5 opacity-50" aria-hidden="true" />
											{/if}
										</button>
									</th>
									<th scope="col" class="px-5 py-3.5 text-right">Aksi</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-slate-100">
								{#each visibleOrgs as org (org.id)}
									{@const badge = statusBadge(org)}
									<tr class="transition-colors hover:bg-slate-50/80">
										<td class="px-5 py-3.5">
											<div class="flex items-center gap-3">
												<Avatar name={org.name} size="sm" />
												<div class="min-w-0">
													<a
														href={`/app/pipeline/${org.id}`}
														class="block truncate font-bold text-brand-slate transition-colors hover:text-brand-blue"
													>
														{org.name}
													</a>
													<p class="truncate text-xs text-slate-500">
														{org.sector ?? 'Umum'} · {org.contactCount} kontak
													</p>
												</div>
											</div>
										</td>
										<td class="px-4 py-3.5">
											<div class="flex flex-wrap items-center gap-1.5">
												<Badge tone={badge.tone} dot>{badge.label}</Badge>
												{#if org.pendingHandoffCount > 0}
													<Badge tone="yellow">Handoff Pending</Badge>
												{/if}
												{#if org.needsQuoteCount > 0}
													<Badge tone="neutral">{org.needsQuoteCount} tanpa penawaran</Badge>
												{/if}
											</div>
										</td>
										<td class="px-4 py-3.5 text-right tabular-nums">
											{#if org.openDealCount > 0}
												<p
													class="font-normal whitespace-nowrap text-brand-slate"
													title={`${org.openDealCount}`}
												>
													{org.openDealCount}
												</p>
											{:else}
												<span class="text-slate-400">-</span>
											{/if}
										</td>
										<td class="px-4 py-3.5 text-right tabular-nums">
											{#if org.wonDealCount > 0}
												<p
													class="font-normal whitespace-nowrap text-emerald-700"
													title={`${org.wonDealCount}`}
												>
													{org.wonDealCount}
												</p>
											{:else}
												<span class="text-slate-400">-</span>
											{/if}
										</td>
										<td class="px-4 py-3.5">
											<p
												class="flex items-center gap-1.5 text-xs whitespace-nowrap text-slate-600"
											>
												{#if org.nearestCloseDate}
													<CalendarBlankIcon
														class="size-3.5 shrink-0 text-slate-400"
														aria-hidden="true"
													/>
													<span>{formatDateId(org.nearestCloseDate)}</span>
												{:else}
													<span class="text-slate-400">-</span>
												{/if}
											</p>
										</td>
										<td class="px-4 py-3.5">
											<p
												class="flex items-center gap-1.5 text-xs whitespace-nowrap text-slate-600"
											>
												<CalendarBlankIcon
													class="size-3.5 shrink-0 text-slate-400"
													aria-hidden="true"
												/>
												<span>{formatDateId(org.lastActivityAt)}</span>
											</p>
										</td>
										<td class="px-5 py-3.5 text-right">
											<a
												href={`/app/pipeline/${org.id}`}
												class="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold whitespace-nowrap text-brand-slate transition-colors hover:border-brand-blue/40 hover:bg-blue-50 hover:text-brand-blue"
											>
												<span>Buka</span>
												<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
											</a>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</Card>

				<div class="space-y-3 md:hidden">
					{#each visibleOrgs as org (org.id)}
						{@const badge = statusBadge(org)}
						<Card class="p-4 shadow-xs">
							<div class="flex items-start justify-between gap-3">
								<div class="flex min-w-0 items-center gap-2.5">
									<Avatar name={org.name} size="sm" />
									<div class="min-w-0">
										<a
											href={`/app/pipeline/${org.id}`}
											class="block truncate text-sm font-extrabold text-brand-slate hover:text-brand-blue"
										>
											{org.name}
										</a>
										<p class="truncate text-xs text-slate-500">
											{org.sector ?? 'Umum'} · {org.contactCount} kontak
										</p>
									</div>
								</div>
								<Badge tone={badge.tone} dot>{badge.label}</Badge>
							</div>

							<div class="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-brand-surface/80 p-3 text-xs">
								<div>
									<p class="font-medium text-slate-500">Pipeline Terbuka</p>
									<p
										class="mt-0.5 text-sm font-normal whitespace-nowrap text-brand-slate tabular-nums"
									>
										{org.openDealCount > 0 ? formatIdrCompact(org.openValueIdr) : '-'}
									</p>
									{#if org.openDealCount > 0}
										<p class="text-[11px] text-slate-500">{org.openDealCount} aktif</p>
									{/if}
								</div>
								<div>
									<p class="font-medium text-slate-500">Total Won</p>
									<p
										class="mt-0.5 text-sm font-normal whitespace-nowrap text-emerald-700 tabular-nums"
									>
										{org.wonDealCount > 0 ? formatIdrCompact(org.wonValueIdr) : '-'}
									</p>
									{#if org.wonDealCount > 0}
										<p class="text-[11px] text-slate-500">{org.wonDealCount} won</p>
									{/if}
								</div>
								<div class="col-span-2 grid grid-cols-2 gap-3 border-t border-slate-200/70 pt-3">
									<div>
										<p class="font-medium text-slate-500">Target Closing</p>
										<p class="mt-0.5 text-xs text-brand-slate">
											{org.nearestCloseDate ? formatDateId(org.nearestCloseDate) : '-'}
										</p>
									</div>
									<div>
										<p class="font-medium text-slate-500">Aktivitas Terakhir</p>
										<p class="mt-0.5 text-xs text-brand-slate">
											{formatDateId(org.lastActivityAt)}
										</p>
									</div>
								</div>
							</div>

							<div class="mt-3 flex items-center justify-between gap-2">
								<div class="flex flex-wrap items-center gap-1.5">
									{#if org.pendingHandoffCount > 0}
										<Badge tone="yellow">Handoff Pending</Badge>
									{/if}
									{#if org.needsQuoteCount > 0}
										<Badge tone="neutral">{org.needsQuoteCount} tanpa penawaran</Badge>
									{/if}
								</div>
								<a
									href={`/app/pipeline/${org.id}`}
									class="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-brand-slate hover:bg-blue-50 hover:text-brand-blue"
								>
									<span>Buka</span>
									<ArrowRightIcon class="size-3" weight="bold" aria-hidden="true" />
								</a>
							</div>
						</Card>
					{/each}
				</div>

				{#if remainingOrgs > 0}
					<div class="flex justify-center pt-1">
						<Button
							type="button"
							variant="outline"
							size="sm"
							onclick={() => (visibleCount += PAGE_SIZE)}
						>
							Tampilkan {Math.min(PAGE_SIZE, remainingOrgs)} berikutnya ({remainingOrgs} tersisa)
						</Button>
					</div>
				{/if}
			{/if}
		</TabsContent>

		<TabsContent value="leads" class="outline-none">
			<LeadsSection {leads} {orgs} {users} {packages} {currentUserId} {canEdit} />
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
	{orgs}
	{users}
/>

<Dialog
	bind:open={orgDialogOpen}
	title="Tambah Organisasi"
	description="Tambahkan perusahaan baru ke direktori klien dan pipeline."
	maxWidth="md"
>
	<form
		id="create-org-form"
		method="post"
		action="?/createOrg"
		class="space-y-4"
		use:enhance={() => {
			creatingOrg = true;
			return async ({ result, update }) => {
				await update({ reset: false });
				creatingOrg = false;
				toastActionResult(result, {
					errorFallback: 'Gagal menambahkan organisasi.',
					action: (d) =>
						typeof d.organizationId === 'number'
							? { label: 'Buka Pipeline', href: `/app/pipeline/${d.organizationId}` }
							: null
				});
				if (result.type === 'success') {
					orgDialogOpen = false;
				}
			};
		}}
	>
		<div class="space-y-1.5">
			<Label for="org-name">Nama Organisasi</Label>
			<Input
				id="org-name"
				name="name"
				bind:value={orgName}
				placeholder="PT Nusantara Digital"
				maxlength={200}
				required
			/>
		</div>

		<div class="grid gap-4 sm:grid-cols-2">
			<div class="space-y-1.5">
				<Label for="org-sector">Sektor Industri</Label>
				<Input
					id="org-sector"
					name="sector"
					bind:value={orgSector}
					placeholder="Fintech, SaaS, FMCG..."
					maxlength={120}
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="org-website">Website</Label>
				<Input
					id="org-website"
					name="website"
					type="url"
					bind:value={orgWebsite}
					placeholder="https://perusahaan.co.id"
					maxlength={255}
				/>
			</div>
		</div>

		<div class="space-y-1.5">
			<Label for="org-notes">Catatan</Label>
			<Textarea
				id="org-notes"
				name="notes"
				bind:value={orgNotes}
				rows={3}
				placeholder="Profil singkat, kebutuhan utama, atau catatan relasi..."
				maxlength={2000}
			/>
		</div>
	</form>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (orgDialogOpen = false)}>
			Batal
		</Button>
		<Button type="submit" form="create-org-form" variant="blue" size="sm" disabled={creatingOrg}>
			{#if creatingOrg}
				<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
				<span>Menyimpan...</span>
			{:else}
				<span>Simpan Organisasi</span>
			{/if}
		</Button>
	{/snippet}
</Dialog>
