<script lang="ts">
	import cornerSteppedPurple from '#lib/assets/svg/etc/corner-stepped-purple.svg';
	import { countUpOnView, revealOnView } from '../../motion/attach.ts';
	import ContractCheckIcon from '../../svg/ContractCheckIcon.svelte';
	import ExpansionEngineIcon from '../../svg/ExpansionEngineIcon.svelte';
	import HealthIndicatorIcon from '../../svg/HealthIndicatorIcon.svelte';
	import HealthRadarChart from '../../svg/HealthRadarChart.svelte';

	const healthLegend = [
		{ label: 'Hijau', colorClass: 'bg-brand-teal' },
		{ label: 'Kuning', colorClass: 'bg-amber-400' },
		{ label: 'Merah', colorClass: 'bg-rose-500' }
	] as const;
</script>

<article
	class="relative flex flex-col overflow-clip rounded-2xl border border-slate-200/90 bg-white p-6 pt-8 shadow-[0_6px_22px_rgba(15,23,42,0.06)] lg:min-h-[290px]"
	{@attach revealOnView({ y: 26, x: 12, scale: 0.98, delay: 0.08, duration: 0.58, bounce: 0.08 })}
>
	<div class="flex items-center gap-3">
		<HealthIndicatorIcon class="size-[42px]" />
		<ExpansionEngineIcon class="size-[42px]" />
	</div>
	<h3 class="mt-3.5 text-lg font-extrabold tracking-tight text-brand-slate sm:text-xl">
		4. Account Health &amp; Expansion
	</h3>
	<p class="mt-1 text-sm text-slate-600">
		Peluang perpanjangan otomatis H-60 sebelum kontrak berakhir.
	</p>

	<div
		class="relative z-10 mt-auto grid grid-cols-1 items-stretch gap-3.5 pt-5 pb-12 sm:grid-cols-[0.88fr_1.12fr] sm:pr-28 sm:pb-0"
	>
		<div class="flex flex-col rounded-xl border border-slate-200/90 bg-white p-3.5">
			<p class="text-xs font-bold text-brand-slate">Health Indicator</p>
			<div class="mt-2 flex flex-1 items-center justify-center gap-4">
				<HealthRadarChart class="size-[74px]" />
				<ul
					class="space-y-1.5 text-xs font-medium text-slate-700"
					{@attach revealOnView({
						x: 6,
						y: 0,
						delay: 0.25,
						staggerSelector: 'li',
						staggerDelay: 0.07,
						duration: 0.42
					})}
				>
					{#each healthLegend as legendItem (legendItem.label)}
						<li class="flex items-center gap-2">
							<span class={['size-2.5 rounded-full', legendItem.colorClass]}></span>
							<span>{legendItem.label}</span>
						</li>
					{/each}
				</ul>
			</div>
		</div>

		<div class="flex flex-col justify-between gap-2.5">
			<div
				class="flex flex-1 items-center gap-3 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5"
				{@attach revealOnView({ x: 10, y: 0, delay: 0.2, duration: 0.48, bounce: 0.08 })}
			>
				<span
					aria-hidden="true"
					class="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-teal text-sm font-bold text-white"
				>
					✓
				</span>
				<div class="min-w-0">
					<p class="text-[13px] font-bold text-brand-slate tabular-nums">
						<span {@attach countUpOnView(96, (v) => `Health Score: ${v}% (Sehat)`, { delay: 0.2 })}>
							Health Score: 96% (Sehat)
						</span>
					</p>
					<p class="mt-0.5 text-[11px] text-slate-600">Kontrak aktif · risiko rendah</p>
				</div>
			</div>

			<div
				class="flex flex-1 items-center gap-3 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5"
				{@attach revealOnView({ x: 10, y: 0, delay: 0.28, duration: 0.48, bounce: 0.08 })}
			>
				<ContractCheckIcon class="size-8" />
				<div class="min-w-0">
					<p class="text-[13px] font-bold text-brand-slate tabular-nums">
						<span
							{@attach countUpOnView(120, (v) => `Peluang Ekspansi: +Rp ${v}jt`, { delay: 0.28 })}
						>
							Peluang Ekspansi: +Rp 120jt
						</span>
					</p>
					<p class="mt-0.5 text-[11px] text-slate-600">Otomatis masuk pipeline H-60</p>
				</div>
			</div>
		</div>
	</div>

	<img
		src={cornerSteppedPurple}
		alt=""
		aria-hidden="true"
		width="116"
		height="106"
		class="pointer-events-none absolute right-0 bottom-0 h-[106px] w-[116px]"
		{@attach revealOnView({ x: 22, y: 22, delay: 0.16, duration: 0.6, bounce: 0.05 })}
	/>
</article>
