<script lang="ts">
	import { page } from '$app/state';
	import {
		ArrowCounterClockwiseIcon,
		ArrowSquareOutIcon,
		BuildingsIcon,
		CalendarCheckIcon,
		CopyIcon,
		PackageIcon,
		ShieldCheckIcon,
		UserCircleIcon,
		WarningIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import { formatDateId, formatIdr } from '#lib/shared/format.ts';
	import { handoffStatusMeta } from '#lib/shared/labels.ts';
	import { notify } from '#lib/shared/toast.ts';
	import HandoffBriefForm from './HandoffBriefForm.svelte';
	import HandoffBriefSummary from './HandoffBriefSummary.svelte';
	import HandoffReviewPanel from './HandoffReviewPanel.svelte';
	import StakeholdersSection from './StakeholdersSection.svelte';
	import type { HandoffAccountManager, HandoffPackage, HandoffQueueItem } from '../types.ts';

	let {
		open = $bindable(false),
		item,
		packages,
		accountManagers,
		currentUserId,
		canSubmit,
		canReview,
		handoffReviewHours
	}: {
		open?: boolean;
		item: HandoffQueueItem | null;
		packages: HandoffPackage[];
		accountManagers: HandoffAccountManager[];
		currentUserId: string;
		canSubmit: boolean;
		canReview: boolean;
		handoffReviewHours: number;
	} = $props();

	const canEditBrief = $derived(
		Boolean(
			item && canSubmit && (item.status === 'draft' || item.status === 'clarification_requested')
		)
	);
	const canEditStakeholders = $derived(Boolean(item && canSubmit && item.status !== 'approved'));
	const showReviewPanel = $derived(
		Boolean(item && canReview && item.status === 'submitted' && item.briefId !== null)
	);
	const portalPath = $derived(item?.portalToken ? `/portal/${item.portalToken}` : '');

	async function copyPortalUrl() {
		if (!portalPath) return;
		try {
			await navigator.clipboard.writeText(`${page.url.origin}${portalPath}`);
			notify.success('Tautan portal klien berhasil disalin.');
		} catch {
			notify.error('Gagal menyalin tautan portal klien.');
		}
	}
</script>

<Dialog
	bind:open
	title={item?.dealTitle ?? 'Detail Handoff Brief'}
	description={item
		? `Gerbang handoff Closed-Won ke tim Account Manager · SLA review ${handoffReviewHours} jam`
		: undefined}
	maxWidth="3xl"
>
	{#if item}
		{@const statusBadge = handoffStatusMeta[item.status]}
		<div class="space-y-5">
			<section
				aria-label="Ringkasan deal terkunci"
				class="rounded-2xl border border-slate-200/80 bg-brand-surface p-4"
			>
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div class="min-w-0 space-y-1">
						<div class="flex flex-wrap items-center gap-2">
							<Badge tone={statusBadge.tone} dot>{statusBadge.label}</Badge>
							{#if item.isExpansion}
								<Badge tone="indigo">Ekspansi / Renewal</Badge>
							{/if}
							{#if item.rejectionCount > 0}
								<Badge tone="yellow">
									<ArrowCounterClockwiseIcon class="size-3.5" weight="bold" aria-hidden="true" />
									<span>{item.rejectionCount}× dikembalikan</span>
								</Badge>
							{/if}
						</div>
						<div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-600">
							<span class="inline-flex items-center gap-1.5 font-semibold text-brand-slate">
								<BuildingsIcon class="size-4 text-slate-400" aria-hidden="true" />
								{item.organizationName}
							</span>
							{#if item.organizationSector}
								<span class="text-slate-400">·</span>
								<span>{item.organizationSector}</span>
							{/if}
						</div>
					</div>
					<div class="text-left sm:text-right">
						<p class="text-[11px] font-semibold tracking-[0.06em] text-slate-500 uppercase">
							Nilai Deal (Terkunci)
						</p>
						<p class="font-display text-xl font-extrabold text-brand-slate tabular-nums">
							{formatIdr(item.valueIdr)}
						</p>
					</div>
				</div>

				<div
					class="mt-3.5 grid gap-3 border-t border-slate-200/80 pt-3 text-xs text-slate-600 sm:grid-cols-3"
				>
					<div class="flex items-center gap-1.5">
						<CalendarCheckIcon class="size-4 shrink-0 text-slate-400" aria-hidden="true" />
						<div>
							<p class="text-[11px] text-slate-500">Closed-Won</p>
							<p class="font-semibold text-brand-slate">{formatDateId(item.closedWonAt)}</p>
						</div>
					</div>
					<div class="flex items-center gap-1.5">
						<UserCircleIcon class="size-4 shrink-0 text-slate-400" aria-hidden="true" />
						<div>
							<p class="text-[11px] text-slate-500">Pemilik Deal</p>
							<p class="font-semibold text-brand-slate">{item.ownerName ?? '—'}</p>
						</div>
					</div>
					<div class="flex items-center gap-1.5">
						<PackageIcon class="size-4 shrink-0 text-slate-400" aria-hidden="true" />
						<div>
							<p class="text-[11px] text-slate-500">Paket Layanan</p>
							<p class="font-semibold text-brand-slate">{item.packageName ?? 'Belum dipilih'}</p>
						</div>
					</div>
				</div>
			</section>

			{#if item.status === 'clarification_requested' && item.clarificationReason}
				<div
					role="alert"
					class="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm text-amber-900"
				>
					<WarningIcon
						class="mt-0.5 size-5 shrink-0 text-amber-600"
						weight="fill"
						aria-hidden="true"
					/>
					<div class="min-w-0 space-y-1">
						<p class="font-bold">Permintaan Klarifikasi dari Account Manager</p>
						<p class="leading-relaxed whitespace-pre-line">{item.clarificationReason}</p>
						{#if item.reviewedByName || item.reviewedAt}
							<p class="text-xs text-amber-800/80">
								Diminta oleh {item.reviewedByName ?? 'AM'}
								{#if item.reviewedAt}
									· {formatDateId(item.reviewedAt)}
								{/if}
							</p>
						{/if}
					</div>
				</div>
			{/if}

			{#if item.status === 'approved' && item.accountId !== null}
				<div
					role="status"
					class="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-emerald-950"
				>
					<div class="flex flex-wrap items-start justify-between gap-3">
						<div class="flex items-start gap-2.5">
							<ShieldCheckIcon
								class="mt-0.5 size-5 shrink-0 text-emerald-600"
								weight="fill"
								aria-hidden="true"
							/>
							<div>
								<p class="text-sm font-extrabold">Akun Klien &amp; Portal Aktif</p>
								<p class="mt-0.5 text-xs text-emerald-800">
									Checklist onboarding dan kontrak awal telah dibuat otomatis.
									{#if item.accountManagerName}
										AM penanggung jawab: <strong>{item.accountManagerName}</strong>.
									{/if}
								</p>
							</div>
						</div>
						<Button
							href="/app/accounts/{item.accountId}"
							size="sm"
							class="min-h-9 shrink-0 bg-emerald-700 px-3.5 text-xs text-white hover:bg-emerald-800"
						>
							<span>Buka Ruang Kerja Akun</span>
							<ArrowSquareOutIcon class="size-3.5" weight="bold" aria-hidden="true" />
						</Button>
					</div>

					{#if portalPath}
						<div
							class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/90 bg-white px-3 py-2"
						>
							<div class="min-w-0 flex-1">
								<p class="text-[11px] font-semibold tracking-[0.05em] text-slate-500 uppercase">
									Tautan Portal Klien
								</p>
								<p class="truncate font-mono text-xs text-brand-slate">{portalPath}</p>
							</div>
							<div class="flex shrink-0 items-center gap-1.5">
								<Button
									type="button"
									variant="outline"
									size="sm"
									onclick={copyPortalUrl}
									class="min-h-8 px-3 text-xs"
								>
									<CopyIcon class="size-3.5" aria-hidden="true" />
									<span>Salin</span>
								</Button>
								{#if item.portalEnabled}
									<Button
										href={portalPath}
										target="_blank"
										rel="noopener noreferrer"
										variant="outline"
										size="sm"
										class="min-h-8 px-3 text-xs"
									>
										<span>Buka</span>
										<ArrowSquareOutIcon class="size-3.5" aria-hidden="true" />
									</Button>
								{/if}
							</div>
						</div>
					{/if}
				</div>
			{/if}

			{#if canEditBrief}
				<HandoffBriefForm {item} {packages} />
			{:else}
				<HandoffBriefSummary {item} />
			{/if}

			{#if showReviewPanel}
				<HandoffReviewPanel {item} {accountManagers} {currentUserId} />
			{/if}

			<StakeholdersSection
				dealId={item.dealId}
				contacts={item.contacts}
				stakeholders={item.stakeholders}
				canEdit={canEditStakeholders}
			/>
		</div>
	{/if}
</Dialog>
