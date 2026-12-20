<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowRightIcon,
		ArrowsClockwiseIcon,
		CalendarBlankIcon,
		CheckCircleIcon,
		HandshakeIcon,
		KanbanIcon,
		RocketLaunchIcon,
		WarningCircleIcon
	} from 'phosphor-svelte';
	import Badge, { type BadgeTone } from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import KpiCard from '#lib/components/ui/KpiCard.svelte';
	import Progress, { type ProgressTone } from '#lib/components/ui/Progress.svelte';
	import {
		formatDateId,
		formatDurationDays,
		formatIdrCompact,
		formatSlaRemaining,
		roleLabels,
		type RelayRole
	} from '#lib/format.ts';

	export type DashboardData = {
		user: {
			id: string;
			name: string;
			role: RelayRole;
		};
		policy: {
			onboardingTargetDays: number;
			renewalWindowDays: number;
		};
		kpis: {
			avgTimeToOnboardDays: number | null;
			handoffRejectionRatePct: number;
			pipelineVelocityIdrPerDay: number;
			nrrPct: number;
			counts: {
				totalDeals: number;
				openDeals: number;
				closedWonDeals: number;
				pendingHandoffs: number;
				activeAccounts: number;
				blockedAccounts: number;
				redHealthAccounts: number;
			};
		};
		stageDistribution: {
			id: number;
			name: string;
			isClosedWon: boolean;
			isClosedLost: boolean;
			count: number;
			valueIdr: number;
		}[];
		accountStatusCounts: {
			onboarding: number;
			blocked_by_client: number;
			active: number;
			churned: number;
		};
		accountHealthCounts: {
			green: number;
			yellow: number;
			red: number;
		};
		pendingHandoffs: {
			id: number;
			dealId: number;
			dealTitle: string;
			orgName: string;
			packageName: string | null;
			status: 'draft' | 'submitted' | 'clarification_requested' | 'approved';
			rejectionCount: number;
			submittedAt: string | null;
			updatedAt: string;
		}[];
		attentionAccounts: {
			id: number;
			orgName: string;
			dealTitle: string;
			status: 'onboarding' | 'blocked_by_client' | 'active' | 'churned';
			healthStatus: 'green' | 'yellow' | 'red';
			healthReason: string | null;
			accountManagerName: string | null;
			slaTargetDays: number;
			effectiveSlaMs: number;
			slaPaused: boolean;
		}[];
		expiringContracts: {
			id: number;
			accountId: number;
			orgName: string;
			title: string;
			valueIdr: number;
			endDate: string;
			status: 'active' | 'renewal_created' | 'renewed' | 'expired';
			daysRemaining: number;
		}[];
		recentOpenDeals: {
			id: number;
			title: string;
			orgName: string;
			stageName: string;
			valueIdr: number;
			probability: number;
			isExpansion: boolean;
			ownerName: string | null;
			updatedAt: string;
		}[];
	};

	export type DashboardActionData = {
		ok?: boolean;
		evaluation?: {
			blockersOpened: number;
			blockersResolved: number;
			healthUpdated: number;
			renewalsCreated: number;
		};
		message?: string;
	} | null;

	let { data, form }: { data: DashboardData; form?: DashboardActionData } = $props();

	let evaluating = $state(false);
	let evaluationError = $state<string | null>(null);

	const canEvaluate = $derived(data.user.role === 'admin' || data.user.role === 'am');

	const roleBadgeTones: Record<RelayRole, BadgeTone> = {
		sales: 'teal',
		am: 'blue',
		admin: 'indigo'
	};

	const roleSubtitles: Record<RelayRole, string> = {
		admin:
			'Ringkasan eksekutif lintas pipeline, Handoff Gate, onboarding SLA, dan retensi pendapatan.',
		am: 'Pantau antrean handoff, akun terkendala, sinyal kesehatan klien, dan perpanjangan kontrak.',
		sales:
			'Tindak lanjuti deal terbuka, pantau kecepatan pipeline, dan lengkapi brief Handoff Gate.'
	};

	const handoffStatusMeta: Record<string, { label: string; tone: BadgeTone }> = {
		draft: { label: 'Draf', tone: 'neutral' },
		submitted: { label: 'Menunggu Review', tone: 'blue' },
		clarification_requested: { label: 'Perlu Klarifikasi', tone: 'yellow' },
		approved: { label: 'Disetujui', tone: 'green' }
	};

	const accountStatusMeta: Record<string, { label: string; tone: BadgeTone; bar: ProgressTone }> = {
		onboarding: { label: 'Onboarding', tone: 'blue', bar: 'relay' },
		blocked_by_client: { label: 'Terkendala Klien', tone: 'yellow', bar: 'amber' },
		active: { label: 'Aktif', tone: 'green', bar: 'teal' },
		churned: { label: 'Churn', tone: 'red', bar: 'rose' }
	};

	const healthMeta: Record<'green' | 'yellow' | 'red', { label: string; tone: BadgeTone }> = {
		green: { label: 'Sehat', tone: 'green' },
		yellow: { label: 'Perlu Perhatian', tone: 'yellow' },
		red: { label: 'Risiko Tinggi', tone: 'red' }
	};

	const contractStatusMeta: Record<string, { label: string; tone: BadgeTone }> = {
		active: { label: 'Aktif', tone: 'teal' },
		renewal_created: { label: 'Renewal Dibuat', tone: 'indigo' },
		renewed: { label: 'Diperpanjang', tone: 'green' },
		expired: { label: 'Berakhir', tone: 'red' }
	};

	const totalAccounts = $derived(
		data.accountStatusCounts.onboarding +
			data.accountStatusCounts.blocked_by_client +
			data.accountStatusCounts.active +
			data.accountStatusCounts.churned
	);

	const totalActiveHealth = $derived(
		data.accountHealthCounts.green + data.accountHealthCounts.yellow + data.accountHealthCounts.red
	);

	const totalStageDeals = $derived(data.stageDistribution.reduce((sum, s) => sum + s.count, 0));

	function formatPct(value: number): string {
		return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(value)}%`;
	}

	function stageTone(stage: DashboardData['stageDistribution'][number]): ProgressTone {
		if (stage.isClosedWon) return 'teal';
		if (stage.isClosedLost) return 'rose';
		return 'relay';
	}

	function pctWidth(part: number, total: number): string {
		if (total <= 0 || part <= 0) return '0%';
		return `${(part / total) * 100}%`;
	}
</script>

<div class="space-y-6">
	<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div class="space-y-1.5">
			<div class="flex flex-wrap items-center gap-2.5">
				<h1 class="text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
					Halo, {data.user.name}
				</h1>
				<Badge tone={roleBadgeTones[data.user.role]} dot>
					{roleLabels[data.user.role]}
				</Badge>
			</div>
			<p class="max-w-2xl text-sm leading-relaxed text-slate-600">
				{roleSubtitles[data.user.role]}
			</p>
		</div>

		{#if canEvaluate}
			<form
				method="post"
				action="?/runEvaluation"
				use:enhance={() => {
					evaluating = true;
					evaluationError = null;
					return async ({ result, update }) => {
						evaluating = false;
						if (result.type === 'failure') {
							evaluationError =
								typeof result.data?.message === 'string'
									? result.data.message
									: 'Gagal menjalankan evaluasi otomatis.';
						} else if (result.type === 'error') {
							evaluationError = 'Terjadi gangguan saat menjalankan evaluasi.';
						}
						await update({ reset: false });
					};
				}}
				class="shrink-0"
			>
				<Button type="submit" variant="primaryBlue" size="sm" disabled={evaluating}>
					<ArrowsClockwiseIcon
						class={['size-4', evaluating && 'animate-spin'].filter(Boolean).join(' ')}
						weight="bold"
						aria-hidden="true"
					/>
					<span>{evaluating ? 'Mengevaluasi…' : 'Jalankan Evaluasi'}</span>
				</Button>
			</form>
		{/if}
	</div>

	{#if evaluationError}
		<div
			role="alert"
			class="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
		>
			<WarningCircleIcon
				class="mt-0.5 size-5 shrink-0 text-rose-600"
				weight="fill"
				aria-hidden="true"
			/>
			<p class="font-medium">{evaluationError}</p>
		</div>
	{:else if form?.ok && form.evaluation}
		<div
			role="status"
			class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
		>
			<div class="flex items-start gap-2.5">
				<CheckCircleIcon
					class="mt-0.5 size-5 shrink-0 text-emerald-600"
					weight="fill"
					aria-hidden="true"
				/>
				<div>
					<p class="font-semibold">Evaluasi otomatis selesai dijalankan.</p>
					<p class="mt-0.5 text-xs text-emerald-800">
						Blocker dibuka: <strong class="tabular-nums">{form.evaluation.blockersOpened}</strong>
						· Blocker selesai:
						<strong class="tabular-nums">{form.evaluation.blockersResolved}</strong>
						· Kesehatan diperbarui:
						<strong class="tabular-nums">{form.evaluation.healthUpdated}</strong>
						· Renewal H-{data.policy.renewalWindowDays} dibuat:
						<strong class="tabular-nums">{form.evaluation.renewalsCreated}</strong>
					</p>
				</div>
			</div>
		</div>
	{/if}

	{#if data.user.role === 'admin'}
		<section aria-labelledby="executive-kpi-heading" class="space-y-3">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div class="flex items-center gap-2">
					<h2
						id="executive-kpi-heading"
						class="text-xs font-bold tracking-[0.08em] text-slate-500 uppercase"
					>
						Metrik Eksekutif
					</h2>
					<Badge tone="indigo">Admin Ops</Badge>
				</div>
				<span class="text-xs text-slate-500">Dihitung otomatis dari data operasional terkini</span>
			</div>

			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
				<KpiCard
					accent
					label="Avg. Time-to-Onboard"
					value={formatDurationDays(data.kpis.avgTimeToOnboardDays)}
					delta={data.kpis.avgTimeToOnboardDays === null
						? 'Belum ada selesai'
						: data.kpis.avgTimeToOnboardDays <= data.policy.onboardingTargetDays
							? 'Sesuai target'
							: 'Melewati target'}
					deltaTone={data.kpis.avgTimeToOnboardDays === null
						? 'neutral'
						: data.kpis.avgTimeToOnboardDays <= data.policy.onboardingTargetDays
							? 'positive'
							: 'negative'}
					hint={`Target ${data.policy.onboardingTargetDays} hari`}
				/>
				<KpiCard
					label="Handoff Rejection Rate"
					value={formatPct(data.kpis.handoffRejectionRatePct)}
					delta={data.kpis.handoffRejectionRatePct <= 15
						? 'Sehat'
						: data.kpis.handoffRejectionRatePct <= 25
							? 'Waspada'
							: 'Tinggi'}
					deltaTone={data.kpis.handoffRejectionRatePct <= 15
						? 'positive'
						: data.kpis.handoffRejectionRatePct <= 25
							? 'neutral'
							: 'negative'}
					hint={`${data.kpis.counts.pendingHandoffs} antrean review`}
				/>
				<KpiCard
					label="Pipeline Velocity"
					value={`${formatIdrCompact(data.kpis.pipelineVelocityIdrPerDay)}/hr`}
					delta={`${data.kpis.counts.openDeals} deal aktif`}
					deltaTone="neutral"
					hint={`${data.kpis.counts.closedWonDeals} closed-won`}
				/>
				<KpiCard
					label="Net Revenue Retention"
					value={formatPct(data.kpis.nrrPct)}
					delta={data.kpis.nrrPct >= 100
						? 'Ekspansi positif'
						: data.kpis.nrrPct > 0
							? 'Di bawah 100%'
							: 'Belum ada kontrak'}
					deltaTone={data.kpis.nrrPct >= 100
						? 'positive'
						: data.kpis.nrrPct > 0
							? 'negative'
							: 'neutral'}
					hint={`${data.kpis.counts.activeAccounts} akun aktif`}
				/>
			</div>

			<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
				<a
					href="/app/pipeline"
					class="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-sm transition-colors hover:border-brand-blue/40 hover:bg-blue-50/30"
				>
					<span class="font-medium text-slate-600">Deal Terbuka</span>
					<span class="font-extrabold text-brand-slate tabular-nums">
						{data.kpis.counts.openDeals}
					</span>
				</a>
				<a
					href="/app/handoff"
					class="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-sm transition-colors hover:border-brand-blue/40 hover:bg-blue-50/30"
				>
					<span class="font-medium text-slate-600">Handoff Pending</span>
					<span class="font-extrabold text-brand-blue tabular-nums">
						{data.kpis.counts.pendingHandoffs}
					</span>
				</a>
				<a
					href="/app/onboarding"
					class="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-sm transition-colors hover:border-amber-300 hover:bg-amber-50/40"
				>
					<span class="font-medium text-slate-600">Akun Terkendala</span>
					<span class="font-extrabold text-amber-700 tabular-nums">
						{data.kpis.counts.blockedAccounts}
					</span>
				</a>
				<a
					href="/app/onboarding"
					class="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-sm transition-colors hover:border-rose-300 hover:bg-rose-50/40"
				>
					<span class="font-medium text-slate-600">Kesehatan Merah</span>
					<span class="font-extrabold text-rose-700 tabular-nums">
						{data.kpis.counts.redHealthAccounts}
					</span>
				</a>
			</div>
		</section>
	{:else if data.user.role === 'am'}
		<section aria-labelledby="ops-kpi-heading" class="space-y-3">
			<h2 id="ops-kpi-heading" class="text-xs font-bold tracking-[0.08em] text-slate-500 uppercase">
				Ringkasan Operasional Account Manager
			</h2>
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
				<KpiCard
					accent
					label="Brief Menunggu Review"
					value={data.kpis.counts.pendingHandoffs}
					delta={data.kpis.counts.pendingHandoffs > 0 ? 'Perlu tindakan' : 'Bersih'}
					deltaTone={data.kpis.counts.pendingHandoffs > 0 ? 'neutral' : 'positive'}
					hint="Antrean Handoff Gate"
				/>
				<KpiCard
					label="Akun Terkendala Klien"
					value={data.kpis.counts.blockedAccounts}
					delta={data.kpis.counts.blockedAccounts > 0 ? 'SLA terjeda' : 'Lancar'}
					deltaTone={data.kpis.counts.blockedAccounts > 0 ? 'negative' : 'positive'}
					hint="Tugas klien melewati tenggat"
				/>
				<KpiCard
					label="Akun Kesehatan Merah"
					value={data.kpis.counts.redHealthAccounts}
					delta={data.kpis.counts.redHealthAccounts > 0 ? 'Prioritas tinggi' : 'Aman'}
					deltaTone={data.kpis.counts.redHealthAccounts > 0 ? 'negative' : 'positive'}
					hint={`${data.kpis.counts.activeAccounts} akun aktif`}
				/>
				<KpiCard
					label="Avg. Time-to-Onboard"
					value={formatDurationDays(data.kpis.avgTimeToOnboardDays)}
					hint={`Target ${data.policy.onboardingTargetDays} hari`}
				/>
			</div>
		</section>
	{:else}
		<section aria-labelledby="sales-kpi-heading" class="space-y-3">
			<h2
				id="sales-kpi-heading"
				class="text-xs font-bold tracking-[0.08em] text-slate-500 uppercase"
			>
				Ringkasan Operasional Sales
			</h2>
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
				<KpiCard
					accent
					label="Deal Terbuka"
					value={data.kpis.counts.openDeals}
					hint={`Dari ${data.kpis.counts.totalDeals} total deal`}
				/>
				<KpiCard
					label="Deal Closed-Won"
					value={data.kpis.counts.closedWonDeals}
					deltaTone="positive"
					hint="Siap masuk Handoff Gate"
				/>
				<KpiCard
					label="Handoff Dalam Proses"
					value={data.pendingHandoffs.length}
					hint="Status diajukan / klarifikasi"
				/>
				<KpiCard
					label="Pipeline Velocity"
					value={`${formatIdrCompact(data.kpis.pipelineVelocityIdrPerDay)}/hr`}
					hint={`Rejection rate ${formatPct(data.kpis.handoffRejectionRatePct)}`}
				/>
			</div>
		</section>
	{/if}

	<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
		<Card class="p-6 shadow-sm">
			<div class="flex items-center justify-between gap-3">
				<div>
					<h2 class="text-base font-extrabold text-brand-slate">Distribusi Pipeline</h2>
					<p class="mt-0.5 text-xs text-slate-500">Jumlah dan nilai deal per tahapan aktif</p>
				</div>
				<a
					href="/app/pipeline"
					class="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
				>
					Buka Pipeline
					<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
				</a>
			</div>

			{#if data.stageDistribution.length === 0}
				<p class="mt-6 text-sm text-slate-500">Belum ada tahapan pipeline yang dikonfigurasi.</p>
			{:else}
				<div class="mt-5 space-y-4">
					{#each data.stageDistribution as stage (stage.id)}
						<div class="space-y-1.5">
							<div class="flex items-baseline justify-between gap-2 text-sm">
								<span class="truncate font-semibold text-brand-slate">{stage.name}</span>
								<span class="shrink-0 text-xs text-slate-600 tabular-nums">
									<strong>{stage.count}</strong> deal · {formatIdrCompact(stage.valueIdr)}
								</span>
							</div>
							<Progress
								value={stage.count}
								max={Math.max(1, totalStageDeals)}
								tone={stageTone(stage)}
								aria-label={`Proporsi deal di tahapan ${stage.name}`}
							/>
						</div>
					{/each}
				</div>
			{/if}
		</Card>

		<Card class="p-6 shadow-sm">
			<div class="flex items-center justify-between gap-3">
				<div>
					<h2 class="text-base font-extrabold text-brand-slate">Status & Kesehatan Akun</h2>
					<p class="mt-0.5 text-xs text-slate-500">
						Monitoring onboarding SLA dan Account Health Radar
					</p>
				</div>
				<a
					href="/app/onboarding"
					class="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
				>
					Onboarding
					<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
				</a>
			</div>

			<div class="mt-5 space-y-3.5">
				{#each ['onboarding', 'blocked_by_client', 'active', 'churned'] as const as statusKey (statusKey)}
					{@const meta = accountStatusMeta[statusKey]}
					{@const value = data.accountStatusCounts[statusKey]}
					<div class="space-y-1.5">
						<div class="flex items-center justify-between gap-2 text-sm">
							<span class="font-semibold text-brand-slate">{meta.label}</span>
							<span class="text-xs font-semibold text-slate-600 tabular-nums">{value} akun</span>
						</div>
						<Progress
							{value}
							max={Math.max(1, totalAccounts)}
							tone={meta.bar}
							aria-label={`Jumlah akun berstatus ${meta.label}`}
						/>
					</div>
				{/each}
			</div>

			<div class="mt-6 border-t border-slate-200/80 pt-5">
				<div class="flex items-center justify-between text-xs font-semibold text-slate-500">
					<span>Account Health Radar</span>
					<span class="tabular-nums">{totalActiveHealth} akun aktif</span>
				</div>
				<div
					class="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-slate-200/80"
					role="img"
					aria-label={`Kesehatan akun: ${data.accountHealthCounts.green} sehat, ${data.accountHealthCounts.yellow} perlu perhatian, ${data.accountHealthCounts.red} risiko tinggi`}
				>
					{#if data.accountHealthCounts.green > 0}
						<div
							class="h-full bg-emerald-500 transition-all duration-300"
							style:width={pctWidth(data.accountHealthCounts.green, totalActiveHealth)}
						></div>
					{/if}
					{#if data.accountHealthCounts.yellow > 0}
						<div
							class="h-full bg-amber-400 transition-all duration-300"
							style:width={pctWidth(data.accountHealthCounts.yellow, totalActiveHealth)}
						></div>
					{/if}
					{#if data.accountHealthCounts.red > 0}
						<div
							class="h-full bg-rose-500 transition-all duration-300"
							style:width={pctWidth(data.accountHealthCounts.red, totalActiveHealth)}
						></div>
					{/if}
				</div>
				<div class="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
					<span class="inline-flex items-center gap-1.5 text-slate-700">
						<span class="size-2 rounded-full bg-emerald-500" aria-hidden="true"></span>
						Sehat <strong class="tabular-nums">{data.accountHealthCounts.green}</strong>
					</span>
					<span class="inline-flex items-center gap-1.5 text-slate-700">
						<span class="size-2 rounded-full bg-amber-400" aria-hidden="true"></span>
						Waspada <strong class="tabular-nums">{data.accountHealthCounts.yellow}</strong>
					</span>
					<span class="inline-flex items-center gap-1.5 text-slate-700">
						<span class="size-2 rounded-full bg-rose-500" aria-hidden="true"></span>
						Merah <strong class="tabular-nums">{data.accountHealthCounts.red}</strong>
					</span>
				</div>
			</div>
		</Card>
	</div>

	<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
		<Card class="flex flex-col p-6 shadow-sm">
			<div class="flex items-center justify-between gap-3">
				<div class="flex items-center gap-2.5">
					<div
						class="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-brand-blue"
					>
						<HandshakeIcon class="size-5" aria-hidden="true" />
					</div>
					<div>
						<h2 class="text-base font-extrabold text-brand-slate">Antrean Handoff Gate</h2>
						<p class="text-xs text-slate-500">Brief diajukan atau menunggu klarifikasi</p>
					</div>
				</div>
				<a
					href="/app/handoff"
					class="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
				>
					Lihat semua
					<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
				</a>
			</div>

			<div class="mt-4 flex-1">
				{#if data.pendingHandoffs.length === 0}
					<EmptyState
						class="py-8"
						title="Tidak ada antrean handoff"
						description="Semua brief Closed-Won telah selesai ditinjau."
					/>
				{:else}
					<ul class="divide-y divide-slate-200/70">
						{#each data.pendingHandoffs as brief (brief.id)}
							{@const meta = handoffStatusMeta[brief.status] ?? handoffStatusMeta.draft}
							<li class="py-3 first:pt-1 last:pb-0">
								<a
									href="/app/handoff"
									class="group -mx-1.5 flex items-start justify-between gap-3 rounded-lg p-1.5 transition-colors hover:bg-slate-50"
								>
									<div class="min-w-0">
										<p
											class="truncate text-sm font-bold text-brand-slate group-hover:text-brand-blue"
										>
											{brief.orgName}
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
									<Badge tone={meta.tone} dot class="shrink-0">{meta.label}</Badge>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</Card>

		<Card class="flex flex-col p-6 shadow-sm">
			<div class="flex items-center justify-between gap-3">
				<div class="flex items-center gap-2.5">
					<div class="flex size-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
						<RocketLaunchIcon class="size-5" aria-hidden="true" />
					</div>
					<div>
						<h2 class="text-base font-extrabold text-brand-slate">Akun Perlu Perhatian</h2>
						<p class="text-xs text-slate-500">Status terkendala klien atau kesehatan merah</p>
					</div>
				</div>
				<a
					href="/app/onboarding"
					class="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
				>
					Onboarding
					<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
				</a>
			</div>

			<div class="mt-4 flex-1">
				{#if data.attentionAccounts.length === 0}
					<EmptyState
						class="py-8"
						title="Semua akun terkendali"
						description="Belum ada akun yang diblokir klien atau berstatus kesehatan merah."
					/>
				{:else}
					<ul class="divide-y divide-slate-200/70">
						{#each data.attentionAccounts as account (account.id)}
							{@const sla = formatSlaRemaining(
								account.slaTargetDays,
								account.effectiveSlaMs,
								account.slaPaused
							)}
							{@const hMeta = healthMeta[account.healthStatus]}
							{@const sMeta = accountStatusMeta[account.status] ?? accountStatusMeta.onboarding}
							<li class="py-3 first:pt-1 last:pb-0">
								<a
									href="/app/accounts/{account.id}"
									class="group -mx-1.5 block rounded-lg p-1.5 transition-colors hover:bg-slate-50"
								>
									<div class="flex items-start justify-between gap-3">
										<div class="min-w-0">
											<p
												class="truncate text-sm font-bold text-brand-slate group-hover:text-brand-blue"
											>
												{account.orgName}
											</p>
											<p class="truncate text-xs text-slate-600">{account.dealTitle}</p>
										</div>
										<div class="flex shrink-0 flex-wrap justify-end gap-1.5">
											<Badge tone={hMeta.tone} dot>{hMeta.label}</Badge>
											{#if account.status === 'blocked_by_client'}
												<Badge tone={sMeta.tone}>Blocker</Badge>
											{/if}
										</div>
									</div>
									{#if account.healthReason}
										<p class="mt-1 line-clamp-2 text-xs text-slate-500">{account.healthReason}</p>
									{/if}
									<p class="mt-1 text-[11px] font-medium text-slate-500 tabular-nums">
										SLA: <span class={sla.overdue ? 'text-rose-600' : 'text-slate-700'}>
											{sla.label}
										</span>
										{#if account.accountManagerName}
											· AM: {account.accountManagerName}
										{/if}
									</p>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</Card>

		<Card class="flex flex-col p-6 shadow-sm">
			<div class="flex items-center justify-between gap-3">
				<div class="flex items-center gap-2.5">
					<div class="flex size-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
						<CalendarBlankIcon class="size-5" aria-hidden="true" />
					</div>
					<div>
						<h2 class="text-base font-extrabold text-brand-slate">
							Kontrak Berakhir ({data.policy.renewalWindowDays} Hari)
						</h2>
						<p class="text-xs text-slate-500">
							Kandidat perpanjangan otomatis H-{data.policy.renewalWindowDays}
						</p>
					</div>
				</div>
				<a
					href="/app/onboarding"
					class="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
				>
					Daftar Akun
					<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
				</a>
			</div>

			<div class="mt-4 flex-1">
				{#if data.expiringContracts.length === 0}
					<EmptyState
						class="py-8"
						title="Belum ada kontrak mendekati akhir"
						description={`Tidak ada kontrak aktif yang berakhir dalam ${data.policy.renewalWindowDays} hari ke depan.`}
					/>
				{:else}
					<ul class="divide-y divide-slate-200/70">
						{#each data.expiringContracts as item (item.id)}
							{@const cMeta = contractStatusMeta[item.status] ?? contractStatusMeta.active}
							<li class="py-3 first:pt-1 last:pb-0">
								<a
									href="/app/accounts/{item.accountId}"
									class="group -mx-1.5 flex items-start justify-between gap-3 rounded-lg p-1.5 transition-colors hover:bg-slate-50"
								>
									<div class="min-w-0">
										<p
											class="truncate text-sm font-bold text-brand-slate group-hover:text-brand-blue"
										>
											{item.orgName}
										</p>
										<p class="truncate text-xs text-slate-600">{item.title}</p>
										<p class="mt-1 text-[11px] text-slate-500 tabular-nums">
											{formatIdrCompact(item.valueIdr)} · Berakhir {formatDateId(item.endDate)}
											<span
												class={item.daysRemaining <= 30
													? 'font-semibold text-amber-700'
													: 'text-slate-600'}
											>
												({item.daysRemaining >= 0
													? `${item.daysRemaining} hari lagi`
													: `lewat ${Math.abs(item.daysRemaining)} hari`})
											</span>
										</p>
									</div>
									<Badge tone={cMeta.tone} class="shrink-0">{cMeta.label}</Badge>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</Card>

		<Card class="flex flex-col p-6 shadow-sm">
			<div class="flex items-center justify-between gap-3">
				<div class="flex items-center gap-2.5">
					<div
						class="flex size-9 items-center justify-center rounded-xl bg-violet-50 text-brand-indigo"
					>
						<KanbanIcon class="size-5" aria-hidden="true" />
					</div>
					<div>
						<h2 class="text-base font-extrabold text-brand-slate">Deal Terbuka Terbaru</h2>
						<p class="text-xs text-slate-500">Aktivitas pipeline terakhir yang perlu dipantau</p>
					</div>
				</div>
				<a
					href="/app/pipeline"
					class="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
				>
					Buka Pipeline
					<ArrowRightIcon class="size-3.5" weight="bold" aria-hidden="true" />
				</a>
			</div>

			<div class="mt-4 flex-1">
				{#if data.recentOpenDeals.length === 0}
					<EmptyState
						class="py-8"
						title="Belum ada deal terbuka"
						description="Tambahkan peluang baru dari halaman Pipeline."
					/>
				{:else}
					<ul class="divide-y divide-slate-200/70">
						{#each data.recentOpenDeals as dealItem (dealItem.id)}
							<li class="py-3 first:pt-1 last:pb-0">
								<a
									href="/app/pipeline"
									class="group -mx-1.5 flex items-start justify-between gap-3 rounded-lg p-1.5 transition-colors hover:bg-slate-50"
								>
									<div class="min-w-0">
										<div class="flex items-center gap-2">
											<p
												class="truncate text-sm font-bold text-brand-slate group-hover:text-brand-blue"
											>
												{dealItem.title}
											</p>
											{#if dealItem.isExpansion}
												<Badge tone="indigo">Ekspansi</Badge>
											{/if}
										</div>
										<p class="truncate text-xs text-slate-600">{dealItem.orgName}</p>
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
					</ul>
				{/if}
			</div>
		</Card>
	</div>
</div>
