<script module lang="ts">
	export type KpiDeltaTone = 'positive' | 'negative' | 'neutral';
</script>

<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import Card from '#lib/components/ui/Card.svelte';

	const deltaToneClasses: Record<KpiDeltaTone, string> = {
		positive: 'bg-emerald-50 text-emerald-700',
		negative: 'bg-rose-50 text-rose-700',
		neutral: 'bg-slate-100 text-slate-600'
	};

	let {
		label,
		value,
		delta,
		deltaTone = 'neutral',
		hint,
		accent = false,
		class: className
	}: {
		label: string;
		value: string | number;
		delta?: string;
		deltaTone?: KpiDeltaTone;
		hint?: string;
		accent?: boolean;
		class?: ClassValue;
	} = $props();
</script>

<Card {accent} class={['flex flex-col gap-1.5 p-5', accent && 'pt-6', className]}>
	<p class="text-xs font-semibold tracking-[0.06em] text-slate-500 uppercase">
		{label}
	</p>
	<p
		class="font-display text-2xl font-extrabold tracking-tight text-brand-slate tabular-nums sm:text-[1.75rem]"
	>
		{value}
	</p>
	{#if delta || hint}
		<div class="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
			{#if delta}
				<span
					class={[
						'inline-flex items-center rounded-md px-2 py-0.5 font-semibold tabular-nums',
						deltaToneClasses[deltaTone]
					]}
				>
					{delta}
				</span>
			{/if}
			{#if hint}
				<span class="text-slate-500">{hint}</span>
			{/if}
		</div>
	{/if}
</Card>
