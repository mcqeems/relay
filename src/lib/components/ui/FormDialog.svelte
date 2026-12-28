<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { enhance } from '$app/forms';
	import Button, { type ButtonVariant } from '#lib/components/ui/Button.svelte';
	import Dialog, { type DialogMaxWidth } from '#lib/components/ui/Dialog.svelte';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import type { ActionToastOptions } from '#lib/shared/toast.ts';

	const formId = $props.id();

	let {
		open = $bindable(false),
		title,
		description,
		maxWidth = 'md',
		action,
		submitLabel = 'Simpan',
		submittingLabel = 'Menyimpan…',
		cancelLabel = 'Batal',
		submitVariant = 'primaryBlue',
		submitDisabled = false,
		closeOnSuccess = true,
		resetOnSubmit = false,
		errorFallback,
		successFallback,
		toastAction,
		onOpenChange,
		onSuccess,
		class: className,
		children
	}: {
		open?: boolean;
		title: string;
		description?: string;
		maxWidth?: DialogMaxWidth;
		action: string;
		submitLabel?: string;
		submittingLabel?: string;
		cancelLabel?: string;
		submitVariant?: ButtonVariant;
		submitDisabled?: boolean;
		closeOnSuccess?: boolean;
		resetOnSubmit?: boolean;
		errorFallback?: string;
		successFallback?: string;
		toastAction?: ActionToastOptions['action'];
		onOpenChange?: (open: boolean) => void;
		onSuccess?: (data: Record<string, unknown> | undefined) => void;
		class?: ClassValue;
		children: Snippet;
	} = $props();

	let submitting = $state(false);
</script>

<Dialog bind:open {title} {description} {maxWidth} {onOpenChange} class={className}>
	<form
		id={formId}
		method="post"
		{action}
		class="space-y-4"
		use:enhance={enhanceWithToast({
			setPending: (pending) => (submitting = pending),
			reset: resetOnSubmit,
			errorFallback,
			successFallback,
			action: toastAction,
			onSuccess: (data) => {
				if (closeOnSuccess) open = false;
				onSuccess?.(data);
			}
		})}
	>
		{@render children()}
	</form>

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (open = false)}>
			{cancelLabel}
		</Button>
		<Button
			type="submit"
			form={formId}
			variant={submitVariant}
			size="sm"
			loading={submitting}
			disabled={submitDisabled}
		>
			{submitting ? submittingLabel : submitLabel}
		</Button>
	{/snippet}
</Dialog>
