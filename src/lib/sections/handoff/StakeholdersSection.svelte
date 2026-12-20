<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		CircleNotchIcon,
		EnvelopeSimpleIcon,
		PhoneIcon,
		PlusIcon,
		TrashIcon,
		UsersThreeIcon,
		WarningCircleIcon,
		CheckCircleIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import {
		stakeholderRoleMeta,
		type HandoffActionFeedback,
		type HandoffContact,
		type HandoffStakeholder,
		type StakeholderRole
	} from './types.ts';

	let {
		dealId,
		contacts,
		stakeholders,
		canEdit,
		feedback
	}: {
		dealId: number;
		contacts: HandoffContact[];
		stakeholders: HandoffStakeholder[];
		canEdit: boolean;
		feedback: HandoffActionFeedback;
	} = $props();

	let selectedContactId = $state('');
	let selectedRoleType = $state<StakeholderRole>('daily_operator');
	let notes = $state('');
	let adding = $state(false);
	let removingId = $state<number | null>(null);
	let clientError = $state('');

	const roleItems: SelectItem[] = [
		{ value: 'decision_maker', label: 'Pengambil Keputusan' },
		{ value: 'daily_operator', label: 'Operator Harian' },
		{ value: 'billing', label: 'Keuangan & Billing' },
		{ value: 'technical', label: 'Teknis' }
	];

	const mappedContactIds = $derived(new Set(stakeholders.map((s) => s.contactId)));

	const availableContacts = $derived(contacts.filter((c) => !mappedContactIds.has(c.id)));

	const contactItems = $derived<SelectItem[]>(
		availableContacts.map((c) => ({
			value: String(c.id),
			label: c.title ? `${c.name} — ${c.title}` : c.name
		}))
	);

	const stakeholderFeedback = $derived(
		feedback &&
			(feedback.action === 'addStakeholder' || feedback.action === 'removeStakeholder') &&
			(!feedback.dealId || feedback.dealId === dealId)
			? feedback
			: null
	);

	$effect(() => {
		// Reset selection if the previously chosen contact was just added.
		if (selectedContactId && !availableContacts.some((c) => String(c.id) === selectedContactId)) {
			selectedContactId = '';
		}
	});

	$effect(() => {
		// Clear client error when switching deals.
		void dealId;
		clientError = '';
		notes = '';
		selectedRoleType = 'daily_operator';
	});
</script>

<section
	aria-labelledby="stakeholders-heading-{dealId}"
	class="rounded-2xl border border-slate-200/80 bg-brand-surface/70 p-4 sm:p-5"
