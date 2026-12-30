<script lang="ts">
	import avatarUser from '#lib/assets/svg/etc/avatar-user.svg';
	import { revealOnView } from '../../motion/attach.ts';
	import DealPipelineIcon from '../../svg/DealPipelineIcon.svelte';
	import PipelineConnectors from '../../svg/PipelineConnectors.svelte';

	const negotiationAvatarColors = ['#cbd5e1', '#e2e8f0'] as const;
	const gateChecklist = ['Penawaran terverifikasi', 'Syarat tahap lengkap'] as const;
</script>

{#snippet miniDealCard(options: {
	won?: boolean;
	avatarBackground?: string;
	shortLineClass?: string;
})}
	<div
		class={[
			'rounded-md border border-l-[3px] bg-white p-1.5 shadow-2xs',
			options.won ? 'border-brand-teal border-l-brand-teal' : 'border-slate-200 border-l-brand-blue'
		]}
	>
		<div class="h-1.5 w-4/5 rounded bg-slate-300"></div>
		<div class="mt-1 flex items-end justify-between gap-1">
			<div class="flex-1 space-y-1">
				<div class="h-1 w-full rounded bg-slate-200"></div>
				<div class={['h-1 rounded bg-slate-200', options.shortLineClass ?? 'w-2/3']}></div>
			</div>
			{#if options.won}
				<span
					aria-hidden="true"
					class="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[9px] font-bold text-white"
				>
					✓
				</span>
			{:else}
				<span
					aria-hidden="true"
					class="inline-flex size-4 shrink-0 items-end justify-center overflow-hidden rounded-full"
					style:background-color={options.avatarBackground ?? '#e2e8f0'}
				>
					<span
						class="block size-3.5 bg-slate-700 mask-contain mask-center mask-no-repeat"
						style:mask-image={`url("${avatarUser}")`}
					></span>
				</span>
			{/if}
		</div>
	</div>
{/snippet}

<article
	class="accent-top-bar flex flex-col rounded-2xl border border-slate-200/90 bg-white p-6 pt-8 shadow-[0_6px_22px_rgba(15,23,42,0.06)] lg:min-h-[296px]"
	{@attach revealOnView({ y: 26, x: -12, scale: 0.98, duration: 0.58, bounce: 0.08 })}
>
	<DealPipelineIcon class="size-[42px]" />
	<h3 class="mt-3.5 text-lg font-extrabold tracking-tight text-brand-slate sm:text-xl">
		1. Pipeline &amp; Deal Engine
	</h3>
	<p class="mt-1 text-sm text-slate-600">Gerbang syarat otomatis sebelum deal berpindah tahap.</p>

	<div class="mt-auto grid grid-cols-1 items-stretch gap-3 pt-5 sm:grid-cols-[1.52fr_1fr]">
		<div class="rounded-xl border border-slate-200/90 bg-slate-50/75 p-3">
			<div
				class="grid grid-cols-[0.86fr_0.96fr_1.18fr] gap-1 text-[9.5px] font-bold sm:text-[10.5px]"
				{@attach revealOnView({
					x: -10,
					y: 0,
					delay: 0.14,
					staggerSelector: ':scope > div',
					staggerDelay: 0.08,
					duration: 0.45,
					bounce: 0.06
				})}
			>
				<div
					class="truncate bg-slate-200/80 py-1 pr-3 pl-2 text-brand-slate [clip-path:polygon(0_0,calc(100%-7px)_0,100%_50%,calc(100%-7px)_100%,0_100%)]"
				>
					Proposal
				</div>
				<div
					class="truncate bg-slate-200/80 py-1 pr-3 pl-3 text-brand-slate [clip-path:polygon(0_0,calc(100%-7px)_0,100%_50%,calc(100%-7px)_100%,0_100%,7px_50%)]"
				>
					Negosiasi
				</div>
				<div
					class="flex items-center gap-1 truncate rounded-r bg-emerald-100/90 py-1 pr-1.5 pl-2.5 text-emerald-900 [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,7px_50%)]"
				>
					<span
						aria-hidden="true"
						class="inline-flex size-3 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[8px] font-bold text-white"
					>
						✓
					</span>
					<span class="truncate">Closed-Won</span>
				</div>
			</div>

			<div class="relative mt-2.5 grid grid-cols-3 gap-3">
				<PipelineConnectors class="pointer-events-none absolute inset-0 size-full" />

				<div
					class="relative z-10"
					{@attach revealOnView({ y: 10, scale: 0.94, delay: 0.22, duration: 0.45, bounce: 0.1 })}
				>
					{@render miniDealCard({ avatarBackground: '#e2e8f0' })}
				</div>

				<div
					class="relative z-10 space-y-2.5"
					{@attach revealOnView({
						y: 10,
						scale: 0.94,
						delay: 0.3,
						staggerSelector: ':scope > div',
						staggerDelay: 0.08,
						duration: 0.45,
						bounce: 0.1
					})}
				>
					{#each negotiationAvatarColors as avatarBackground (avatarBackground)}
						{@render miniDealCard({ avatarBackground, shortLineClass: 'w-3/5' })}
					{/each}
				</div>

				<div
					class="relative z-10"
					{@attach revealOnView({ y: 10, scale: 0.92, delay: 0.42, duration: 0.48, bounce: 0.12 })}
				>
					{@render miniDealCard({ won: true })}
				</div>
			</div>
		</div>

		<div class="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-3.5">
			<div>
				<p class="text-xs font-bold text-brand-slate">Automated Gate</p>
				<ul
					class="mt-2.5 space-y-2 text-[11px] text-slate-600"
					{@attach revealOnView({
						x: -6,
						y: 0,
						delay: 0.28,
						staggerSelector: 'li',
						staggerDelay: 0.09,
						duration: 0.42
					})}
				>
					{#each gateChecklist as label (label)}
						<li class="flex items-center gap-2">
							<span
								aria-hidden="true"
								class="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[9px] font-bold text-white"
							>
								✓
							</span>
							<span>{label}</span>
						</li>
					{/each}
				</ul>
			</div>

			<div
				class="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2.5"
				{@attach revealOnView({ scale: 0.9, y: 4, delay: 0.46, duration: 0.44, bounce: 0.12 })}
			>
				<span
					aria-hidden="true"
					class="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[10px] font-bold text-white"
				>
					✓
				</span>
				<span class="text-xs font-bold text-brand-slate">Status Terkunci</span>
			</div>
		</div>
	</div>
</article>
