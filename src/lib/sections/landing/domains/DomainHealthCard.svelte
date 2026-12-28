<script lang="ts">
	import chartHealthRadar from '#lib/assets/svg/etc/chart-health-radar.svg';
	import cornerSteppedPurple from '#lib/assets/svg/etc/corner-stepped-purple.svg';
	import contractCheckIcon from '#lib/assets/svg/etc/icon-contract-check.svg';
	import expansionEngineIcon from '#lib/assets/svg/icons/light/expansion-engine.svg';
	import healthIndicatorIcon from '#lib/assets/svg/icons/light/health-indicator.svg';

	const healthLegend = [
		{ label: 'Hijau', colorClass: 'bg-brand-teal' },
		{ label: 'Kuning', colorClass: 'bg-amber-400' },
		{ label: 'Merah', colorClass: 'bg-rose-500' }
	] as const;
</script>

<article
	class="relative flex flex-col overflow-clip rounded-2xl border border-slate-200/90 bg-white p-6 pt-8 shadow-[0_6px_22px_rgba(15,23,42,0.06)] lg:min-h-[290px]"
>
	<div class="flex items-center gap-3">
		<img
			src={healthIndicatorIcon}
			alt=""
			aria-hidden="true"
			width="42"
			height="42"
			loading="lazy"
			decoding="async"
			class="size-[42px]"
		/>
		<img
			src={expansionEngineIcon}
			alt=""
			aria-hidden="true"
			width="42"
			height="42"
			loading="lazy"
			decoding="async"
			class="size-[42px]"
		/>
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
				<img
					src={chartHealthRadar}
					alt=""
					aria-hidden="true"
					width="74"
					height="74"
					class="size-[74px] shrink-0"
				/>
				<ul class="space-y-1.5 text-xs font-medium text-slate-700">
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
			>
				<span
					aria-hidden="true"
					class="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-teal text-sm font-bold text-white"
				>
					✓
				</span>
				<div class="min-w-0">
					<p class="text-[13px] font-bold text-brand-slate tabular-nums">
						Health Score: 96% (Sehat)
					</p>
					<p class="mt-0.5 text-[11px] text-slate-600">Kontrak aktif · risiko rendah</p>
				</div>
			</div>

			<div
				class="flex flex-1 items-center gap-3 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5"
			>
				<img
					src={contractCheckIcon}
					alt=""
					aria-hidden="true"
					width="32"
					height="32"
					class="size-8 shrink-0"
				/>
				<div class="min-w-0">
					<p class="text-[13px] font-bold text-brand-slate tabular-nums">
						Peluang Ekspansi: +Rp 120jt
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
	/>
</article>
