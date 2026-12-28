<script module lang="ts">
	export type SelectItem = {
		value: string;
		label: string;
		disabled?: boolean;
	};
</script>

<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import { Select as BitsSelect } from 'bits-ui';
	import { CaretDownIcon, CheckIcon } from 'phosphor-svelte';
	import { fade } from 'svelte/transition';

	let {
		items,
		value = $bindable(''),
		name,
		id,
		placeholder = 'Pilih opsi',
		disabled = false,
		required = false,
		allowDeselect = false,
		onValueChange,
		class: className,
		contentClass
	}: {
		items: SelectItem[];
		value?: string;
		name?: string;
		id?: string;
		placeholder?: string;
		disabled?: boolean;
		required?: boolean;
		allowDeselect?: boolean;
		onValueChange?: (value: string) => void;
		class?: ClassValue;
		contentClass?: ClassValue;
	} = $props();

	const selectedLabel = $derived(items.find((item) => item.value === value)?.label);
</script>

<BitsSelect.Root
	type="single"
	bind:value
	{items}
	{name}
	{disabled}
	{required}
	{allowDeselect}
	{onValueChange}
>
	<BitsSelect.Trigger
		{id}
		class={[
			'form-control flex min-h-12 cursor-pointer items-center justify-between gap-2 text-left',
			className
		]}
	>
		<span class={['truncate', !selectedLabel && 'text-slate-400']}>
			{selectedLabel ?? placeholder}
		</span>
		<CaretDownIcon class="size-4 shrink-0 text-slate-500" weight="bold" aria-hidden="true" />
	</BitsSelect.Trigger>

	<BitsSelect.Portal>
		<BitsSelect.Content
			sideOffset={6}
			align="start"
			class={[
				'z-50 max-h-72 min-w-(--bits-select-anchor-width) overflow-y-auto rounded-xl border border-slate-200/80 bg-white p-1 focus:outline-none',
				contentClass
			]}
			forceMount
		>
			{#snippet child({ wrapperProps, props, open: isOpen })}
				{#if isOpen}
					<div {...wrapperProps}>
						<div {...props} transition:fade={{ duration: 150 }}>
							<BitsSelect.Viewport class="flex flex-col gap-0.5">
								{#each items as item (item.value)}
									<BitsSelect.Item
										value={item.value}
										label={item.label}
										disabled={item.disabled}
										class="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm text-brand-slate transition-colors outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-slate-100 data-selected:bg-blue-50/80 data-selected:font-semibold data-selected:text-brand-blue"
									>
										{#snippet children({ selected })}
											<span class="truncate">{item.label}</span>
											{#if selected}
												<CheckIcon
													class="size-4 shrink-0 text-brand-blue"
													weight="bold"
													aria-hidden="true"
												/>
											{/if}
										{/snippet}
									</BitsSelect.Item>
								{/each}
							</BitsSelect.Viewport>
						</div>
					</div>
				{/if}
			{/snippet}
		</BitsSelect.Content>
	</BitsSelect.Portal>
</BitsSelect.Root>
