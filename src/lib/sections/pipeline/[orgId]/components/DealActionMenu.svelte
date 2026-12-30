<script lang="ts">
	import {
		ArrowsLeftRightIcon,
		DotsThreeVerticalIcon,
		EyeIcon,
		PencilSimpleIcon
	} from 'phosphor-svelte';
	import DropdownMenu, {
		DropdownMenuItem,
		menuItemClass
	} from '#lib/components/ui/DropdownMenu.svelte';
	import type { PipelineDealRow } from '../../shared/types.ts';

	let {
		deal,
		canEdit,
		onEdit,
		onMove
	}: {
		deal: PipelineDealRow;
		canEdit: boolean;
		onEdit: (dealId: number) => void;
		onMove: (dealId: number) => void;
	} = $props();
</script>

<DropdownMenu
	align="end"
	ariaLabel={`Menu aksi deal ${deal.title}`}
	contentClass="min-w-44 shadow-lg"
	triggerClass="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-slate"
>
	{#snippet trigger()}
		<DotsThreeVerticalIcon class="size-4" weight="bold" aria-hidden="true" />
	{/snippet}

	{#if canEdit && !deal.isLocked}
		<DropdownMenuItem class={menuItemClass} onSelect={() => onEdit(deal.id)}>
			<PencilSimpleIcon class="size-4 text-slate-500" aria-hidden="true" />
			<span>Ubah Deal</span>
		</DropdownMenuItem>
		<DropdownMenuItem class={menuItemClass} onSelect={() => onMove(deal.id)}>
			<ArrowsLeftRightIcon class="size-4 text-slate-500" aria-hidden="true" />
			<span>Pindah Tahap</span>
		</DropdownMenuItem>
	{:else}
		<DropdownMenuItem class={menuItemClass} onSelect={() => onEdit(deal.id)}>
			<EyeIcon class="size-4 text-slate-500" aria-hidden="true" />
			<span>Lihat Detail</span>
		</DropdownMenuItem>
	{/if}
</DropdownMenu>
