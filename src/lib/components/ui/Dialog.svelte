<script module lang="ts">
	export type DialogMaxWidth = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { Dialog as BitsDialog } from 'bits-ui';
	import { XIcon } from 'phosphor-svelte';
	import { fade, scale } from 'svelte/transition';

	const maxWidthClasses: Record<DialogMaxWidth, string> = {
		sm: 'max-w-sm',
		md: 'max-w-md',
		lg: 'max-w-lg',
		xl: 'max-w-xl',
		'2xl': 'max-w-2xl',
		'3xl': 'max-w-3xl'
	};

	let {
		open = $bindable(false),
		title,
		description,
		maxWidth = 'md',
		onOpenChange,
		trigger,
		triggerClass,
		class: className,
		children,
		footer
	}: {
		open?: boolean;
		title: string;
		description?: string;
		maxWidth?: DialogMaxWidth;
		onOpenChange?: (open: boolean) => void;
		trigger?: Snippet;
		triggerClass?: ClassValue;
		class?: ClassValue;
		children: Snippet;
		footer?: Snippet;
	} = $props();
</script>

<BitsDialog.Root bind:open {onOpenChange}>
	{#if trigger}
		<BitsDialog.Trigger class={triggerClass}>
			{@render trigger()}
		</BitsDialog.Trigger>
	{/if}

	<BitsDialog.Portal>
		<BitsDialog.Overlay forceMount>
			{#snippet child({ props, open: isOpen })}
				{#if isOpen}
					<div
						{...props}
						transition:fade={{ duration: 120 }}
						class="fixed inset-0 z-50 bg-black/50"
					></div>
				{/if}
			{/snippet}
		</BitsDialog.Overlay>
		<BitsDialog.Content
			class={[
				'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white focus:outline-none',
				maxWidthClasses[maxWidth],
				className
			]}
			forceMount
		>
			{#snippet child({ props, open: isOpen })}
				{#if isOpen}
					<div {...props} transition:scale={{ start: 0.96, duration: 150 }}>
						<div
							class="flex items-start justify-between gap-4 border-b border-slate-200/80 px-6 py-5"
						>
							<div class="min-w-0">
								<BitsDialog.Title class="text-lg font-extrabold tracking-tight text-brand-slate">
									{title}
								</BitsDialog.Title>
								{#if description}
									<BitsDialog.Description class="mt-1 text-sm leading-relaxed text-slate-600">
										{description}
									</BitsDialog.Description>
								{/if}
							</div>
							<BitsDialog.Close
								aria-label="Tutup dialog"
								class="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-brand-slate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
							>
								<XIcon class="size-4" weight="bold" aria-hidden="true" />
							</BitsDialog.Close>
						</div>

						<div class="flex-1 overflow-y-auto px-6 py-5">
							{@render children()}
						</div>

						{#if footer}
							<div
								class="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200/80 bg-brand-surface/70 px-6 py-4"
							>
								{@render footer()}
							</div>
						{/if}
					</div>
				{/if}
			{/snippet}
		</BitsDialog.Content>
	</BitsDialog.Portal>
</BitsDialog.Root>
