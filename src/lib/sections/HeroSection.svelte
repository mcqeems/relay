<script lang="ts">
	import arrowDashed from '#lib/assets/svg/auxiliary/arrows/step-connector-curved.svg';
	import meshNetwork from '#lib/assets/images/mesh-network.webp';
	import FoldedRibbonTab from '#lib/components/ui/FoldedRibbonTab.svelte';

	const handoffChecks = [
		'Brief sales terverifikasi',
		'Dokumen SLA terkunci',
		'Jadwal kickoff ditetapkan'
	] as const;

	const segmentBadges = ['AG', 'SA', 'SH'] as const;
	const teamInitials = ['AR', 'DN', 'MS'] as const;
</script>

<section
	id="top"
	class="relative scroll-mt-20 overflow-x-clip bg-brand-surface py-14 sm:py-20 lg:py-24"
>
	<div
		class="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12"
	>
		<div class="lg:col-span-5">
			<span
				class="accent-skew-banner inline-block bg-relay px-4 py-1 text-[11px] font-bold tracking-[0.12em] text-white uppercase"
			>
				REVENUE-TO-ONBOARDING CRM
			</span>

			<h1
				class="mt-5 text-4xl leading-[1.06] font-extrabold tracking-tight text-brand-slate sm:text-5xl lg:text-[3.55rem]"
			>
				Hentikan<br />
				<span class="whitespace-nowrap">Post-Sales</span><br />
				<span class="bg-relay bg-clip-text whitespace-nowrap text-transparent">Black Hole</span>.
			</h1>

			<p class="mt-5 max-w-md text-base leading-relaxed text-slate-600">
				Satukan negosiasi sales hingga onboarding klien dalam satu alur otomatis. Tanpa janji hilang
				saat serah terima.
			</p>

			<div class="mt-7 flex flex-wrap items-center gap-3">
				<a
					href="#cta"
					class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-relay px-6 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
				>
					<span>Mulai Gratis</span>
					<svg
						aria-hidden="true"
						viewBox="0 0 16 16"
						class="size-4"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<path stroke-linecap="round" stroke-linejoin="round" d="M3 8h10m-4-4 4 4-4 4" />
					</svg>
				</a>
				<a
					href="#handoff"
					class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-slate px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
				>
					<svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5 fill-current">
						<path
							d="M4 3.2v9.6a.6.6 0 0 0 .92.5l7.6-4.8a.6.6 0 0 0 0-1l-7.6-4.8a.6.6 0 0 0-.92.5Z"
						/>
					</svg>
					<span>Lihat Alur Kerja</span>
				</a>
			</div>

			<div class="mt-7 flex items-center gap-3 text-xs font-medium text-slate-600">
				<span aria-hidden="true" class="flex -space-x-1">
					{#each segmentBadges as code, idx (code)}
						<span
							class="inline-flex size-7 items-center justify-center rounded-full border-2 border-white text-[9px] font-bold tracking-tight text-white {idx ===
							0
								? 'bg-brand-teal'
								: idx === 1
									? 'bg-brand-blue'
									: 'bg-brand-indigo'}"
						>
							{code}
						</span>
					{/each}
				</span>
				<span>Dirancang untuk agensi jasa B2B &amp; startup SaaS</span>
			</div>
		</div>

		<div class="relative lg:col-span-7">
			<img
				src={meshNetwork}
				alt=""
				aria-hidden="true"
				loading="eager"
				fetchpriority="high"
				class="pointer-events-none absolute -top-30 left-0 m-auto max-h-[800px] max-w-[800px] opacity-25"
			/>

			<div
				class="relative z-10 flex flex-col gap-4 lg:ml-auto lg:block lg:h-[490px] lg:w-full lg:max-w-[560px]"
			>
				<div
					class="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-lg backdrop-blur-sm lg:absolute lg:top-0 lg:left-6 lg:z-20 lg:w-[300px]"
				>
					<div class="flex items-center justify-between gap-2">
						<span class="text-xs font-semibold text-slate-600">Deal Pipeline</span>
						<span
							class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
						>
							Won · 12 Des
						</span>
					</div>
					<p class="mt-2 font-display text-sm font-bold text-brand-slate tabular-nums">
						Closed-Won · Rp 450jt
					</p>
					<p class="text-xs text-slate-600">PT Nusantara Digital</p>
					<div class="mt-3 flex items-center gap-3">
						<span aria-hidden="true" class="flex -space-x-1.5">
							{#each teamInitials as code (code)}
								<span
									class="inline-flex size-7 items-center justify-center rounded-full border-2 border-white bg-slate-800 text-[9px] font-bold tracking-tight text-white"
								>
									{code}
								</span>
							{/each}
						</span>
						<div class="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
							<div class="h-full w-3/4 rounded-full bg-relay-teal"></div>
						</div>
					</div>
				</div>

				<div
					class="relative isolate mt-3 lg:absolute lg:top-[184px] lg:left-[155px] lg:z-20 lg:mt-0 lg:w-[315px]"
				>
					<FoldedRibbonTab size="sm" />
					<div
						class="rounded-tl-none rounded-tr-2xl rounded-br-2xl rounded-bl-2xl bg-linear-to-br from-brand-teal via-brand-cyan to-brand-indigo p-[1.5px] shadow-xl"
					>
						<div
							class="rounded-tl-none rounded-tr-[14.5px] rounded-br-[14.5px] rounded-bl-[14.5px] bg-white/95 p-5 pt-8 backdrop-blur-sm"
						>
							<div class="flex items-center gap-3">
								<svg aria-hidden="true" viewBox="0 0 24 24" class="size-6 shrink-0">
									<defs>
										<linearGradient id="handoff-lock-grad" x1="50%" y1="0%" x2="50%" y2="100%">
											<stop offset="0%" stop-color="#00c49f" />
											<stop offset="55%" stop-color="#1e56ff" />
											<stop offset="100%" stop-color="#6c28fe" />
										</linearGradient>
									</defs>
									<path
										d="M7 10V7.5a5 5 0 0 1 10 0V10h1.5A2.5 2.5 0 0 1 21 12.5v7A2.5 2.5 0 0 1 18.5 22h-13A2.5 2.5 0 0 1 3 19.5v-7A2.5 2.5 0 0 1 5.5 10H7Zm2 0h6V7.5a3 3 0 0 0-6 0V10Zm3 4a1.5 1.5 0 0 0-.75 2.8V18a.75.75 0 0 0 1.5 0v-1.2A1.5 1.5 0 0 0 12 14Z"
										fill="url(#handoff-lock-grad)"
									/>
								</svg>
								<div>
									<p class="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
										HANDOFF GATE —
									</p>
									<p class="font-display text-base leading-tight font-bold text-brand-slate">
										Brief Disetujui &amp; Terkunci
									</p>
								</div>
							</div>
							<ul class="mt-3.5 space-y-1.5 text-xs text-slate-700">
								{#each handoffChecks as item (item)}
									<li class="flex items-center gap-2">
										<span
											aria-hidden="true"
											class="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[10px] font-bold text-white"
										>
											✓
										</span>
										<span>{item}</span>
									</li>
								{/each}
							</ul>
						</div>
					</div>
				</div>

				<div
					class="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-lg backdrop-blur-sm lg:absolute lg:top-[372px] lg:right-0 lg:z-30 lg:w-[328px]"
				>
					<div class="flex items-center justify-between text-xs">
						<span class="font-display font-bold text-brand-slate tabular-nums">Onboarding 3/5</span>
						<span class="font-semibold text-slate-600 tabular-nums">60%</span>
					</div>
					<p class="text-xs text-slate-600">PT Nusantara Digital</p>
					<div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
						<div class="h-full w-3/5 rounded-full bg-relay"></div>
					</div>
					<div class="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold">
						<span class="rounded-md bg-rose-50 px-2 py-0.5 text-rose-700">
							Blocked by Client · SLA Dijeda
						</span>
						<span class="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">
							Health: Hijau
						</span>
					</div>
				</div>
			</div>
		</div>
	</div>
</section>
