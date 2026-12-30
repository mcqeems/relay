<script lang="ts">
	import { enhance } from '$app/forms';
	import { PaperPlaneTiltIcon, SealCheckIcon } from 'phosphor-svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import type { PortalTask } from '../types.ts';

	let {
		task,
		onSubmitted,
		onCancel
	}: {
		task: PortalTask;
		onSubmitted: () => void;
		onCancel?: () => void;
	} = $props();

	let submitting = $state(false);

	const submitLabel = $derived(
		task.requirementType === 'link'
			? 'Kirim Tautan'
			: task.requirementType === 'form'
				? 'Kirim Jawaban'
				: 'Konfirmasi Selesai'
	);
</script>

<form
	method="post"
	action="?/submitRequirement"
	class="mt-4 space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4"
	use:enhance={enhanceWithToast({
		setPending: (pending) => (submitting = pending),
		reset: false,
		successFallback: 'Kiriman berhasil disimpan.',
		errorFallback: 'Gagal mengirim data tugas.',
		onSuccess: onSubmitted
	})}
>
	<input type="hidden" name="taskId" value={task.id} />

	{#if task.requirementType === 'link'}
		<div class="space-y-1.5">
			<Label for="url-{task.id}">Tautan Dokumen atau Aset</Label>
			<Input
				id="url-{task.id}"
				name="submittedUrl"
				type="url"
				value={task.submittedUrl ?? ''}
				placeholder="https://drive.google.com/... atau Figma / Notion"
				maxlength={2048}
				spellcheck="false"
				autocorrect="off"
				autocapitalize="none"
				required
				aria-describedby="url-hint-{task.id}"
			/>
			<p id="url-hint-{task.id}" class="text-xs leading-relaxed text-slate-500">
				Gunakan tautan Google Drive, Figma, Notion, atau sumber web lain dengan awalan https:// atau
				http://. Pastikan akses lihat aktif untuk tim RELAY.
			</p>
		</div>

		<div class="space-y-1.5">
			<Label for="note-{task.id}">
				Catatan Tambahan
				<span class="font-normal text-slate-500">(opsional)</span>
			</Label>
			<Textarea
				id="note-{task.id}"
				name="submittedText"
				rows={2}
				maxlength={4000}
				value={task.submittedText ?? ''}
				placeholder="Tambahkan konteks atau panduan mengakses berkas jika diperlukan."
			/>
		</div>
	{:else if task.requirementType === 'form'}
		<div class="space-y-1.5">
			<Label for="text-{task.id}">Jawaban / Informasi yang Diminta</Label>
			<Textarea
				id="text-{task.id}"
				name="submittedText"
				rows={4}
				maxlength={4000}
				value={task.submittedText ?? ''}
				placeholder="Tuliskan detail yang diperlukan oleh tim RELAY di sini..."
				required
				aria-describedby="form-hint-{task.id}"
			/>
			<p id="form-hint-{task.id}" class="text-xs text-slate-500">
				Maksimal 4.000 karakter. Hindari menuliskan kata sandi pribadi secara langsung jika tidak
				diminta.
			</p>
		</div>
	{:else if task.requirementType === 'approval'}
		<div
			class="rounded-xl border border-teal-200/80 bg-teal-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-teal-900"
		>
			Dengan menyetujui tahap ini, Anda mengonfirmasi bahwa deliverable atau rencana yang dibagikan
			tim RELAY sudah sesuai untuk dilanjutkan.
		</div>
		<div class="space-y-1.5">
			<Label for="approve-note-{task.id}">
				Nama / Catatan Penyetuju
				<span class="font-normal text-slate-500">(opsional)</span>
			</Label>
			<Input
				id="approve-note-{task.id}"
				name="submittedText"
				type="text"
				maxlength={4000}
				value={task.submittedText ?? ''}
				placeholder="Contoh: Disetujui oleh Budi Santoso"
			/>
		</div>
	{:else}
		<div class="space-y-1.5">
			<Label for="confirm-note-{task.id}">
				Catatan Konfirmasi
				<span class="font-normal text-slate-500">(opsional)</span>
			</Label>
			<Textarea
				id="confirm-note-{task.id}"
				name="submittedText"
				rows={2}
				maxlength={4000}
				value={task.submittedText ?? ''}
				placeholder="Tambahkan catatan singkat jika diperlukan."
			/>
		</div>
	{/if}

	<div class="flex flex-wrap items-center gap-2.5 pt-1">
		{#if task.requirementType === 'approval'}
			<Button type="submit" variant="teal" size="sm" loading={submitting}>
				{#if !submitting}
					<SealCheckIcon class="size-4" weight="bold" aria-hidden="true" />
				{/if}
				<span>{submitting ? 'Menyetujui…' : 'Setujui Tahap Ini'}</span>
			</Button>
		{:else}
			<Button type="submit" variant="primaryBlue" size="sm" loading={submitting}>
				{#if !submitting}
					<PaperPlaneTiltIcon class="size-4" weight="bold" aria-hidden="true" />
				{/if}
				<span>{submitting ? 'Mengirim…' : submitLabel}</span>
			</Button>
		{/if}

		{#if onCancel}
			<Button type="button" variant="ghost" size="sm" disabled={submitting} onclick={onCancel}>
				Batal
			</Button>
		{/if}
	</div>
</form>
