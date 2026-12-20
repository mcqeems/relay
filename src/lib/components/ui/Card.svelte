<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		accent = false,
		class: className,
		children,
		...restProps
	}: HTMLAttributes<HTMLDivElement> & { accent?: boolean } = $props();
</script>

<div
	{...restProps}
	class={[
		'rounded-2xl border border-slate-200/80 bg-white/95 shadow-xl backdrop-blur-sm',
		accent && 'accent-top-bar',
		className
	]
		.filter(Boolean)
		.join(' ')}
>
	{@render children?.()}
</div>
