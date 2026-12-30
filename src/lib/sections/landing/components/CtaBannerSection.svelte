<script lang="ts">
	import arrowRightIcon from '#lib/assets/svg/etc/icon-arrow-right.svg';
	import { parallaxScroll, revealOnView } from '../motion/attach.ts';
	import HandoffFlowRibbons from '../svg/HandoffFlowRibbons.svelte';
</script>

<section
	id="cta"
	class="relative scroll-mt-20 overflow-hidden overflow-x-clip bg-brand-ink py-20 text-white lg:py-24"
>
	<div
		class="pointer-events-none absolute inset-x-0 top-1/2 w-full -translate-y-1/2 opacity-55"
		{@attach parallaxScroll({ yFrom: -100, yTo: -200 })}
	>
		<HandoffFlowRibbons class="w-full" />
	</div>

	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(11,17,32,0.8)_0%,rgba(11,17,32,0.2)_70%)]"
	></div>

	<div
		class="relative z-10 mx-auto max-w-2xl px-4 text-center sm:px-6"
		{@attach revealOnView({
			y: 18,
			staggerSelector: ':scope > *',
			staggerDelay: 0.08,
			duration: 0.56,
			bounce: 0.08
		})}
	>
		<h2 class="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
			Ubah Setiap Closed-Won Menjadi Klien Jangka Panjang.
		</h2>
		<p class="mt-4 text-base text-slate-200">
			Hentikan kebocoran konteks saat handoff dalam satu platform RELAY.
		</p>

		<div class="mt-8 flex flex-wrap items-center justify-center gap-3">
			<a
				href="/register"
				class="group inline-flex min-h-11 items-center gap-2 rounded-xl bg-relay px-6 py-3 text-sm font-semibold text-white shadow-sm transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.97]"
			>
				<span>Mulai Sekarang</span>
				<img
					src={arrowRightIcon}
					alt=""
					aria-hidden="true"
					width="16"
					height="16"
					class="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
				/>
			</a>
			<a
				href="#handoff"
				class="inline-flex min-h-11 items-center rounded-xl border border-white/30 bg-slate-900/60 px-6 py-3 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-slate-900/80 active:scale-[0.97]"
			>
				Lihat Alur Handoff
			</a>
		</div>
	</div>
</section>
