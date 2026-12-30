<script lang="ts">
	import { enhance } from '$app/forms';
	import { FloppyDiskIcon, PaperPlaneTiltIcon } from 'phosphor-svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { notify, toastActionResult } from '#lib/shared/toast.ts';
	import type { HandoffPackage, HandoffQueueItem } from '../types.ts';

	let {
		item,
		packages
	}: {
		item: HandoffQueueItem;
		packages: HandoffPackage[];
	} = $props();

	let packageId = $derived(item.packageId !== null ? String(item.packageId) : '');
	let promisedDeliverables = $derived(item.promisedDeliverables);
	let specialDiscounts = $derived(item.specialDiscounts);
	let deadlinesSummary = $derived(item.deadlinesSummary);
	let constraintsNotes = $derived(item.constraintsNotes);
	let pendingAction = $state<'saveBrief' | 'submitBrief' | null>(null);

	const packageItems = $derived<SelectItem[]>(
		packages.map((servicePackage) => ({
			value: String(servicePackage.id),
			label: `${servicePackage.name} (SLA ${servicePackage.defaultSlaDays} hari)`
		}))
	);
</script>

<form
	method="post"
	action="?/saveBrief"
	class="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5"
	use:enhance={({ submitter, cancel }) => {
		const isSubmit = (submitter?.getAttribute('formaction') ?? '').includes('submitBrief');

		if (isSubmit) {
			const missingPackage = !packageId;
			const missingDeliverables = !promisedDeliverables.trim();
			if (missingPackage || missingDeliverables) {
				notify.error(
					missingPackage && missingDeliverables
						? 'Lengkapi paket layanan dan deliverables wajib sebelum mengajukan review.'
						: missingPackage
							? 'Pilih paket layanan sebelum mengajukan review.'
							: 'Deliverables yang dijanjikan wajib diisi.'
				);
				cancel();
				return;
			}
		}

		pendingAction = isSubmit ? 'submitBrief' : 'saveBrief';
		return async ({ result, update }) => {
			try {
				await update({ reset: false });
				toastActionResult(result, {
					errorFallback: isSubmit
						? 'Gagal mengajukan handoff brief.'
						: 'Gagal menyimpan draf handoff brief.'
				});
			} finally {
				pendingAction = null;
			}
		};
	}}
>
	<input type="hidden" name="dealId" value={item.dealId} />
	{#if item.briefId !== null}
		<input type="hidden" name="briefId" value={item.briefId} />
	{/if}

	<div>
		<h3 class="text-sm font-extrabold text-brand-slate">Formulir Handoff Brief</h3>
		<p class="text-xs text-slate-500">
			Lengkapi detail janji komersial agar tim AM dapat memulai onboarding tanpa celah.
		</p>
	</div>

	<div class="space-y-1.5">
		<Label for="handoff-package-{item.dealId}">Paket Layanan</Label>
		<Select
			id="handoff-package-{item.dealId}"
			name="packageId"
			items={packageItems}
			bind:value={packageId}
			placeholder="Pilih paket layanan"
		/>
	</div>

	<div class="space-y-1.5">
		<Label for="handoff-deliverables-{item.dealId}">
			Deliverables yang Dijanjikan <span class="text-rose-500">*</span>
		</Label>
		<Textarea
			id="handoff-deliverables-{item.dealId}"
			name="promisedDeliverables"
			bind:value={promisedDeliverables}
			rows={4}
			required
			maxlength={5000}
			placeholder="Rinci seluruh output, ruang lingkup, integrasi, dan ekspektasi utama yang disepakati dengan klien..."
		/>
	</div>

	<div class="grid gap-4 sm:grid-cols-2">
		<div class="space-y-1.5">
			<Label for="handoff-discounts-{item.dealId}">Diskon &amp; Ketentuan Khusus</Label>
			<Textarea
				id="handoff-discounts-{item.dealId}"
				name="specialDiscounts"
				bind:value={specialDiscounts}
				rows={2}
				maxlength={2000}
				placeholder="Potongan harga, bonus bulan awal, atau termin pembayaran khusus"
			/>
		</div>
		<div class="space-y-1.5">
			<Label for="handoff-deadlines-{item.dealId}">Ringkasan Tenggat / Go-Live</Label>
			<Textarea
				id="handoff-deadlines-{item.dealId}"
				name="deadlinesSummary"
				bind:value={deadlinesSummary}
				rows={2}
				maxlength={2000}
				placeholder="Target tanggal kickoff, milestone kritis, atau launch window"
			/>
		</div>
	</div>

	<div class="space-y-1.5">
		<Label for="handoff-constraints-{item.dealId}">Kendala &amp; Catatan Teknis</Label>
		<Textarea
			id="handoff-constraints-{item.dealId}"
			name="constraintsNotes"
			bind:value={constraintsNotes}
			rows={3}
			maxlength={5000}
			placeholder="Risiko migrasi data, kesiapan tim klien, atau catatan sensitif bagi AM"
		/>
	</div>

	<div class="flex flex-wrap gap-2.5">
		<Button
			type="submit"
			variant="outline"
			formnovalidate
			loading={pendingAction === 'saveBrief'}
			disabled={pendingAction !== null}
			class="flex-1"
		>
			{#if pendingAction !== 'saveBrief'}
				<FloppyDiskIcon class="size-4" aria-hidden="true" />
			{/if}
			<span>{pendingAction === 'saveBrief' ? 'Menyimpan...' : 'Simpan Draf'}</span>
		</Button>
		<Button
			type="submit"
			variant="blue"
			formaction="?/submitBrief"
			loading={pendingAction === 'submitBrief'}
			disabled={pendingAction !== null}
			class="flex-1"
		>
			{#if pendingAction !== 'submitBrief'}
				<PaperPlaneTiltIcon class="size-4" weight="bold" aria-hidden="true" />
			{/if}
			<span>{pendingAction === 'submitBrief' ? 'Mengajukan...' : 'Ajukan Review'}</span>
		</Button>
	</div>
</form>
