<script lang="ts">
	import {
		CheckCircleIcon,
		ListChecksIcon,
		LockIcon,
		ShieldCheckIcon,
		WarningIcon
	} from 'phosphor-svelte';
	import meshNetwork from '#lib/assets/images/mesh-network.webp';
	import Badge from '#lib/components/ui/Badge.svelte';
	import BrandLogo from '#lib/components/ui/BrandLogo.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Separator from '#lib/components/ui/Separator.svelte';
	import PortalClientTaskCard from './components/PortalClientTaskCard.svelte';
	import PortalHeroCard from './components/PortalHeroCard.svelte';
	import PortalInternalTimeline from './components/PortalInternalTimeline.svelte';
	import type { PortalData } from './types.ts';

	let { data }: { data: PortalData } = $props();

	const clientTasks = $derived(data.tasks.filter((task) => task.ownerType === 'client'));
	const internalTasks = $derived(data.tasks.filter((task) => task.ownerType === 'internal'));

	const clientActionCount = $derived(
		clientTasks.filter((task) => task.status !== 'submitted' && task.status !== 'approved').length
	);
</script>

<div class="relative flex min-h-dvh flex-col overflow-x-clip bg-brand-surface">
	<img
		src={meshNetwork}
		alt=""
		aria-hidden="true"
		loading="eager"
		class="pointer-events-none fixed top-0 left-1/2 w-[960px] max-w-none -translate-x-1/2 -translate-y-1/4 opacity-[0.14]"
	/>

	<div
		class="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-7 sm:px-6 sm:py-10"
	>
		<header class="mb-7 flex flex-wrap items-center justify-between gap-4">
			<a href="/" aria-label="RELAY Beranda" class="rounded-md">
				<BrandLogo />
			</a>
			<Badge tone="neutral" class="px-3 py-1">
				<ShieldCheckIcon class="size-3.5 text-brand-teal" weight="fill" aria-hidden="true" />
				<span>Portal Klien</span>
			</Badge>
		</header>

		<PortalHeroCard account={data.account} progress={data.progress} />

		{#if data.account.status === 'blocked_by_client'}
			<div
				role="alert"
				class="mt-6 flex items-start gap-3.5 rounded-2xl border border-rose-200 bg-rose-50/95 p-4 text-rose-900 shadow-sm sm:p-5"
			>
				<div
					class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 ring-1 ring-amber-200/80"
				>
					<WarningIcon class="size-5" weight="fill" aria-hidden="true" />
				</div>
				<div class="min-w-0 flex-1">
					<h2 class="text-sm font-bold text-rose-900 sm:text-base">
						Jadwal onboarding sementara terjeda — menunggu tindakan Anda
					</h2>
					<p class="mt-1 text-sm leading-relaxed text-rose-800/90">
						{#if data.activeBlockers.length > 0}
							Terdapat {data.activeBlockers.length} kebutuhan yang melewati tenggat waktu. Kirimkan data
							berikut agar tim RELAY dapat langsung melanjutkan jadwal Anda:
						{:else}
							Terdapat kebutuhan yang melewati tenggat waktu. Lengkapi tugas yang ditandai di bawah
							agar jadwal onboarding dapat dilanjutkan secara otomatis.
						{/if}
					</p>
					{#if data.activeBlockers.length > 0}
						<ul class="mt-2.5 list-disc space-y-1 pl-5 text-sm font-semibold text-rose-900">
							{#each data.activeBlockers as blocker (blocker.taskId)}
								<li>{blocker.title}</li>
							{/each}
						</ul>
					{/if}
				</div>
			</div>
		{/if}

		<section aria-labelledby="client-tasks-heading" class="mt-8">
			<div class="mb-4 flex flex-wrap items-center justify-between gap-2">
				<div class="flex items-center gap-2.5">
					<div
						class="flex size-8 items-center justify-center rounded-lg bg-brand-blue/10 text-brand-blue"
					>
						<ListChecksIcon class="size-4" weight="bold" aria-hidden="true" />
					</div>
					<h2 id="client-tasks-heading" class="text-lg font-extrabold text-brand-slate">
						Tugas Anda
					</h2>
				</div>
				{#if clientTasks.length > 0}
					<Badge tone={clientActionCount > 0 ? 'blue' : 'green'}>
						{clientActionCount > 0 ? `${clientActionCount} perlu tindakan` : 'Semua telah dikirim'}
					</Badge>
				{/if}
			</div>

			{#if clientTasks.length === 0}
				<EmptyState
					title="Belum ada tugas klien"
					description="Saat ini tidak ada tautan, formulir, atau persetujuan yang perlu Anda kirimkan."
				>
					{#snippet icon()}
						<CheckCircleIcon class="size-6 text-brand-teal" weight="duotone" aria-hidden="true" />
					{/snippet}
				</EmptyState>
			{:else}
				<div class="space-y-4">
					{#each clientTasks as task, index (task.id)}
						<PortalClientTaskCard {task} stepNumber={index + 1} />
					{/each}
				</div>
			{/if}
		</section>

		<PortalInternalTimeline tasks={internalTasks} />

		<footer class="mt-auto pt-10 pb-2 text-center">
			<Separator decorative class="mb-6" />
			<p class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
				<LockIcon class="size-3.5 text-slate-400" weight="bold" aria-hidden="true" />
				<span>Portal Klien RELAY — Akses aman tanpa kata sandi.</span>
			</p>
		</footer>
	</div>
</div>
