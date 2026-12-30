<script lang="ts">
	import type { Component, ComponentProps } from 'svelte';
	import { ClockIcon, PackageIcon, UserIcon } from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Progress, { type ProgressTone } from '#lib/components/ui/Progress.svelte';
	import Separator from '#lib/components/ui/Separator.svelte';
	import type { BadgeTone } from '#lib/shared/labels.ts';
	import type { PortalAccountStatus, PortalData } from '../types.ts';

	type IconComponent = Component<ComponentProps<typeof PackageIcon>>;

	const accountStatusMeta: Record<PortalAccountStatus, { label: string; tone: BadgeTone }> = {
		onboarding: { label: 'Sedang Berjalan', tone: 'blue' },
		blocked_by_client: { label: 'Menunggu Tindakan Anda', tone: 'red' },
		active: { label: 'Onboarding Selesai', tone: 'green' }
	};

	let {
		account,
		progress
	}: {
		account: PortalData['account'];
		progress: PortalData['progress'];
	} = $props();

	const statusInfo = $derived(accountStatusMeta[account.status]);
	const progressTone = $derived<ProgressTone>(
		account.status === 'active' ? 'teal' : account.status === 'blocked_by_client' ? 'rose' : 'relay'
	);
	const progressPercent = $derived(
		progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0
	);
</script>

{#snippet summaryTile(
	Icon: IconComponent,
	iconColorClass: string,
	label: string,
	value: string,
	tabular = false
)}
	<div
		class="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5"
	>
		<div
			class={[
				'flex size-9 shrink-0 items-center justify-center rounded-lg bg-white shadow-2xs ring-1 ring-slate-200/80',
				iconColorClass
			]}
		>
			<Icon class="size-4" weight="duotone" aria-hidden="true" />
		</div>
		<div class="min-w-0">
			<p class="text-[11px] font-semibold tracking-[0.04em] text-slate-500 uppercase">{label}</p>
			<p class={['truncate text-sm font-bold text-brand-slate', tabular && 'tabular-nums']}>
				{value}
			</p>
		</div>
	</div>
{/snippet}

<Card accent class="p-6 pt-8 sm:p-8 sm:pt-10">
	<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
		<div class="min-w-0">
			<span
				class="accent-skew-banner inline-block bg-relay px-3.5 py-1 text-[10px] font-bold tracking-[0.12em] text-white uppercase"
			>
				Onboarding Klien
			</span>
			<h1 class="mt-3 text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
				{account.organizationName}
			</h1>
			<p class="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600">
				Pantau progres implementasi dan kirimkan dokumen yang diperlukan agar tim kami dapat menjaga
				jadwal peluncuran Anda tepat waktu.
			</p>
		</div>

		<Badge tone={statusInfo.tone} dot class="shrink-0 self-start px-3 py-1 text-xs">
			{statusInfo.label}
		</Badge>
	</div>

	<div class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
		{@render summaryTile(
			PackageIcon,
			'text-brand-blue',
			'Paket Layanan',
			account.packageName ?? 'Paket Kustom'
		)}
		{@render summaryTile(
			UserIcon,
			'text-brand-teal',
			'Account Manager',
			account.accountManagerName ?? 'Tim RELAY'
		)}
		{@render summaryTile(
			ClockIcon,
			'text-brand-indigo',
			'Target Onboarding',
			`${account.slaTargetDays} hari`,
			true
		)}
	</div>

	<Separator decorative class="my-6" />

	<div class="space-y-2.5">
		<div class="flex flex-wrap items-baseline justify-between gap-2">
			<div class="flex items-center gap-2">
				<span class="text-sm font-bold text-brand-slate">Progres Keseluruhan</span>
				<span class="text-xs font-semibold text-slate-500 tabular-nums">{progressPercent}%</span>
			</div>
			<p class="text-sm font-semibold text-slate-700 tabular-nums">
				{progress.completed} dari {progress.total} langkah selesai
				{#if progress.submitted > 0}
					<span class="font-medium text-amber-700">
						· {progress.submitted} menunggu verifikasi
					</span>
				{/if}
			</p>
		</div>
		<Progress
			value={progress.completed}
			max={Math.max(1, progress.total)}
			tone={progressTone}
			aria-label="Progres onboarding"
			class="h-2.5"
		/>
	</div>
</Card>
