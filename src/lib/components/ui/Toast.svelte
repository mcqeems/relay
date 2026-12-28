<script module lang="ts">
	export type ToastVariant = 'success' | 'warning' | 'error' | 'info';
</script>

<script lang="ts">
	import type { Component, ComponentProps } from 'svelte';
	import {
		ArrowRightIcon,
		CheckCircleIcon,
		InfoIcon,
		WarningCircleIcon,
		WarningIcon,
		XIcon
	} from 'phosphor-svelte';

	type PhosphorIcon = Component<ComponentProps<typeof InfoIcon>>;

	let {
		variant = 'info',
		title,
		description,
		href,
		actionLabel,
		onAction,
		closeToast
	}: {
		variant?: ToastVariant;
		title: string;
		description?: string;
		href?: string;
		actionLabel?: string;
		onAction?: () => void;
		closeToast?: () => void;
	} = $props();

	const variantStyles: Record<
		ToastVariant,
		{
			card: string;
			hoverCard: string;
			iconColor: string;
			hint: string;
			icon: PhosphorIcon;
		}
	> = {
		success: {
			card: 'border-emerald-200/90 bg-white',
			hoverCard: 'hover:border-emerald-300 hover:bg-emerald-50/40',
			iconColor: 'text-emerald-600',
			hint: 'text-emerald-700',
			icon: CheckCircleIcon
		},
		warning: {
			card: 'border-amber-200/90 bg-white',
			hoverCard: 'hover:border-amber-300 hover:bg-amber-50/50',
			iconColor: 'text-amber-600',
			hint: 'text-amber-700',
			icon: WarningIcon
		},
		error: {
			card: 'border-rose-200/90 bg-white',
			hoverCard: 'hover:border-rose-300 hover:bg-rose-50/40',
			iconColor: 'text-rose-600',
			hint: 'text-rose-700',
			icon: WarningCircleIcon
		},
		info: {
			card: 'border-blue-200/90 bg-white',
			hoverCard: 'hover:border-blue-300 hover:bg-blue-50/40',
			iconColor: 'text-brand-blue',
			hint: 'text-brand-blue',
			icon: InfoIcon
		}
	};

	const style = $derived(variantStyles[variant]);
	const clickable = $derived(Boolean(href || onAction));
	const stretchedTriggerClass =
		'block w-full cursor-pointer text-left text-[13.5px] leading-snug text-brand-slate after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none';

	let pointerStart: { x: number; y: number } | null = null;
	let dragged = false;

	function resetDragState() {
		pointerStart = null;
		dragged = false;
	}

	function handlePointerDown(event: PointerEvent) {
		pointerStart = { x: event.clientX, y: event.clientY };
		dragged = false;
	}

	function handlePointerMove(event: PointerEvent) {
		if (!pointerStart) return;
		if (Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 8) {
			dragged = true;
		}
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (event.key === 'Enter' || event.key === ' ') {
			resetDragState();
		}
	}

	function handleLinkClick(event: MouseEvent) {
		if (dragged) {
			event.preventDefault();
			resetDragState();
			return;
		}
		resetDragState();
		closeToast?.();
	}

	function handleActionClick() {
		if (dragged) {
			resetDragState();
			return;
		}
		resetDragState();
		closeToast?.();
		onAction?.();
	}
</script>

<div
	class={[
		'group pointer-events-auto relative flex w-full items-center gap-2.5 rounded-2xl border px-3.5 py-3 shadow-lg shadow-slate-900/8 transition-colors min-[601px]:w-(--width)',
		style.card,
		clickable && ['cursor-pointer', style.hoverCard]
	]}
>
	<span class={['inline-flex shrink-0 self-start p-0.5', style.iconColor]} aria-hidden="true">
		<style.icon class="size-4.5" weight="fill" />
	</span>

	<div class="min-w-0 flex-1">
		{#if href}
			<a
				{href}
				onpointerdown={handlePointerDown}
				onpointermove={handlePointerMove}
				onpointercancel={resetDragState}
				onkeydown={handleKeyDown}
				onclick={handleLinkClick}
				class={stretchedTriggerClass}
			>
				{title}
			</a>
		{:else if onAction}
			<button
				type="button"
				onpointerdown={handlePointerDown}
				onpointermove={handlePointerMove}
				onpointercancel={resetDragState}
				onkeydown={handleKeyDown}
				onclick={handleActionClick}
				class={stretchedTriggerClass}
			>
				{title}
			</button>
		{:else}
			<p class="text-[13.5px] leading-snug text-brand-slate">{title}</p>
		{/if}

		{#if description}
			<p class="mt-1 text-xs leading-relaxed text-slate-600">{description}</p>
		{/if}

		{#if clickable && actionLabel}
			<p class={['mt-1.5 inline-flex items-center gap-1 text-xs', style.hint]}>
				<span>{actionLabel}</span>
				<ArrowRightIcon
					class="size-3 transition-transform group-hover:translate-x-0.5"
					weight="bold"
					aria-hidden="true"
				/>
			</p>
		{/if}
	</div>

	<button
		type="button"
		aria-label="Tutup notifikasi"
		onpointerdown={(event) => event.stopPropagation()}
		onclick={(event) => {
			event.stopPropagation();
			closeToast?.();
		}}
		class="relative z-10 -my-1 -mr-1 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
	>
		<XIcon class="pointer-events-none size-3.5" weight="bold" aria-hidden="true" />
	</button>
</div>
