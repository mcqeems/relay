<script lang="ts">
	import { untrack } from 'svelte';
	import Checkbox from '#lib/components/ui/Checkbox.svelte';
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { formatIdrInputPreview } from '#lib/shared/format.ts';
	import type { LeadRow, ServicePackageOption } from '../shared/types.ts';

	let {
		open = $bindable(false),
		lead = null,
		packages
	}: {
		open?: boolean;
		lead: LeadRow | null;
		packages: ServicePackageOption[];
	} = $props();

	const sessionKey = $derived(open ? (lead?.id ?? null) : null);

	let createDeal = $derived(sessionKey !== null);
	let dealTitle = $derived(
		sessionKey === null ? '' : untrack(() => `Deal — ${lead?.companyName ?? ''}`.slice(0, 200))
	);
	let valueIdr = $derived(sessionKey === null ? '' : '0');
	let packageId = $derived(
		sessionKey === null ? 'none' : untrack(() => (packages[0] ? String(packages[0].id) : 'none'))
	);

	const packageItems = $derived<SelectItem[]>([
		{ value: 'none', label: 'Tanpa paket layanan' },
		...packages.map((pkg) => ({ value: String(pkg.id), label: pkg.name }))
	]);

	const valuePreview = $derived(formatIdrInputPreview(valueIdr));
</script>

<FormDialog
	bind:open
	title="Konversi Prospek"
	description={lead ? `Ubah ${lead.companyName} menjadi organisasi dan kontak resmi.` : undefined}
	action="?/convertLead"
	submitVariant="teal"
	submitLabel="Konversi Sekarang"
	submittingLabel="Mengonversi…"
	submitDisabled={!lead}
	errorFallback="Gagal mengonversi prospek."
	toastAction={(data) =>
		typeof data.organizationId === 'number'
			? { label: 'Buka Pipeline', href: `/app/pipeline/${data.organizationId}` }
			: null}
>
	{#if lead}
		<div
			class="rounded-xl border border-slate-200/80 bg-brand-surface/70 px-4 py-3 text-xs leading-relaxed text-slate-700"
		>
			Sistem akan menggunakan ulang atau membuat <strong>Organisasi</strong>
			({lead.companyName}) serta <strong>Kontak</strong> ({lead.contactName}) dan menandai prospek
			sebagai <strong>Terkonversi</strong>.
		</div>

		<input type="hidden" name="leadId" value={lead.id} />

		<div class="rounded-xl border border-slate-200/80 bg-white p-3.5">
			<Checkbox
				id="convert-create-deal"
				name="createDeal"
				value="true"
				bind:checked={createDeal}
				label="Sekaligus buat deal terbuka di tahap awal pipeline"
			/>
		</div>

		{#if createDeal}
			<div class="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
				<div class="space-y-1.5">
					<Label for="convert-deal-title">Judul Deal</Label>
					<Input
						id="convert-deal-title"
						name="dealTitle"
						bind:value={dealTitle}
						maxlength={200}
						required
					/>
				</div>

				<div class="grid gap-3 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="convert-deal-value">Estimasi Nilai (IDR)</Label>
						<Input
							id="convert-deal-value"
							name="valueIdr"
							type="text"
							inputmode="numeric"
							pattern="\d+"
							bind:value={valueIdr}
							required
						/>
						{#if valuePreview}
							<p class="text-xs text-slate-500">{valuePreview}</p>
						{/if}
					</div>

					<div class="space-y-1.5">
						<Label for="convert-deal-package">Paket Layanan</Label>
						<Select
							id="convert-deal-package"
							name="packageId"
							items={packageItems}
							bind:value={packageId}
						/>
					</div>
				</div>
			</div>
		{/if}
	{/if}
</FormDialog>
