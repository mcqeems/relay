<script module lang="ts">
	import { DropdownMenu as BitsDropdownMenu } from 'bits-ui';

	const baseMenuItemClass =
		'flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50';

	export const menuItemClass = `${baseMenuItemClass} text-brand-slate data-highlighted:bg-slate-100 hover:bg-slate-100`;

	export const menuItemDangerClass = `${baseMenuItemClass} text-rose-700 data-highlighted:bg-rose-50 hover:bg-rose-50`;

	export const menuSeparatorClass = 'my-1 h-px bg-slate-200/80';

	export const DropdownMenuItem = BitsDropdownMenu.Item;
	export const DropdownMenuSeparator = BitsDropdownMenu.Separator;
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	let {
		open = $bindable(false),
		onOpenChange,
		align = 'end',
		sideOffset = 6,
		ariaLabel,
		triggerClass,
		contentClass,
		trigger,
		children
	}: {
		open?: boolean;
		onOpenChange?: (open: boolean) => void;
		align?: 'start' | 'center' | 'end';
		sideOffset?: number;
		ariaLabel?: string;
		triggerClass?: ClassValue;
		contentClass?: ClassValue;
		trigger: Snippet;
		children: Snippet;
	} = $props();
</script>

<BitsDropdownMenu.Root bind:open {onOpenChange}>
	<BitsDropdownMenu.Trigger
		aria-label={ariaLabel}
		class={[
			'cursor-pointer rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue',
			triggerClass
		]}
	>
		{@render trigger()}
	</BitsDropdownMenu.Trigger>

	<BitsDropdownMenu.Portal>
		<BitsDropdownMenu.Content
			{align}
			{sideOffset}
			class={[
				'z-50 min-w-52 rounded-xl border border-slate-200/80 bg-white p-1.5 focus:outline-none',
				contentClass
			]}
		>
			{@render children()}
		</BitsDropdownMenu.Content>
	</BitsDropdownMenu.Portal>
</BitsDropdownMenu.Root>
