<script lang="ts">
	import type { Snippet } from 'svelte';
	import FormDialog from '#lib/components/ui/FormDialog.svelte';

	let {
		open = $bindable(false),
		title,
		description,
		action,
		confirmLabel = 'Hapus',
		confirmingLabel = 'Menghapus…',
		confirmDisabled = false,
		errorFallback = 'Gagal menghapus data.',
		onOpenChange,
		onSuccess,
		children
	}: {
		open?: boolean;
		title: string;
		description?: string;
		action: string;
		confirmLabel?: string;
		confirmingLabel?: string;
		confirmDisabled?: boolean;
		errorFallback?: string;
		onOpenChange?: (open: boolean) => void;
		onSuccess?: (data: Record<string, unknown> | undefined) => void;
		children: Snippet;
	} = $props();
</script>

<FormDialog
	bind:open
	{title}
	{description}
	maxWidth="sm"
	{action}
	submitLabel={confirmLabel}
	submittingLabel={confirmingLabel}
	submitVariant="danger"
	submitDisabled={confirmDisabled}
	{errorFallback}
	{onOpenChange}
	{onSuccess}
>
	{@render children()}
</FormDialog>
