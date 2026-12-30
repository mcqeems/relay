<script lang="ts">
	import {
		ArrowRightIcon,
		BuildingsIcon,
		CalendarBlankIcon,
		CaretDownIcon,
		CaretUpDownIcon,
		CaretUpIcon,
		MagnifyingGlassIcon,
		PlusIcon
	} from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import { formatDateId, formatIdr, formatIdrCompact } from '#lib/shared/format.ts';
	import type { BadgeTone } from '#lib/shared/labels.ts';
	import type { OrganizationSummaryRow } from '../shared/types.ts';

	type OrganizationFilter = 'all' | 'active' | 'needs_quote' | 'won' | 'empty';
	type SortKey = 'name' | 'openValue' | 'wonValue' | 'targetDate' | 'activityDate';
	type SortDirection = 'asc' | 'desc';

	const PAGE_SIZE = 20;
	const collator = new Intl.Collator('id-ID', { numeric: true, sensitivity: 'base' });

	const filterOptions: Array<{ value: OrganizationFilter; label: string }> = [
		{ value: 'all', label: 'Semua' },
		{ value: 'active', label: 'Deal Aktif' },
		{ value: 'needs_quote', label: 'Perlu Penawaran' },
		{ value: 'won', label: 'Sudah Won' },
		{ value: 'empty', label: 'Belum Ada Deal' }
	];

	let {
		organizations,
		canEdit,
		onCreateOrganization
	}: {
		organizations: OrganizationSummaryRow[];
		canEdit: boolean;
		onCreateOrganization: () => void;
	} = $props();

	let search = $state('');
	let filter = $state<OrganizationFilter>('all');
	let sortKey = $state<SortKey>('openValue');
	let sortDirection = $state<SortDirection>('desc');
	let visibleCount = $state(PAGE_SIZE);

	function matchesFilter(org: OrganizationSummaryRow, activeFilter: OrganizationFilter): boolean {
		if (activeFilter === 'active') return org.openDealCount > 0;
		if (activeFilter === 'needs_quote') return org.needsQuoteCount > 0;
		if (activeFilter === 'won') return org.wonDealCount > 0;
		if (activeFilter === 'empty') return org.totalDealCount === 0;
		return true;
	}

	const filterCounts = $derived.by(() => {
		const counts: Record<OrganizationFilter, number> = {
			all: organizations.length,
			active: 0,
			needs_quote: 0,
			won: 0,
			empty: 0
		};
		for (const org of organizations) {
			if (org.openDealCount > 0) counts.active += 1;
			if (org.needsQuoteCount > 0) counts.needs_quote += 1;
			if (org.wonDealCount > 0) counts.won += 1;
			if (org.totalDealCount === 0) counts.empty += 1;
		}
		return counts;
	});

	function toTimestamp(raw: string | Date): number {
		const time = raw instanceof Date ? raw.getTime() : Date.parse(raw);
		return Number.isNaN(time) ? 0 : time;
	}

	function compareIsoDates(left: string | null, right: string | null): number {
		if (left === right) return 0;
		if (!left) return -1;
		if (!right) return 1;
		return left < right ? -1 : 1;
	}

	const filteredOrganizations = $derived.by(() => {
		const query = search.trim().toLowerCase();
		const matched = organizations.filter((org) => {
			if (!matchesFilter(org, filter)) return false;
			if (!query) return true;
			return (
				org.name.toLowerCase().includes(query) ||
				(org.sector?.toLowerCase().includes(query) ?? false) ||
				(org.decisionMakerName?.toLowerCase().includes(query) ?? false) ||
				org.ownerNames.some((owner) => owner.toLowerCase().includes(query))
			);
		});

		const factor = sortDirection === 'asc' ? 1 : -1;
		return [...matched].sort((a, b) => {
			if (sortKey === 'name') return factor * collator.compare(a.name, b.name);
			if (sortKey === 'openValue' && a.openValueIdr !== b.openValueIdr) {
				return factor * (a.openValueIdr - b.openValueIdr);
			}
			if (sortKey === 'wonValue' && a.wonValueIdr !== b.wonValueIdr) {
				return factor * (a.wonValueIdr - b.wonValueIdr);
			}
			if (sortKey === 'targetDate') {
				const diff = compareIsoDates(a.nearestCloseDate, b.nearestCloseDate);
				if (diff !== 0) return factor * diff;
			}
			if (sortKey === 'activityDate') {
				const diff = toTimestamp(a.lastActivityAt) - toTimestamp(b.lastActivityAt);
				if (diff !== 0) return factor * diff;
			}
			return collator.compare(a.name, b.name);
		});
	});

	const visibleOrganizations = $derived(filteredOrganizations.slice(0, visibleCount));
	const remainingCount = $derived(
		Math.max(0, filteredOrganizations.length - visibleOrganizations.length)
	);

	function toggleSort(key: SortKey) {
		if (sortKey === key) {
			sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
		} else {
			sortKey = key;
			sortDirection = key === 'name' ? 'asc' : 'desc';
		}
		visibleCount = PAGE_SIZE;
	}

	function selectFilter(nextFilter: OrganizationFilter) {
		filter = nextFilter;
		visibleCount = PAGE_SIZE;
	}

	function statusBadge(org: OrganizationSummaryRow): { label: string; tone: BadgeTone } {
		if (org.pipelineStatus === 'active' && org.highestOpenStageName) {
			return {
				label: org.highestOpenStageName,
				tone: org.highestOpenStageRequiresQuote ? 'blue' : 'teal'
			};
		}
		if (org.pipelineStatus === 'won') return { label: 'Closed-Won', tone: 'green' };
		if (org.pipelineStatus === 'lost') return { label: 'Closed-Lost', tone: 'neutral' };
		return { label: 'Belum Ada Deal', tone: 'neutral' };
	}
