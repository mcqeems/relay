<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	let {
		icon,
		title,
		description,
		action,
		class: className
	}: {
		icon?: Snippet;
		title: string;
		description?: string;
		action?: Snippet;
		class?: ClassValue;
	} = $props();
</script>

<div
	class={[
		'flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/75 px-6 py-12 text-center',
		className
	]}
>
	{#if icon}
		<div
			class="mb-4 flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500"
		>
			{@render icon()}
		</div>
	{/if}
	<h3 class="text-base font-bold text-brand-slate">{title}</h3>
	{#if description}
		<p class="mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">{description}</p>
	{/if}
	{#if action}
		<div class="mt-5">
			{@render action()}
		</div>
	{/if}
</div>
