<script lang="ts">
	import { Button as BitsButton, type Input as BitsInput } from 'bits-ui';
	import { Eye, EyeSlash } from 'phosphor-svelte';
	import Input from '#lib/components/ui/Input.svelte';

	let {
		value = $bindable(''),
		ref = $bindable(null),
		class: className,
		...restProps
	}: Omit<BitsInput.RootProps, 'child' | 'type'> = $props();

	let visible = $state(false);
</script>

<div class="relative">
	<Input
		bind:value
		bind:ref
		{...restProps}
		type={visible ? 'text' : 'password'}
		class={['pr-12', className].filter(Boolean).join(' ')}
	/>
	<BitsButton.Root
		type="button"
		aria-pressed={visible}
		aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
		onclick={() => (visible = !visible)}
		class="absolute inset-y-0 right-0 inline-flex w-11 cursor-pointer items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-brand-slate focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-blue"
	>
		{#if visible}
			<EyeSlash class="size-5" aria-hidden="true" />
		{:else}
			<Eye class="size-5" aria-hidden="true" />
		{/if}
	</BitsButton.Root>
</div>
