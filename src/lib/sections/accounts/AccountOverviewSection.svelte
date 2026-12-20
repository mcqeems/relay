<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowSquareOutIcon,
		ArrowsClockwiseIcon,
		CheckCircleIcon,
		CheckIcon,
		ClipboardTextIcon,
		ClockIcon,
		CopyIcon,
		EnvelopeSimpleIcon,
		GlobeIcon,
		LinkIcon,
		PackageIcon,
		PauseCircleIcon,
		PhoneIcon,
		StarIcon,
		UserCircleIcon,
		WarningCircleIcon,
		WarningIcon
	} from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Progress, { type ProgressTone } from '#lib/components/ui/Progress.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { formatDateId, formatIdr, formatSlaRemaining, safeExternalHref } from '#lib/format.ts';
	import {
		accountStatusLabels,
		accountStatusTones,
		healthStatusLabels,
		healthStatusTones,
		stakeholderRoleLabels,
		type AccountRowData,
		type ActionFeedback,
		type BriefSummary,
		type DealSummary,
		type ManagerOption,
		type OrganizationSummary,
		type StakeholderRow,
		type TaskRow
	} from './types.ts';

	let {
		account,
		organization,
		deal,
		brief,
		pkg,
		accountManager,
		tasks,
		stakeholders,
		managers,
		canEdit,
		form
	}: {
		account: AccountRowData;
		organization: OrganizationSummary;
		deal: DealSummary;
		brief: BriefSummary;
		pkg: { id: number; name: string; description: string | null; defaultSlaDays: number } | null;
		accountManager: ManagerOption | null;
		tasks: TaskRow[];
		stakeholders: StakeholderRow[];
		managers: ManagerOption[];
		canEdit: boolean;
		form: ActionFeedback;
	} = $props();

	let copied = $state(false);
	let copyError = $state('');
	let copyTimeout: ReturnType<typeof setTimeout> | null = null;

	let portalBusy = $state(false);
	let rotateDialogOpen = $state(false);
	let rotateBusy = $state(false);

	let editAccountOpen = $state(false);
	let editBusy = $state(false);
	let selectedStatus = $state<string>('onboarding');
	let selectedManagerId = $state<string>('__none__');

	const overviewFeedback = $derived(form?.scope === 'overview' ? form : null);
	const approvedCount = $derived(tasks.filter((t) => t.status === 'approved').length);
	const progressPct = $derived(
		tasks.length > 0 ? Math.round((approvedCount / tasks.length) * 100) : 0
	);
	const sla = $derived(
		formatSlaRemaining(account.slaTargetDays, account.slaElapsedMs, account.slaPaused)
	);
	const orgWebsiteHref = $derived(safeExternalHref(organization.website));

	const progressTone = $derived.by<ProgressTone>(() => {
		if (account.healthStatus === 'red') return 'rose';
		if (account.status === 'blocked_by_client') return 'amber';
		if (account.status === 'active' || (tasks.length > 0 && approvedCount === tasks.length)) {
			return 'teal';
		}
		return 'relay';
	});

	const statusItems: SelectItem[] = [
		{ value: 'onboarding', label: 'Onboarding' },
		{ value: 'blocked_by_client', label: 'Terhambat Klien' },
		{ value: 'active', label: 'Aktif' },
		{ value: 'churned', label: 'Churned' }
	];

	const managerItems = $derived<SelectItem[]>([
		{ value: '__none__', label: 'Belum ditugaskan' },
		...managers.map((m) => ({ value: m.id, label: `${m.name} (${m.role.toUpperCase()})` }))
	]);

	function openEditAccount() {
		selectedStatus = account.status;
		selectedManagerId = account.accountManagerId ?? '__none__';
		editAccountOpen = true;
	}

	async function copyMagicLink() {
		copyError = '';
		try {
			await navigator.clipboard.writeText(account.portalUrl);
			copied = true;
			if (copyTimeout) clearTimeout(copyTimeout);
			copyTimeout = setTimeout(() => {
				copied = false;
			}, 2500);
		} catch {
			copied = false;
			copyError = 'Gagal menyalin otomatis. Salin tautan secara manual dari kolom di atas.';
		}
	}
</script>

