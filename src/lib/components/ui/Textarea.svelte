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
	class={['form-control min-h-24 py-2.5', className]}
/>