</script>

{#snippet sortableHeader(key: SortKey, label: string, align: 'left' | 'right' = 'left')}
	<th
		scope="col"
		aria-sort={sortKey === key ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
		class={['p-0', align === 'right' && 'text-right']}
	>
		<button
			type="button"
			onclick={() => toggleSort(key)}
			class={[
				'flex w-full cursor-pointer items-center gap-1.5 py-3.5 uppercase transition-colors hover:text-brand-slate focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-blue',
				key === 'name' ? 'px-5 text-left' : 'px-4',
				align === 'right' ? 'ml-auto justify-end' : 'text-left'
			]}
		>
			<span>{label}</span>
			{#if sortKey === key}
				{#if sortDirection === 'asc'}
					<CaretUpIcon class="size-3.5 text-brand-blue" weight="bold" aria-hidden="true" />
				{:else}
					<CaretDownIcon class="size-3.5 text-brand-blue" weight="bold" aria-hidden="true" />
				{/if}
			{:else}
				<CaretUpDownIcon class="size-3.5 opacity-50" aria-hidden="true" />
			{/if}
		</button>
	</th>
{/snippet}

{#snippet alertBadges(org: OrganizationSummaryRow)}
	{#if org.pendingHandoffCount > 0}
		<Badge tone="yellow">Handoff Pending</Badge>
	{/if}
	{#if org.needsQuoteCount > 0}
		<Badge tone="neutral">{org.needsQuoteCount} tanpa penawaran</Badge>
	{/if}
{/snippet}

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
		{#each filterOptions as option (option.value)}
			<button
				type="button"
				onclick={() => selectFilter(option.value)}
				class={[
					'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
					filter === option.value
						? 'border-brand-blue bg-brand-blue text-white'
						: 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-brand-slate'
				]}
			>
				<span>{option.label}</span>
				<span
					class={[
						'rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold tabular-nums',
						filter === option.value ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
					]}
				>
					{filterCounts[option.value]}
				</span>
			</button>
		{/each}
	</div>
</div>

{#if filteredOrganizations.length === 0}
	<EmptyState
		title={organizations.length === 0 ? 'Belum ada organisasi' : 'Tidak ada organisasi yang cocok'}
		description={organizations.length === 0
			? 'Tambahkan perusahaan klien atau konversi prospek masuk untuk mulai membangun pipeline.'
			: 'Coba ubah filter status atau kata kunci pencarian Anda.'}
	>
		{#snippet icon()}
			<BuildingsIcon class="size-5" aria-hidden="true" />
		{/snippet}
		{#snippet action()}
			{#if canEdit && organizations.length === 0}
				<Button type="button" variant="blue" size="sm" onclick={onCreateOrganization}>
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
						{@render sortableHeader('name', 'Organisasi')}
						<th scope="col" class="px-4 py-3.5">Status</th>
						{@render sortableHeader('openValue', 'Pipeline Terbuka', 'right')}
						{@render sortableHeader('wonValue', 'Total Won', 'right')}
						{@render sortableHeader('targetDate', 'Target Closing')}
						{@render sortableHeader('activityDate', 'Aktivitas Terakhir')}
						<th scope="col" class="px-5 py-3.5 text-right">Aksi</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-100">
					{#each visibleOrganizations as org (org.id)}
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
									{@render alertBadges(org)}
								</div>
							</td>
							<td class="px-4 py-3.5 text-right tabular-nums">
								{#if org.openDealCount > 0}
									<p
										class="font-medium whitespace-nowrap text-brand-slate"
										title={formatIdr(org.openValueIdr)}
									>
										{formatIdrCompact(org.openValueIdr)}
									</p>
									<p class="text-[11px] text-slate-500">{org.openDealCount} aktif</p>
								{:else}
									<span class="text-slate-400">-</span>
								{/if}
							</td>
							<td class="px-4 py-3.5 text-right tabular-nums">
								{#if org.wonDealCount > 0}
									<p
										class="font-medium whitespace-nowrap text-emerald-700"
										title={formatIdr(org.wonValueIdr)}
									>
										{formatIdrCompact(org.wonValueIdr)}
									</p>
									<p class="text-[11px] text-slate-500">{org.wonDealCount} won</p>
								{:else}
									<span class="text-slate-400">-</span>
								{/if}
							</td>
							<td class="px-4 py-3.5">
								<p class="flex items-center gap-1.5 text-xs whitespace-nowrap text-slate-600">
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
								<p class="flex items-center gap-1.5 text-xs whitespace-nowrap text-slate-600">
									<CalendarBlankIcon class="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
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
		{#each visibleOrganizations as org (org.id)}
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
						<p class="mt-0.5 text-sm font-normal whitespace-nowrap text-brand-slate tabular-nums">
							{org.openDealCount > 0 ? formatIdrCompact(org.openValueIdr) : '-'}
						</p>
						{#if org.openDealCount > 0}
							<p class="text-[11px] text-slate-500">{org.openDealCount} aktif</p>
						{/if}
					</div>
					<div>
						<p class="font-medium text-slate-500">Total Won</p>
						<p class="mt-0.5 text-sm font-normal whitespace-nowrap text-emerald-700 tabular-nums">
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
							<p class="mt-0.5 text-xs text-brand-slate">{formatDateId(org.lastActivityAt)}</p>
						</div>
					</div>
				</div>

				<div class="mt-3 flex items-center justify-between gap-2">
					<div class="flex flex-wrap items-center gap-1.5">
						{@render alertBadges(org)}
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

	{#if remainingCount > 0}
		<div class="flex justify-center pt-1">
			<Button type="button" variant="outline" size="sm" onclick={() => (visibleCount += PAGE_SIZE)}>
				Tampilkan {Math.min(PAGE_SIZE, remainingCount)} berikutnya ({remainingCount} tersisa)
			</Button>
		</div>
	{/if}
{/if}
