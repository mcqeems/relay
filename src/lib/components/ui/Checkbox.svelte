<script lang="ts">
	import { Checkbox as BitsCheckbox, Label as BitsLabel } from 'bits-ui';
	import { CheckIcon, MinusIcon } from 'phosphor-svelte';

	const fallbackId = $props.id();

	let {
		checked = $bindable(false),
		indeterminate = $bindable(false),
		name,
		value,
		id,
		label,
		disabled = false,
		required = false,
		onCheckedChange,
		class: className
	}: {
		checked?: boolean;
		indeterminate?: boolean;
		name?: string;
		value?: string;
		id?: string;
		label?: string;
		disabled?: boolean;
		required?: boolean;
		onCheckedChange?: (checked: boolean) => void;
		class?: string;
	} = $props();

	const controlId = $derived(id ?? fallbackId);
</script>

<div class={['inline-flex items-start gap-2.5', className].filter(Boolean).join(' ')}>
	<BitsCheckbox.Root
		id={controlId}
		bind:checked
		bind:indeterminate
		{name}
		{value}
		{disabled}
		{required}
		{onCheckedChange}
		class="mt-0.5 inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-white shadow-xs transition-colors hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 data-[state=checked]:border-brand-blue data-[state=checked]:bg-brand-blue data-[state=indeterminate]:border-brand-blue data-[state=indeterminate]:bg-brand-blue"
	>
		{#snippet children({ checked: isChecked, indeterminate: isIndeterminate })}
			{#if isIndeterminate}
				<MinusIcon class="size-3.5" weight="bold" aria-hidden="true" />
			{:else if isChecked}
				<CheckIcon class="size-3.5" weight="bold" aria-hidden="true" />
			{/if}
		{/snippet}
	</BitsCheckbox.Root>
	{#if label}
		<BitsLabel.Root
			for={controlId}
			class={[
				'cursor-pointer text-sm leading-snug font-medium text-brand-slate select-none',
				disabled && 'cursor-not-allowed opacity-60'
			]
				.filter(Boolean)
				.join(' ')}
		>
			{label}
		</BitsLabel.Root>
	{/if}
</div>