<div class="space-y-5">
	{#if overviewFeedback?.message}
		<div
			role={overviewFeedback.ok ? 'status' : 'alert'}
			class={[
				'flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm',
				overviewFeedback.ok
					? 'border-emerald-200 bg-emerald-50 text-emerald-900'
					: 'border-rose-200 bg-rose-50 text-rose-800'
			].join(' ')}
		>
			{#if overviewFeedback.ok}
				<CheckCircleIcon
					class="mt-0.5 size-4 shrink-0 text-emerald-600"
					weight="fill"
					aria-hidden="true"
				/>
			{:else}
				<WarningCircleIcon
					class="mt-0.5 size-4 shrink-0 text-rose-600"
					weight="fill"
					aria-hidden="true"
				/>
			{/if}
			<div class="space-y-1">
				<p class="font-medium">{overviewFeedback.message}</p>
				{#if overviewFeedback.warning}
					<p class="text-xs text-amber-800">{overviewFeedback.warning}</p>
				{/if}
			</div>
		</div>
	{/if}

	<Card accent class="p-5 sm:p-6">
		<div class="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
			<div class="min-w-0 flex-1 space-y-4">
				<div class="space-y-2">
					<div class="flex flex-wrap items-center gap-2">
						<Badge tone={accountStatusTones[account.status]} dot>
							{accountStatusLabels[account.status]}
						</Badge>
						<Badge tone={healthStatusTones[account.healthStatus]} dot>
							{healthStatusLabels[account.healthStatus]}
						</Badge>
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
							].join(' ')}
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
						{#if orgWebsiteHref}
							<a
								href={orgWebsiteHref}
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
							<span>{pkg?.name ?? 'Tanpa paket'}</span>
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
							<Button variant="outline" size="sm" onclick={openEditAccount}>Ubah</Button>
						{/if}
					</div>
				</div>
			</div>

			<!-- Client Portal Magic Link panel -->
			<div
				class="w-full rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm xl:w-[25rem] xl:shrink-0"
			>
				<div class="flex items-start justify-between gap-3">
					<div class="flex items-center gap-2">
						<span
							class="flex size-8 items-center justify-center rounded-lg bg-teal-50 text-brand-teal"
						>
							<LinkIcon class="size-4" weight="bold" aria-hidden="true" />
						</span>
						<div>
							<h2 class="text-sm font-extrabold text-brand-slate">Portal Klien (Magic Link)</h2>
							<p class="text-xs text-slate-500">Akses tanpa login untuk mengunggah tugas klien</p>
						</div>
					</div>
					<Badge tone={account.portalEnabled ? 'green' : 'neutral'} dot>
						{account.portalEnabled ? 'Aktif' : 'Nonaktif'}
					</Badge>
				</div>

				<div class="mt-3 flex items-center gap-2">
					<Input
						value={account.portalUrl}
						readonly
						aria-label="Tautan magic link portal klien"
						class="min-h-10 bg-slate-50 font-mono text-xs text-slate-700"
					/>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onclick={copyMagicLink}
						aria-label="Salin tautan portal klien"
						class="shrink-0 px-3"
					>
						{#if copied}
							<CheckIcon class="size-4 text-emerald-600" weight="bold" aria-hidden="true" />
							<span class="text-emerald-700">Tersalin</span>
						{:else}
							<CopyIcon class="size-4" aria-hidden="true" />
							<span>Salin</span>
						{/if}
					</Button>
				</div>

				{#if copied}
					<p role="status" class="mt-1.5 text-xs font-medium text-emerald-700">
						Tautan portal klien berhasil disalin ke clipboard.
					</p>
				{/if}
				{#if copyError}
					<p role="alert" class="mt-1.5 text-xs font-medium text-rose-700">{copyError}</p>
				{/if}

				<div class="mt-3 flex flex-wrap items-center gap-2">
					<a
						href="/portal/{account.portalToken}"
						target="_blank"
						rel="noopener noreferrer"
						class="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-brand-slate transition-colors hover:bg-slate-50"
					>
						<span>Buka Portal</span>
						<ArrowSquareOutIcon class="size-3.5" aria-hidden="true" />
					</a>

					{#if canEdit}
						<form
							method="post"
							action="?/togglePortal"
							use:enhance={() => {
								portalBusy = true;
								return async ({ update }) => {
									await update();
									portalBusy = false;
								};
							}}
						>
							<input
								type="hidden"
								name="enabled"
								value={account.portalEnabled ? 'false' : 'true'}
							/>
							<Button
								type="submit"
								variant="outline"
								size="sm"
								disabled={portalBusy}
								class="min-h-9 px-3 text-xs"
							>
								{account.portalEnabled ? 'Nonaktifkan' : 'Aktifkan'}
							</Button>
						</form>

						<Button
							type="button"
							variant="ghost"
							size="sm"
							onclick={() => (rotateDialogOpen = true)}
							class="min-h-9 px-3 text-xs text-slate-600"
						>
							<ArrowsClockwiseIcon class="size-3.5" aria-hidden="true" />
							<span>Putar Token</span>
						</Button>
					{/if}
				</div>
			</div>
		</div>
	</Card>

	<!-- Handoff Brief & Stakeholders -->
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
					{#each stakeholders as st (st.id)}
						<li class="rounded-xl border border-slate-200/80 bg-brand-surface/60 p-3">
							<div class="flex items-start justify-between gap-2">
								<div class="min-w-0">
									<p class="truncate text-sm font-bold text-brand-slate">{st.contactName}</p>
									{#if st.contactTitle}
										<p class="truncate text-xs text-slate-500">{st.contactTitle}</p>
									{/if}
								</div>
								{#if st.isDecisionMaker}
									<span
										class="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200 ring-inset"
									>
										<StarIcon class="size-3" weight="fill" aria-hidden="true" />
										DM
									</span>
								{/if}
							</div>

							<div class="mt-2">
								<Badge tone="blue">{stakeholderRoleLabels[st.roleType]}</Badge>
							</div>

							<div class="mt-2 space-y-1 text-xs text-slate-600">
								{#if st.contactEmail}
									<a
										href="mailto:{st.contactEmail}"
										class="flex items-center gap-1.5 hover:text-brand-blue hover:underline"
									>
										<EnvelopeSimpleIcon
											class="size-3.5 shrink-0 text-slate-400"
											aria-hidden="true"
										/>
										<span class="truncate">{st.contactEmail}</span>
									</a>
								{/if}
								{#if st.contactPhone}
									<p class="flex items-center gap-1.5">
										<PhoneIcon class="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
										<span class="tabular-nums">{st.contactPhone}</span>
									</p>
								{/if}
								{#if st.notes}
									<p class="pt-1 text-slate-500">{st.notes}</p>
								{/if}
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</Card>
	</div>
</div>

<!-- Dialog: Edit Status & Account Manager -->
<Dialog
	bind:open={editAccountOpen}
	title="Ubah Pengaturan Akun"
	description="Perbarui status siklus hidup akun atau tugaskan Account Manager yang bertanggung jawab."
>
	<form
		id="edit-account-form"
		method="post"
		action="?/updateAccount"
		class="space-y-4"
		use:enhance={() => {
			editBusy = true;
			return async ({ result, update }) => {
				await update({ reset: false });
				editBusy = false;
				if (result.type === 'success') {
					editAccountOpen = false;
				}
			};
		}}
	>
		<div class="space-y-1.5">
			<Label for="account-status">Status Akun</Label>
			<Select
				id="account-status"
				name="status"
				items={statusItems}
				bind:value={selectedStatus}
				required
			/>
			<p class="text-xs text-slate-500">
				Catatan: Jika masih ada tugas klien yang melewati tenggat, otomatisasi akan menyesuaikan
				status kembali ke Terhambat Klien (kecuali Churned).
			</p>
		</div>

		<div class="space-y-1.5">
			<Label for="account-manager">Account Manager</Label>
			<Select
				id="account-manager"
				name="accountManagerId"
				items={managerItems}
				bind:value={selectedManagerId}
			/>
		</div>
	</form>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (editAccountOpen = false)}>
			Batal
		</Button>
		<Button type="submit" form="edit-account-form" variant="blue" size="sm" disabled={editBusy}>
			{editBusy ? 'Menyimpan...' : 'Simpan Perubahan'}
		</Button>
	{/snippet}
</Dialog>

<!-- Dialog: Confirm Rotate Portal Token -->
<Dialog
	bind:open={rotateDialogOpen}
	title="Putar Token Portal Klien?"
	description="Tautan magic link saat ini akan langsung tidak berlaku. Pastikan Anda membagikan tautan baru kepada kontak klien."
	maxWidth="sm"
>
	<p class="text-sm leading-relaxed text-slate-600">
		Gunakan fitur ini bila tautan portal lama pernah dibagikan ke pihak yang tidak berwenang atau
		perlu diamankan ulang.
	</p>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (rotateDialogOpen = false)}>
			Batal
		</Button>
		<form
			method="post"
			action="?/rotatePortalToken"
			use:enhance={() => {
				rotateBusy = true;
				return async ({ result, update }) => {
					await update();
					rotateBusy = false;
					if (result.type === 'success') {
						rotateDialogOpen = false;
						copied = false;
					}
				};
			}}
		>
			<Button type="submit" variant="dark" size="sm" disabled={rotateBusy}>
				<ArrowsClockwiseIcon class="size-4" aria-hidden="true" />
				<span>{rotateBusy ? 'Memutar...' : 'Ya, Putar Token'}</span>
			</Button>
		</form>
	{/snippet}
</Dialog>
