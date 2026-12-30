<script lang="ts">
	import type { Component, ComponentProps, Snippet } from 'svelte';
	import {
		ArrowRightIcon,
		CalendarBlankIcon,
		HandshakeIcon,
		KanbanIcon,
		RocketLaunchIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { formatDateId, formatIdrCompact, formatSlaRemaining } from '#lib/shared/format.ts';
	import {
		accountStatusMeta,
		contractStatusMeta,
		handoffStatusMeta,
		healthStatusMeta
	} from '#lib/shared/labels.ts';
	import type {
		DashboardAttentionAccount,
		DashboardExpiringContract,
		DashboardOpenDeal,
		DashboardPendingHandoff
	} from '../types.ts';

	type IconComponent = Component<ComponentProps<typeof HandshakeIcon>>;

	let {
		renewalWindowDays,
		pendingHandoffs,
		attentionAccounts,
		expiringContracts,
		recentOpenDeals
	}: {
		renewalWindowDays: number;
		pendingHandoffs: DashboardPendingHandoff[];
		attentionAccounts: DashboardAttentionAccount[];
		expiringContracts: DashboardExpiringContract[];
		recentOpenDeals: DashboardOpenDeal[];
	} = $props();
</script>

{#snippet feedCard(config: {
	title: string;
	subtitle: string;
	href: string;
	linkLabel: string;
	icon: IconComponent;
	iconClass: string;
	empty: boolean;
	emptyTitle: string;
	emptyDescription: string;
	body: Snippet;
})}
	<Card class="flex flex-col p-6">
		<div class="flex items-center justify-between gap-3">
			<div class="flex items-center gap-2.5">
				<div class={['flex size-9 items-center justify-center rounded-xl', config.iconClass]}>
					<config.icon class="size-5" aria-hidden="true" />
				</div>
				<div>
					<h2 class="text-base font-extrabold text-brand-slate">{config.title}</h2>
					<p class="text-xs text-slate-500">{config.subtitle}</p>
				</div>
			</div>
			<a
				href={config.href}
				class="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
			>
				{config.linkLabel}
				<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
			</a>
		</div>

		<div class="mt-4 flex-1">
			{#if config.empty}
				<EmptyState class="py-8" title={config.emptyTitle} description={config.emptyDescription} />
			{:else}
				<ul class="divide-y divide-slate-200/70">
					{@render config.body()}
				</ul>
			{/if}
		</div>
	</Card>
{/snippet}

<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
	{#snippet handoffsBody()}
		{#each pendingHandoffs as brief (brief.id)}
			{@const statusBadge = handoffStatusMeta[brief.status]}
			<li class="py-3 first:pt-1 last:pb-0">
				<a
					href="/app/handoff"
					class="group -mx-1.5 flex items-start justify-between gap-3 rounded-lg p-1.5 transition-colors hover:bg-slate-50"
				>
					<div class="min-w-0">
						<p class="truncate text-sm font-bold text-brand-slate group-hover:text-brand-blue">
							{brief.organizationName}
						</p>
						<p class="truncate text-xs text-slate-600">{brief.dealTitle}</p>
						<p class="mt-1 text-[11px] text-slate-500">
							{brief.packageName ?? 'Tanpa paket'}
							{#if brief.submittedAt}
								· Diajukan {formatDateId(brief.submittedAt)}
							{/if}
							{#if brief.rejectionCount > 0}
								· {brief.rejectionCount}x revisi
							{/if}
						</p>
					</div>
					<Badge tone={statusBadge.tone} dot class="shrink-0">{statusBadge.label}</Badge>
				</a>
			</li>
		{/each}
	{/snippet}

	{@render feedCard({
		title: 'Antrean Handoff Gate',
		subtitle: 'Brief diajukan atau menunggu klarifikasi',
		href: '/app/handoff',
		linkLabel: 'Lihat semua',
		icon: HandshakeIcon,
		iconClass: 'bg-blue-50 text-brand-blue',
		empty: pendingHandoffs.length === 0,
		emptyTitle: 'Tidak ada antrean handoff',
		emptyDescription: 'Semua brief Closed-Won telah selesai ditinjau.',
		body: handoffsBody
	})}

	{#snippet attentionBody()}
		{#each attentionAccounts as account (account.id)}
			{@const sla = formatSlaRemaining(
				account.slaTargetDays,
				account.slaElapsedMs,
				account.slaPaused
			)}
			{@const healthBadge = healthStatusMeta[account.healthStatus]}
			{@const statusBadge = accountStatusMeta[account.status]}
			<li class="py-3 first:pt-1 last:pb-0">
				<a
					href="/app/accounts/{account.id}"
					class="group -mx-1.5 block rounded-lg p-1.5 transition-colors hover:bg-slate-50"
				>
					<div class="flex items-start justify-between gap-3">
						<div class="min-w-0">
							<p class="truncate text-sm font-bold text-brand-slate group-hover:text-brand-blue">
								{account.organizationName}
							</p>
							<p class="truncate text-xs text-slate-600">{account.dealTitle}</p>
						</div>
						<div class="flex shrink-0 flex-wrap justify-end gap-1.5">
							<Badge tone={healthBadge.tone} dot>{healthBadge.shortLabel}</Badge>
							{#if account.status === 'blocked_by_client'}
								<Badge tone={statusBadge.tone}>Blocker</Badge>
							{/if}
						</div>
					</div>
					{#if account.healthReason}
						<p class="mt-1 line-clamp-2 text-xs text-slate-500">{account.healthReason}</p>
					{/if}
					<p class="mt-1 text-[11px] font-medium text-slate-500 tabular-nums">
						SLA: <span class={sla.overdue ? 'text-rose-600' : 'text-slate-700'}>{sla.label}</span>
						{#if account.accountManagerName}
							· AM: {account.accountManagerName}
						{/if}
					</p>
				</a>
			</li>
		{/each}
	{/snippet}

	{@render feedCard({
		title: 'Akun Perlu Perhatian',
		subtitle: 'Status terhambat klien atau kesehatan merah',
		href: '/app/onboarding',
		linkLabel: 'Onboarding',
		icon: RocketLaunchIcon,
		iconClass: 'bg-rose-50 text-rose-600',
		empty: attentionAccounts.length === 0,
		emptyTitle: 'Semua akun terkendali',
		emptyDescription: 'Belum ada akun yang diblokir klien atau berstatus kesehatan merah.',
		body: attentionBody
	})}

	{#snippet contractsBody()}
		{#each expiringContracts as contractItem (contractItem.id)}
			{@const contractBadge = contractStatusMeta[contractItem.status]}
			<li class="py-3 first:pt-1 last:pb-0">
				<a
					href="/app/accounts/{contractItem.accountId}"
					class="group -mx-1.5 flex items-start justify-between gap-3 rounded-lg p-1.5 transition-colors hover:bg-slate-50"
				>
					<div class="min-w-0">
						<p class="truncate text-sm font-bold text-brand-slate group-hover:text-brand-blue">
							{contractItem.organizationName}
						</p>
						<p class="truncate text-xs text-slate-600">{contractItem.title}</p>
						<p class="mt-1 text-[11px] text-slate-500 tabular-nums">
							{formatIdrCompact(contractItem.valueIdr)} · Berakhir {formatDateId(
								contractItem.endDate
							)}
							<span
								class={contractItem.daysUntilExpiry <= 30
									? 'font-semibold text-amber-700'
									: 'text-slate-600'}
							>
								({contractItem.daysUntilExpiry >= 0
									? `${contractItem.daysUntilExpiry} hari lagi`
									: `lewat ${Math.abs(contractItem.daysUntilExpiry)} hari`})
							</span>
						</p>
					</div>
					<Badge tone={contractBadge.tone} class="shrink-0">{contractBadge.label}</Badge>
				</a>
			</li>
		{/each}
	{/snippet}

	{@render feedCard({
		title: `Kontrak Berakhir (${renewalWindowDays} Hari)`,
		subtitle: `Kandidat perpanjangan otomatis H-${renewalWindowDays}`,
		href: '/app/onboarding',
		linkLabel: 'Daftar Akun',
		icon: CalendarBlankIcon,
		iconClass: 'bg-teal-50 text-teal-700',
		empty: expiringContracts.length === 0,
		emptyTitle: 'Belum ada kontrak mendekati akhir',
		emptyDescription: `Tidak ada kontrak aktif yang berakhir dalam ${renewalWindowDays} hari ke depan.`,
		body: contractsBody
	})}

	{#snippet dealsBody()}
		{#each recentOpenDeals as dealItem (dealItem.id)}
			<li class="py-3 first:pt-1 last:pb-0">
				<a
					href="/app/pipeline"
					class="group -mx-1.5 flex items-start justify-between gap-3 rounded-lg p-1.5 transition-colors hover:bg-slate-50"
				>
					<div class="min-w-0">
						<div class="flex items-center gap-2">
							<p class="truncate text-sm font-bold text-brand-slate group-hover:text-brand-blue">
								{dealItem.title}
							</p>
							{#if dealItem.isExpansion}
								<Badge tone="indigo">Ekspansi</Badge>
							{/if}
						</div>
						<p class="truncate text-xs text-slate-600">{dealItem.organizationName}</p>
						<p class="mt-1 text-[11px] text-slate-500 tabular-nums">
							{formatIdrCompact(dealItem.valueIdr)} · Probabilitas {dealItem.probability}%
							{#if dealItem.ownerName}
								· {dealItem.ownerName}
							{/if}
						</p>
					</div>
					<Badge tone="cyan" class="shrink-0">{dealItem.stageName}</Badge>
				</a>
			</li>
		{/each}
	{/snippet}

	{@render feedCard({
		title: 'Deal Terbuka Terbaru',
		subtitle: 'Aktivitas pipeline terakhir yang perlu dipantau',
		href: '/app/pipeline',
		linkLabel: 'Buka Pipeline',
		icon: KanbanIcon,
		iconClass: 'bg-violet-50 text-brand-indigo',
		empty: recentOpenDeals.length === 0,
		emptyTitle: 'Belum ada deal terbuka',
		emptyDescription: 'Tambahkan peluang baru dari halaman Pipeline.',
		body: dealsBody
	})}
</div>
