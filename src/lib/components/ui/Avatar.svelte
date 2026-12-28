<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import { Avatar as BitsAvatar } from 'bits-ui';

	type Size = 'sm' | 'md' | 'lg';

	const sizeClasses: Record<Size, string> = {
		sm: 'size-8 text-xs',
		md: 'size-9 text-xs',
		lg: 'size-11 text-sm'
	};

	let {
		name,
		src = null,
		size = 'md',
		class: className
	}: {
		name: string;
		src?: string | null;
		size?: Size;
		class?: ClassValue;
	} = $props();

	const initials = $derived.by(() => {
		const parts = name.trim().split(/\s+/).filter(Boolean);
		if (parts.length === 0) return '?';
		if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
		return `${parts[0][0]}${parts.at(-1)![0]}`.toUpperCase();
	});
</script>

<BitsAvatar.Root
	class={[
		'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200/80 bg-blue-50 select-none',
		sizeClasses[size],
		className
	]}
>
	{#if src}
		<BitsAvatar.Image {src} alt={name} class="size-full object-cover" />
	{/if}
	<BitsAvatar.Fallback class="flex size-full items-center justify-center font-bold text-brand-blue">
		{initials}
	</BitsAvatar.Fallback>
</BitsAvatar.Root>
