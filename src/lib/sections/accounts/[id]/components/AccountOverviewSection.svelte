<script lang="ts">
	import {
		CheckCircleIcon,
		ClipboardTextIcon,
		ClockIcon,
		EnvelopeSimpleIcon,
		GlobeIcon,
		PackageIcon,
		PauseCircleIcon,
		PhoneIcon,
		StarIcon,
		UserCircleIcon,
		WarningIcon
	} from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Progress, { type ProgressTone } from '#lib/components/ui/Progress.svelte';
	import {
		formatDateId,
		formatIdr,
		formatSlaRemaining,
		safeExternalHref
	} from '#lib/shared/format.ts';
	import { accountStatusMeta, healthStatusMeta, stakeholderRoleMeta } from '#lib/shared/labels.ts';
	import EditAccountDialog from './EditAccountDialog.svelte';
	import PortalAccessPanel from './PortalAccessPanel.svelte';
	import type {
		AccountRowData,
		BriefSummary,
		DealSummary,
		ManagerOption,
		OrganizationSummary,
		ServicePackageSummary,
		StakeholderRow,
		TaskRow
	} from '../types.ts';

	let {
		account,
		organization,
		deal,
		brief,
		servicePackage,
		accountManager,
		tasks,
		stakeholders,
		managers,
		canEdit
	}: {
		account: AccountRowData;
		organization: OrganizationSummary;
		deal: DealSummary;
		brief: BriefSummary;
		servicePackage: ServicePackageSummary;
		accountManager: ManagerOption | null;
		tasks: TaskRow[];
		stakeholders: StakeholderRow[];
		managers: ManagerOption[];
		canEdit: boolean;
	} = $props();

	let editAccountOpen = $state(false);

	const approvedCount = $derived(tasks.filter((task) => task.status === 'approved').length);
	const progressPct = $derived(
		tasks.length > 0 ? Math.round((approvedCount / tasks.length) * 100) : 0
	);
	const sla = $derived(
		formatSlaRemaining(account.slaTargetDays, account.slaElapsedMs, account.slaPaused)
	);
	const organizationWebsiteHref = $derived(safeExternalHref(organization.website));
	const accountStatus = $derived(accountStatusMeta[account.status]);
	const healthStatus = $derived(healthStatusMeta[account.healthStatus]);

	const progressTone = $derived.by<ProgressTone>(() => {
		if (account.healthStatus === 'red') return 'rose';
		if (account.status === 'blocked_by_client') return 'amber';
		if (account.status === 'active' || (tasks.length > 0 && approvedCount === tasks.length)) {
			return 'teal';
		}
		return 'relay';
	});
</script>