>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			<div
				class="flex size-8 items-center justify-center rounded-lg bg-white text-brand-blue shadow-2xs ring-1 ring-slate-200/80"
			>
				<UsersThreeIcon class="size-4" weight="duotone" aria-hidden="true" />
			</div>
			<div>
				<h3 id="stakeholders-heading-{dealId}" class="text-sm font-extrabold text-brand-slate">
					Pemetaan Stakeholder
				</h3>
				<p class="text-xs text-slate-500">Kontak klien yang terlibat selama onboarding & operasi</p>
			</div>
		</div>
		<Badge tone="neutral">{stakeholders.length} terpetakan</Badge>
	</div>

	{#if stakeholderFeedback?.message}
		<div
			role={stakeholderFeedback.ok ? 'status' : 'alert'}
			class={[
				'mt-3.5 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm',
				stakeholderFeedback.ok
					? 'border-emerald-200 bg-emerald-50 text-emerald-800'
					: 'border-rose-200 bg-rose-50 text-rose-700'
			].join(' ')}
		>
			{#if stakeholderFeedback.ok}
				<CheckCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
			{:else}
				<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
			{/if}
			<span>{stakeholderFeedback.message}</span>
		</div>
	{/if}

	{#if clientError}
		<div
			role="alert"
			class="mt-3.5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
		>
			<WarningCircleIcon class="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden="true" />
			<span>{clientError}</span>
		</div>
	{/if}

	{#if stakeholders.length === 0}
		<p
			class="mt-4 rounded-xl border border-dashed border-slate-300 bg-white/80 px-4 py-5 text-center text-sm text-slate-500"
		>
			Belum ada stakeholder dipetakan untuk deal ini.
		</p>
	{:else}
		<ul class="mt-4 flex flex-col gap-2.5">
			{#each stakeholders as s (s.id)}
				{@const meta = stakeholderRoleMeta[s.roleType]}
				<li
					class="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-2xs"
				>
					<div class="min-w-0 flex-1 space-y-1">
						<div class="flex flex-wrap items-center gap-2">
							<span class="truncate text-sm font-bold text-brand-slate">{s.contactName}</span>
							<Badge tone={meta.tone} dot>{meta.label}</Badge>
						</div>
						{#if s.contactTitle}
							<p class="text-xs font-medium text-slate-600">{s.contactTitle}</p>
						{/if}
						<div class="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-slate-500">
							{#if s.contactEmail}
								<span class="inline-flex items-center gap-1">
									<EnvelopeSimpleIcon class="size-3.5 shrink-0" aria-hidden="true" />
									<span>{s.contactEmail}</span>
								</span>
							{/if}
							{#if s.contactPhone}
								<span class="inline-flex items-center gap-1 tabular-nums">
									<PhoneIcon class="size-3.5 shrink-0" aria-hidden="true" />
									<span>{s.contactPhone}</span>
								</span>
							{/if}
						</div>
						{#if s.notes}
							<p class="pt-0.5 text-xs leading-relaxed text-slate-600">Catatan: {s.notes}</p>
						{/if}
					</div>

					{#if canEdit}
						<form
							method="post"
							action="?/removeStakeholder"
							use:enhance={() => {
								removingId = s.id;
								return async ({ update }) => {
									await update({ reset: false });
									removingId = null;
								};
							}}
						>
							<input type="hidden" name="dealId" value={dealId} />
							<input type="hidden" name="stakeholderId" value={s.id} />
							<button
								type="submit"
								disabled={removingId === s.id}
								aria-label="Hapus stakeholder {s.contactName}"
								class="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 disabled:pointer-events-none disabled:opacity-50"
							>
								{#if removingId === s.id}
									<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
								{:else}
									<TrashIcon class="size-4" aria-hidden="true" />
								{/if}
							</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}

	{#if canEdit}
		<div class="mt-4 border-t border-slate-200/80 pt-4">
			{#if contacts.length === 0}
				<p class="text-xs text-slate-500">
					Organisasi klien ini belum memiliki kontak terdaftar. Tambahkan kontak terlebih dahulu di
					halaman Pipeline.
				</p>
			{:else if availableContacts.length === 0}
				<p class="text-xs text-slate-500">
					Seluruh kontak dari organisasi ini sudah dipetakan sebagai stakeholder.
				</p>
			{:else}
				<form
					method="post"
					action="?/addStakeholder"
					class="space-y-3"
					use:enhance={({ cancel }) => {
						clientError = '';
						if (!selectedContactId) {
							clientError = 'Pilih kontak klien sebelum menambahkan stakeholder.';
							cancel();
							return;
						}
						adding = true;
						return async ({ result, update }) => {
							await update({ reset: false });
							if (result.type === 'success') {
								selectedContactId = '';
								notes = '';
							}
							adding = false;
						};
					}}
				>
					<input type="hidden" name="dealId" value={dealId} />
					<div class="grid gap-3 sm:grid-cols-2">
						<div class="space-y-1.5">
							<Label for="stakeholder-contact-{dealId}">Kontak Organisasi</Label>
							<Select
								id="stakeholder-contact-{dealId}"
								name="contactId"
								items={contactItems}
								bind:value={selectedContactId}
								placeholder="Pilih kontak klien"
								required
							/>
						</div>
						<div class="space-y-1.5">
							<Label for="stakeholder-role-{dealId}">Peran Stakeholder</Label>
							<Select
								id="stakeholder-role-{dealId}"
								name="roleType"
								items={roleItems}
								bind:value={selectedRoleType}
								placeholder="Pilih peran"
								required
							/>
						</div>
					</div>
					<div class="flex flex-col gap-3 sm:flex-row sm:items-end">
						<div class="min-w-0 flex-1 space-y-1.5">
							<Label for="stakeholder-notes-{dealId}">Catatan Peran (opsional)</Label>
							<Input
								id="stakeholder-notes-{dealId}"
								name="notes"
								bind:value={notes}
								maxlength={1000}
								placeholder="Contoh: Persetujuan jadwal kickoff & aset brand"
							/>
						</div>
						<Button type="submit" variant="outline" size="md" disabled={adding} class="shrink-0">
							{#if adding}
								<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
								<span>Menambah...</span>
							{:else}
								<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
								<span>Tambah</span>
							{/if}
						</Button>
					</div>
				</form>
			{/if}
		</div>
	{/if}
</section>
