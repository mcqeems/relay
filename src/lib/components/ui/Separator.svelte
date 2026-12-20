<script lang="ts">
	import { Separator as BitsSeparator } from 'bits-ui';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: Omit<BitsSeparator.RootProps, 'child'> = $props();
</script>

<BitsSeparator.Root
	bind:ref
	{...restProps}
	class={[
		'shrink-0 bg-slate-200/80 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px',
		className
	]
		.filter(Boolean)
		.join(' ')}
/>
