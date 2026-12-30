<script lang="ts">
	import { handoffStages } from '../landingData.ts';
	import { parallaxScroll, revealOnView } from '../motion/attach.ts';
	import GateChevrons from '../svg/GateChevrons.svelte';
	import HexMeshGraphic from '../svg/HexMeshGraphic.svelte';
</script>

<section
	id="handoff"
	class="relative scroll-mt-20 overflow-hidden overflow-x-clip bg-brand-ink py-20 text-white lg:py-24"
>
	<div
		class="pointer-events-none absolute -bottom-24 -left-24 hidden lg:block"
		{@attach parallaxScroll({ yFrom: 26, yTo: -26 })}
	>
		<HexMeshGraphic variant={3} class="w-[300px] rotate-45 opacity-45" />
	</div>
	<div
		class="pointer-events-none absolute -top-24 -right-32 hidden lg:block"
		{@attach parallaxScroll({ yFrom: -24, yTo: 28 })}
	>
		<HexMeshGraphic variant={4} class="w-[400px] rotate-135 opacity-45" />
	</div>

	<div class="relative mx-auto max-w-6xl px-4 sm:px-6">
		<div
			class="mx-auto max-w-2xl text-center"
			{@attach revealOnView({
				y: 16,
				staggerSelector: ':scope > *',
				staggerDelay: 0.07,
				duration: 0.5,
				bounce: 0.06
			})}
		>
			<span
				class="inline-block rounded-full bg-relay px-4 py-1 text-[11px] font-bold tracking-[0.12em] text-white uppercase"
			>
				GERBANG OTOMATIS
			</span>
			<h2 class="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
				Gerbang Serah Terima (Handoff Gate)
			</h2>
			<p class="mt-3 text-base text-cyan-200/90">
				4 tahap wajib agar setiap transisi sales ke delivery tanpa cela.
			</p>
		</div>

		<div
			class="mt-14 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] lg:items-stretch lg:gap-2"
		>
			{#each handoffStages as stage, stageIndex (stage.badge)}
				<div class="flex flex-col items-center">
					<div
						class="relative z-10 flex h-28 items-center justify-center"
						{@attach revealOnView({
							y: 18,
							scale: 0.88,
							delay: stageIndex * 0.12,
							duration: 0.54,
							bounce: 0.12
						})}
					>
						<img
							src={stage.image}
							alt=""
							aria-hidden="true"
							width="112"
							height="112"
							class="size-24 object-contain"
						/>
					</div>
					<div
						class="flex w-full flex-1 flex-col items-center rounded-2xl border border-white/10 bg-slate-900/90 p-5 pt-8 text-center shadow-lg transition-[border-color,transform] duration-200 hover:-translate-y-1 hover:border-white/20"
						{@attach revealOnView({
							y: 22,
							scale: 0.96,
							delay: stageIndex * 0.12 + 0.06,
							duration: 0.56,
							bounce: 0.08
						})}
					>
						<h3
							class="flex min-h-12 items-center justify-center text-base leading-snug font-bold text-white"
						>
							{stage.title}
						</h3>
						<span
							class={[
								'mt-2 inline-block rounded-full border px-3 py-0.5 text-[11px] font-bold tracking-wider uppercase',
								stage.badgeClass
							]}
						>
							{stage.badge}
						</span>
						<p class="mt-3 text-xs leading-relaxed text-slate-300">{stage.description}</p>
						<div class="mt-auto w-full pt-5">
							<div class="border-t border-white/10 pt-3 text-[11px] font-medium text-slate-400">
								{stage.footer}
							</div>
						</div>
					</div>
				</div>

				{#if stageIndex < handoffStages.length - 1}
					<div
						class="mt-[46px] hidden shrink-0 self-start lg:block"
						{@attach revealOnView({
							x: -8,
							y: 0,
							delay: stageIndex * 0.12 + 0.08,
							duration: 0.45,
							bounce: 0.06
						})}
					>
						<GateChevrons class="h-auto w-15" />
					</div>
				{/if}
			{/each}
		</div>
	</div>
</section>
