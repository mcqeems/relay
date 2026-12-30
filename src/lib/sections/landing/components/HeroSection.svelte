<script lang="ts">
	import arrowRightIcon from '#lib/assets/svg/etc/icon-arrow-right.svg';
	import playIcon from '#lib/assets/svg/etc/icon-play.svg';
	import HeroVisualCollage from './HeroVisualCollage.svelte';
	import { revealOnView } from '../motion/attach.ts';
	import KosRindangLogo from '#lib/assets/images/kos_rindang_logo.png';
	import TibyLogo from '#lib/assets/images/tiby_logo.png';
	import GoogleReviewCard from '#lib/assets/images/review_card_logo.jpeg';

	const targetSegments = [
		{ code: 'kos-rindang', image: KosRindangLogo },
		{ code: 'tiby', image: TibyLogo },
		{ code: 'google-review-card', image: GoogleReviewCard }
	] as const;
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
				{@attach revealOnView({
					immediate: true,
					opacity: 1,
					x: -10,
					y: 0,
					clipFrom: 'inset(0 100% 0 0)',
					duration: 0.55,
					bounce: 0
				})}
			>
				REVENUE-TO-ONBOARDING CRM
			</span>

			<h1
				class="mt-5 text-4xl leading-[1.06] font-extrabold tracking-tight text-brand-slate sm:text-5xl lg:text-[3.55rem]"
				{@attach revealOnView({
					immediate: true,
					opacity: 1,
					y: 0,
					staggerSelector: '.hero-line',
					staggerDelay: 0.065,
					delay: 0.04,
					duration: 0.55,
					bounce: 0.06
				})}
			>
				<span class="hero-line block">Hentikan</span>
				<span class="hero-line block whitespace-nowrap">Post-Sales</span>
				<span class="hero-line block bg-relay bg-clip-text whitespace-nowrap text-transparent">
					Black Hole<span class="text-brand-slate">.</span>
				</span>
			</h1>

			<p
				class="mt-5 max-w-md text-base leading-relaxed text-slate-600"
				{@attach revealOnView({
					immediate: true,
					opacity: 0.01,
					y: 12,
					delay: 0.16,
					duration: 0.5,
					bounce: 0.05
				})}
			>
				Satukan negosiasi sales hingga onboarding klien dalam satu alur otomatis. Tanpa janji hilang
				saat serah terima.
			</p>

			<div
				class="mt-7 flex flex-wrap items-center gap-3"
				{@attach revealOnView({
					immediate: true,
					y: 14,
					delay: 0.24,
					duration: 0.48,
					bounce: 0.1,
					staggerSelector: 'a',
					staggerDelay: 0.06
				})}
			>
				<a
					href="/register"
					class="group inline-flex min-h-11 items-center gap-2 rounded-xl bg-relay px-6 py-3 text-sm font-semibold text-white shadow-sm transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.97]"
				>
					<span>Mulai Gratis</span>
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
					class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-slate px-5 py-3 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-slate-800 active:scale-[0.97]"
				>
					<img src={playIcon} alt="" aria-hidden="true" width="14" height="14" class="size-3.5" />
					<span>Lihat Alur Kerja</span>
				</a>
			</div>

			<div
				class="mt-7 flex items-center gap-3 text-xs font-medium text-slate-600"
				{@attach revealOnView({
					immediate: true,
					y: 10,
					delay: 0.34,
					duration: 0.45,
					bounce: 0.06
				})}
			>
				<span
					aria-hidden="true"
					class="flex -space-x-1"
					{@attach revealOnView({
						immediate: true,
						scale: 0.8,
						y: 0,
						delay: 0.36,
						staggerSelector: '.hero-avatar',
						staggerDelay: 0.06,
						duration: 0.42,
						bounce: 0.14
					})}
				>
					{#each targetSegments as segment (segment.code)}
						<div
							class="hero-avatar inline-flex size-7 items-center justify-center overflow-hidden rounded-full border-2 border-white text-[9px] font-bold tracking-tight"
						>
							<img src={segment.image} alt={segment.code} />
						</div>
					{/each}
				</span>
				<span>Dirancang untuk agensi jasa B2B.</span>
			</div>
		</div>

		<HeroVisualCollage />
	</div>
</section>
