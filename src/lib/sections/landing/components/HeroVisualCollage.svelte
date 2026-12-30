<script lang="ts">
	import meshNetwork from '#lib/assets/images/mesh-network.webp';
	import FoldedRibbonTab from './FoldedRibbonTab.svelte';
	import { fillBarOnView, parallaxScroll, revealOnView } from '../motion/attach.ts';
	import IconLockGradient from '../svg/IconLockGradient.svelte';

	const handoffChecks = [
		'Brief sales terverifikasi',
		'Dokumen SLA terkunci',
		'Jadwal kickoff ditetapkan'
	] as const;
</script>

<div class="relative lg:col-span-7">
	<img
		src={meshNetwork}
		alt=""
		aria-hidden="true"
		loading="eager"
		fetchpriority="high"
		class="pointer-events-none absolute -top-30 left-0 m-auto max-h-[800px] max-w-[800px] [mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)] opacity-25"
		{@attach parallaxScroll({ yFrom: -14, yTo: 32 })}
	/>

	<div
		class="relative z-10 flex flex-col gap-4 lg:ml-auto lg:block lg:h-[490px] lg:w-full lg:max-w-[560px]"
	>
		<div
			class="lg:absolute lg:top-0 lg:left-6 lg:z-20 lg:w-[300px]"
			{@attach parallaxScroll({ yFrom: 10, yTo: -16 })}
		>
			<div
				class="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-lg backdrop-blur-sm"
				{@attach revealOnView({
					immediate: true,
					x: -18,
					y: -14,
					scale: 0.96,
					delay: 0.1,
					duration: 0.58,
					bounce: 0.1
				})}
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
				<p class="text-xs text-slate-600">tiby.web.id</p>
				<div class="mt-3 flex items-center gap-3">
					<div class="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
						<div
							class="h-full w-3/4 rounded-full bg-relay-teal"
							{@attach fillBarOnView({ immediate: true, delay: 0.36, duration: 0.72 })}
						></div>
					</div>
				</div>
			</div>
		</div>

		<div
			class="relative isolate mt-3 lg:absolute lg:top-[184px] lg:left-[155px] lg:z-20 lg:mt-0 lg:w-[315px]"
			{@attach parallaxScroll({ yFrom: 16, yTo: -10 })}
		>
			<div
				class="relative isolate"
				{@attach revealOnView({
					immediate: true,
					y: 22,
					scale: 0.95,
					delay: 0.22,
					duration: 0.6,
					bounce: 0.1
				})}
			>
				<FoldedRibbonTab size="sm" />
				<div
					class="rounded-tl-none rounded-tr-2xl rounded-br-2xl rounded-bl-2xl bg-linear-to-br from-brand-teal via-brand-cyan to-brand-indigo p-[1.5px] shadow-xl"
				>
					<div
						class="rounded-tl-none rounded-tr-[14.5px] rounded-br-[14.5px] rounded-bl-[14.5px] bg-white/95 p-5 pt-8 backdrop-blur-sm"
					>
						<div class="flex items-center gap-3">
							<IconLockGradient class="size-6" />
							<div>
								<p class="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
									HANDOFF GATE
								</p>
								<p class="font-display text-base leading-tight font-bold text-brand-slate">
									Brief Disetujui &amp; Terkunci
								</p>
							</div>
						</div>
						<ul
							class="mt-3.5 space-y-1.5 text-xs text-slate-700"
							{@attach revealOnView({
								immediate: true,
								x: -6,
								y: 0,
								delay: 0.42,
								staggerSelector: 'li',
								staggerDelay: 0.07,
								duration: 0.42,
								bounce: 0.08
							})}
						>
							{#each handoffChecks as checkLabel (checkLabel)}
								<li class="flex items-center gap-2">
									<span
										aria-hidden="true"
										class="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[10px] font-bold text-white"
									>
										✓
									</span>
									<span>{checkLabel}</span>
								</li>
							{/each}
						</ul>
					</div>
				</div>
			</div>
		</div>

		<div
			class="lg:absolute lg:top-[372px] lg:right-0 lg:z-30 lg:w-[328px]"
			{@attach parallaxScroll({ yFrom: 22, yTo: -26 })}
		>
			<div
				class="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-lg backdrop-blur-sm"
				{@attach revealOnView({
					immediate: true,
					x: 22,
					y: 18,
					scale: 0.96,
					delay: 0.34,
					duration: 0.58,
					bounce: 0.1
				})}
			>
				<div class="flex items-center justify-between text-xs">
					<span class="font-display font-bold text-brand-slate tabular-nums">Onboarding 3/5</span>
					<span class="font-semibold text-slate-600 tabular-nums">60%</span>
				</div>
				<p class="text-xs text-slate-600">Kos Rindang Tarakan</p>
				<div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
					<div
						class="h-full w-3/5 rounded-full bg-relay"
						{@attach fillBarOnView({ immediate: true, delay: 0.58, duration: 0.78 })}
					></div>
				</div>
				<div
					class="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold"
					{@attach revealOnView({
						immediate: true,
						scale: 0.9,
						y: 4,
						delay: 0.66,
						staggerSelector: 'span',
						staggerDelay: 0.06,
						duration: 0.4,
						bounce: 0.12
					})}
				>
					<span class="rounded-md bg-rose-50 px-2 py-0.5 text-rose-700">
						Blocked by Client · SLA Dijeda
					</span>
					<span class="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700"> Health: Hijau </span>
				</div>
			</div>
		</div>
	</div>
</div>
