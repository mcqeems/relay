<script lang="ts">
	import { Select as BitsSelect } from 'bits-ui';
	import { CaretDownIcon, CheckIcon } from 'phosphor-svelte';
	import { fade } from 'svelte/transition';

	export type SelectItem = {
		value: string;
		label: string;
		disabled?: boolean;
	};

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
		class?: string;
		contentClass?: string;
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
			'flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-left text-base text-brand-slate shadow-xs transition-colors hover:border-slate-400 focus-visible:border-brand-blue focus-visible:ring-2 focus-visible:ring-brand-blue/25 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 sm:text-sm',
			className
		]
			.filter(Boolean)
			.join(' ')}
	>
		<span class={['truncate', !selectedLabel && 'text-slate-400'].filter(Boolean).join(' ')}>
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
			]
				.filter(Boolean)
				.join(' ')}
			forceMount
		>
			{#snippet child({ wrapperProps, props, open })}
				{#if open}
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
