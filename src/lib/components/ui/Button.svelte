<script module lang="ts">
	export type ButtonVariant =
		| 'primary'
		| 'primaryBlue'
		| 'primaryTeal'
		| 'teal'
		| 'blue'
		| 'surface'
		| 'dark'
		| 'outline'
		| 'ghost'
		| 'danger';

	export type ButtonSize = 'sm' | 'md';
</script>

<script lang="ts">
	import { Button as BitsButton } from 'bits-ui';
	import { CircleNotchIcon } from 'phosphor-svelte';

	type ExtraProps = {
		variant?: ButtonVariant;
		size?: ButtonSize;
		fullWidth?: boolean;
		loading?: boolean;
	};

	const variantClasses: Record<ButtonVariant, string> = {
		primary: 'bg-relay text-white shadow-sm hover:opacity-90',
		primaryBlue: 'bg-relay-blue text-white shadow-sm hover:opacity-90',
		primaryTeal: 'bg-relay-teal text-white shadow-sm hover:opacity-90',
		teal: 'bg-brand-teal text-white shadow-sm hover:opacity-90',
		blue: 'bg-brand-blue text-white shadow-sm hover:opacity-90',
		surface: 'bg-brand-surface text-brand-slate shadow-sm hover:opacity-90',
		dark: 'bg-brand-slate text-white hover:bg-slate-800',
		outline: 'border border-slate-300 bg-white text-brand-slate hover:bg-slate-50',
		ghost: 'text-slate-600 hover:bg-slate-100 hover:text-brand-slate',
		danger: 'bg-rose-600 text-white shadow-sm hover:bg-rose-700'
	};

	const sizeClasses: Record<ButtonSize, string> = {
		sm: 'min-h-10 px-4 text-sm',
		md: 'min-h-12 px-6 text-sm'
	};

	let {
		variant = 'primary',
		size = 'md',
		fullWidth = false,
		loading = false,
		disabled = false,
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}: BitsButton.RootProps & ExtraProps = $props();
</script>

<BitsButton.Root
	bind:ref
	disabled={disabled || loading}
	{...restProps}
	class={[
		'inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-semibold transition-all active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60',
		variantClasses[variant],
		sizeClasses[size],
		fullWidth && 'w-full',
		className
	]}
>
	{#if loading}
		<CircleNotchIcon class="size-4 shrink-0 animate-spin" weight="bold" aria-hidden="true" />
	{/if}
	{@render children?.()}
</BitsButton.Root>
