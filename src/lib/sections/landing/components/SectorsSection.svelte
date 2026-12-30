<script lang="ts">
	import sectorSlashes from '#lib/assets/svg/etc/sector-slashes.svg';
	import { sectors } from '../landingData.ts';
	import { revealOnView } from '../motion/attach.ts';
	import DealPipelineIcon from '../svg/DealPipelineIcon.svelte';
	import ExpansionEngineIcon from '../svg/ExpansionEngineIcon.svelte';
	import HandoffGateIcon from '../svg/HandoffGateIcon.svelte';

	const sectorIcons = {
		pipeline: DealPipelineIcon,
		expansion: ExpansionEngineIcon,
		handoff: HandoffGateIcon
	} as const;
</script>

<section id="sektor" class="scroll-mt-20 overflow-x-clip py-20 lg:py-24">
	<div class="mx-auto max-w-6xl px-4 sm:px-6">
		<div
			class="max-w-2xl"
			{@attach revealOnView({
				y: 16,
				staggerSelector: ':scope > *',
				staggerDelay: 0.07,
				duration: 0.5,
				bounce: 0.06
			})}
		>
			<p class="text-xs font-bold tracking-[0.12em] text-brand-blue uppercase">SEKTOR TARGET</p>
			<h2 class="mt-2 text-3xl font-extrabold tracking-tight text-brand-slate sm:text-4xl">
				Dirancang Khusus untuk Tim B2B
			</h2>
			<p class="mt-3 text-base text-slate-600">
				Cocok untuk bisnis dengan kontrak berjangka &amp; onboarding terstruktur.
			</p>
		</div>

		<div class="mt-10 grid grid-cols-1 gap-x-7 gap-y-8 lg:grid-cols-3">
			{#each sectors as sector, index (sector.title)}
				{@const SectorIcon = sectorIcons[sector.icon]}
				<article
					class="flex flex-col pt-[14px]"
					{@attach revealOnView({
						y: 26,
						scale: 0.96,
						delay: index * 0.1,
						duration: 0.56,
						bounce: 0.1
					})}
				>
					<div class="group relative isolate flex flex-1 flex-col">
						<span
							aria-hidden="true"
							class="pointer-events-none absolute top-[20px] -left-[10px] -z-10 h-[11px] w-[11px] [clip-path:polygon(0_0,100%_0,100%_100%)]"
							style:background-color={sector.foldColor}
						></span>

						<div
							class="absolute -top-[14px] -left-[10px] z-10 inline-flex max-w-[calc(100%-6px)] items-center drop-shadow-[0_2px_4px_rgba(15,23,42,0.12)] transition-transform duration-200 group-hover:translate-x-0.5"
							{@attach revealOnView({
								x: -10,
								y: 0,
								opacity: 1,
								clipFrom: 'inset(0 100% 0 0)',
								delay: index * 0.1 + 0.12,
								duration: 0.55,
								bounce: 0
							})}
						>
							<div
								class={[
									'flex h-[34px] min-w-0 items-center pr-5 pl-6 text-[13px] font-bold tracking-tight text-white [clip-path:polygon(13px_0,100%_0,calc(100%-13px)_100%,0_100%)]',
									sector.bannerClass
								]}
							>
								<span class="truncate">{sector.title}</span>
							</div>
							<span
								aria-hidden="true"
								class="-ml-[13px] block h-[34px] w-[38px] shrink-0 mask-contain mask-center mask-no-repeat"
								style:background-color={sector.slashColor}
								style:mask-image={`url("${sectorSlashes}")`}
							></span>
						</div>

						<div
							class="flex flex-1 flex-col rounded-tl-none rounded-tr-xl rounded-br-xl rounded-bl-xl border border-slate-200/90 bg-white px-6 pt-10 pb-5 shadow-[0_6px_22px_rgba(15,23,42,0.06)] transition-[transform,box-shadow] duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_14px_30px_rgba(15,23,42,0.1)]"
						>
							<div class="flex items-center gap-2.5">
								<SectorIcon class="size-5 shrink-0" />
								<h3 class="text-[15px] font-bold tracking-tight text-brand-slate">
									{sector.title}
								</h3>
							</div>

							<p class="mt-2.5 flex-1 text-[13px] leading-[1.55] text-slate-600">
								{sector.description}
							</p>

							<ul
								class="mt-4 flex flex-wrap gap-1.5"
								{@attach revealOnView({
									y: 6,
									scale: 0.94,
									delay: index * 0.1 + 0.24,
									staggerSelector: 'li',
									staggerDelay: 0.05,
									duration: 0.4
								})}
							>
								{#each sector.tags as tag (tag)}
									<li
										class="rounded-full bg-[#eef2f6] px-2.5 py-1 text-[10.5px] font-medium text-slate-600"
									>
										{tag}
									</li>
								{/each}
							</ul>
						</div>
					</div>
				</article>
			{/each}
		</div>
	</div>
</section>
