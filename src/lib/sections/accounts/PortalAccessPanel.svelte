<script lang="ts">
	import { enhance } from '$app/forms';
	import { ArrowSquareOutIcon, ArrowsClockwiseIcon, CopyIcon, LinkIcon } from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import { notify } from '#lib/shared/toast.ts';

	let {
		portalEnabled,
		portalToken,
		portalUrl,
		canEdit
	}: {
		portalEnabled: boolean;
		portalToken: string;
		portalUrl: string;
		canEdit: boolean;
	} = $props();

	let portalBusy = $state(false);
	let rotateDialogOpen = $state(false);

	async function copyMagicLink() {
		try {
			await navigator.clipboard.writeText(portalUrl);
			notify.success('Tautan portal klien berhasil disalin ke clipboard.');
		} catch {
			notify.error('Gagal menyalin otomatis. Salin tautan secara manual dari kolom di atas.');
		}
	}
</script>

<div
	class="w-full rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm xl:w-[25rem] xl:shrink-0"
>
	<div class="flex items-start justify-between gap-3">
		<div class="flex items-center gap-2">
			<span class="flex size-8 items-center justify-center rounded-lg bg-teal-50 text-brand-teal">
				<LinkIcon class="size-4" weight="bold" aria-hidden="true" />
			</span>
			<div>
				<h2 class="text-sm font-extrabold text-brand-slate">Portal Klien (Magic Link)</h2>
				<p class="text-xs text-slate-500">Akses tanpa login untuk mengunggah tugas klien</p>
			</div>
		</div>
		<Badge tone={portalEnabled ? 'green' : 'neutral'} dot>
			{portalEnabled ? 'Aktif' : 'Nonaktif'}
		</Badge>
	</div>

	<div class="mt-3 flex items-center gap-2">
		<Input
			value={portalUrl}
			readonly
			aria-label="Tautan magic link portal klien"
			class="min-h-10 bg-slate-50 font-mono text-xs text-slate-700"
		/>
		<Button
			type="button"
			variant="outline"
			size="sm"
			onclick={copyMagicLink}
			aria-label="Salin tautan portal klien"
			class="shrink-0 px-3"
		>
			<CopyIcon class="size-4" aria-hidden="true" />
			<span>Salin</span>
		</Button>
	</div>

	<div class="mt-3 flex flex-wrap items-center gap-2">
		<a
			href="/portal/{portalToken}"
			target="_blank"
			rel="noopener noreferrer"
			class="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-brand-slate transition-colors hover:bg-slate-50"
		>
			<span>Buka Portal</span>
			<ArrowSquareOutIcon class="size-3.5" aria-hidden="true" />
		</a>

		{#if canEdit}
			<form
				method="post"
				action="?/togglePortal"
				use:enhance={enhanceWithToast({
					setPending: (pending) => (portalBusy = pending),
					errorFallback: 'Gagal mengubah status portal klien.'
				})}
			>
				<input type="hidden" name="enabled" value={portalEnabled ? 'false' : 'true'} />
				<Button
					type="submit"
					variant="outline"
					size="sm"
					loading={portalBusy}
					class="min-h-9 px-3 text-xs"
				>
					{portalEnabled ? 'Nonaktifkan' : 'Aktifkan'}
				</Button>
			</form>

			<Button
				type="button"
				variant="ghost"
				size="sm"
				onclick={() => (rotateDialogOpen = true)}
				class="min-h-9 px-3 text-xs text-slate-600"
			>
				<ArrowsClockwiseIcon class="size-3.5" aria-hidden="true" />
				<span>Putar Token</span>
			</Button>
		{/if}
	</div>
</div>

<FormDialog
	bind:open={rotateDialogOpen}
	title="Putar Token Portal Klien?"
	description="Tautan magic link saat ini akan langsung tidak berlaku. Pastikan Anda membagikan tautan baru kepada kontak klien."
	maxWidth="sm"
	action="?/rotatePortalToken"
	submitVariant="dark"
	submitLabel="Ya, Putar Token"
	submittingLabel="Memutar…"
	errorFallback="Gagal memutar token portal klien."
>
	<p class="text-sm leading-relaxed text-slate-600">
		Gunakan fitur ini bila tautan portal lama pernah dibagikan ke pihak yang tidak berwenang atau
		perlu diamankan ulang.
	</p>
</FormDialog>
