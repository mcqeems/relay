<script module lang="ts">
	export type ProgressTone = 'relay' | 'teal' | 'amber' | 'rose';
</script>

<script lang="ts">
	import { Progress as BitsProgress } from 'bits-ui';

	const toneClasses: Record<ProgressTone, string> = {
		relay: 'bg-relay',
		teal: 'bg-brand-teal',
		amber: 'bg-amber-500',
		rose: 'bg-rose-500'
	};

	let {
		value,
		max = 100,
		tone = 'relay',
		class: className,
		ref = $bindable(null),
		...restProps
	}: Omit<BitsProgress.RootProps, 'child' | 'children' | 'value'> & {
		value: number;
		tone?: ProgressTone;
	} = $props();

	const percent = $derived(
		Number.isFinite(max) && max > 0 && Number.isFinite(value)
			? Math.min(100, Math.max(0, (value / max) * 100))
			: 0
	);
</script>

<BitsProgress.Root
	bind:ref
	{value}
	{max}
	{...restProps}
	class={['relative h-2 w-full overflow-hidden rounded-full bg-slate-200/80', className]}
>
	<div
		class={['h-full rounded-full transition-all duration-300', toneClasses[tone]]}
		style:width="{percent}%"
	></div>
</BitsProgress.Root>
