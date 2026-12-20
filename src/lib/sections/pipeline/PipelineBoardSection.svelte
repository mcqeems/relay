<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowRightIcon,
		ArrowsLeftRightIcon,
		BriefcaseIcon,
		CalendarBlankIcon,
		CheckCircleIcon,
		CircleNotchIcon,
		FileTextIcon,
		InfoIcon,
		LockIcon,
		PencilSimpleIcon,
		PlusIcon,
		ShieldCheckIcon,
		SparkleIcon,
		WarningCircleIcon,
		XIcon
	} from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge, { type BadgeTone } from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Progress from '#lib/components/ui/Progress.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Tabs, { TabsContent, type TabItem } from '#lib/components/ui/Tabs.svelte';
	import { formatDateId, formatIdr, formatIdrCompact } from '#lib/format.ts';
	import DealFormDialog from './DealFormDialog.svelte';
	import LeadsSection from './LeadsSection.svelte';
	import OrganizationsSection from './OrganizationsSection.svelte';
	import QuotesDialog from './QuotesDialog.svelte';
	import type {
		ContactRow,
		HandoffStatus,
		LeadRow,
		OrganizationRow,
		PipelineActionData,
		PipelineDealRow,
		PipelineStageRow,
		PipelineUserRow,
		ServicePackageRow
	} from './types.ts';

	const handoffMeta: Record<HandoffStatus, { label: string; tone: BadgeTone }> = {
		draft: { label: 'Draf Handoff', tone: 'yellow' },
		submitted: { label: 'Menunggu Review AM', tone: 'blue' },
		clarification_requested: { label: 'Perlu Klarifikasi', tone: 'red' },
		approved: { label: 'Handoff Disetujui', tone: 'green' }
	};

	let {
		currentUserId,
		canEdit,
		stages,
		packages,
		users,
		orgs,
		contacts,
		leads,
		deals,
		form
	}: {
		currentUserId: string;
		canEdit: boolean;
		stages: PipelineStageRow[];
		packages: ServicePackageRow[];
		users: PipelineUserRow[];
		orgs: OrganizationRow[];
		contacts: ContactRow[];
		leads: LeadRow[];
		deals: PipelineDealRow[];
		form: PipelineActionData | null;
	} = $props();

	let activeTab = $state('board');
	let movingDealId = $state<number | null>(null);
	let targetStageByDeal = $state<Record<number, string>>({});

	// Feedback banner state
	let banner = $state<{ kind: 'success' | 'error'; message: string } | null>(null);

	// Deal create/edit dialog state
	let dealDialogOpen = $state(false);
	let dealDialogMode = $state<'create' | 'edit'>('create');
	let selectedDealId = $state<number | null>(null);

	// Quotes dialog state
	let quotesDialogOpen = $state(false);
	let quotesDealId = $state<number | null>(null);
	let pendingTargetStageId = $state<number | null>(null);

	// Stage gate blocked dialog state
	let gateDialogOpen = $state(false);
	let gateBlockedInfo = $state<{
		dealId: number;
		targetStageId: number;
		dealTitle: string;
		targetStageName: string;
		message: string;
	} | null>(null);

	let lastHandledForm: PipelineActionData | null = null;

	const selectedDeal = $derived(
		selectedDealId !== null ? (deals.find((d) => d.id === selectedDealId) ?? null) : null
	);

	const quotesDeal = $derived(
		quotesDealId !== null ? (deals.find((d) => d.id === quotesDealId) ?? null) : null
	);

	const quotesDealStage = $derived(
		quotesDeal ? (stages.find((s) => s.id === quotesDeal.stageId) ?? null) : null
	);

	const pendingTargetStage = $derived(
		pendingTargetStageId !== null
			? (stages.find((s) => s.id === pendingTargetStageId) ?? null)
			: null
	);

	const stageSelectItems = $derived<SelectItem[]>(
		stages.map((s) => ({
			value: String(s.id),
			label: s.requiresQuote ? `${s.name} (Wajib Penawaran)` : s.name
		}))
	);

	const dealsByStage = $derived.by(() => {
		const map = new Map<number, PipelineDealRow[]>();
		for (const stage of stages) {
			map.set(stage.id, []);
		}
		for (const item of deals) {
			const list = map.get(item.stageId);
			if (list) list.push(item);
			else map.set(item.stageId, [item]);
		}
		return map;
	});

	const openStageIds = $derived(
		new Set(stages.filter((s) => !s.isClosedWon && !s.isClosedLost).map((s) => s.id))
	);

	const openPipelineValue = $derived(
		deals.filter((d) => openStageIds.has(d.stageId)).reduce((sum, d) => sum + d.valueIdr, 0)
	);

	const activeLeadCount = $derived(
		leads.filter((l) => l.status === 'new' || l.status === 'qualified').length
	);

	const tabItems = $derived<TabItem[]>([
		{ value: 'board', label: 'Papan Deal', badge: deals.length },
		{ value: 'leads', label: 'Prospek', badge: activeLeadCount },
		{ value: 'orgs', label: 'Organisasi & Kontak', badge: orgs.length }
	]);

	// Keep per-deal target stage selector aligned with each deal's current stage when data refreshes.
	$effect(() => {
		const next: Record<number, string> = {};
		for (const item of deals) {
			next[item.id] = String(item.stageId);
		}
		targetStageByDeal = next;
	});

	// React to server form action results (banner + Stage Gate dialog).
	$effect(() => {
		if (!form || form === lastHandledForm) return;
		lastHandledForm = form;

		if (form.gateBlocked && form.dealId && form.targetStageId) {
			const matchedDeal = deals.find((d) => d.id === form.dealId);
			const matchedStage = stages.find((s) => s.id === form.targetStageId);
			gateBlockedInfo = {
				dealId: form.dealId,
				targetStageId: form.targetStageId,
				dealTitle: form.dealTitle ?? matchedDeal?.title ?? 'Deal',
				targetStageName: form.targetStageName ?? matchedStage?.name ?? 'tahap tujuan',
				message:
					form.message ?? 'Deal belum memiliki proposal/penawaran sehingga belum dapat dipindahkan.'
			};
			gateDialogOpen = true;
			banner = null;
			return;
		}

		if (form.message) {
			banner = {
				kind: form.ok === false ? 'error' : 'success',
				message: form.message
			};
		}
	});

	function openCreateDeal() {
		dealDialogMode = 'create';
		selectedDealId = null;
		dealDialogOpen = true;
	}

	function openDealDetail(dealId: number) {
		dealDialogMode = 'edit';
		selectedDealId = dealId;
		dealDialogOpen = true;
	}

	function openQuotes(dealId: number, targetStageId: number | null = null) {
		quotesDealId = dealId;
		pendingTargetStageId = targetStageId;
		quotesDialogOpen = true;
	}

	function proceedFromGateToQuotes() {
		if (!gateBlockedInfo) return;
		const { dealId, targetStageId } = gateBlockedInfo;
		gateDialogOpen = false;
		openQuotes(dealId, targetStageId);
	}

	function getStageAccentClass(stage: PipelineStageRow): string {
		if (stage.isClosedWon) return 'border-t-4 border-t-emerald-500';
		if (stage.isClosedLost) return 'border-t-4 border-t-slate-400';
		if (stage.requiresQuote) return 'border-t-4 border-t-brand-blue';
		return 'border-t-4 border-t-brand-teal';
	}
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<p class="text-xs font-bold tracking-wider text-brand-blue uppercase">
				Domain 1 · Sales Engine
			</p>
			<h1 class="mt-1 text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
				Pipeline &amp; Deal Engine
			</h1>
			<p class="mt-1 max-w-2xl text-sm text-slate-600">
				Kelola prospek, direktori organisasi, proposal penawaran, dan pergerakan deal dengan
				validasi gerbang tahap otomatis.
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-3">
			<div class="rounded-xl border border-slate-200/80 bg-white px-4 py-2 shadow-xs">
				<p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
					Pipeline Terbuka
				</p>
				<p
					class="text-base font-extrabold text-brand-slate tabular-nums"
					title={formatIdr(openPipelineValue)}
				>
					{formatIdrCompact(openPipelineValue)}
				</p>
			</div>

			{#if canEdit}
				<Button type="button" variant="blue" onclick={openCreateDeal}>
					<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
					<span>Tambah Deal</span>
				</Button>
			{/if}
		</div>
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
					Anda dapat memantau seluruh tahap pipeline, proposal, prospek, dan kontak. Perubahan data
					hanya diizinkan untuk peran Sales dan Admin Ops.
				</p>
			</div>
		</div>
	{/if}

	{#if banner}
		<div
			role={banner.kind === 'error' ? 'alert' : 'status'}
			class={[
				'flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm',
				banner.kind === 'error'
					? 'border-rose-200 bg-rose-50 text-rose-800'
					: 'border-emerald-200 bg-emerald-50 text-emerald-900'
			].join(' ')}
		>
			<div class="flex items-start gap-2.5">
				{#if banner.kind === 'error'}
					<WarningCircleIcon
						class="mt-0.5 size-4 shrink-0 text-rose-600"
						weight="fill"
						aria-hidden="true"
					/>
				{:else}
					<CheckCircleIcon
						class="mt-0.5 size-4 shrink-0 text-emerald-600"
						weight="fill"
						aria-hidden="true"
					/>
				{/if}
				<span>{banner.message}</span>
			</div>
			<button
				type="button"
				onclick={() => (banner = null)}
				aria-label="Tutup pemberitahuan"
				class="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-current opacity-70 hover:opacity-100"
			>
				<XIcon class="size-3.5" weight="bold" aria-hidden="true" />
			</button>
		</div>
	{/if}

	<Tabs items={tabItems} bind:value={activeTab} class="space-y-5">
		<TabsContent value="board" class="outline-none">
			{#if stages.length === 0}
				<EmptyState
					title="Tahap pipeline belum dikonfigurasi"
					description="Minta Admin Ops untuk menambahkan tahap pipeline pada halaman Pengaturan."
				>
					{#snippet icon()}
						<BriefcaseIcon class="size-5" aria-hidden="true" />
					{/snippet}
				</EmptyState>
			{:else}
				<div class="-mx-1 overflow-x-auto px-1 pb-3">
					<div
						class="grid gap-4"
						style={`grid-template-columns: repeat(${stages.length}, minmax(296px, 1fr));`}
					>
						{#each stages as stage (stage.id)}
							{@const stageDeals = dealsByStage.get(stage.id) ?? []}
							{@const columnValue = stageDeals.reduce((sum, d) => sum + d.valueIdr, 0)}
							<section
								aria-label={`Tahap ${stage.name}`}
								class={[
									'flex min-h-[420px] flex-col rounded-2xl border border-slate-200/80 bg-slate-100/70 shadow-xs',
									getStageAccentClass(stage)
								].join(' ')}
							>
								<header class="border-b border-slate-200/80 bg-white/80 px-4 py-3.5">
									<div class="flex items-start justify-between gap-2">
										<div class="min-w-0">
											<h2 class="truncate text-sm font-extrabold text-brand-slate">
												{stage.name}
											</h2>
											<p
												class="mt-0.5 text-xs font-bold text-slate-600 tabular-nums"
												title={formatIdr(columnValue)}
											>
												{formatIdrCompact(columnValue)}
											</p>
										</div>
										<Badge tone="neutral" class="tabular-nums">{stageDeals.length}</Badge>
									</div>

									<div class="mt-2.5 flex flex-wrap items-center gap-1.5">
										{#if stage.requiresQuote}
											<Badge tone="blue">
												<ShieldCheckIcon class="size-3" weight="fill" aria-hidden="true" />
												Wajib Penawaran
											</Badge>
										{/if}
										{#if stage.isClosedWon}
											<Badge tone="green">
												<LockIcon class="size-3" weight="fill" aria-hidden="true" />
												Terkunci Otomatis
											</Badge>
										{/if}
										{#if stage.isClosedLost}
											<Badge tone="neutral">Closed-Lost (0%)</Badge>
										{/if}
									</div>
								</header>

								<div class="flex flex-1 flex-col gap-3 p-3">
									{#if stageDeals.length === 0}
										<div
											class="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/90 bg-white/50 px-4 py-10 text-center"
										>
											<BriefcaseIcon class="mb-2 size-5 text-slate-400" aria-hidden="true" />
											<p class="text-xs font-semibold text-slate-500">Belum ada deal</p>
										</div>
									{:else}
										{#each stageDeals as item (item.id)}
											{@const handoff = item.handoffStatus ? handoffMeta[item.handoffStatus] : null}
											<Card class="space-y-3 rounded-xl border-slate-200/90 bg-white p-4 shadow-sm">
												<div class="flex items-start justify-between gap-2">
													<div class="min-w-0 flex-1">
														<button
															type="button"
															onclick={() => openDealDetail(item.id)}
															class="cursor-pointer text-left text-sm leading-snug font-extrabold text-brand-slate transition-colors hover:text-brand-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
														>
															{item.title}
														</button>
														<p class="mt-0.5 truncate text-xs font-medium text-slate-500">
															{item.organizationName}
														</p>
													</div>

													{#if canEdit && !item.isLocked}
														<button
															type="button"
															onclick={() => openDealDetail(item.id)}
															aria-label={`Ubah deal ${item.title}`}
															class="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-brand-slate"
														>
															<PencilSimpleIcon class="size-3.5" aria-hidden="true" />
														</button>
													{/if}
												</div>

												<div class="flex flex-wrap items-center gap-1.5">
													{#if item.packageName}
														<Badge tone="indigo">{item.packageName}</Badge>
													{/if}
													{#if item.isExpansion}
														<Badge tone="teal">
															<SparkleIcon class="size-3" weight="fill" aria-hidden="true" />
															Ekspansi
														</Badge>
													{/if}
													{#if item.isLocked}
														<Badge tone="green">
															<LockIcon class="size-3" weight="fill" aria-hidden="true" />
															Terkunci
														</Badge>
													{/if}
													{#if handoff}
														<a
															href="/app/handoff"
															class="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
														>
															<Badge tone={handoff.tone} dot>{handoff.label}</Badge>
														</a>
													{/if}
												</div>

												<div class="space-y-1.5">
													<div class="flex items-baseline justify-between gap-2">
														<span
															class="text-base font-extrabold text-brand-slate tabular-nums"
															title={formatIdr(item.valueIdr)}
														>
															{formatIdrCompact(item.valueIdr)}
														</span>
														<span class="text-xs font-bold text-slate-600 tabular-nums">
															{item.probability}%
														</span>
													</div>
													<Progress
														value={item.probability}
														tone={stage.isClosedWon
															? 'teal'
															: stage.isClosedLost
																? 'rose'
																: 'relay'}
														class="h-1.5"
														aria-label={`Probabilitas closing ${item.probability}%`}
													/>
												</div>

												<div
													class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs"
												>
													<button
														type="button"
														onclick={() => openQuotes(item.id)}
														class={[
															'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-blue',
															item.quoteCount > 0
																? 'bg-blue-50 text-brand-blue hover:bg-blue-100'
																: 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
														].join(' ')}
													>
														<FileTextIcon class="size-3.5" aria-hidden="true" />
														<span class="tabular-nums">{item.quoteCount} penawaran</span>
													</button>

													{#if item.ownerName}
														<div class="flex min-w-0 items-center gap-1.5">
															<Avatar name={item.ownerName} size="sm" class="size-6 text-[10px]" />
															<span
																class="max-w-28 truncate text-[11px] font-medium text-slate-600"
															>
																{item.ownerName}
															</span>
														</div>
													{:else}
														<span class="text-[11px] text-slate-400">Tanpa pemilik</span>
													{/if}
												</div>

												{#if item.expectedCloseDate}
													<div class="flex items-center gap-1.5 text-[11px] text-slate-500">
														<CalendarBlankIcon class="size-3.5 shrink-0" aria-hidden="true" />
														<span>Target {formatDateId(item.expectedCloseDate)}</span>
													</div>
												{/if}

												{#if canEdit}
													{#if item.isLocked}
														<div
															class="flex items-center gap-1.5 rounded-lg border border-emerald-200/70 bg-emerald-50/70 px-2.5 py-2 text-[11px] font-semibold text-emerald-800"
														>
															<LockIcon
																class="size-3.5 shrink-0"
																weight="fill"
																aria-hidden="true"
															/>
															<span>Closed-Won · Terkunci</span>
														</div>
													{:else}
														<form
															method="post"
															action="?/moveDeal"
															class="space-y-1.5 border-t border-slate-100 pt-2.5"
															use:enhance={() => {
																movingDealId = item.id;
																banner = null;
																return async ({ result, update }) => {
																	await update({ reset: false });
																	movingDealId = null;
																	if (result.type === 'failure') {
																		const data = result.data as PipelineActionData | undefined;
																		if (!data?.gateBlocked && data?.message) {
																			banner = { kind: 'error', message: data.message };
																		}
																	}
																};
															}}
														>
															<input type="hidden" name="dealId" value={item.id} />
															<label
																for={`move-stage-${item.id}`}
																class="flex items-center gap-1 text-[11px] font-semibold text-slate-500"
															>
																<ArrowsLeftRightIcon class="size-3" aria-hidden="true" />
																<span>Pindah Tahap</span>
															</label>
															<div class="flex items-center gap-1.5">
																<div class="min-w-0 flex-1">
																	<Select
																		id={`move-stage-${item.id}`}
																		name="targetStageId"
																		items={stageSelectItems}
																		value={targetStageByDeal[item.id] ?? String(item.stageId)}
																		onValueChange={(nextVal) => {
																			targetStageByDeal = {
																				...targetStageByDeal,
																				[item.id]: nextVal
																			};
																		}}
																		class="min-h-9 rounded-lg px-2.5 text-xs"
																	/>
																</div>
																<Button
																	type="submit"
																	variant="outline"
																	size="sm"
																	disabled={movingDealId === item.id ||
																		(targetStageByDeal[item.id] ?? String(item.stageId)) ===
																			String(item.stageId)}
																	aria-label={`Pindahkan tahap deal ${item.title}`}
																	class="min-h-9 shrink-0 rounded-lg px-3 text-xs"
																>
																	{#if movingDealId === item.id}
																		<CircleNotchIcon
																			class="size-3.5 animate-spin"
																			aria-hidden="true"
																		/>
																	{:else}
																		<span>Pindah</span>
																	{/if}
																</Button>
															</div>
														</form>
													{/if}
												{/if}
											</Card>
										{/each}
									{/if}
								</div>
							</section>
						{/each}
					</div>
				</div>
			{/if}
		</TabsContent>

		<TabsContent value="leads" class="outline-none">
			<LeadsSection {leads} {orgs} {users} {packages} {currentUserId} {canEdit} />
		</TabsContent>

		<TabsContent value="orgs" class="outline-none">
			<OrganizationsSection {orgs} {contacts} {deals} {canEdit} />
		</TabsContent>
	</Tabs>
</div>

<DealFormDialog
	bind:open={dealDialogOpen}
	mode={dealDialogMode}
	deal={selectedDeal}
	{canEdit}
	{currentUserId}
	{stages}
	{packages}
	{orgs}
	{users}
/>

<QuotesDialog
	bind:open={quotesDialogOpen}
	deal={quotesDeal}
	currentStage={quotesDealStage}
	{pendingTargetStage}
	{canEdit}
	onClearPendingTarget={() => (pendingTargetStageId = null)}
/>

<Dialog
	bind:open={gateDialogOpen}
	title="Gerbang Tahap: Penawaran Wajib"
	description={gateBlockedInfo
		? `Deal "${gateBlockedInfo.dealTitle}" belum dapat masuk ke tahap "${gateBlockedInfo.targetStageName}".`
		: undefined}
	maxWidth="md"
>
	{#if gateBlockedInfo}
		<div class="space-y-4">
			<div
				role="alert"
				class="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-950"
			>
				<ShieldCheckIcon
					class="mt-0.5 size-5 shrink-0 text-amber-600"
					weight="fill"
					aria-hidden="true"
				/>
				<div class="space-y-1">
					<p class="font-bold">Aturan Validasi Tahap</p>
					<p class="leading-relaxed text-amber-900">{gateBlockedInfo.message}</p>
				</div>
			</div>

			<p class="text-xs leading-relaxed text-slate-600">
				Tambahkan minimal satu proposal atau penawaran melalui dialog Penawaran. Setelah tersimpan,
				Anda dapat langsung memindahkan deal ke tahap <strong>
					{gateBlockedInfo.targetStageName}
				</strong>.
			</p>
		</div>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (gateDialogOpen = false)}>
			Tutup
		</Button>
		<Button type="button" variant="blue" size="sm" onclick={proceedFromGateToQuotes}>
			<FileTextIcon class="size-4" aria-hidden="true" />
			<span>Tambah Penawaran</span>
			<ArrowRightIcon class="size-4" weight="bold" aria-hidden="true" />
		</Button>
	{/snippet}
</Dialog>
