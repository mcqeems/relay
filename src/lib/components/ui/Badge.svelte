<script module lang="ts">
	import type { BadgeTone as SharedBadgeTone } from '#lib/shared/labels.ts';
	export type BadgeTone = SharedBadgeTone;
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	const toneClasses: Record<BadgeTone, string> = {
		neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
		teal: 'bg-teal-50 text-teal-800 ring-teal-200/80',
		cyan: 'bg-cyan-50 text-cyan-800 ring-cyan-200/80',
		blue: 'bg-blue-50 text-blue-800 ring-blue-200/80',
		indigo: 'bg-violet-50 text-violet-800 ring-violet-200/80',
		green: 'bg-emerald-50 text-emerald-800 ring-emerald-200/80',
		yellow: 'bg-amber-50 text-amber-800 ring-amber-200/80',
		red: 'bg-rose-50 text-rose-800 ring-rose-200/80',
		slate: 'bg-brand-slate text-white ring-brand-slate'
	};

	const dotClasses: Record<BadgeTone, string> = {
		neutral: 'bg-slate-500',
		teal: 'bg-brand-teal',
		cyan: 'bg-brand-cyan',
		blue: 'bg-brand-blue',
		indigo: 'bg-brand-indigo',
		green: 'bg-emerald-500',
		yellow: 'bg-amber-500',
		red: 'bg-rose-500',
		slate: 'bg-brand-teal'
	};

	let {
		tone = 'neutral',
		dot = false,
		class: className,
		children
	}: {
		tone?: BadgeTone;
		dot?: boolean;
		class?: ClassValue;
		children: Snippet;
	} = $props();
</script>

<span
	class={[
		'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset',
		toneClasses[tone],
		className
	]}
>
	{#if dot}
		<span class={['size-1.5 shrink-0 rounded-full', dotClasses[tone]]} aria-hidden="true"></span>
	{/if}
	{@render children()}
</span>