<div class="space-y-5">
	<Card accent class="p-5 sm:p-6">
		<div class="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
			<div class="min-w-0 flex-1 space-y-4">
				<div class="space-y-2">
					<div class="flex flex-wrap items-center gap-2">
						<Badge tone={accountStatus.tone} dot>{accountStatus.label}</Badge>
						<Badge tone={healthStatus.tone} dot>{healthStatus.label}</Badge>
						{#if deal.isExpansion}
							<Badge tone="indigo">Deal Ekspansi</Badge>
						{/if}
						<span
							class={[
								'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset',
								sla.paused
									? 'bg-amber-50 text-amber-800 ring-amber-200'
									: sla.overdue
										? 'bg-rose-50 text-rose-800 ring-rose-200'
										: account.status === 'active'
											? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
											: 'bg-slate-100 text-slate-700 ring-slate-200'
							]}
						>
							{#if sla.paused}
								<PauseCircleIcon class="size-3.5" weight="fill" aria-hidden="true" />
							{:else if account.status === 'active'}
								<CheckCircleIcon class="size-3.5" weight="fill" aria-hidden="true" />
							{:else}
								<ClockIcon class="size-3.5" weight="bold" aria-hidden="true" />
							{/if}
							{#if account.status === 'active' && account.onboardingCompletedAt}
								Onboarding selesai · Target {account.slaTargetDays} hari
							{:else}
								SLA: {sla.label} (target {account.slaTargetDays} hari)
							{/if}
						</span>
					</div>

					<h1 class="text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
						{organization.name}
					</h1>

					<div class="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600">
						{#if organization.sector}
							<span>{organization.sector}</span>
						{/if}
						{#if organizationWebsiteHref}
							<a
								href={organizationWebsiteHref}
								target="_blank"
								rel="noopener noreferrer"
								class="inline-flex items-center gap-1 font-medium text-brand-blue hover:underline"
							>
								<GlobeIcon class="size-4" aria-hidden="true" />
								<span>{organization.website}</span>
							</a>
						{/if}
						<span class="inline-flex items-center gap-1.5">
							<PackageIcon class="size-4 text-slate-400" aria-hidden="true" />
							<span>{servicePackage?.name ?? 'Tanpa paket'}</span>
						</span>
						<span class="font-semibold text-brand-slate tabular-nums">
							{formatIdr(deal.valueIdr)}
						</span>
					</div>
				</div>

				<div
					class="grid gap-4 rounded-xl border border-slate-200/80 bg-brand-surface/75 p-4 sm:grid-cols-2"
				>
					<div class="space-y-1.5">
						<div class="flex items-center justify-between text-xs font-semibold">
							<span class="text-slate-600">Progres Penyelesaian Onboarding</span>
							<span class="text-brand-slate tabular-nums">
								{approvedCount}/{tasks.length} tugas ({progressPct}%)
							</span>
						</div>
						<Progress
							value={approvedCount}
							max={Math.max(1, tasks.length)}
							tone={progressTone}
							aria-label="Progres penyelesaian onboarding"
						/>
						<p class="text-xs text-slate-500">
							Dimulai {formatDateId(account.slaStartedAt)}
							{#if account.onboardingCompletedAt}
								· Selesai {formatDateId(account.onboardingCompletedAt)}
							{/if}
						</p>
					</div>

					<div class="flex items-center justify-between gap-3">
						<div class="flex min-w-0 items-center gap-3">
							{#if accountManager}
								<Avatar name={accountManager.name} size="md" />
								<div class="min-w-0">
									<p class="text-xs font-semibold text-slate-500">Account Manager</p>
									<p class="truncate text-sm font-bold text-brand-slate">{accountManager.name}</p>
									<p class="truncate text-xs text-slate-500">{accountManager.email}</p>
								</div>
							{:else}
								<UserCircleIcon class="size-9 shrink-0 text-slate-400" aria-hidden="true" />
								<div>
									<p class="text-xs font-semibold text-slate-500">Account Manager</p>
									<p class="text-sm font-semibold text-slate-600">Belum ditugaskan</p>
								</div>
							{/if}
						</div>

						{#if canEdit}
							<Button variant="outline" size="sm" onclick={() => (editAccountOpen = true)}>
								Ubah
							</Button>
						{/if}
					</div>
				</div>
			</div>

			<PortalAccessPanel
				portalEnabled={account.portalEnabled}
				portalToken={account.portalToken}
				portalUrl={account.portalUrl}
				{canEdit}
			/>
		</div>
	</Card>

	<div class="grid gap-5 lg:grid-cols-3">
		<Card class="p-5 lg:col-span-2">
			<div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
				<div class="flex items-center gap-2">
					<ClipboardTextIcon class="size-5 text-brand-blue" weight="duotone" aria-hidden="true" />
					<h2 class="text-base font-extrabold text-brand-slate">
						Ringkasan Handoff Brief (Kontrak Awal)
					</h2>
				</div>
				<a
					href="/app/handoff"
					class="text-xs font-semibold text-brand-blue underline-offset-4 hover:underline"
				>
					Lihat di Handoff Gate
				</a>
			</div>

			{#if brief}
				<div class="mt-4 grid gap-4 sm:grid-cols-2">
					<div class="sm:col-span-2">
						<p class="text-xs font-bold tracking-wide text-slate-500 uppercase">
							Deliverables yang Dijanjikan
						</p>
						<p class="mt-1 text-sm leading-relaxed whitespace-pre-line text-brand-slate">
							{brief.promisedDeliverables || 'Belum ada rincian deliverables.'}
						</p>
					</div>

					<div class="rounded-xl bg-amber-50/70 p-3 ring-1 ring-amber-200/70 ring-inset">
						<p class="text-xs font-bold tracking-wide text-amber-900 uppercase">
							Diskon &amp; Ketentuan Khusus
						</p>
						<p class="mt-1 text-sm leading-relaxed whitespace-pre-line text-amber-950">
							{brief.specialDiscounts || 'Tidak ada diskon khusus.'}
						</p>
					</div>

					<div class="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70 ring-inset">
						<p class="text-xs font-bold tracking-wide text-slate-600 uppercase">
							Target Tenggat &amp; Batasan
						</p>
						<p class="mt-1 text-sm leading-relaxed whitespace-pre-line text-slate-800">
							{brief.deadlinesSummary || 'Tidak ada catatan tenggat khusus.'}
						</p>
						{#if brief.constraintsNotes}
							<p class="mt-2 border-t border-slate-200 pt-2 text-xs leading-relaxed text-slate-600">
								<WarningIcon class="mr-1 inline size-3.5 text-amber-600" aria-hidden="true" />
								{brief.constraintsNotes}
							</p>
						{/if}
					</div>
				</div>

				<p class="mt-4 text-xs text-slate-500">
					Diajukan oleh <strong class="text-slate-700">{brief.submitterName ?? 'Sales'}</strong>
					{#if brief.submittedAt}({formatDateId(brief.submittedAt)}){/if}
					· Disetujui oleh <strong class="text-slate-700">{brief.reviewerName ?? 'AM'}</strong>
					{#if brief.reviewedAt}({formatDateId(brief.reviewedAt)}){/if}
				</p>
			{:else}
				<p class="mt-4 text-sm text-slate-500">
					Handoff brief untuk deal <strong>{deal.title}</strong> belum tersedia.
				</p>
			{/if}
		</Card>

		<Card class="p-5">
			<div class="flex items-center justify-between border-b border-slate-100 pb-3">
				<h2 class="text-base font-extrabold text-brand-slate">Kontak Stakeholder</h2>
				<Badge tone="neutral">{stakeholders.length}</Badge>
			</div>

			{#if stakeholders.length === 0}
				<p class="mt-4 text-sm text-slate-500">
					Belum ada stakeholder yang ditautkan pada deal awal.
				</p>
			{:else}
				<ul class="mt-4 space-y-3">
					{#each stakeholders as stakeholder (stakeholder.id)}
						{@const roleMeta = stakeholderRoleMeta[stakeholder.roleType]}
						<li class="rounded-xl border border-slate-200/80 bg-brand-surface/60 p-3">
							<div class="flex items-start justify-between gap-2">
								<div class="min-w-0">
									<p class="truncate text-sm font-bold text-brand-slate">
										{stakeholder.contactName}
									</p>
									{#if stakeholder.contactTitle}
										<p class="truncate text-xs text-slate-500">{stakeholder.contactTitle}</p>
									{/if}
								</div>
								{#if stakeholder.isDecisionMaker}
									<span
										class="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200 ring-inset"
									>
										<StarIcon class="size-3" weight="fill" aria-hidden="true" />
										DM
									</span>
								{/if}
							</div>

							<div class="mt-2">
								<Badge tone={roleMeta.tone}>{roleMeta.label}</Badge>
							</div>

							<div class="mt-2 space-y-1 text-xs text-slate-600">
								{#if stakeholder.contactEmail}
									<a
										href="mailto:{stakeholder.contactEmail}"
										class="flex items-center gap-1.5 hover:text-brand-blue hover:underline"
									>
										<EnvelopeSimpleIcon
											class="size-3.5 shrink-0 text-slate-400"
											aria-hidden="true"
										/>
										<span class="truncate">{stakeholder.contactEmail}</span>
									</a>
								{/if}
								{#if stakeholder.contactPhone}
									<p class="flex items-center gap-1.5">
										<PhoneIcon class="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
										<span class="tabular-nums">{stakeholder.contactPhone}</span>
									</p>
								{/if}
								{#if stakeholder.notes}
									<p class="pt-1 text-slate-500">{stakeholder.notes}</p>
								{/if}
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</Card>
	</div>
</div>

<EditAccountDialog bind:open={editAccountOpen} {account} {managers} />
