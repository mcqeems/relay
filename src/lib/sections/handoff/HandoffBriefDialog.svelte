<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import {
		ArrowCounterClockwiseIcon,
		ArrowSquareOutIcon,
		BuildingsIcon,
		CalendarCheckIcon,
		CheckCircleIcon,
		CheckIcon,
		CircleNotchIcon,
		CopyIcon,
		FloppyDiskIcon,
		LockSimpleIcon,
		PackageIcon,
		PaperPlaneTiltIcon,
		ShieldCheckIcon,
		UserCircleIcon,
		WarningCircleIcon,
		WarningIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { formatDateId, formatIdr, roleLabels } from '#lib/format.ts';
	import StakeholdersSection from './StakeholdersSection.svelte';
	import {
		handoffStatusMeta,
		type HandoffAccountManager,
		type HandoffActionFeedback,
		type HandoffPackage,
		type HandoffQueueItem
	} from './types.ts';

	let {
		open = $bindable(false),
		item,
		packages,
		accountManagers,
		currentUserId,
		canSubmit,
		canReview,
		handoffReviewHours,
		feedback
	}: {
		open?: boolean;
		item: HandoffQueueItem | null;
		packages: HandoffPackage[];
		accountManagers: HandoffAccountManager[];
		currentUserId: string;
		canSubmit: boolean;
		canReview: boolean;
		handoffReviewHours: number;
		feedback: HandoffActionFeedback;
	} = $props();

	let packageId = $state('');
	let promisedDeliverables = $state('');
	let specialDiscounts = $state('');
	let deadlinesSummary = $state('');
	let constraintsNotes = $state('');
	let accountManagerId = $state('');
	let clarificationReasonInput = $state('');

	let pendingBriefAction = $state<'saveBrief' | 'submitBrief' | null>(null);
	let approving = $state(false);
	let requestingClarification = $state(false);
	let briefClientErrors = $state<Record<string, string>>({});
	let reviewClientError = $state('');
	let clarifyClientError = $state('');
	let copiedPortal = $state(false);
	let copyTimer: ReturnType<typeof setTimeout> | null = null;
	let lastSyncKey = '';

	const packageItems = $derived<SelectItem[]>(
		packages.map((p) => ({
			value: String(p.id),
			label: `${p.name} (SLA ${p.defaultSlaDays} hari)`
		}))
	);

	const amItems = $derived<SelectItem[]>(
		accountManagers.map((am) => ({
			value: am.id,
			label: `${am.name} · ${roleLabels[am.role]}`
		}))
	);

	const defaultAmId = $derived(
		accountManagers.some((am) => am.id === currentUserId)
			? currentUserId
			: (accountManagers[0]?.id ?? '')
	);

	const canEditBrief = $derived(
		Boolean(
			item && canSubmit && (item.status === 'draft' || item.status === 'clarification_requested')
		)
	);

	const canEditStakeholders = $derived(Boolean(item && canSubmit && item.status !== 'approved'));

	const showReviewPanel = $derived(
		Boolean(item && canReview && item.status === 'submitted' && item.briefId !== null)
	);

	const briefFeedback = $derived(
		item &&
			feedback &&
			(feedback.action === 'saveBrief' ||
				feedback.action === 'submitBrief' ||
				feedback.action === 'approveBrief' ||
				feedback.action === 'requestClarification') &&
			(!feedback.dealId || feedback.dealId === item.dealId)
			? feedback
			: null
	);

	const activeAccountId = $derived(
		item?.accountId ??
			(briefFeedback?.action === 'approveBrief' && briefFeedback.ok
				? (briefFeedback.accountId ?? null)
				: null)
	);

	const activePortalToken = $derived(
		item?.portalToken ??
			(briefFeedback?.action === 'approveBrief' && briefFeedback.ok
				? (briefFeedback.portalToken ?? null)
				: null)
	);

	const portalPath = $derived(activePortalToken ? `/portal/${activePortalToken}` : '');
	const portalFullUrl = $derived(portalPath ? `${page.url.origin}${portalPath}` : '');

	$effect(() => {
		if (!open || !item) {
			lastSyncKey = '';
			return;
		}
		const syncKey = `${item.dealId}:${item.status}:${item.briefUpdatedAt ?? ''}`;
		if (syncKey !== lastSyncKey) {
			lastSyncKey = syncKey;
			packageId = item.packageId !== null ? String(item.packageId) : '';
			promisedDeliverables = item.promisedDeliverables;
			specialDiscounts = item.specialDiscounts;
			deadlinesSummary = item.deadlinesSummary;
			constraintsNotes = item.constraintsNotes;
			accountManagerId = defaultAmId;
			clarificationReasonInput = '';
			briefClientErrors = {};
			reviewClientError = '';
			clarifyClientError = '';
			copiedPortal = false;
		}
	});

	async function copyPortalUrl() {
		if (!portalFullUrl) return;
		try {
			await navigator.clipboard.writeText(portalFullUrl);
			copiedPortal = true;
			if (copyTimer) clearTimeout(copyTimer);
			copyTimer = setTimeout(() => {
				copiedPortal = false;
			}, 2500);
		} catch {
			copiedPortal = false;
		}
	}

	function getFieldError(field: string): string | undefined {
		return briefClientErrors[field] ?? briefFeedback?.fieldErrors?.[field];
	}
</script>

<Dialog
	bind:open
	title={item?.dealTitle ?? 'Detail Handoff Brief'}
	description={item
		? `Gerbang handoff Closed-Won ke tim Account Manager · SLA review ${handoffReviewHours} jam`
		: undefined}
	maxWidth="xl"
	class="max-w-3xl"
>
	{#if item}
		{@const statusMeta = handoffStatusMeta[item.status]}
		<div class="space-y-5">
			<!-- Locked deal summary -->
			<section
				aria-label="Ringkasan deal terkunci"
				class="rounded-2xl border border-slate-200/80 bg-brand-surface p-4"
			>
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div class="min-w-0 space-y-1">
						<div class="flex flex-wrap items-center gap-2">
							<Badge tone={statusMeta.tone} dot>{statusMeta.label}</Badge>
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

			<!-- Clarification alert banner -->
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

			<!-- Inline action feedback alert -->
			{#if briefFeedback?.message}
				<div
					role={briefFeedback.ok ? 'status' : 'alert'}
					class={[
						'flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm',
						briefFeedback.ok
							? 'border-emerald-200 bg-emerald-50 text-emerald-800'
							: 'border-rose-200 bg-rose-50 text-rose-700'
					].join(' ')}
				>
					{#if briefFeedback.ok}
						<CheckCircleIcon class="mt-0.5 size-5 shrink-0" weight="fill" aria-hidden="true" />
					{:else}
						<WarningCircleIcon class="mt-0.5 size-5 shrink-0" weight="fill" aria-hidden="true" />
					{/if}
					<span>{briefFeedback.message}</span>
				</div>
			{/if}

			<!-- Activated client account & portal link (approved state) -->
			{#if (item.status === 'approved' || (briefFeedback?.action === 'approveBrief' && briefFeedback.ok)) && activeAccountId !== null}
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
								<p class="text-sm font-extrabold">Akun Klien & Portal Aktif</p>
								<p class="mt-0.5 text-xs text-emerald-800">
									Checklist onboarding dan kontrak awal telah dibuat otomatis.
									{#if item.accountManagerName}
										AM penanggung jawab: <strong>{item.accountManagerName}</strong>.
									{/if}
								</p>
							</div>
						</div>
						<a
							href="/app/accounts/{activeAccountId}"
							class="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
						>
							<span>Buka Ruang Kerja Akun</span>
							<ArrowSquareOutIcon class="size-3.5" weight="bold" aria-hidden="true" />
						</a>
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
									{#if copiedPortal}
										<CheckIcon class="size-3.5 text-emerald-600" weight="bold" aria-hidden="true" />
										<span>Tersalin</span>
									{:else}
										<CopyIcon class="size-3.5" aria-hidden="true" />
										<span>Salin</span>
									{/if}
								</Button>
								{#if item.portalEnabled || briefFeedback?.action === 'approveBrief'}
									<a
										href={portalPath}
										target="_blank"
										rel="noopener noreferrer"
										class="inline-flex min-h-8 items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-brand-slate transition-colors hover:bg-slate-50"
									>
										<span>Buka</span>
										<ArrowSquareOutIcon class="size-3.5" aria-hidden="true" />
									</a>
								{/if}
							</div>
						</div>
					{/if}
				</div>
			{/if}

			<!-- Brief Form (Sales/Admin editable) OR Read-only view -->
			{#if canEditBrief}
				<form
					method="post"
					action="?/saveBrief"
					class="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5"
					use:enhance={({ submitter, cancel }) => {
						const formAction = submitter?.getAttribute('formaction') ?? '';
						const isSubmit = formAction.includes('submitBrief');
						briefClientErrors = {};

						if (isSubmit) {
							const errors: Record<string, string> = {};
							if (!packageId) {
								errors.packageId = 'Pilih paket layanan sebelum mengajukan review.';
							}
							if (!promisedDeliverables.trim()) {
								errors.promisedDeliverables = 'Deliverables yang dijanjikan wajib diisi.';
							}
							if (Object.keys(errors).length > 0) {
								briefClientErrors = errors;
								cancel();
								return;
							}
						}

						pendingBriefAction = isSubmit ? 'submitBrief' : 'saveBrief';
						return async ({ update }) => {
							await update({ reset: false });
							pendingBriefAction = null;
						};
					}}
				>
					<input type="hidden" name="dealId" value={item.dealId} />
					{#if item.briefId !== null}
						<input type="hidden" name="briefId" value={item.briefId} />
					{/if}

					<div class="flex flex-wrap items-center justify-between gap-2">
						<div>
							<h3 class="text-sm font-extrabold text-brand-slate">Formulir Handoff Brief</h3>
							<p class="text-xs text-slate-500">
								Lengkapi detail janji komersial agar tim AM dapat memulai onboarding tanpa celah.
							</p>
						</div>
					</div>

					<div class="space-y-1.5">
						<Label for="handoff-package-{item.dealId}">Paket Layanan</Label>
						<Select
							id="handoff-package-{item.dealId}"
							name="packageId"
							items={packageItems}
							bind:value={packageId}
							placeholder="Pilih paket layanan"
						/>
						{#if getFieldError('packageId')}
							<p role="alert" class="text-xs font-medium text-rose-600">
								{getFieldError('packageId')}
							</p>
						{/if}
					</div>

					<div class="space-y-1.5">
						<Label for="handoff-deliverables-{item.dealId}">
							Deliverables yang Dijanjikan <span class="text-rose-500">*</span>
						</Label>
						<Textarea
							id="handoff-deliverables-{item.dealId}"
							name="promisedDeliverables"
							bind:value={promisedDeliverables}
							rows={4}
							required
							maxlength={5000}
							aria-invalid={getFieldError('promisedDeliverables') ? 'true' : undefined}
							placeholder="Rinci seluruh output, ruang lingkup, integrasi, dan ekspektasi utama yang disepakati dengan klien..."
						/>
						{#if getFieldError('promisedDeliverables')}
							<p role="alert" class="text-xs font-medium text-rose-600">
								{getFieldError('promisedDeliverables')}
							</p>
						{/if}
					</div>

					<div class="grid gap-4 sm:grid-cols-2">
						<div class="space-y-1.5">
							<Label for="handoff-discounts-{item.dealId}">Diskon & Ketentuan Khusus</Label>
							<Textarea
								id="handoff-discounts-{item.dealId}"
								name="specialDiscounts"
								bind:value={specialDiscounts}
								rows={2}
								maxlength={2000}
								placeholder="Potongan harga, bonus bulan awal, atau termin pembayaran khusus"
							/>
						</div>
						<div class="space-y-1.5">
							<Label for="handoff-deadlines-{item.dealId}">Ringkasan Tenggat / Go-Live</Label>
							<Textarea
								id="handoff-deadlines-{item.dealId}"
								name="deadlinesSummary"
								bind:value={deadlinesSummary}
								rows={2}
								maxlength={2000}
								placeholder="Target tanggal kickoff, milestone kritis, atau launch window"
							/>
						</div>
					</div>

					<div class="space-y-1.5">
						<Label for="handoff-constraints-{item.dealId}">Kendala & Catatan Teknis</Label>
						<Textarea
							id="handoff-constraints-{item.dealId}"
							name="constraintsNotes"
							bind:value={constraintsNotes}
							rows={3}
							maxlength={5000}
							placeholder="Risiko migrasi data, kesiapan tim klien, atau catatan sensitif bagi AM"
						/>
					</div>

					<div
						class="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4"
					>
						<Button
							type="submit"
							variant="outline"
							formnovalidate
							disabled={pendingBriefAction !== null}
						>
							{#if pendingBriefAction === 'saveBrief'}
								<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
								<span>Menyimpan...</span>
							{:else}
								<FloppyDiskIcon class="size-4" aria-hidden="true" />
								<span>Simpan Draf</span>
							{/if}
						</Button>
						<Button
							type="submit"
							variant="blue"
							formaction="?/submitBrief"
							disabled={pendingBriefAction !== null}
						>
							{#if pendingBriefAction === 'submitBrief'}
								<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
								<span>Mengajukan...</span>
							{:else}
								<PaperPlaneTiltIcon class="size-4" weight="bold" aria-hidden="true" />
								<span>Ajukan Review</span>
							{/if}
						</Button>
					</div>
				</form>
			{:else}
				<section
					aria-label="Isi handoff brief"
					class="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5"
				>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<h3 class="text-sm font-extrabold text-brand-slate">Ringkasan Handoff Brief</h3>
						{#if item.status === 'approved'}
							<span class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
								<LockSimpleIcon class="size-3.5" weight="fill" aria-hidden="true" />
								Terkunci (Disetujui)
							</span>
						{:else if item.status === 'submitted'}
							<span class="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue">
								<LockSimpleIcon class="size-3.5" weight="fill" aria-hidden="true" />
								Sedang Ditinjau AM
							</span>
						{/if}
					</div>

					<dl class="space-y-3.5 text-sm">
						<div>
							<dt class="text-xs font-semibold tracking-[0.04em] text-slate-500 uppercase">
								Paket Layanan
							</dt>
							<dd class="mt-1 font-semibold text-brand-slate">
								{#if item.packageName}
									{item.packageName}
									{#if item.packageSlaDays !== null}
										<span class="font-normal text-slate-500">
											(Target SLA onboarding {item.packageSlaDays} hari)
										</span>
									{/if}
								{:else}
									<span class="text-slate-400">Belum dipilih</span>
								{/if}
							</dd>
						</div>

						<div>
							<dt class="text-xs font-semibold tracking-[0.04em] text-slate-500 uppercase">
								Deliverables yang Dijanjikan
							</dt>
							<dd
								class="mt-1 rounded-xl border border-slate-100 bg-brand-surface/60 px-3.5 py-2.5 leading-relaxed whitespace-pre-line text-slate-700"
							>
								{item.promisedDeliverables || 'Belum diisi oleh tim Sales.'}
							</dd>
						</div>

						<div class="grid gap-3.5 sm:grid-cols-2">
							<div>
								<dt class="text-xs font-semibold tracking-[0.04em] text-slate-500 uppercase">
									Diskon & Ketentuan Khusus
								</dt>
								<dd class="mt-1 whitespace-pre-line text-slate-700">
									{item.specialDiscounts || '—'}
								</dd>
							</div>
							<div>
								<dt class="text-xs font-semibold tracking-[0.04em] text-slate-500 uppercase">
									Ringkasan Tenggat / Go-Live
								</dt>
								<dd class="mt-1 whitespace-pre-line text-slate-700">
									{item.deadlinesSummary || '—'}
								</dd>
							</div>
						</div>

						<div>
							<dt class="text-xs font-semibold tracking-[0.04em] text-slate-500 uppercase">
								Kendala & Catatan Teknis
							</dt>
							<dd class="mt-1 whitespace-pre-line text-slate-700">
								{item.constraintsNotes || '—'}
							</dd>
						</div>
					</dl>

					{#if item.submittedByName || item.reviewedByName}
						<div
							class="flex flex-wrap gap-x-5 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500"
						>
							{#if item.submittedByName}
								<span>
									Diajukan oleh <strong class="text-slate-700">{item.submittedByName}</strong>
									{#if item.submittedAt}· {formatDateId(item.submittedAt)}{/if}
								</span>
							{/if}
							{#if item.reviewedByName}
								<span>
									Ditinjau oleh <strong class="text-slate-700">{item.reviewedByName}</strong>
									{#if item.reviewedAt}· {formatDateId(item.reviewedAt)}{/if}
								</span>
							{/if}
						</div>
					{/if}
				</section>
			{/if}

			<!-- AM / Admin Review Gate Panel -->
			{#if showReviewPanel}
				<section
					aria-label="Panel review Account Manager"
					class="space-y-4 rounded-2xl border border-blue-200/90 bg-blue-50/40 p-4 sm:p-5"
				>
					<div>
						<h3 class="text-sm font-extrabold text-brand-slate">Keputusan Review Handoff</h3>
						<p class="text-xs text-slate-600">
							Terima untuk mengaktifkan akun klien beserta checklist onboarding otomatis, atau minta
							klarifikasi jika brief belum lengkap.
						</p>
					</div>

					<div class="grid gap-4 lg:grid-cols-2">
						<!-- Approve form -->
						<form
							method="post"
							action="?/approveBrief"
							class="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200/90 bg-white p-4"
							use:enhance={({ cancel }) => {
								reviewClientError = '';
								if (!accountManagerId) {
									reviewClientError = 'Pilih Account Manager penanggung jawab.';
									cancel();
									return;
								}
								approving = true;
								return async ({ update }) => {
									await update({ reset: false });
									approving = false;
								};
							}}
						>
							<input type="hidden" name="dealId" value={item.dealId} />
							<input type="hidden" name="briefId" value={item.briefId} />

							<div class="space-y-3">
								<p class="text-xs font-bold tracking-[0.05em] text-emerald-700 uppercase">
									Setujui Handoff
								</p>
								<div class="space-y-1.5">
									<Label for="handoff-am-{item.dealId}">Account Manager Penanggung Jawab</Label>
									<Select
										id="handoff-am-{item.dealId}"
										name="accountManagerId"
										items={amItems}
										bind:value={accountManagerId}
										placeholder="Pilih Account Manager"
										required
									/>
								</div>
								{#if reviewClientError || briefFeedback?.fieldErrors?.accountManagerId}
									<p role="alert" class="text-xs font-medium text-rose-600">
										{reviewClientError || briefFeedback?.fieldErrors?.accountManagerId}
									</p>
								{/if}
								<p class="text-xs leading-relaxed text-slate-500">
									Otomatis membuat akun klien, tugas onboarding dari template paket, kontrak awal 6
									bulan, dan tautan portal klien.
								</p>
							</div>

							<Button
								type="submit"
								variant="teal"
								fullWidth
								disabled={approving || requestingClarification || amItems.length === 0}
							>
								{#if approving}
									<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
									<span>Mengaktifkan...</span>
								{:else}
									<CheckCircleIcon class="size-4" weight="bold" aria-hidden="true" />
									<span>Terima & Aktifkan Akun</span>
								{/if}
							</Button>
						</form>

						<!-- Request clarification form -->
						<form
							method="post"
							action="?/requestClarification"
							class="flex flex-col justify-between gap-3 rounded-xl border border-amber-200/90 bg-white p-4"
							use:enhance={({ cancel }) => {
								clarifyClientError = '';
								if (!clarificationReasonInput.trim()) {
									clarifyClientError = 'Alasan klarifikasi wajib diisi.';
									cancel();
									return;
								}
								requestingClarification = true;
								return async ({ result, update }) => {
									await update({ reset: false });
									if (result.type === 'success') {
										clarificationReasonInput = '';
									}
									requestingClarification = false;
								};
							}}
						>
							<input type="hidden" name="dealId" value={item.dealId} />
							<input type="hidden" name="briefId" value={item.briefId} />

							<div class="space-y-3">
								<p class="text-xs font-bold tracking-[0.05em] text-amber-700 uppercase">
									Kembalikan ke Sales
								</p>
								<div class="space-y-1.5">
									<Label for="handoff-clarify-{item.dealId}">
										Alasan Klarifikasi <span class="text-rose-500">*</span>
									</Label>
									<Textarea
										id="handoff-clarify-{item.dealId}"
										name="reason"
										bind:value={clarificationReasonInput}
										rows={3}
										required
										maxlength={2000}
										aria-invalid={clarifyClientError || briefFeedback?.fieldErrors?.reason
											? 'true'
											: undefined}
										placeholder="Sebutkan detail yang kurang jelas, misalnya scope integrasi atau kontak teknis..."
									/>
								</div>
								{#if clarifyClientError || briefFeedback?.fieldErrors?.reason}
									<p role="alert" class="text-xs font-medium text-rose-600">
										{clarifyClientError || briefFeedback?.fieldErrors?.reason}
									</p>
								{/if}
							</div>

							<Button
								type="submit"
								variant="outline"
								fullWidth
								disabled={approving || requestingClarification}
								class="border-amber-300 text-amber-900 hover:bg-amber-50"
							>
								{#if requestingClarification}
									<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
									<span>Mengirim...</span>
								{:else}
									<ArrowCounterClockwiseIcon class="size-4" weight="bold" aria-hidden="true" />
									<span>Minta Klarifikasi</span>
								{/if}
							</Button>
						</form>
					</div>
				</section>
			{/if}

			<!-- Stakeholders Mapping -->
			<StakeholdersSection
				dealId={item.dealId}
				contacts={item.contacts}
				stakeholders={item.stakeholders}
				canEdit={canEditStakeholders}
				{feedback}
			/>
		</div>
	{/if}
</Dialog>
