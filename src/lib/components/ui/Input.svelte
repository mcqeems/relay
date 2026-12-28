<script lang="ts">
	import { Input as BitsInput } from 'bits-ui';

	let {
		value = $bindable(''),
		ref = $bindable(null),
		class: className,
		...restProps
	}: Omit<BitsInput.RootProps, 'child'> = $props();
</script>

<BitsInput.Root bind:value bind:ref {...restProps} class={['form-control min-h-12', className]} />
