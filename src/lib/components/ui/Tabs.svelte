<script module lang="ts">
	import { Tabs as BitsTabs } from 'bits-ui';

	export type TabItem = {
		value: string;
		label: string;
		badge?: number | string | null;
		disabled?: boolean;
	};

	export const TabsContent = BitsTabs.Content;
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		items,
		value = $bindable(''),
		onValueChange,
		class: className,
		listClass,
		children
	}: {
		items: TabItem[];
		value?: string;
		onValueChange?: (value: string) => void;
		class?: string;
		listClass?: string;
		children?: Snippet;
	} = $props();
</script>

<BitsTabs.Root bind:value {onValueChange} class={className}>
	<BitsTabs.List
		class={[
			'inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-100/90 p-1',
			listClass
		]
			.filter(Boolean)
			.join(' ')}
	>
		{#each items as item (item.value)}
			<BitsTabs.Trigger
				value={item.value}
				disabled={item.disabled}
				class="inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-slate-600 transition-all hover:text-brand-slate focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-blue disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-white data-[state=active]:text-brand-slate data-[state=active]:shadow-xs"
			>
				<span>{item.label}</span>
				{#if item.badge !== undefined && item.badge !== null && item.badge !== ''}
					<span
						class="inline-flex min-w-5 items-center justify-center rounded-full bg-slate-200/90 px-1.5 py-0.5 text-[11px] leading-none font-bold text-slate-700 tabular-nums in-data-[state=active]:bg-blue-50 in-data-[state=active]:text-brand-blue"
					>
						{item.badge}
					</span>
				{/if}
			</BitsTabs.Trigger>
		{/each}
	</BitsTabs.List>
	{@render children?.()}
</BitsTabs.Root>
