<script lang="ts">
	import meshNetwork from '#lib/assets/images/mesh-network.webp';
	import { executiveKpis, portalTasks } from '#lib/data/landing.ts';
</script>

<section
	id="visibilitas"
	class="relative scroll-mt-20 overflow-x-clip border-y border-slate-200/70 bg-white lg:bg-transparent"
>
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 hidden lg:grid lg:grid-cols-2"
	>
		<div class="bg-white"></div>
		<div class="bg-brand-ink"></div>
	</div>

	<div class="relative mx-auto grid max-w-6xl grid-cols-1 lg:grid-cols-2">
		<div class="bg-white px-4 py-16 sm:px-6 lg:bg-transparent lg:py-24 lg:pr-12">
			<p class="text-xs font-bold tracking-[0.12em] text-brand-blue uppercase">
				02 / VISIBILITAS DUA ARAH
			</p>
			<h2
				class="mt-2 max-w-[18ch] text-3xl font-extrabold tracking-tight text-brand-slate sm:text-4xl"
			>
				Portal Klien di Kiri, Kendali Eksekutif di Kanan
			</h2>
			<p class="mt-3 max-w-md text-base text-slate-600">
				Kolaborasi transparan untuk klien, visibilitas penuh untuk pimpinan.
			</p>

			<div
				class="accent-top-bar mt-8 rounded-2xl border border-slate-200 bg-white p-5 pt-7 shadow-md"
			>
				<div
					class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5"
				>
					<span
						class="font-display text-xs font-extrabold tracking-wider text-brand-slate uppercase"
					>
						RELAY CLIENT PORTAL
					</span>
					<span
						class="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
					>
						Magic Link
					</span>
				</div>

				<ul class="mt-4 space-y-2.5">
					{#each portalTasks as task (task.label)}
						<li
							class="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-xs"
						>
							<div class="flex min-w-0 items-center gap-2.5">
								{#if task.tone === 'done'}
									<span
										aria-hidden="true"
										class="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[10px] font-bold text-white"
									>
										✓
									</span>
								{:else if task.tone === 'progress'}
									<span
										aria-hidden="true"
										class="size-4 shrink-0 rounded-full border-2 border-brand-blue"
									></span>
								{:else}
									<span
										aria-hidden="true"
										class="size-4 shrink-0 rounded-full border-2 border-slate-300"
									></span>
								{/if}
								<span class="truncate font-medium text-brand-slate">{task.label}</span>
							</div>

							<div class="flex shrink-0 items-center gap-2">
								{#if task.tone === 'progress'}
									<div class="hidden h-1.5 w-16 overflow-hidden rounded-full bg-slate-200 sm:block">
										<div class="h-full w-2/3 rounded-full bg-relay-teal"></div>
									</div>
								{/if}
								<span
									class="font-semibold {task.tone === 'done'
										? 'text-emerald-700'
										: task.tone === 'progress'
											? 'text-brand-blue'
											: 'text-slate-500'}"
								>
									{task.status}
								</span>
							</div>
						</li>
					{/each}
				</ul>

				<div class="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs">
					<p class="font-semibold text-amber-900">Blocked by Client — SLA Dijeda</p>
					<p class="mt-0.5 text-[11px] text-amber-800">Menunggu aset klien</p>
				</div>

				<div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
					<span class="font-semibold text-slate-700 tabular-nums">3/5 Selesai</span>
					<span aria-hidden="true" class="flex -space-x-1.5">
						{#each ['PT', 'AR', 'DN', '+3'] as badge (badge)}
							<span
								class="inline-flex size-7 items-center justify-center rounded-full border-2 border-white bg-slate-800 text-[9px] font-bold tracking-tight text-white"
							>
								{badge}
							</span>
						{/each}
					</span>
				</div>
			</div>
		</div>

		<div
			class="relative flex items-center bg-brand-ink px-4 py-16 text-white sm:px-6 lg:items-end lg:bg-transparent lg:py-24 lg:pl-12"
		>
			<img
				src={meshNetwork}
				alt=""
				aria-hidden="true"
				loading="lazy"
				decoding="async"
				class="pointer-events-none absolute -top-6 -right-10 w-80 opacity-50"
			/>

			<div
				class="relative z-10 w-full rounded-2xl border border-white/10 bg-slate-900/90 p-6 shadow-xl"
			>
				<div class="border-b border-white/10 pb-4">
					<h3 class="text-lg font-bold text-white">Executive KPI Dashboard</h3>
					<p class="mt-0.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
						KENDALI EKSEKUTIF
					</p>
				</div>

				<div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
					{#each executiveKpis as kpi (kpi.label)}
						<div class="flex flex-col rounded-xl border border-white/10 bg-white/[0.03] p-4">
							<div class="flex items-start justify-between gap-2">
								<span class="font-display text-2xl font-extrabold text-white tabular-nums">
									{kpi.value}
								</span>
								{#if kpi.delta}
									<span
										class="rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums {kpi.deltaClass}"
									>
										{kpi.delta}
									</span>
								{/if}
							</div>
							<p class="mt-1 text-xs text-slate-400">{kpi.label}</p>
							<svg
								aria-hidden="true"
								viewBox="0 0 120 36"
								preserveAspectRatio="none"
								class="mt-3 h-10 w-full"
							>
								<path d={kpi.area} fill={kpi.stroke} fill-opacity="0.16" />
								<path
									d={kpi.line}
									fill="none"
									stroke={kpi.stroke}
									stroke-width="2"
									stroke-linecap="round"
									vector-effect="non-scaling-stroke"
								/>
							</svg>
						</div>
					{/each}
				</div>
			</div>
		</div>
	</div>
</section>
