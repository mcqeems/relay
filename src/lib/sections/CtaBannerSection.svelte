<script lang="ts">
	import flowRibbon from '#lib/assets/svg/auxiliary/ribbons/handoff-flow-ribbons.svg';
	import meshNetwork from '#lib/assets/images/mesh-network.webp';
</script>

<section
	id="cta"
	class="relative scroll-mt-20 overflow-x-clip bg-brand-ink py-20 text-white lg:py-24"
>
	<img
		src={flowRibbon}
		alt=""
		aria-hidden="true"
		loading="lazy"
		decoding="async"
		class="pointer-events-none absolute inset-x-0 top-1/2 w-full -translate-y-1/2 opacity-50"
	/>

	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(11,17,32,0.8)_0%,rgba(11,17,32,0.2)_70%)]"
	></div>

	<div class="relative z-10 mx-auto max-w-2xl px-4 text-center sm:px-6">
		<h2 class="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
			Ubah Setiap Closed-Won Menjadi Klien Jangka Panjang.
		</h2>
		<p class="mt-4 text-base text-slate-200">
			Hentikan kebocoran konteks saat handoff dalam satu platform RELAY.
		</p>

		<div class="mt-8 flex flex-wrap items-center justify-center gap-3">
			<a
				href="#cta"
				class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-relay px-6 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
			>
				<span>Jadwalkan Demo</span>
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
				class="inline-flex min-h-11 items-center rounded-xl border border-white/30 bg-slate-900/60 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-900/80"
			>
				Lihat Alur Handoff
			</a>
		</div>
	</div>
</section>
