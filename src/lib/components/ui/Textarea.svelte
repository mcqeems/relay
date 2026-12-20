<script lang="ts">
	import { Textarea as BitsTextarea } from 'bits-ui';

	let {
		value = $bindable(''),
		ref = $bindable(null),
		rows = 3,
		class: className,
		...restProps
	}: Omit<BitsTextarea.RootProps, 'child'> = $props();
</script>

<BitsTextarea.Root
	bind:value
	bind:ref
	{rows}
	{...restProps}
	class={[
		'min-h-24 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-brand-slate shadow-xs transition-colors placeholder:text-slate-400 user-invalid:border-rose-500 user-invalid:bg-rose-50/40 hover:border-slate-400 focus-visible:border-brand-blue focus-visible:ring-2 focus-visible:ring-brand-blue/25 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 aria-invalid:border-rose-500 aria-invalid:bg-rose-50/40 sm:text-sm',
		className
	]
		.filter(Boolean)
		.join(' ')}
/>
