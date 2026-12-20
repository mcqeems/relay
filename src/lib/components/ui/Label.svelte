<script lang="ts">
	import { Label as BitsLabel } from 'bits-ui';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: Omit<BitsLabel.RootProps, 'child'> = $props();
</script>

<BitsLabel.Root
	bind:ref
	{...restProps}
	class={['text-sm font-semibold text-brand-slate', className].filter(Boolean).join(' ')}
>
	{@render children?.()}
</BitsLabel.Root>
